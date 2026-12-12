# Activity data for the homepage

To preview the same data as the deployed site, run the following commands from the repository root with Node.js 22 or later, curl and Git installed.

```sh
node scripts/update_activity.mjs github
node scripts/update_activity.mjs fetch-codex
bundle exec jekyll build
```

GitHub Pages repeats those reads on pushes to main and once a day. The GitHub chart uses the public contribution calendar. The Codex chart reads the most recent monthly snapshot from the separate `codex/activity-data` branch. Both generated files under `_data` are ignored by Git.

## Refresh the Codex snapshot

On a trusted device signed into the intended ChatGPT account with Codex CLI, run `node scripts/update_activity.mjs codex` to preview the latest account totals locally. The script uses the read-only `account/usage/read` method. It groups activity by the dates the service returns and retains twelve calendar months. Missing months remain null.

Run `node scripts/update_activity.mjs publish-codex` to query the account and publish the monthly numbers, total and last reported date. This requires Git push access to the data branch. An unchanged snapshot creates no commit. This command does not stage working files, change the checked-out branch or push main. Do not copy Codex login files or credentials to the website or CI.

The data branch is public. Previously published totals remain in Git history. If the updater is offline the site keeps the last published snapshot and shows its date. The next successful refresh includes intervening activity available from the service.
