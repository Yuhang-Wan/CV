---
layout: academic
title: Research
zh: 研究方向
permalink: /research/
nav_order: 2
nav: true
nav_zh: 研究
---
{% include explorations.liquid %}
{% for field in site.data.cv.interests %}
<section class="field">
  <h2>{{ field.en }} <small lang="zh-CN">{{ field.title }}</small></h2>
  <p class="field-summary" lang="en">{{ field.summary_en }}</p>
  <p lang="zh-CN">{{ field.summary }}</p>
  <ul class="topics">
    {% for topic in field.topics %}<li><strong>{{ field.topics_en[forloop.index0] }}</strong><span lang="zh-CN">{{ topic }}</span></li>{% endfor %}
  </ul>
</section>
{% endfor %}
