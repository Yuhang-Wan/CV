// The dashboard is mounted only when the two verified local data files are available.
function createMobilityReport({catalog,study,dataFor,node,$,motion,linksFor,openWindow,
                              showCity,showPair,getPeriod,getDirection,showFinding}){
  const periods=catalog.periods.slice().sort((a,b)=>a.from.localeCompare(b.from));
  const years=[...new Set(periods.map(p=>p.year))];
  const names={"节前":"Pre-CNY / 春节前","节后":"Post-CNY / 春节后","六月":"June / 六月","十月":"October / 十月"};
  const span=p=>p.year+" · "+names[p.season];
  const points=catalog.points.map(([code,name,x,y],id)=>({code,name,x,y,id,group:study.groups[code]}));
  const byCode=new Map(points.map(p=>[p.code,p]));
  const groups=[...new Set(points.map(p=>p.group).filter(Boolean))];
  const members=group=>points.filter(p=>p.group===group);
  const counts=new Intl.NumberFormat("en");
  const zh=(el,s)=>{const c=node("span","",s);c.lang="zh-CN";el.append(c);};
  const byWindow=(y,s)=>periods.find(p=>p.year===y&&p.season===s);
  const scrollTo=id=>$(id).scrollIntoView({behavior:motion.matches?"instant":"smooth",block:"start"});
  const press=(el,ok)=>el.setAttribute("aria-pressed",String(ok));
  const num=v=>v==null?"—":v.toFixed(4)+"‰";
  const getDay=i=>i.from.slice(5).replace("-",".")+" – "+i.to.slice(5).replace("-",".");
  const distance=(a,b)=>{
    const k=Math.PI/180;
    const x=Math.sin(k*a.y)*Math.sin(k*b.y)+Math.cos(k*a.y)*Math.cos(k*b.y)*Math.cos(k*(a.x-b.x));
    return 6371*Math.acos(Math.max(-1,Math.min(1,x)));
  };
  // Keep a single scale for both maps and one clock for all date controls.
  let mode="single",pinned=periods[0],timer=0,playing=false,sequence=[],sliding=0;
  const slider=$("time-slider");
  const cycle=$("timeline-cycle");
  const rate=$("timeline-rate");
  const instant=()=>getPeriod();
  function stop(){
    clearTimeout(timer);timer=0;playing=false;
    const play=$("timeline-play");
    play.textContent="▶";press(play,false);
    play.title="Play timeline / 播放时间轴";play.setAttribute("aria-label",play.title);
  }
  function move(offset,fromTimer=false){
    const index=sequence.indexOf(instant());
    openWindow(sequence[(index+offset+sequence.length)%sequence.length],fromTimer);
  }
  function nextTick(){
    clearTimeout(timer);
    if(!playing)return;
    timer=setTimeout(()=>{
      if(document.hidden||!instant()){stop();return;}
      move(1,true);
      if(sequence.at(-1)===instant())stop();else nextTick();
    },+rate.value);
  }
  $("timeline-play").onclick=()=>{
    if(playing){stop();return;}
    playing=true;
    const b=$("timeline-play");b.textContent="Ⅱ";press(b,true);
    b.title="Pause timeline / 暂停时间轴";b.setAttribute("aria-label",b.title);
    if(instant()===sequence.at(-1))move(1,true);
    nextTick();
  };
  for(const id of ["hero-next","timeline-next"])$(id).onclick=()=>move(1);
  for(const id of ["hero-back","timeline-prev"])$(id).onclick=()=>move(-1);
  slider.oninput=()=>{
    stop();cancelAnimationFrame(sliding);
    const item=sequence[+slider.value];
    sliding=requestAnimationFrame(()=>{if(instant())openWindow(item);});
  };
  rate.onchange=nextTick;
  let savedCycle=cycle.value;
  cycle.onchange=()=>{stop();savedCycle=cycle.value;renderAxis(instant());};
  const other=$("comparison-period");
  other.replaceChildren(...periods.map((p,i)=>new Option(span(p),i)));
  other.onchange=()=>{pinned=periods[+other.value];openWindow(instant());};
  $("swap-periods").onclick=()=>{
    const p=pinned;pinned=instant();openWindow(p);
  };
  function setMode(next){
    if(mode==="single"&&next==="compare"){
      pinned=byWindow(instant().year===years[0]?years.at(-1):years[0],instant().season);
    }
    mode=next;
    openWindow(next==="festival"?byWindow(instant().year,"节前"):instant());
  }
  for(const key of ["single","twin","festival"])$(key+"-mode").onclick=()=>setMode(key==="twin"?"compare":key);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  let axisKey="";
  function renderAxis(item){
    const same=mode==="festival"||cycle.value==="same";
    sequence=same?periods.filter(p=>p.season===item.season):periods;
    slider.max=sequence.length-1;slider.value=sequence.indexOf(item);
    slider.setAttribute("aria-valuetext",span(item));
    slider.style.setProperty("--progress",(100*slider.value/slider.max)+"%");
    const key=mode+(same?item.season:"all");
    if(key!==axisKey){
      axisKey=key;
      $("year-marks").replaceChildren(...years.map(y=>{
        const b=node("button","year-mark");
        b.append(node("span","century",y.slice(0,2)),y.slice(2));
        b.type="button";b.title=y;b.dataset.year=y;
        b.onclick=()=>openWindow(byWindow(y,instant().season));
        return b;
      }));
    }
    for(const b of $("year-marks").children)press(b,b.dataset.year===item.year);
  }
  function period(item){
    if(title.parentElement!==$("opening-title"))$("opening-title").append(title);
    document.title="China Intercity Mobility · 中国城际流动 | Yuhang Wan";
    $("map-layers").hidden=false;
    for(const id of ["overview","explorer","profile","walk","more-methods"])$(id).hidden=false;
    if(mode==="festival"&&item.season!=="节前")mode="compare";
    const spring=mode==="festival",two=mode!=="single";
    if(spring)pinned=byWindow(item.year,"节后");
    $("obs-season").disabled=cycle.disabled=other.disabled=spring;
    cycle.value=spring?"same":savedCycle;
    $("reference-controls").hidden=!two;
    $("cross-coverage").hidden=!two||(item.year<"2022")===(pinned.year<"2022");
    $("swap-periods").hidden=spring;
    other.value=periods.indexOf(pinned);
    press($("single-mode"),!two);press($("twin-mode"),mode==="compare");press($("festival-mode"),spring);
    $("sync-note").textContent=pinned===item?"Same window · 两图时段相同":"Linked views · Shared scale  /  同步视角 · 统一线宽";
    $("obs-label-live").textContent=(two?"A    ":"")+item.year+"   "+getDay(item);
    renderAxis(item);
    drawOverview(item);
    return two?pinned:null;
  }
  function suspend(){
    stop();cancelAnimationFrame(sliding);
    for(const id of ["explorer","reference-controls","profile","walk"])$(id).hidden=true;
    mode="single";lastProfile="";
    document.title=defaultTitle;
    $("atlas").before(title);
    $("cross-coverage").hidden=true;
    $("overview").hidden=true;
    $("map-layers").hidden=true;
    $("scene-step").hidden=true;
  }

  // Directional descriptors refer to all eligible observations, before top-N filters.
  function summarize(data,city,incoming){
    const sorted=(incoming?data.incoming:data.outgoing).map(e=>{
      const target=incoming?e.from:e.to;
      const group=study.groups[target.code],own=study.groups[city.code];
      return {city:target,weight:e.weight,km:distance(city,target),area:!own||!group?2:own===group?0:1};
    }).sort((a,b)=>b.weight-a.weight);
    const total=sorted.reduce((sum,x)=>sum+x.weight,0);
    const regions=[0,0,0],bands=[0,0,0,0];
    let mean=0,half=null,cumulative=0;
    for(const x of sorted.slice().sort((a,b)=>a.km-b.km)){
      cumulative+=x.weight;
      if(half===null&&cumulative>=total/2)half=x.km;
      mean+=x.weight*x.km/total;
      bands[x.km<200?0:x.km<400?1:x.km<800?2:3]+=x.weight/total;
      regions[x.area]+=x.weight/total;
    }
    return {total,mean,half,regions,bands,sorted};
  }
  const km=v=>v==null?"—":counts.format(Math.round(v))+" km";
  function subhead(text,cn){
    const h=node("h3","",text+" ");zh(h,cn);return h;
  }
  function renderDirection(container,summary,incoming){
    const box=node("div",incoming?"incoming":"outgoing");
    const title=node("div","profile-label");
    title.append(subhead(incoming?"Inbound":"Outbound",incoming?"流入":"流出"),
      node("span","",summary.sorted.length+" links / 条"));
    box.append(title);
    if(!summary.sorted.length)box.append(node("p","no-data","—  No qualifying links / 暂无达标联系"));
    for(const entry of summary.sorted.slice(0,3)){
      const b=node("button","profile-link");
      b.append(node("span","",entry.city.name),node("b","",num(entry.weight)));
      b.type="button";b.onclick=()=>showPair(entry.city.id);
      box.append(b);
    }
    container.append(box);
  }
  function barBlock(title,cn,labels,fractions){
    const part=node("div","distribution");
    part.append(subhead(title,cn));
    labels.forEach((label,i)=>{
      const line=node("div","distribution-row");
      const track=node("span","amount-track"),bar=node("i");
      const v=fractions?.[i];
      bar.style.width=((v||0)*100)+"%";track.append(bar);
      line.append(node("span","",label),track,node("b","",v==null?"—":(100*v).toFixed(1)+"%"));
      part.append(line);
    });
    return part;
  }
  $("profile-out").onclick=()=>$("outbound").click();
  $("profile-in").onclick=()=>$("inbound").click();
  let lastProfile="";
  function profile(city,p,q){
    const inbound=getDirection();
    press($("profile-out"),!inbound);press($("profile-in"),inbound);
    const key=[city.id,p.from,q?.from,inbound].join();
    if(key===lastProfile)return;
    lastProfile=key;
    const out=summarize(city,city,false),inc=summarize(city,city,true);
    const active=inbound?inc:out,group=study.groups[city.code];
    const root=$("profile-data"),list=node("div","top-partners");
    renderDirection(list,out,false);renderDirection(list,inc,true);
    const heading=node("div","profile-head");
    const summary=node("div","profile-metrics");
    const field=(title,cn,value)=>{
      const row=node("div"),label=node("dt","",title+" ");
      zh(label,cn);row.append(label,node("dd","",value));summary.append(row);
    };
    field("Mean distance","平均距离",km(active.total?active.mean:null));
    field("Half-distance","半数联系距离",km(active.half));
    field("2019 region size","同区单元数",group?String(members(group).length):"Unassigned / 无区属");
    const title=node("div","profile-headline",span(p)+"   ·   "+(inbound?"Inbound / 流入":"Outbound / 流出"));
    if(q)title.prepend("A   ");
    heading.append(title,summary);
    const bars=node("div","profile-bars");
    bars.append(barBlock("Reference distance","参考点间距",["< 200 km","200–<400","400–<800","≥ 800 km"],active.total?active.bands:null),
      barBlock("Regional mix","区属构成",["Within 区内","Across 跨区","Other 未定"],active.total?active.regions:null));
    const block=node("div","profile-digest");
    block.append(heading,bars);
    if(group){
      const d=node("details","group-members"),label=node("summary","","Members of the same region  /  同一联系区成员");
      d.append(label);
      const links=node("div");
      for(const m of members(group)){
        const b=node("button","",m.name);b.type="button";b.disabled=m.id===city.id;
        b.onclick=()=>{showCity(m.id);scrollTo("explorer");};
        links.append(b);
      }
      d.append(links);block.append(d);
    }
    root.replaceChildren(list,block);
    $("profile-city").textContent=city.name+"   "+city.code+"   ↑";
    const history=$("rank-history");
    $("rank-season").textContent=names[p.season]+"   ·   "+(inbound?"In / 流入":"Out / 流出");
    history.replaceChildren(...years.map(y=>{
      const item=byWindow(y,p.season);
      const links=linksFor(item,city.id);
      const top=(inbound?links.incoming:links.outgoing).sort((a,b)=>b.weight-a.weight)[0];
      const other=top&&(inbound?top.from:top.to);
      const b=node("button","rank-year");b.type="button";press(b,item===p);
      b.append(node("span","",y),node("strong","",other?.name||"—"),node("span","",num(top?.weight)));
      b.title=other?other.name:"Insufficient / 观测不足";
      b.onclick=()=>{openWindow(item);if(other)showPair(other.id);};
      return b;
    }));
  }
  // The two national panels share the exact same projection and local base map.
  const radians=Math.PI/180,lat0=35*radians;
  const project=(lon,lat)=>{
    const a=(lon-105)*radians,b=lat*radians;
    return [Math.cos(b)*Math.sin(a),Math.cos(b)*Math.cos(a)*Math.sin(lat0)-Math.sin(b)*Math.cos(lat0)];
  };
  const outlines=study.paths.map(([code,ring])=>({code,ring:ring.map(pt=>project(...pt))}));
  const coords=points.map(p=>project(p.x,p.y));
  const palette=["#63d5ff","#f0b779","#918bff","#6dd6aa","#ef8b93","#c6dc79","#729bff","#e6a2ff","#46b4c6"];
  const regionColor=p=>p.group?palette[groups.indexOf(p.group)%palette.length]:"#87909d";
  const topLists=new Map();
  function network(item){
    if(topLists.has(item))return topLists.get(item);
    const strongest=points.map(()=>[]),buf=dataFor(item);
    for(let i=0;i<buf.byteLength;i+=13){
      const a=points[buf.getUint16(i,true)],rows=strongest[a.id],weight=buf.getFloat64(i+4,true);
      if(rows.length===3&&weight<=rows[2].weight)continue;
      const b=points[buf.getUint16(i+2,true)];
      rows.push({a,b,weight});
      rows.sort((x,y)=>y.weight-x.weight);if(rows.length>3)rows.pop();
    }
    const edges=strongest.flat();topLists.set(item,edges);return edges;
  }
  const groupLinks=points.filter(p=>p.group).map(a=>({a,b:byCode.get(study.leaders[a.code]),weight:1}));
  const cityLabels=[110000,310000,440100,610100,510100,650100,540100,230100,420100,530100,620100,350100];
  const frames=new Set();
  let scenePaused=motion.matches,raf=0,elapsed=0,last=0;
  function animate(t){
    if(t-last>=32){
      if(last)elapsed+=Math.min(72,t-last);
      last=t;for(const f of frames)f.paint();
    }
    raf=requestAnimationFrame(animate);
  }
  function schedule(){
    cancelAnimationFrame(raf);last=0;
    if(!document.hidden&&!scenePaused&&frames.size)raf=requestAnimationFrame(animate);
    const ctl=$("scene-motion");ctl.textContent=scenePaused?"▶":"Ⅱ";
    ctl.title=scenePaused?"Play / 播放":"Pause / 暂停";ctl.setAttribute("aria-label",ctl.title);
  }
  document.addEventListener("visibilitychange",schedule);
  motion.addEventListener("change",e=>{if(e.matches){scenePaused=true;schedule();}});
  $("scene-motion").onclick=()=>{scenePaused=!scenePaused;schedule();};
  function createScene(canvas,interactive){
    const ctx=canvas.getContext("2d"),layer=document.createElement("canvas"),pen=layer.getContext("2d");
    let w=0,h=0,ratio=1,item,mode,hover=null,positions=[],lights=[],visible=false;
    const tip=$("overview-tip");
    const owner={paint};
    function paint(){
      if(!w||!item)return;
      ctx.clearRect(0,0,w,h);ctx.drawImage(layer,0,0,w,h);
      ctx.fillStyle="#eefcff";
      for(const {x,y,u,v,q,r,time,size} of lights){
        const t=(elapsed/3700+time)%1,z=1-t;
        ctx.beginPath();ctx.arc(z*z*x+2*z*t*u+t*t*q,z*z*y+2*z*t*v+t*t*r,size,0,Math.PI*2);ctx.fill();
      }
    }
    function render(){
      if(!item||!w||!h)return;
      const regional=mode==="regions",near=mode==="distance";
      const edges=regional?groupLinks:network(item);
      const narrow=w<550,top=interactive?55:40,bottom=narrow&&interactive?82:26;
      const R=Math.min((w-22)/.89,(h-top-bottom)/.86);
      const x0=w*.506,y0=top+(h-top-bottom)*.5-R*.082;
      const toScreen=([a,b])=>[x0+a*R,y0+b*R];
      positions=coords.map(toScreen);
      pen.clearRect(0,0,w,h);
      const path=ring=>{
        pen.beginPath();
        for(const [a,b] of ring)pen.lineTo(x0+a*R,y0+b*R);
      };
      for(const shape of outlines){
        path(shape.ring);
        if(shape.code){pen.fillStyle="#0d2136";pen.fill();}
        pen.lineWidth=shape.code ? .76 : 1.2;
        pen.strokeStyle=shape.code?"#35516a":"#6587a6";pen.stroke();
      }
      pen.strokeStyle="#6f9cd21c";pen.lineWidth=.8;
      for(let j=0;j<75;j+=10){
        path(Array.from({length:116},(_,i)=>project(45+i,j)));pen.stroke();
      }
      for(let i=35;i<=175;i+=10){
        path(Array.from({length:95},(_,j)=>project(i,j-15)));pen.stroke();
      }
      lights=[];
      const matching=p=>regional&&hover?.group?p.group===hover.group:p===hover;
      for(const {a,b,weight} of edges){
        const [x,y]=positions[a.id],[q,r]=positions[b.id];
        const dx=q-x,dy=r-y,d=Math.hypot(dx,dy);
        const u=(x+q)/2+.23*dy,v=(y+r)/2-.23*dx;
        const marked=matching(a)||(!regional&&matching(b));
        const muted=hover&&!marked||near&&distance(a,b)>=200;
        const strength=Math.min(1,Math.sqrt(weight)/1.1);
        pen.globalAlpha=muted ? .09 : marked ? .98 : regional ? .78 : .43+.38*strength;
        pen.lineWidth=marked?2:regional?1.35:.62+1.1*strength;
        pen.strokeStyle=regional?regionColor(a):marked||near?"#ffc37f":weight>.48?"#85eaff":"#358dfa";
        pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(u,v,q,r);pen.stroke();
        if(!muted&&d>8&&(marked||regional||a.id%3===0)){
          lights.push({x,y,u,v,q,r,time:((a.id*13+b.id*7)%71)/71,size:marked?1.9:1});
        }
      }
      pen.globalAlpha=1;
      for(const p of points){
        const [x,y]=positions[p.id],em=matching(p),rank=cityLabels.includes(p.code);
        const color=regional?regionColor(p):em?"#ffc478":rank?"#c4f6ff":"#6ed2ff";
        pen.globalAlpha=hover&&!em ? .34 : 1;
        if(!regional&&(rank||em)){
          const glow=pen.createRadialGradient(x,y,0,x,y,em?19:12);
          glow.addColorStop(0,em?"#f5b273ae":"#409ff7b0");glow.addColorStop(1,"#146fff00");
          pen.fillStyle=glow;pen.fillRect(x-20,y-20,40,40);
        }
        pen.beginPath();pen.arc(x,y,em?4:regional?2.7:rank?2.8:1.55,0,Math.PI*2);
        pen.fillStyle=color;pen.fill();
      }
      pen.globalAlpha=1;
      const used=[];
      pen.font='14px '+getComputedStyle(document.documentElement).getPropertyValue("--zh").trim();
      for(const code of cityLabels.slice(0,narrow?5:10)){
        const p=byCode.get(code);
        if(!p||hover)continue;
        const [x,y]=positions[p.id],name=p.name.replace(/市$/,""),width=pen.measureText(name).width;
        const left=x+(p.x>112?7:-width-6),t=y-10;
        if(t<top+6||left<4||left+width>w-4||used.some(s=>Math.abs(s[1]-t)<19&&s[0]<left+width+4&&s[2]>left-4))continue;
        used.push([left,t,left+width]);
        pen.lineWidth=3;pen.strokeStyle="#071528";pen.strokeText(name,left,t);
        pen.fillStyle="#e0eeff";pen.fillText(name,left,t);
      }
      paint();
    }
    function resize(){
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w||!h)return;
      ratio=Math.min(2,devicePixelRatio||1);
      canvas.width=layer.width=Math.round(w*ratio);
      canvas.height=layer.height=Math.round(h*ratio);
      for(const c of [ctx,pen])c.setTransform(ratio,0,0,ratio,0,0);
      render();
    }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e])=>{
      visible=e.isIntersecting;
      if(visible){frames.add(owner);render();}else frames.delete(owner);
      schedule();
    }).observe(canvas);
    function pick(e){
      const r=canvas.getBoundingClientRect();let closest=null,d=16;
      positions.forEach(([x,y],i)=>{
        const gap=Math.hypot(x-e.clientX+r.left,y-e.clientY+r.top);
        if(gap<d){d=gap;closest=points[i];}
      });return closest;
    }
    if(interactive){
      canvas.onpointermove=e=>{
        const p=pick(e);
        if(p===hover)return;
        hover=p;tip.hidden=!p;canvas.style.cursor=p?"pointer":"default";render();
        if(p){
          const [x,y]=positions[p.id];
          tip.textContent=p.name+"  ·  "+(mode==="regions"?(p.group?members(p.group).length+" units / 同区城市":"Unassigned / 未分区"):p.code)+"  ↘";
          tip.style.left=Math.max(8,Math.min(w-tip.offsetWidth-8,x+14))+"px";tip.style.top=Math.max(4,y-42)+"px";
        }
      };
      canvas.onpointerleave=()=>{hover=null;tip.hidden=true;render();};
      canvas.onclick=e=>{
        const p=pick(e);
        if(p&&instant()){
          stop();exitLarge();showCity(p.id);scrollTo("explorer");
        }
      };
    }
    return (p,m)=>{
      if(p===item&&m===mode)return;
      item=p;mode=m;hover=null;
      if(interactive)tip.hidden=true;
      if(visible)render();
    };
  }
  const cover=createScene($("overview-map"),true);
  const chapter=createScene($("story-map"),false);
  let regionMode=false;
  function drawOverview(item){
    $("scene-step").hidden=regionMode;
    $("scene-date").textContent=regionMode?"2019  /  "+groups.length+" regions":span(item);
    $("scene-legend").textContent=regionMode?"Top two-way partner by driving intention":"Top 3 outbound partners per city";
    $("scene-legend-zh").textContent=regionMode?"双向驾车意愿首位伙伴 · 未分区为灰色":"每城实驾流出前三位 · 点选城市查看";
    press($("net-mode"),!regionMode);press($("reg-mode"),regionMode);
    cover(item,regionMode?"regions":"network");
  }
  $("reg-mode").onclick=()=>{regionMode=true;drawOverview(instant());};
  $("net-mode").onclick=()=>{regionMode=false;drawOverview(instant());};
  const large=$("enlarge-scene"),panorama=$("panorama");
  function exitLarge(){
    if(document.fullscreenElement===panorama)document.exitFullscreen().catch(()=>{});
    panorama.classList.remove("large-map");press(large,false);
  }
  large.onclick=async()=>{
    if(document.fullscreenElement||panorama.classList.contains("large-map")){exitLarge();return;}
    try{await panorama.requestFullscreen();}
    catch{panorama.classList.add("large-map");}
    press(large,true);
  };
  document.addEventListener("fullscreenchange",()=>press(large,document.fullscreenElement===panorama));
  document.addEventListener("keydown",e=>{if(e.key==="Escape")exitLarge();});
  // The narrative uses a separate camera. Reading never resets the city or time selection.
  const steps=$("steps"),nav=document.querySelector(".story-nav");
  let active=-1,walkFrame=0;
  function setChapter(i){
    if(i===active)return;
    active=i;
    const rec=study.story[i];
    $("story-map-date").textContent=rec.map;
    $("story-map-cn").textContent=rec.mapZh;
    document.querySelector(".story-step-no").textContent="0"+(i+1)+" / 0"+study.story.length;
    Array.from(steps.children).forEach((el,k)=>el.classList.toggle("active",i===k));
    Array.from(nav.children).forEach((b,k)=>press(b,k===i));
    chapter(byWindow(rec.year,rec.season),rec.key);
    if(!motion.matches)$("story-map").animate?.([{opacity:.48},{opacity:1}],{duration:430});
  }
  function trackChapter(){
    walkFrame=0;
    const box=steps.getBoundingClientRect();
    if(box.top>innerHeight||box.bottom<0||!box.height)return;
    const line=innerHeight*(innerWidth<=820 ? .62:.57);
    let i=0;
    for(const el of steps.children)if(el.getBoundingClientRect().top<=line)i=+el.dataset.step;
    setChapter(i);
  }
  for(const [i,rec] of study.story.entries()){
    const b=node("button","","0"+(i+1));
    b.title=rec.en;b.setAttribute("aria-label",rec.en+" / "+rec.zh);b.type="button";
    const step=node("article","step");step.dataset.step=i;
    const head=subhead(rec.en,rec.zh),text=node("p","",rec.text),note=node("p","",rec.note);note.lang="zh-CN";
    const lead=node("div","story-lead",rec.lead);lead.append(node("small","",rec.unit));
    const go=node("button","go-study",i===3?"Compare years / 比较同向重合率 ↓":"See the evidence / 查看依据 ↓");
    go.type="button";
    go.onclick=()=>{
      if(i>=2)$("metric").value=i===3?"overlap":"retention";
      showFinding(i<2?0:1);scrollTo("findings");
    };
    const actions=node("div","step-actions");
    actions.append(go);
    const use=node("button","go-study go-map",rec.key==="regions"?"View regions / 查看分区 ↑":"Map this period / 查看该期地图 ↑");
    use.type="button";
    use.onclick=()=>{
      if(rec.key==="regions"){
        regionMode=true;drawOverview(instant());scrollTo("panorama");
      }else{
        mode="single";openWindow(byWindow(rec.year,rec.season));scrollTo("explorer");
      }
    };
    actions.append(use);
    step.append(head,lead,text,note,actions);
    b.onclick=()=>{
      setChapter(i);
      const top=step.getBoundingClientRect().top+scrollY-innerHeight*(innerWidth<=820 ? .50:.27);
      window.scrollTo({top,behavior:motion.matches?"instant":"smooth"});
    };
    steps.append(step);nav.append(b);
  }
  function updateStory(){if(!walkFrame)walkFrame=requestAnimationFrame(trackChapter);}
  addEventListener("scroll",updateStory,{passive:true});addEventListener("resize",updateStory);
  setChapter(0);
  const panel=$("holiday-table");
  panel.append(subhead("Gradient share","梯度流占比"));
  const key=node("p","hol-key");
  key.append(node("span","","Penultimate / 倒数第二天"),node("span","","Final / 最后一天"));
  panel.append(key);
  for(const rec of study.holiday){
    const row=node("div","holiday-row");
    const caption=node("div","scale-line");
    const name=node("span","",rec.en+" ");zh(name,rec.zh);
    const changes=node("small","changes");
    changes.append(node("b","","Gradient 梯度 "+rec.delta.toFixed(2)),node("b","curl","Curl 旋度 +"+rec.curl.toFixed(2)));
    caption.append(name,changes);
    row.append(caption);
    for(const v of [rec.before,rec.after]){
      const line=node("div","hol-line"),track=node("div","bar-track"),bar=node("span");
      bar.style.width=v+"%";track.append(bar);
      line.append(track,node("span","",v.toFixed(2)+"%"));row.append(line);
    }
    panel.append(row);
  }
  panel.append(node("p","chart-tip","2022–2026 means · Bars show gradient shares. Changes in percentage points. / 五年均值，条形为梯度占比，梯度与旋度变化均以百分点计。表 6-10"));
  const holiday=node("button","go-study","Spring Festival · two 14-day windows / 春节前后各 14 天 ↑");
  holiday.onclick=()=>{setMode("festival");scrollTo("explorer");};holiday.type="button";panel.append(holiday);
  const title=document.querySelector(".lab-page h1.page-title"),defaultTitle=document.title;
  $("span-years").textContent=years[0]+"–"+years.at(-1);
  $("n-cities").textContent=points.length;$("n-periods").textContent=periods.length;
  $("n-regions").textContent=groups.length;
  document.querySelector('a[href="#method"]').addEventListener("click",()=>{$("method").open=true;});
  function goToSection(){
    if(!instant())return;
    const key=location.hash.slice(1);
    if(key==="method")$("method").open=true;
    if(key==="festival-mode")setMode("festival");
    if(key==="holiday-table")showFinding(3);
    const target=key==="festival-mode"?"explorer":key==="holiday-table"?"findings":key;
    if(["method","explorer","findings","pair-title","profile","walk"].includes(target))
      requestAnimationFrame(()=>$(target).scrollIntoView({block:"start",behavior:"instant"}));
  }
  // Apply initial fragments after both data sources are attached and the sections are visible.
  window.addEventListener("load",goToSection,{once:true});
  window.addEventListener("hashchange",()=>{
    if(["#festival-mode","#holiday-table"].includes(location.hash))goToSection();
  });
  return {stop,period,profile,suspend};
}
