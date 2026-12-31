---
layout: academic
title: Home
zh: 主页
permalink: /
nav_order: 1
nav: true
hero: home
---
{% assign p = site.data.cv.profile %}
<div class="hero">
  {% include flow.liquid %}
  <div class="wrap hero-inner">
    <div class="bio">
      <div class="identity">
        <a class="portrait-link" href="{{ '/assets/img/prof_pic.jpg' | relative_url }}" aria-label="View portrait of Yuhang Wan / 查看万雨杭的照片">
          <img class="portrait" src="{{ '/assets/img/prof_pic.jpg' | relative_url }}" alt="{{ p.name_en }} · {{ p.name }}" width="1279" height="1706">
        </a>
        <h1><span lang="en">{{ p.name_en }}</span><span lang="zh-CN">{{ p.name }}</span></h1>
      </div>
      <div class="intro-en" lang="en">
        <p>Yuhang Wan (b. 1999) is a Ph.D. candidate in the Department of Urban and Rural Planning, <a href="https://arch.xauat.edu.cn/">School of Architecture, Xi'an University of Architecture and Technology</a>. His research focuses on {{ site.data.cv.profile.focus_en }}. His advisor is Prof. <a href="https://xajzkj.teacher.360eol.com/teacherBasic/preview?teacherId=21192">Darui Tian</a>.</p>
      </div>
      <div class="bio-zh" lang="zh-CN">
        <p>万雨杭（1999— ），<a href="https://arch.xauat.edu.cn/">西安建筑科技大学建筑学院</a> 城乡规划系博士研究生，研究方向为{{ site.data.cv.profile.focus }}。导师是 <a href="https://xajzkj.teacher.360eol.com/teacherBasic/preview?teacherId=21192">田达睿</a> 教授。</p>
      </div>
      <div class="hero-actions">
        <button type="button" class="more-bio" aria-expanded="false" aria-controls="full-bio" hidden>
          <i aria-hidden="true"></i>
          <span class="open-bio">Full biography <span lang="zh-CN">完整简介</span></span>
          <span class="close-bio">Show less <span lang="zh-CN">收起简介</span></span>
        </button>
      </div>
    </div>
  </div>
