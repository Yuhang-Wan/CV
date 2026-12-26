---
layout: academic
title: Code & Data
zh: 代码与数据
permalink: /repositories/
nav_order: 8
nav: true
---
{% include lab/entry.liquid %}
{% assign github = 'https://github.com/' | append: site.github_username %}
<section>
  <div class="section-top"><h2>Code <small lang="zh-CN">公开代码</small></h2><a href="{{ github }}">GitHub · {{ site.github_username }} ↗</a></div>
  {% for repo in site.data.repositories.github_repos %}
    <article class="resource" id="{{ repo.name | slugify }}">
      <h3><a href="{{ github }}/{{ repo.name }}">{{ site.github_username }} / {{ repo.name }} ↗</a></h3>
      {% if repo.details %}
        {% for step in repo.details %}<div class="feature"><p lang="en">{{ step.en }}</p><p lang="zh-CN">{{ step.zh }}</p></div>{% endfor %}
      {% else %}<p lang="en">{{ repo.en }}</p><p lang="zh-CN">{{ repo.description }}</p>{% endif %}
      <div class="actions">
        {% if repo.readme %}<a href="{{ repo.readme }}">Setup guide <span lang="zh-CN">安装与使用</span> ↗</a>{% endif %}
        <a href="{{ '/projects/' | relative_url }}#repo-{{ repo.name | slugify }}">Project overview <span lang="zh-CN">项目介绍</span> →</a>
      </div>
    </article>
  {% endfor %}
</section>
<section>
  <h2>Research data <small lang="zh-CN">研究数据</small></h2>
  {% for dataset in site.data.repositories.datasets %}
    <p><a href="{{ dataset.url }}">{{ dataset.title }} ↗</a>　{{ dataset.license }}</p>
  {% else %}
    <p lang="en">Research datasets are not available for download here. Please <a href="mailto:{{ site.email }}">email me</a> about sources and terms of use.</p>
    <p lang="zh-CN">目前本站未提供研究数据下载。有关数据来源及使用条件，请通过<a href="mailto:{{ site.email }}">邮件联系</a>。</p>
  {% endfor %}
</section>
