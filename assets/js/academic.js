(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const menu = $("#menu"), links = $("#links"), finder = $("#finder");
  const setMenu = open => {
    menu.setAttribute("aria-expanded", String(open));
    links.classList.toggle("expanded", open);
  };
  menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
  links.onclick = () => setMenu(false);
  const input = $("input", finder);
  const results = all(".results a", finder);
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, "");
  const matches = (e, q) => normalize(e.textContent).includes(normalize(q.trim()));
  input.oninput = () => {
    results.forEach(a => a.hidden = !matches(a, input.value));
    $("p", finder).hidden = results.some(a => !a.hidden);
  };
  input.onkeydown = e => {
    if (e.key !== "Enter") return;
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
    if (e.key === "Escape") setMenu(false);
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
        item.hidden = group !== "all" && group !== item.dataset.category;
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
      const section = document.getElementById(id)?.matches("[data-group]");
      filter.value = record || section ? "" : id;
      filter.oninput();
      if (record) record.scrollIntoView();
      else if (section) document.getElementById(id).scrollIntoView();
    };
    window.addEventListener("hashchange", locate);
    // Make the target visible before the browser follows the anchor,
    // even if the current fragment is already the selected section.
    all(".jump a").forEach(link=>link.addEventListener("click",event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      filter.value="";
      filter.oninput();
    }));
    locate();
  }
  const viewer = $("#viewer");
  if (viewer) all("[data-zoom]").forEach(a => a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const frame = $(".figure-window",a).cloneNode(true);
    const img = $("img",frame);
    img.loading = "eager";
    const ratio = Number(frame.dataset.ratio) || (img.width / img.height || 1);
    frame.style.width = "min(86vw,"+(ratio*72)+"vh)";
    $(".zoomed-figure",viewer).replaceChildren(frame);
    $(".full-image", viewer).href = a.href;
    viewer.showModal();
  });
  // Contact the publisher only when a reader opens the paper. The PDF
  // and journal links also work without JS or an inline PDF viewer.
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
        frame.title = "Mizhi Ancient City · English full text / 米脂古城论文英文全文";
        frame.referrerPolicy = "no-referrer";
        frame.src = $("#journal-pdf").href + "#view=FitH";
        reader.append(frame);
      }
    };
  }
  const printButton = $("[data-print]");
  if (printButton) printButton.onclick = () => window.print();
})();
