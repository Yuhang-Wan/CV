(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const menu = $("#menu"), links = $("#links"), finder = $("#finder");
  const setMenu = open => {
    menu.setAttribute("aria-expanded", String(open));
    links.classList.toggle("expanded", open);
  };
  const menuOpen = () => menu.getAttribute("aria-expanded") === "true";
  menu.onclick = () => setMenu(!menuOpen());
  links.onclick = () => setMenu(false);
  const dismissMenu = e => {
    if (menuOpen() && !menu.contains(e.target) && !links.contains(e.target)) setMenu(false);
  };
  document.addEventListener("click", dismissMenu);
  document.addEventListener("focusin", dismissMenu);
  matchMedia("(max-width:1060px)").addEventListener("change", () => setMenu(false));
  const input = $("input", finder);
  const results = all(".results a", finder);
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, "");
  const matches = (e, q) => normalize(e.textContent + " " + (e.dataset.keywords || "")).includes(normalize(q.trim()));
  input.oninput = () => {
    results.forEach(a => a.hidden = !matches(a, input.value));
    $("p", finder).hidden = results.some(a => !a.hidden);
    $(".results", finder).scrollTop = 0;
  };
  input.onkeydown = e => {
    // Let the input method confirm its candidate before Enter follows a result.
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    const first = results.find(a => !a.hidden);
    if (first) first.click();
  };
  const openFinder = () => {
    setMenu(false);
    input.value = "";
    input.oninput();
    finder.showModal();
    input.focus();
  };
  $("#search").onclick = openFinder;
  finder.addEventListener("click", e => {
    if (e.target.closest("a")) finder.close();
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (!$("dialog[open]")) openFinder();
    }
    if (e.key === "Escape" && menuOpen()) {
      setMenu(false);
      menu.focus({preventScroll:true});
    }
  });
  all("dialog").forEach(box => box.addEventListener("click", e => {
    if (e.target === box) box.close();
  }));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const bioButton = $(".more-bio"), fullBio = $("#full-bio");
  if (bioButton && fullBio) {
    // The unenhanced page contains the whole profile, including both languages.
    const back = $(".bio-return", fullBio), below = [$(".home-body"),$(".footer")];
    fullBio.hidden = fullBio.inert = true;
    bioButton.hidden = back.hidden = false;
    let slide = [];
    const isOpen = () => bioButton.getAttribute("aria-expanded") === "true";
    function settle() {
      for (const a of slide) a.cancel();
      slide = [];
      fullBio.hidden = !isOpen();
    }
    function showBiography(open, fromEnd = false) {
      const rect = bioButton.getBoundingClientRect();
      const header = $(".mast").offsetHeight;
      const animate = !reduce.matches && typeof fullBio.animate === "function";
      bioButton.setAttribute("aria-expanded",String(open));
      if (fromEnd) bioButton.focus({preventScroll:true});
      fullBio.inert = !open;
      if (fromEnd && rect.top < header) {
        // Return directly to the toggle, without scrolling through a long article.
        const top = Math.max(0, scrollY + rect.top - header - 24);
        const restore = () => {
          settle();
          window.scrollTo({top,behavior:"instant"});
        };
        if (animate && document.startViewTransition) document.startViewTransition(restore);
        else restore();
        return;
      }
      if (!animate) { settle(); return; }
      if (slide.length) {
        for (const a of slide) a.reverse();
        return;
      }
      // Measure once. The panel stays at its natural height while the opening
      // edge and the following content move together on the compositor.
      fullBio.hidden = false;
      const {top,height} = fullBio.getBoundingClientRect();
      const room = innerHeight - top;
      if (open && room < 170) {
        // On short screens, one native scroll reveals the text.
        window.scrollTo({top:Math.max(0,scrollY+rect.top-header-24),behavior:"smooth"});
        return;
      }
      if (room <= 0) { settle(); return; }
      const distance = Math.min(height, room+64);
      const timing = {duration:330,easing:open?"cubic-bezier(.24,.62,.26,1)":"cubic-bezier(.74,0,.76,.38)",fill:"both",
                      direction:open?"normal":"reverse"};
      const edge = y => ({clipPath:"inset(0 0 "+(height-y)+"px 0)"});
      const shift = y => ({transform:"translate3d(0,"+(y-height)+"px,0)"});
      slide = [
        fullBio.animate([edge(0),edge(distance)],timing),
        ...below.map(el=>el.animate([shift(0),shift(distance)],timing))
      ];
      const first = slide[0];
      first.onfinish = () => { if (slide[0] === first) settle(); };
    }
    bioButton.onclick = () => showBiography(!isOpen());
    back.onclick = () => showBiography(false,true);
    window.addEventListener("resize",settle);
    reduce.addEventListener("change",settle);
  }
  const workFilter = $(".work-filter");
  if (workFilter) {
    const choices = all("button[data-work]", workFilter);
    const grid = $(".work-grid");
    const items = all("[data-category]", grid);
    let gridMotion;
    choices.forEach(button => button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      const animate = !reduce.matches && typeof Element.prototype.animate === "function";
      const previousHeight = grid.offsetHeight;
      gridMotion?.cancel();
      const positions = new Map();
      if (animate) for (const item of items) {
        if (!item.hidden) positions.set(item, item.getBoundingClientRect());
      }
      choices.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
      const group = button.dataset.work;
      items.forEach(item => {
        if (animate) item.getAnimations().forEach(a => a.cancel());
        item.hidden = group === "highlights" ? item.hasAttribute("data-filter-only") : group !== item.dataset.category;
      });
      if (!animate) return;
      const visible = items.filter(item => !item.hidden);
      const destinations = visible.map(item => item.getBoundingClientRect());
      const nextHeight = grid.offsetHeight;
      if (previousHeight !== nextHeight) {
        gridMotion = grid.animate([
          {height:previousHeight+"px",overflow:"clip"},
          {height:nextHeight+"px",overflow:"clip"}
        ], {duration:410,easing:"cubic-bezier(.25,.7,.22,1)"});
      }
      visible.forEach((item, i) => {
        const old = positions.get(item), dest = destinations[i];
        const start = old ? {transform:"translate(" + (old.left-dest.left) + "px," + (old.top-dest.top) + "px)"}
                          : {transform:"translateY(12px)",opacity:0};
        item.animate([start,{transform:"none",opacity:1}], {
          duration:360,delay:old?0:i*36,easing:"cubic-bezier(.2,.7,.2,1)",fill:"backwards"
        });
      });
    }));
    workFilter.hidden = false;
  }
  const filter = $("[data-filter]");
  if (filter) {
    const records = all("main .paper");
    filter.oninput = () => {
      let n = 0;
      records.forEach(p => {
        const ok = matches(p, filter.value);
        p.closest("li").hidden = !ok;
        if (ok) n++;
      });
      all("[data-group]").forEach(group => group.hidden = !$("li:not([hidden])", group));
      $("[data-count]").textContent = n ? n + " / " + records.length : "No results / 无结果";
    };
    const locate = () => {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch (_) {}
      const record = records.find(p => p.id === id);
      const target = document.getElementById(id);
      // Only a non-anchor fragment is a text query. The skip link uses #main.
      filter.value = target ? "" : id;
      filter.oninput();
      if (record || target?.matches("[data-group]")) target.scrollIntoView();
    };
    window.addEventListener("hashchange", locate);
    // Make the target visible before the browser follows the anchor,
    // even if the current fragment is already the selected section.
    for (const link of [...all(".jump a"), ...results]) {
      if (!link.hash || link.pathname !== location.pathname) continue;
      // Share short titles between the publication filter and the site search.
      const target = document.getElementById(link.hash.slice(1));
      if (link.dataset.keywords && target?.matches(".paper")) target.dataset.keywords = link.dataset.keywords;
      link.addEventListener("click",event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        filter.value="";
        filter.oninput();
      });
    }
    locate();
  }
  const viewer = $("#viewer");
  const study = $(".study-figures");
  const figures = study ? all("[data-figure]", study) : [];
  const twoDigits = n => String(n).padStart(2,"0");
  let current = 0;
  let returnToGallery = false;
  const showFigure = a => {
    const frame = $(".figure-window",a).cloneNode(true);
    const img = $("img",frame);
    // Fetch the original only when a preview is opened.
    if (img.src !== a.href) img.src = a.href;
    img.loading = "eager";
    const ratio = Number(frame.dataset.ratio) || (img.width / img.height || 1);
    const stage = $(".zoomed-figure",viewer);
    stage.replaceChildren(frame);
    $(".full-image", viewer).href = a.href;
    if (study) {
      const figure = a.closest("figure");
      const steps = $(".figure-steps",viewer);
      steps.hidden = !study.contains(figure);
      $("span",steps).textContent = twoDigits(current+1)+" / "+twoDigits(figures.length);
      const label = $(".viewer-label",viewer);
      const titles = all("figcaption > span",figure);
      if (titles.length) label.replaceChildren(...titles.map(el=>el.cloneNode(true)));
      else label.textContent = img.alt;
      frame.style.setProperty("--ratio",ratio);
      let zoom = 1;
      const resize = (factor,event) => {
        const box = stage.getBoundingClientRect(), old = frame.getBoundingClientRect();
        const x = ((event?.clientX ?? box.left+box.width/2) - old.left) / old.width;
        const y = ((event?.clientY ?? box.top+box.height/2) - old.top) / old.height;
        zoom = factor===1 ? 1 : Math.min(8,Math.max(1,zoom*factor));
        frame.style.setProperty("--zoom",zoom);
        frame.classList.toggle("enlarged",zoom>1);
        $('[data-scale="1"]',viewer).textContent = zoom+"×";
        $('[data-scale="0.5"]',viewer).disabled = zoom===1;
        $('[data-scale="2"]',viewer).disabled = zoom===8;
        stage.scrollLeft = zoom===1 ? 0 : x*frame.offsetWidth-stage.clientWidth/2;
        stage.scrollTop = zoom===1 ? 0 : y*frame.offsetHeight-stage.clientHeight/2;
      };
      all("[data-scale]",viewer).forEach(btn=>btn.onclick=()=>resize(+btn.dataset.scale));
      frame.onclick = event => resize(zoom===1 ? 2 : 1,event);
      resize(1);
    } else {
      frame.style.width = "min(86vw,"+(ratio*72)+"vh)";
    }
    if (!viewer.open) viewer.showModal();
  };
  if (viewer) all("[data-zoom]").forEach(a => a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    returnToGallery = study?.contains(a);
    showFigure(a);
  });
  if (figures.length) {
    const strip = $(".figure-strip",study);
    const buttons = figures.map((fig,i) => {
      const frame = $(".figure-window",fig);
      frame.style.setProperty("--ratio",frame.dataset.ratio);
      const thumb = frame.cloneNode(true);
      $("img",thumb).alt = "";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.title = all("figcaption > span",fig).map(el=>el.textContent).join(" / ");
      btn.setAttribute("aria-label",btn.title);
      btn.onclick = () => select(i);
      btn.append(thumb);
      strip.append(btn);
      return btn;
    });
    const select = index => {
      current = (index + figures.length) % figures.length;
      figures.forEach((fig,i) => {
        fig.hidden = i !== current;
        buttons[i].setAttribute("aria-pressed",String(i===current));
        buttons[i].tabIndex = i===current ? 0 : -1;
      });
      $(".figure-steps b",study).textContent = twoDigits(current+1);
      if (viewer.open) showFigure($("[data-zoom]",figures[current]));
    };
    for (const root of [study,viewer]) {
      all("[data-step]",root).forEach(btn=>btn.onclick=()=>select(current+Number(btn.dataset.step)));
      root.addEventListener("keydown",e=>{
        if (e.altKey || e.ctrlKey || e.metaKey || $(".figure-steps",root).hidden) return;
        const index = {ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:figures.length-1}[e.key];
        if (index===undefined) return;
        e.preventDefault();
        const stayOnFigure = e.target.matches("[data-zoom]");
        select(index);
        if (strip.contains(e.target)) buttons[current].focus({preventScroll:true});
        if (stayOnFigure) $("[data-zoom]",figures[current]).focus({preventScroll:true});
      });
    }
    // Keep vertical scrolling and pinch gestures native on small screens.
    let start;
    study.addEventListener("touchstart",e=>{
      start = e.touches.length===1 && e.target.closest("[data-zoom]") ? e.touches[0] : null;
    },{passive:true});
    study.addEventListener("touchend",e=>{
      if (!start) return;
      const end = e.changedTouches[0], dx = end.clientX-start.clientX;
      if (Math.abs(dx)>45 && Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY)) select(current-Math.sign(dx));
      start = null;
    },{passive:true});
    const headings = all(".story h2");
    const paths = [];
    all(".story [data-related]").forEach((btn,n)=>{
      const index = figures.findIndex(fig=>fig.dataset.figure===btn.dataset.related);
      if (index<0) return;
      if (headings[n]) paths.push({heading:headings[n],index});
      btn.hidden = false;
      btn.onclick = () => {
        select(index);
        showFigure($("[data-zoom]",figures[current]));
      };
    });
    viewer.addEventListener("close",()=>{
      if (returnToGallery) $("[data-zoom]",figures[current]).focus({preventScroll:true});
      returnToGallery = false;
    });
    select(0);
    study.classList.add("ready");
    strip.hidden = $(".figure-steps",study).hidden = false;

    // Follow the text only while the gallery is pinned beside it. Track the
    // paragraph separately so a manual selection lasts until the next heading.
    let activePath = null, queued = false;
    const followStory = () => {
      queued = false;
      if (viewer.open || getComputedStyle(study).position!=="sticky") return;
      const line = Math.min(390,window.innerHeight/2);
      let path = null;
      for (const item of paths) {
        if (item.heading.getBoundingClientRect().top>line) break;
        path = item;
      }
      if (path===activePath) return;
      activePath = path;
      const index = path?.index ?? 0;
      if (current===index) return;
      const focus = document.activeElement;
      const keepFocus = figures[current].contains(focus);
      select(index);
      if (keepFocus) $(focus.matches("[data-zoom]") ? "[data-zoom]" : "figcaption a",figures[current]).focus({preventScroll:true});
    };
    const queueStory = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(followStory);
    };
    window.addEventListener("scroll",queueStory,{passive:true});
    window.addEventListener("resize",queueStory);
    window.addEventListener("pageshow",queueStory);
    new ResizeObserver(queueStory).observe($(".essay"));
    queueStory();
  }
  // Load the paper only on request. Both PDFs also work as direct links.
  const reader = $("#paper-reader");
  if (reader && navigator.pdfViewerEnabled !== false && !matchMedia("(pointer:coarse)").matches) {
    const toggle = $("[aria-controls='paper-reader']");
    toggle.hidden = false;
    toggle.onclick = () => {
      reader.hidden = !reader.hidden;
      toggle.setAttribute("aria-expanded", String(!reader.hidden));
      toggle.firstElementChild.hidden = !reader.hidden;
      toggle.lastElementChild.hidden = reader.hidden;
      if (!reader.hidden && !reader.firstChild) {
        const frame = document.createElement("iframe");
        frame.title = "Mizhi Ancient City · Chinese full text / 米脂古城论文中文全文";
        frame.referrerPolicy = "no-referrer";
        frame.src = $("#journal-pdf").href + "#view=FitH";
        reader.append(frame);
      }
    };
  }
  const resume = $("main.resume");
  if (resume) {
    const title = document.title, pageLang = document.documentElement.lang;
    for (const button of all("[data-print]", resume)) {
      button.onclick = () => {
        resume.dataset.printLang = button.dataset.print;
        window.print();
      };
    }
    window.addEventListener("beforeprint", () => {
      const lang = resume.dataset.printLang || "zh-CN";
      const name = $(`.cv-heading h2 [lang="${lang}"]`, resume).textContent;
      document.documentElement.lang = lang;
      document.title = lang === "en" ? name + " - CV" : name + " - 学术简历";
    });
    window.addEventListener("afterprint", () => {
      document.documentElement.lang = pageLang;
      document.title = title;
    });
  }
})();
