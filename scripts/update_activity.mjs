// Run "node scripts/update_activity.mjs github" for the public calendar.
// Run "node scripts/update_activity.mjs codex" locally with a signed-in Codex CLI.
import fs from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sum = values => values.reduce((a, b) => a + b, 0);

// Use the same calendar an anonymous visitor sees. Never request repository access.
function readCalendar(query) {
  return execFileSync('curl', [
    '--disable', '--fail', '--silent', '--show-error', '--max-time', '20', '--retry', '2',
    '--header', 'Accept-Language: en-US', '--header', 'Cache-Control: no-cache',
    'https://github.com/users/yishengpoxiao/contributions?' + query
  ], { encoding: 'utf8' });
}

function calendarDays(html) {
  const tips = new Map();
  for (const [, id, amount] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on/gi)) {
    tips.set(id, amount === 'No' ? 0 : Number(amount.replaceAll(',', '')));
  }
  const days = [];
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/data-date="([\d-]+)"/)?.[1];
    const level = tag.match(/data-level="([0-4])"/)?.[1];
    const count = tips.get(tag.match(/\bid="([^"]+)"/)?.[1]);
    if (!date || level === undefined || !Number.isInteger(count)) throw Error('Incomplete GitHub calendar');
    days.push({ date, level, count });
  }
  return days.sort((a,b) => a.date.localeCompare(b.date));
}

function github() {
  const html = readCalendar('tab=overview');
  const expected = html.match(/([\d,]+)\s+contributions?\s+in the last year/i)?.[1];
  const days = calendarDays(html);
  if (days.length < 365) throw Error('Incomplete GitHub contribution grid');
  const first = days[0].date;
  const start = html.match(/data-from="(\d{4}-\d\d-\d\d)/)?.[1] ?? first;
  const end = html.match(/data-to="(\d{4}-\d\d-\d\d)/)?.[1] ?? days.at(-1).date;
  // At a week boundary the profile total can cover 54 columns while the grid
  // renders only 53. Recover the omitted dates from the public year view.
  const missing = (Date.parse(first) - Date.parse(start)) / 86400000;
  if (missing > 0 && missing <= 7) {
    const prefix = [];
    for (let year = Number(start.slice(0, 4)); year <= Number(first.slice(0, 4)); year++) {
      const yearDays = calendarDays(readCalendar(`from=${year}-01-01&to=${year}-12-31`));
      prefix.push(...yearDays.filter(d => d.date >= start && d.date < first && d.date.startsWith(year + '-')));
    }
    days.unshift(...prefix);
  }
  const counts = days.map(d => d.count);
  const total = sum(counts);
  if (days.length > 54 * 7 || days.at(-1).date !== end || total !== Number(expected?.replaceAll(',', '')) ||
      days.some((d, i) => Date.parse(d.date) !== Date.parse(start) + i * 86400000)) {
    throw Error('GitHub calendar dates or totals do not match the public profile');
  }
  return { start: days[0].date, end: days.at(-1).date, total, counts, levels: days.map(d => d.level).join('') };
}

// The CLI manages authentication. This read-only request does not start a chat.
// Keep daily buckets in memory and write only the last 12 calendar months.
async function readUsage() {
  const app = spawn('codex', ['app-server', '--listen', 'stdio://'], {
    stdio: ['pipe', 'pipe', 'ignore']
  });
  const timer = setTimeout(() => app.kill(), 30000);
  const send = message => app.stdin.write(JSON.stringify(message) + '\n');
  try {
    await new Promise((resolve, reject) => {
      app.once('spawn', resolve);
      app.once('error', reject);
    });
    send({
      id: 1, method: 'initialize',
      params: { clientInfo: { name: 'homepage_activity', version: '1.0.0' }, capabilities: { experimentalApi: true } }
    });
    for await (const line of createInterface({input: app.stdout, crlfDelay: Infinity})) {
      const {id, result, error} = JSON.parse(line);
      if (error && (id === 1 || id === 2)) throw Error('Codex usage unavailable. Check CLI version and login.');
      if (id === 1 && result) {
        send({method: 'initialized'});
        send({id: 2, method: 'account/usage/read', params: null});
      }
      if (id === 2) return result;
    }
    throw Error('Codex closed without returning account usage');
  } finally {
    clearTimeout(timer);
    app.stdin.end();
    app.kill();
  }
}

async function codex() {
  const usage = await readUsage();
  if (!usage?.dailyUsageBuckets?.length) throw Error('No account history. Snapshot left unchanged.');
  const seen = new Set();
  const totals = new Map();
  let asOf = '';
  for (const {startDate, tokens} of usage.dailyUsageBuckets) {
    const day = startDate.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) ||
        !Number.isSafeInteger(tokens) || tokens < 0 || seen.has(day)) {
      throw Error('Unexpected date or token count in account history');
    }
    seen.add(day);
    if (day > asOf) asOf = day;
    const month = day.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + tokens);
  }
  const monthly = {};
  const cursor = new Date(asOf.slice(0,7) + '-01T00:00:00Z');
  cursor.setUTCMonth(cursor.getUTCMonth() - 11);
  for (let i = 0; i < 12; i++) {
    const key = cursor.toISOString().slice(0, 7);
    monthly[key] = totals.get(key) ?? null;
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  const total = sum(Object.values(monthly).filter(v => v !== null));
  if (usage.summary?.lifetimeTokens != null && total > usage.summary.lifetimeTokens) {
    throw Error('Monthly counts exceed the account total. Snapshot left unchanged.');
  }
  return { asOf, monthly, total };
}