</div>
<div id="full-bio" class="biography" role="region" aria-label="Full biography / 完整简介">
  <div class="bio-clip">
    <div class="wrap bio-extra">
      <div class="bio-pair">
        <div lang="en"><p>He studies human mobility, urban–rural dual residence and how different social groups use space. He pays particular attention to low- and middle-income groups, inequality and spatial segregation. His work on spatial intelligence covers small-world networks, spatial modeling and simulation, and robot urbanization.</p></div>
        <div lang="zh-CN"><p>在人类数据方面，关注人类流动、城乡双栖与社群特定的“行为—空间”规律，尤其关注中低收入人群、不平等与空间隔离。在空间智能方面，研究小世界模型、空间建模与模拟和机器人城市化。</p></div>
      </div>
      <div class="bio-pair">
        <div lang="en"><p>He was named a University-Level Outstanding Graduate of Xi'an University of Architecture and Technology, and his master's thesis was selected as a University-Level Outstanding Master's Thesis. He also received the Doctoral Academic Scholarship.</p></div>
        <div lang="zh-CN"><p>曾获西安建筑科技大学校级优秀毕业生、优秀硕士学位论文。另获博士研究生学业奖学金。</p></div>
      </div>
      <div class="bio-pair">
        <div lang="en"><p>He has four published or accepted papers. He is first author of a paper accepted by <a href="{{ '/publications/' | relative_url }}#wan2026shuangqi"><em>City Planning Review</em></a> and corresponding author of a paper published in <a href="{{ '/publications/' | relative_url }}#tian2024gucheng"><em>Urban Planning Forum</em></a>. His three published papers were selected by CNKI Academic Essentials (January–June 2026) for their high PCSI scores, citation counts and downloads. He has presented at the Bowang Youth Forum of Northwest University (2024), the Doctoral Student Forum of the School of Architecture, Tsinghua University (2026), and the International Conference on Urban Science and Intelligence (ICUSI 2026).</p></div>
        <div lang="zh-CN"><p>已发表与录用的论文共 4 篇，其中以第一作者或通讯作者署名的有 2 篇。第一作者论文获<a href="{{ '/publications/' | relative_url }}#wan2026shuangqi">《城市规划》</a>录用（未见刊），通讯作者论文发表于<a href="{{ '/publications/' | relative_url }}#tian2024gucheng">《城市规划学刊》</a>。已发表的 3 篇论文入选知网学术精要（2026 年 1—6 月）高 PCSI 论文、高被引论文、高下载论文。曾在西北大学博望青年论坛（2024）、清华大学建筑学院博士生论坛（2026）、城市科学与智能国际会议（ICUSI 2026）作报告。</p></div>
      </div>
      <div class="bio-pair">
        <div lang="en"><p>He has participated in two General Programs of the National Natural Science Foundation of China, one Youth Innovation Team research program of the Shaanxi Provincial Department of Education, and five provincial-, ministerial-, and university-level research projects. He has also contributed to more than ten planning projects, including the High-Quality Development Plan for Shaanxi Development Zones, the Master Plan Revision of the Mount Hua Scenic Area, the Shanxi Provincial Plan for the Conservation and Transmission of Urban–Rural Historical and Cultural Heritage, the conservation plans for historic cities, towns, villages, and districts of Qinghai Province, the National Historic and Cultural City application for Mizhi, the conservation plan for the Dongdajie Historic and Cultural District in Mizhi County, and the urban renewal plan for Liuba County, both in Shaanxi Province.</p></div>
        <div lang="zh-CN"><p>参与国家自然科学基金面上项目 2 项、陕西省教育厅青年创新团队建设科研计划项目 1 项、省部厅校级课题 5 项；并参与{% for plan in site.data.projects.planning %}{{ plan.title }}{% unless forloop.last %}、{% endunless %}{% endfor %}等十余类规划项目。</p></div>
      </div>
      <button class="bio-return" type="button" aria-controls="full-bio" hidden>Collapse biography <span lang="zh-CN">收起简介</span> ↑</button>
    </div>
  </div>
</div>
<div class="wrap home-body">
  {% include selected-work.liquid %}
  <div class="home-columns">
    <section class="recent">
      <div class="section-top"><h2><a href="{{ '/news/' | relative_url }}" aria-label="All news / 全部动态">News <small lang="zh-CN">近期动态</small> <span aria-hidden="true">↗</span></a></h2></div>
      {% include news-academic.liquid limit=site.announcements.limit %}
    </section>
    <section class="selected-papers">
      <div class="section-top"><h2><a href="{{ '/publications/' | relative_url }}" aria-label="All publications / 全部成果">Selected publications <small lang="zh-CN">代表成果</small> <span aria-hidden="true">↗</span></a></h2></div>
      {% bibliography --template record --group_by none --query @*[selected=true]* %}
    </section>
  </div>
  <section class="contact">
    <h2>Contact <small lang="zh-CN">联系</small></h2>
    <p class="contact-mail">
      <a href="mailto:{{ site.email }}">{{ site.email }}</a><br>
      <a href="https://github.com/{{ site.github_username }}" rel="me">GitHub · {{ site.github_username }}</a>
    </p>
    <div class="address">
    {% capture university_en %}<a href="{{ p.school_url }}">{{ p.school_en }}</a>{% endcapture %}
    <p lang="en">{{ p.address_en | replace: p.school_en, university_en }}</p>
    {% capture university %}<a href="{{ p.school_url }}">{{ p.school }}</a>{% endcapture %}
    <p lang="zh-CN">{{ p.address | replace: p.school, university }}　{{ p.postcode }}</p>
    </div>
  </section>
</div>
