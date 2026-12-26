---
layout: academic
title: Visualizations
zh: 研究图集
permalink: /visualizations/
nav_order: 5
nav: true
nav_zh: 图集
---
<nav class="figure-links" aria-label="Features / 专题">
  <a class="sky-chart-link" href="{{ '/flows/' | relative_url }}">Intercity flows <span lang="zh-CN">城际流动</span> ↗</a>
  <a class="terra-chart-link" href="{{ '/mizhi/' | relative_url }}">Mizhi Old Town <span lang="zh-CN">米脂古城</span> ↗</a>
</nav>
<div class="plates">
  <figure class="mizhi-study">
    {% bibliography --template plate --group_by none --query @*[gallery=mizhi] %}
    <figcaption>
      <div class="study-sources kicker">
        <a href="{{ '/publications/' | relative_url }}#tian2024gucheng">2024 / Urban Planning Forum <span lang="zh-CN">城市规划学刊&nbsp;↗</span></a>
        <a href="{{ '/publications/' | relative_url }}#wan2025thesis">2025 / Master’s thesis <span lang="zh-CN">硕士学位论文&nbsp;↗</span></a>
      </div>
      <a class="caption" href="{{ '/mizhi/' | relative_url }}">Self-renewal in Mizhi Old Town from a social–spatial perspective ↗<span lang="zh-CN">“社会—空间”视角下的米脂古城“自更新”</span></a>
    </figcaption>
  </figure>
  {% bibliography --template plate --group_by none --query @*[gallery!=mizhi] %}
</div>
{% include figure-viewer.liquid %}
