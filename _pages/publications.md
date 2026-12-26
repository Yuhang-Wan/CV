---
layout: academic
title: Publications
zh: 学术成果
permalink: /publications/
nav_order: 3
nav: true
nav_zh: 成果
---
<div class="filter"><input type="search" data-filter aria-label="Filter publications / 筛选学术成果" placeholder="Filter papers / 筛选论文"><span role="status" data-count></span></div>
<section data-group id="journals">
  <h2>Journal articles <small lang="zh-CN">期刊论文</small></h2>
  {% bibliography --template record --group_by none --query @article %}
</section>
<section data-group id="theses">
  <h2>Theses <small lang="zh-CN">学位论文</small></h2>
  {% bibliography --template record --group_by none --query @mastersthesis %}
</section>
<section data-group id="manuscripts">
  <h2>Under review <small lang="zh-CN">在投论文</small></h2>
  {% bibliography --template record --group_by none --query @unpublished %}
</section>
