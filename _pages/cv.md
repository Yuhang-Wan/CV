---
layout: academic
title: CV
zh: 个人简历
permalink: /cv/
nav_order: 7
nav: true
nav_zh: 简历
---
{% assign cv = site.data.cv %}
<div class="cv-heading">
  <div>
    <h2>{{ cv.profile.name_en }} <small lang="zh-CN">{{ cv.profile.name }}</small></h2>
    <p class="cv-en" lang="en">{{ cv.profile.position_en }} · <a href="{{ cv.profile.department_url }}">{{ cv.profile.department_en }}</a><br><a href="{{ cv.profile.school_url }}">{{ cv.profile.school_en }}</a><br>Advisor · <a href="{{ cv.profile.advisor_url }}">Prof. {{ cv.profile.advisor_en }}</a>　/　Born {{ cv.profile.born }}</p>
    <p lang="zh-CN">{{ cv.profile.born }} 年生　·　{{ cv.profile.position }}</p>
    <p lang="zh-CN"><a href="{{ cv.profile.school_url }}">{{ cv.profile.school }}</a>　<a href="{{ cv.profile.department_url }}">{{ cv.profile.department }}</a>　<span>导师　<a href="{{ cv.profile.advisor_url }}">{{ cv.profile.advisor }}教授</a></span></p>
    <a href="mailto:{{ site.email }}">{{ site.email }}</a>　<a href="https://orcid.org/{{ site.orcid_id }}">ORCID {{ site.orcid_id }}</a>
  </div>
  <button class="button" data-print>Print / PDF · 打印</button>
</div>
<section><h2>Education <small lang="zh-CN">教育经历</small></h2>{% include timeline-academic.liquid items=cv.education %}</section>
<section><h2>Experience <small lang="zh-CN">科研与工作经历</small></h2>{% include timeline-academic.liquid items=cv.experience %}</section>
<section><h2>Research interests <small lang="zh-CN">研究兴趣</small></h2>
  {% for field in cv.interests %}<p class="cv-en" lang="en"><strong>{{ field.en }}</strong> · {{ field.topics_en | join: ', ' }}</p><p lang="zh-CN"><strong>{{ field.title }}</strong>　{{ field.topics | join: '、' }}</p>{% endfor %}
</section>
<section class="cv-projects"><h2>Projects <small lang="zh-CN">科研与规划实践</small></h2>
  <p class="cv-en" lang="en">Research programs · {% for item in site.data.projects.programs %}{{ item.en }} ({{ item.count }}){% unless forloop.last %} · {% endunless %}{% endfor %}.</p>
  <p class="cv-en" lang="en">Selected planning projects cover development zones in Shaanxi, Mount Hua, heritage conservation in Shanxi, Qinghai and Mizhi, and urban renewal in Liuba. <a href="{{ '/projects/' | relative_url }}#planning">View projects →</a></p>
  <p lang="zh-CN">{% for item in site.data.projects.programs %}{{ item.title }} {{ item.count }} 项{% unless forloop.last %}，{% endunless %}{% endfor %}。</p>
  <p lang="zh-CN">参与{% for item in site.data.projects.planning %}{{ item.title }}{% unless forloop.last %}、{% endunless %}{% endfor %}等规划项目。</p>
</section>
<section><h2>Publications and manuscripts <small lang="zh-CN">学术成果</small></h2>
  {% bibliography --template compact-record --group_by none %}
  <p class="annotation">† <span class="cv-en" lang="en">Corresponding author · </span><span lang="zh-CN">通讯作者</span></p>
</section>
<section><h2>Awards <small lang="zh-CN">获奖荣誉</small></h2>{% include timeline-academic.liquid items=cv.awards compact=true %}</section>
<section><h2>Talks <small lang="zh-CN">学术报告</small></h2>{% include timeline-academic.liquid items=cv.talks compact=true %}</section>
<section><h2>Skills <small lang="zh-CN">技能与语言</small></h2>
  <p class="cv-en" lang="en">{{ cv.skills.languages_en | join: ' · ' }}</p><p>{{ cv.skills.software | join: ' · ' }}</p><p lang="zh-CN">{{ cv.skills.languages | join: '、' }}</p>
</section>
