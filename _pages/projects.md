---
layout: academic
title: Projects
zh: 项目
permalink: /projects/
nav_order: 4
nav: true
---
  <section id="software">
    <div class="section-top"><h2>Open source <small lang="zh-CN">开源项目</small></h2><a href="https://github.com/{{ site.github_username }}?tab=repositories">GitHub <span lang="zh-CN">全部仓库</span> ↗</a></div>
    <div class="repo-grid">
      {% for repo in site.data.repositories.github_repos %}
        {% assign url = 'https://github.com/' | append: site.github_username | append: '/' | append: repo.name %}
        <article class="repo" id="repo-{{ repo.name | slugify }}">
          <a class="art-link" href="{{ url }}" aria-label="{{ repo.title }} on GitHub">{% include repo-art.liquid repo=repo %}</a>
          <div class="repo-info">
            <h3><a href="{{ url }}" title="GitHub">{{ repo.title }} <span aria-hidden="true">↗</span></a> <span>{{ repo.kind_en }} · <span lang="zh-CN">{{ repo.kind }}</span></span></h3>
            <p lang="en">{{ repo.en }}</p>
            <p lang="zh-CN">{{ repo.description }}</p>
            <div class="tags">{{ repo.tags | join: '　/　' }}{% if repo.license %}　/　<a href="{{ url }}/blob/main/LICENSE">{{ repo.license }}</a>{% endif %}</div>
            <div class="actions">
              {% if repo.readme %}<a href="{{ repo.readme }}">Guide <span lang="zh-CN">使用说明</span> ↗</a>{% endif %}
              {% if repo.demo %}<a href="{{ repo.demo }}">Live site <span lang="zh-CN">线上站点</span> ↗</a>{% endif %}
              {% if repo.details %}<a href="{{ '/repositories/' | relative_url }}#{{ repo.name | slugify }}">Features <span lang="zh-CN">功能</span> →</a>{% endif %}
            </div>
          </div>
        </article>
      {% endfor %}
    </div>
    {% include lab/entry.liquid %}
  </section>
  <section id="programs">
    <h2>Research programs <small lang="zh-CN">参与课题</small></h2>
    <ul class="programs">
      {% for item in site.data.projects.programs %}
        <li><div><strong>{{ item.en }}</strong><p lang="zh-CN">{{ item.title }}</p></div><span>× {{ item.count }}</span></li>
      {% endfor %}
    </ul>
  </section>
  <section id="planning">
    <h2>Selected planning projects <small lang="zh-CN">规划实践选录</small></h2>
    <ol class="planning">
      {% for item in site.data.projects.planning %}
        <li id="project-{{ forloop.index }}"><span class="year">{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>
          <div><strong>{% if item.url %}<a href="{{ item.url }}">{{ item.en }}</a>{% else %}{{ item.en }}{% endif %}</strong><p lang="zh-CN">{% if item.url %}<a href="{{ item.url }}">{{ item.title }}</a>{% else %}{{ item.title }}{% endif %}</p>
            {% if item.year or item.role %}<p>{{ item.year }} {{ item.role }}</p>{% endif %}
          </div>
        </li>
      {% endfor %}
    </ol>
  </section>
  {% if site.data.projects.independent.size > 0 %}
  <section><h2>Independent research <small lang="zh-CN">独立研究</small></h2>{% include timeline-academic.liquid items=site.data.projects.independent %}</section>
  {% endif %}
