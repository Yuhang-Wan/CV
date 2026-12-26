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
  {% bibliography --template plate --group_by none %}
</div>
{% include figure-viewer.liquid %}