// No worktree, index, main-branch files or CLI credentials enter the data branch.
const ref = 'refs/heads/codex/activity-data';
const git = (args, input) => execFileSync('git', args, {
  cwd: root, input, encoding: 'utf8', timeout: 60000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
}).trim();

function validateSnapshot({asOf, monthly, total}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !Number.isSafeInteger(total) || total < 1) {
    throw Error('Invalid snapshot date or total');
  }
  const clean = {};
  const date = new Date(asOf.slice(0,7) + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()-11);
  for (let i = 0; i < 12; i++) {
    const key = date.toISOString().slice(0, 7);
    const value = monthly[key];
    if (value !== null && (!Number.isSafeInteger(value) || value < 0)) throw Error('Invalid monthly count');
    clean[key] = value;
    date.setUTCMonth(date.getUTCMonth()+1);
  }
  if (sum(Object.values(clean)) !== total) throw Error('Monthly counts do not match the total');
  return {asOf, monthly: clean, total};
}

function remoteSnapshot() {
  const head = git(['ls-remote', '--heads', 'origin', ref]).split(/\s/)[0];
  if (!head) return {};
  if (!/^[0-9a-f]{40}$/.test(head)) throw Error('Unexpected branch revision');
  git(['fetch', '--no-tags', '--no-write-fetch-head', 'origin', ref]);
  if (git(['ls-tree', '--name-only', head]) !== 'codex.json') throw Error('Unexpected data branch contents');
  return { head, data: validateSnapshot(JSON.parse(git(['show', head + ':codex.json']))) };
}

function publish(data) {
  const url = git(['remote', 'get-url', '--push', 'origin']);
  if (url !== 'https://github.com/yishengpoxiao/yishengpoxiao.github.io.git') {
    throw Error('Refusing to publish to a different repository');
  }
  const { head, data: previous } = remoteSnapshot();
  if (previous) {
    if (data.asOf < previous.asOf || Object.entries(previous.monthly).some(([month, count]) =>
        count != null && Object.hasOwn(data.monthly, month) && data.monthly[month] == null)) {
      throw Error('Account history is older or incomplete. Remote snapshot left unchanged.');
    }
    if (JSON.stringify(previous) === JSON.stringify(data)) {
      console.log('Account totals unchanged. No commit needed.');
      return;
    }
  }
  const blob = git(['hash-object', '-w', '--stdin'], JSON.stringify(data) + '\n');
  const tree = git(['mktree'], '100644 blob ' + blob + '\tcodex.json\n');
  const parent = head ? ['-p', head] : [];
  const revision = git(['-c', 'user.name=yishengpoxiao', '-c', 'user.email=yishengpoxiao@users.noreply.github.com',
    'commit-tree', tree, ...parent, '-m', 'Update monthly Codex totals through ' + data.asOf]);
  git(['push', 'origin', revision + ':' + ref]);
  console.log('Published Codex summary', revision);
}

const command = process.argv[2];
let summary;
if (command === 'github') summary = github();
else if (command === 'fetch-codex') {
  summary = remoteSnapshot().data;
  if (!summary) throw Error('No published Codex snapshot');
} else if (command === 'codex' || command === 'publish-codex') {
  summary = validateSnapshot(await codex());
  if (command === 'publish-codex') publish(summary);
} else throw Error('Usage: node scripts/update_activity.mjs github|codex|fetch-codex|publish-codex');

const source = command === 'github' ? 'github' : 'codex';
const out = path.join(root, '_data', 'activity_' + source + '.json');
fs.writeFileSync(out + '.tmp', JSON.stringify(summary) + '\n');
fs.renameSync(out + '.tmp', out);
console.log(source, summary.asOf || summary.end, 'total', summary.total);
