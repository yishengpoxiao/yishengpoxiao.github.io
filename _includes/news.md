<ul class="news-list">
  {% for item in site.data.news %}
    {% assign href = item.url %}
    {% if item.paper %}
      {% assign paper = site.data.all_publications.main | where: 'id', item.paper | first %}
      {% unless paper.role == 'first' or paper.role == 'co-first' %}{% continue %}{% endunless %}
      {% assign href = paper.url %}
    {% endif %}
    <li>
      <span class="date">{% if page.lang == 'zh' %}{{ item.date_zh | default: item.date }}{% else %}{{ item.date }}{% endif %}</span>
      <a href="{{ href }}" target="_blank" rel="noopener noreferrer">{% if page.lang == 'zh' %}{{ item.content_zh | default: item.content }}{% else %}{{ item.content }}{% endif %} {% include icon.html name="external" %}</a>
    </li>
  {% endfor %}
</ul>
