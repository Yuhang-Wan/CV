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
    {% assign loess = site.data.selected_work | where: "art", "loess" | first %}
    {% assign map_url = loess.original | prepend: '/assets/img/publication_preview/' | relative_url %}
    <figure class="project-study" id="loess-plateau">
      <a href="{{ map_url }}" data-zoom title="Enlarge / 放大查看">{% include figure-window.liquid file=loess.original preview=loess.image alt="Intercity links and the 92-county study area on the Loess Plateau · 黄土高原城际联系与 92 县研究区" lazy=true %}</a>
      <figcaption>
        <h3>Urban network “collapse” and regional cooperation on the Loess Plateau <span lang="zh-CN">{{ loess.zh | replace: '城镇网络', '城镇网络<wbr>' }}</span></h3>
        <p lang="en">Growth concentrates in cities along the edges of the central Loess Plateau while towns in the interior lose people and resources. We study this imbalance by mapping the flows between towns. We then simulate how towns can serve as relay hubs to strengthen connections across administrative boundaries.</p>
        <p lang="zh-CN">位于黄土高原中部的沟壑区因外缘都市极化与内域腹地空心化，引发该区域城镇网络发展势能的结构性“塌陷”，而平原地区的网络模式难以破解其高能级中心缺失、低水平竞合等地域难题。基于“流网络—空间网”多维互嵌，提出以“中继节点”驱动城镇网络协同的思路，运用多源数据揭示沟壑区城镇网络“塌陷”的动力机制及协同作用的内生机理，通过多情景模拟集成“帕累托最优”的发展构型，据此构建协同增强的城镇网络模式以及相适配的跨域城镇体系。为黄土高原沟壑区提出新的发展可能路径，为欠发达地区的空间治理与协同规划提供技术支撑与范式参考。</p>
        <a href="{{ map_url }}" target="_blank" rel="noopener">Full map <span lang="zh-CN">查看原图</span> ↗</a>
      </figcaption>
    </figure>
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
  {% include figure-viewer.liquid %}
