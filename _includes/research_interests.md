<nav id="research-interests" class="glass" aria-label="{{ ui.interests }}">
  {% for topic in site.data.publication_tags.topics %}
    <a href="{{ ui.archive | relative_url }}?topic={{ topic.id }}">
      {% include icon.html name=topic.icon %}{% if page.lang == 'zh' %}{{ topic.name_zh | default: topic.name | escape }}{% else %}{{ topic.name | escape }}{% endif %}{% include icon.html name="external" %}
    </a>
  {% endfor %}
</nav>
