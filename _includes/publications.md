{% assign papers = site.data.all_publications.main %}
{% assign topics = site.data.publication_tags.topics %}
{% assign topic_key = 'name' %}
{% if page.lang == 'zh' %}{% assign topic_key = 'name_zh' %}{% endif %}
{% if include.selected %}
  {% assign papers = papers | where_exp: "paper", "paper.selected" | sort: "selected" %}
{% else %}
  <form class="filters glass" role="search" aria-label="{{ ui.filters }}" hidden>
    <div class="topic-options" role="group" aria-label="{{ ui.topic }}">
      <button type="button" data-topic="" aria-pressed="true">{{ ui.topics }}</button>
      {% for topic in topics %}
        <button type="button" data-topic="{{ topic.id }}" aria-pressed="false">{{ topic[topic_key] | default: topic.name | escape }}</button>
      {% endfor %}
    </div>
    <div class="controls">
      <select name="topic" aria-label="{{ ui.topic }}"></select>
      <label class="search">{% include icon.html name="search" %}<input name="q" type="search" aria-label="{{ ui.search }}" placeholder="{{ ui.placeholder }}" data-short="{{ ui.short_placeholder }}" autocomplete="off"></label>
      <button id="more-filters" type="button" aria-label="{{ ui.more_filters }}" aria-expanded="false" aria-controls="filter-year filter-type filter-role">
        {% include icon.html name="sliders" %}<span aria-hidden="true"></span>
      </button>
      <select id="filter-year" name="year" aria-label="{{ ui.year }}">
        <option value="">{{ ui.years }}</option>
        {% assign years = papers | map: 'year' | uniq | sort | reverse %}
        {% for year in years %}<option>{{ year }}</option>{% endfor %}
      </select>
      <select id="filter-type" name="type" aria-label="{{ ui.type }}">
        <option value="">{{ ui.types }}</option>
        <option value="journal">{{ ui.journal }}</option>
        <option value="conference">{{ ui.conference }}</option>
      </select>
      <select id="filter-role" name="role" aria-label="{{ ui.role }}">
        <option value="">{{ ui.roles }}</option>
        <option value="lead">{{ ui.lead }}</option>
        <option value="co-author">{{ ui.coauthor }}</option>
      </select>
    </div>
    <div class="results">
      <span role="status" id="count"></span>
      <button type="reset" hidden>{{ ui.clear }}</button>
    </div>
  </form>
{% endif %}
<p class="author-key">* {{ ui.equal }} <span>✉ {{ ui.corresponding }}</span></p>
{% assign groups = papers | group_by: "year" %}
{% for group in groups %}
  <div class="year-group">
    {% unless include.selected %}<h2>{{ group.name }}</h2>{% endunless %}
    <ol class="bibliography">
      {% for paper in group.items %}
        {% assign topic = topics | where: 'id', paper.topic | first %}
        {% assign caption = paper.figure_label %}
        {% if page.lang == 'zh' %}{% assign caption = paper.figure_label_zh | default: caption | replace: 'Fig. ', '图 ' %}{% endif %}
        <li class="paper" id="{{ paper.id }}" data-year="{{ paper.year }}" data-topic="{{ paper.topic }}" data-type="{{ paper.type }}"
            data-role="{% if paper.role == 'first' or paper.role == 'co-first' %}lead{% else %}co-author{% endif %}" data-tags="{{ paper.legacy_tags | escape }}"
            data-keywords="{{ topic.name | escape }} {{ topic.name_zh | escape }} {{ site.chinese_name }}">
          {% if paper.image %}
            <a class="figure" href="{{ paper.image | relative_url }}" target="_blank" rel="noopener"
               aria-label="{{ ui.enlarge }} {{ paper.title | escape }}"
               data-source="{{ paper.figure_source | default: paper.url | escape }}"
               data-label="{{ caption | default: ui.source | escape }}">
              <img src="{{ paper.image | relative_url }}" alt="{{ caption | default: ui.figure | escape }} — {{ paper.title | escape }}"
                   {% if page.archive and forloop.parentloop.first and forloop.index <= 2 %}loading="eager"{% else %}loading="lazy"{% endif %} decoding="async">
              <span class="expand">{% include icon.html name="expand" %}</span>
            </a>
          {% endif %}
          <div class="citation">
            <div class="venue">
              <a href="{{ paper.journal_url }}" target="_blank" rel="noopener noreferrer">{{ paper.venue | escape }}</a>
              <span>{{ paper.year }}</span>
              {% unless include.selected %}<span class="paper-topic">{{ topic[topic_key] | default: topic.name | escape }}</span>{% endunless %}
            </div>
            <h3 lang="en"><a href="{{ paper.url }}" target="_blank" rel="noopener noreferrer">{{ paper.title | escape }}</a></h3>
            <p lang="en" class="authors">{{ paper.authors }}</p>
            <div class="resources">
              <a href="{{ paper.url }}" target="_blank" rel="noopener noreferrer">{% include icon.html name="external" %}{{ ui.paper }}</a>
              {% if paper.pdf %}<a href="{{ paper.pdf }}" target="_blank" rel="noopener noreferrer">{% include icon.html name="file" %}PDF</a>{% endif %}
              {% if paper.code %}<a href="{{ paper.code }}" target="_blank" rel="noopener noreferrer">{% include icon.html name="github" %}{{ ui.code }}</a>{% endif %}
              {% if paper.dataset %}<a href="{{ paper.dataset }}" target="_blank" rel="noopener noreferrer">{% include icon.html name="data" %}{{ ui.dataset }}</a>{% endif %}
              <a href="{{ '/assets/bibs/' | append: paper.id | append: '.bib' | relative_url }}" download>{% include icon.html name="quote" %}BibTeX</a>
            </div>
          </div>
        </li>
      {% endfor %}
    </ol>
  </div>
{% endfor %}
