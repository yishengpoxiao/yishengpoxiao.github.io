<div class="institution">
  <img src="{{ site.data.experience.image | relative_url }}" alt="" width="52" height="52" loading="lazy">
  {% if page.lang == 'zh' %}
    <a href="https://www.uestc.edu.cn/">{{ site.data.experience.institution_zh }}</a>
  {% else %}
    <a href="{{ site.affiliation_link }}">{{ site.data.experience.institution }}</a>
  {% endif %}
</div>
<ul class="timeline">
  {% for item in site.data.experience.main %}
    <li>
      <span class="date">{% if page.lang == 'zh' %}{{ item.date_zh | default: item.date }}{% else %}{{ item.date }}{% endif %}</span>
      <div>
        <h3>{% if page.lang == 'zh' %}{{ item.title_zh | default: item.title }}{% else %}{{ item.title }}{% endif %}</h3>
        {% if item.details %}<p>{% if page.lang == 'zh' %}{{ item.details_zh | default: item.details }}{% else %}{{ item.details }}{% endif %}</p>{% endif %}
      </div>
    </li>
  {% endfor %}
</ul>
