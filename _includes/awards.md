<ul class="timeline">
  {% for item in site.data.awards.main %}
    <li>
      <span class="date">{% if page.lang == 'zh' %}{{ item.date_zh | default: item.date }}{% else %}{{ item.date }}{% endif %}</span>
      <div>
        <h3>
          {% if item.url %}
            <a href="{{ item.url }}" target="_blank" rel="noopener noreferrer">{% if page.lang == 'zh' %}{{ item.title_zh | default: item.title }}{% else %}{{ item.title }}{% endif %} {% include icon.html name="external" %}</a>
          {% else %}
            {% if page.lang == 'zh' %}{{ item.title_zh | default: item.title }}{% else %}{{ item.title }}{% endif %}
          {% endif %}
        </h3>
        <p>{% if page.lang == 'zh' %}{{ item.issuer_zh | default: item.issuer }}{% else %}{{ item.issuer }}{% endif %}</p>
      </div>
    </li>
  {% endfor %}
</ul>
