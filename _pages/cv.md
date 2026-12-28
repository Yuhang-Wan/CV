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
    <h2><span lang="en">{{ cv.profile.name_en }}</span> <small lang="zh-CN">{{ cv.profile.name }}</small></h2>
    <p class="cv-en" lang="en">{{ cv.profile.position_en }} · <a href="{{ cv.profile.department_url }}">{{ cv.profile.department_en }}</a><br><a href="{{ cv.profile.school_url }}">{{ cv.profile.school_en }}</a><br>Advisor · <a href="{{ cv.profile.advisor_url }}">Prof. {{ cv.profile.advisor_en }}</a>　/　Born {{ cv.profile.born }}</p>
    <p lang="zh-CN">{{ cv.profile.born }} 年生　·　{{ cv.profile.position }}</p>
    <p lang="zh-CN"><a href="{{ cv.profile.school_url }}">{{ cv.profile.school }}</a>　<a href="{{ cv.profile.department_url }}">{{ cv.profile.department }}</a>　<span>导师　<a href="{{ cv.profile.advisor_url }}">{{ cv.profile.advisor }}教授</a></span></p>
    <div class="cv-contacts"><a href="mailto:{{ site.email }}">{{ site.email }}</a><a href="https://orcid.org/{{ site.orcid_id }}">ORCID {{ site.orcid_id }}</a></div>
  </div>
  <div class="cv-print" role="group" aria-labelledby="cv-print-label">
    <span id="cv-print-label">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM16 11.5h2"/>
      </svg>
      Print / PDF <span lang="zh-CN">打印或保存为 PDF</span>
    </span>
    <button type="button" class="button" lang="zh-CN" data-print="zh-CN" aria-label="打印中文简历或保存为 PDF">中文版</button>
    <button type="button" class="button" lang="en" data-print="en" aria-label="Print English CV or save as PDF">English</button>
  </div>
</div>
<section><h2><span lang="en">Education</span> <small lang="zh-CN">教育经历</small></h2>{% include timeline-academic.liquid items=cv.education %}</section>
<section><h2><span lang="en">Experience</span> <small lang="zh-CN">科研与工作经历</small></h2>{% include timeline-academic.liquid items=cv.experience %}</section>
<section><h2><span lang="en">Research interests</span> <small lang="zh-CN">研究兴趣</small></h2>
  {% for field in cv.interests %}<p class="cv-en" lang="en"><strong>{{ field.en }}</strong> · {{ field.topics_en | join: ', ' }}</p><p lang="zh-CN"><strong>{{ field.title }}</strong>　{{ field.topics | join: '、' }}</p>{% endfor %}
</section>
<section class="cv-projects"><h2><span lang="en">Projects</span> <small lang="zh-CN">科研与规划实践</small></h2>
  <p class="cv-en" lang="en"><strong>Research programs</strong> · {% for item in site.data.projects.programs %}{{ item.en }} ({{ item.count }}){% unless forloop.last %} · {% endunless %}{% endfor %}.</p>
  <p class="cv-en screen-only" lang="en">Selected planning projects cover development zones in Shaanxi, Mount Hua, heritage conservation in Shanxi, Qinghai and the Dongdajie Historic and Cultural District in Mizhi County, and urban renewal in Liuba County. <a href="{{ '/projects/' | relative_url }}#planning">View projects →</a></p>
  <p class="print-only" lang="en"><strong>Planning projects</strong> · {{ site.data.projects.planning | map: 'en' | join: ' · ' }}.</p>
  <p lang="zh-CN">{% for item in site.data.projects.programs %}<span>{{ item.title }} {{ item.count }} 项{% if forloop.last %}。{% else %}，{% endif %}</span>{% endfor %}</p>
  <p lang="zh-CN">参与{% for item in site.data.projects.planning %}{{ item.title }}{% unless forloop.last %}、{% endunless %}{% endfor %}等规划项目。</p>
</section>
<section class="cv-publications">
  <div class="print-only cv-owner"><span lang="en">{{ cv.profile.name_en }}</span><span lang="zh-CN">{{ cv.profile.name }}</span></div>
  <h2><span lang="en">Publications and manuscripts</span> <small lang="zh-CN">学术成果</small></h2>
  {% bibliography --template compact-record --group_by none %}
  <p class="annotation">† <span lang="en">Corresponding author</span><span class="screen-only"> · </span><span lang="zh-CN">通讯作者</span></p>
</section>
<section><h2><span lang="en">Awards</span> <small lang="zh-CN">奖项</small></h2>{% include timeline-academic.liquid items=cv.awards compact=true %}</section>
<section><h2><span lang="en">Talks</span> <small lang="zh-CN">学术报告</small></h2>{% include timeline-academic.liquid items=cv.talks compact=true %}</section>
