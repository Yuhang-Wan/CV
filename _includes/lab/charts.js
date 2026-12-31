function buildHolidayBars(study,$,node){
  const panel=$("holiday-table");
  const h=node("h3","","Gradient share ");
  const zh=(el,text)=>{const tag=node("span","",text);tag.lang="zh-CN";el.append(tag);};
  zh(h,"梯度流占比");panel.append(h);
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
}

// All three views show the same published window of domestic driving flows.
function mountFlowPlate($,setView,onNetwork){
  const atlas=$("atlas"),sphere=$("sphere"),plate=$("flow-plate");
  const tools=$("map-tools"),tab=$("flows-view"),layers=$("geo-tools").querySelector(".layers");
  sphere.after(plate);
  const img=plate.querySelector("img"),flag=$("sample-flag");
  const legend=$("layer-city"),cn=atlas.querySelector(".geo-support");
  const network=$("network-plate");
  let ready=false,failed=false;
  function caption(){
    if(plate.hidden&&!ready){
      legend.textContent=failed?"Network unavailable · See Flows":"Loading flow network…";
      cn.textContent=failed?"网络图层加载失败，请切换到 Flows 查看原图":"正在加载城际网络…";
    }else{
      legend.textContent="16–29 Oct 2026 · Top 3 domestic driving destinations per Chinese city";
      cn.textContent="2026 年 10 月 16–29 日 · 中国各城实驾流出前三位，仅含国内联系";
    }
  }
  network.decode().then(()=>{
    onNetwork(createNetworkLayer(network));
    ready=true;
    caption();
  }).catch(()=>{failed=true;caption();});
  let scale=1,x=0,y=0,drag=null;
  function render(){
    const dx=plate.clientWidth*(scale-1)/2,dy=plate.clientHeight*(scale-1)/2;
    x=Math.min(dx,Math.max(-dx,x));y=Math.min(dy,Math.max(-dy,y));
    img.style.transform="translate("+x+"px,"+y+"px) scale("+scale+")";
    plate.classList.toggle("magnified",scale>1);
  }
  function zoomBy(factor,u=0,v=0){
    const target=Math.max(1,Math.min(4,scale*factor));
    x=u+(x-u)*target/scale;y=v+(y-v)*target/scale;
    scale=target;render();
  }
  for(const [id,factor] of [["plus",1.3],["minus",1/1.3],["center",0]]){
    const button=$(id),globeClick=button.onclick;
    button.onclick=()=>plate.hidden?globeClick():zoomBy(factor);
  }
  plate.addEventListener("wheel",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!e.deltaY)return;
    if(scale===1&&e.deltaY>0)return;
    e.preventDefault();
    const r=plate.getBoundingClientRect();
    zoomBy(Math.exp(-.002*Math.max(-180,Math.min(180,e.deltaY*(e.deltaMode?32:1)))),
           e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  plate.onpointerdown=e=>{
    if(!e.isPrimary||scale===1)return;
    drag={id:e.pointerId,x:e.clientX-x,y:e.clientY-y};plate.setPointerCapture(e.pointerId);
  };
  plate.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    x=e.clientX-drag.x;y=e.clientY-drag.y;render();
  };
  plate.onlostpointercapture=()=>{drag=null;};
  plate.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const delta={ArrowLeft:[36,0],ArrowRight:[-36,0],ArrowUp:[0,36],ArrowDown:[0,-36]}[e.key];
    if(delta&&scale>1){x+=delta[0];y+=delta[1];render();}
    else if(["+","=","-","0"].includes(e.key))zoomBy(e.key==="0"?0:e.key==="-"?1/1.3:1.3);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(()=>{if(!plate.hidden)render();}).observe(plate);
  function display(photo,world=false){
    atlas.classList.toggle("flow-plate-active",photo);
    plate.hidden=$("open-plate").hidden=!photo;
    sphere.inert=flag.hidden=layers.hidden=photo;
    tab.setAttribute("aria-pressed",String(photo));
    caption();
    if(photo){
      for(const id of ["national-view","world-view"])$(id).setAttribute("aria-pressed","false");
      zoomBy(0);
    }else{
      setView(true,world);
    }
  }
  tools.setAttribute("aria-label","Intercity flow views / 城际流动网络视图");
  tab.hidden=false;
  tab.onclick=()=>display(true);
  $("national-view").onclick=()=>display(false);
  $("world-view").onclick=()=>display(false,true);
  img.onerror=()=>{display(false);tab.hidden=$("open-plate").hidden=true;};
  if(img.complete&&!img.naturalWidth)img.onerror();else display(true);
}

// Reuse the local globe's camera and layer controls without loading or simulating routes.
function mountSummary($){
  const atlas=$("atlas"),opening=$("overview"),scene=$("panorama"),map=$("explorer");
  atlas.classList.add("summary-atlas");
  $("opening-title").append(document.querySelector("h1.page-title"));
  $("span-years").textContent="2019–2026";
  $("n-cities").textContent="371";
  $("n-periods").textContent="32";
  $("n-regions").textContent="55";
  const [read,notes]=opening.querySelectorAll(".opening-links a");
  read.href="#findings";read.innerHTML='Read the findings <span lang="zh-CN">研究结果</span>';
  notes.href="#method";notes.innerHTML='Data &amp; methods <span lang="zh-CN">数据与方法</span>';
  notes.onclick=()=>{$("method").open=true;};
  opening.querySelector(".atlas-index").hidden=true;
  opening.hidden=map.hidden=false;
  const enlarge=$("enlarge-scene");
  map.replaceChildren($("sphere").closest(".orbit"));
  scene.replaceChildren(map);
  map.querySelector(".orbit-buttons").append(enlarge);
  function toggleLarge(on){
    scene.classList.toggle("large-map",on);
    enlarge.setAttribute("aria-pressed",String(on));
    enlarge.title=on?"Close map / 退出全屏":"Full screen / 全屏";
    enlarge.setAttribute("aria-label",enlarge.title);
  }
  enlarge.onclick=()=>toggleLarge(!scene.classList.contains("large-map"));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&scene.classList.contains("large-map")){
      toggleLarge(false);enlarge.focus({preventScroll:true});
    }
  });
  $("center").title="Reset view / 复位";
  $("center").setAttribute("aria-label",$("center").title);
  $("national-view").title="China / 全国";
  $("world-view").title="Chinese intercity flows on the globe / 在世界地图上查看中国城际联系";
  $("sphere").setAttribute("aria-label","China’s intercity driving network. Drag or use arrow keys to rotate. Scroll to zoom. 中国城际实驾联系网络，拖拽或按方向键旋转，滚轮缩放。");
  $("map-tools").hidden=$("geo-tools").hidden=false;
  $("sample-flag").innerHTML="Scroll to zoom · Drag to rotate<br><span lang='zh-CN'>滚轮缩放 · 拖动旋转</span>";
  for(const el of [$("local-view"),$("orbit-play"),$("sample-help"),atlas.querySelector(".atlas-stage"),atlas.querySelector(".local-csv")])el.hidden=true;
  $("findings").hidden=false;
  const notesPanel=$("method");
  const en=document.createElement("p"),cn=document.createElement("p");
  en.textContent="The overview covers 371 units in China and 32 observation windows from 2019 to 2026. Each year includes two windows around Spring Festival, one in June and one in October. We divide the Amap driving index by the national total for the day. A direction needs observations on at least 9 of 14 days to enter a window average. Coverage changed in late 2021.";
  cn.lang="zh-CN";
  cn.textContent="研究覆盖中国 371 个单元。2019—2026 年每年取春节前后、六月、十月四个窗口，共 32 期。高德实驾指数按当日全网总量归一化，每一方向在 14 天中至少可见 9 天才计入窗口均值。2021 年末观测口径有变化。";
  const scope=document.createElement("p"),scopeZh=document.createElement("p");
  scope.textContent="Each chart uses its own fixed sample, as indicated. Regions follow the dominant two-way driving-intention links in 2019. The seven-year retention rate is the ratio of mean reallocation after aggregation to that before aggregation. Holiday results compare individual days. The index measures driving activity and cannot be converted into counts of people.";
  scopeZh.lang="zh-CN";
  scopeZh.textContent="各图采用各自标注的固定可比样本。联系区依据 2019 年双向驾车意愿的主导联系划分。七年保留率为归区后与归区前重配量的均值之比。节假日比较以单日为单位。实驾指数不能换算为人数。资料来自博士论文阶段性研究，第 4、6、8 章。";
  notesPanel.replaceChildren(notesPanel.querySelector("summary"),en,cn,scope,scopeZh,$("map-attribution"));
  $("geo-tools").after($("findings"),notesPanel);
  // Keep the self-contained CSV demo available separately.
  const tool=document.querySelector(".lab-links a[download]");
  const demo=tool.cloneNode(false);
  demo.removeAttribute("download");
  demo.innerHTML='Try a CSV <span lang="zh-CN">用自己的数据试一试</span> ↗';
  demo.target="_blank";demo.rel="noopener";tool.before(demo);
}

// The dots below count observations. They encode neither individual locations nor dates.
function renderFinding(i,study,node,$){
  const host=$("study-extra");
  host.replaceChildren();
  host.hidden=i===3;
  if(host.hidden)return;
  function heading(en,zh){
    const h=node("h3",null,en+" "),cn=node("span",null,zh);
    cn.lang="zh-CN";h.append(cn);host.append(h);
  }
  function note(en,zh){
    const p=node("p","chart-tip",en),cn=node("span",null,zh);
    cn.lang="zh-CN";p.append(cn);host.append(p);
  }
  function tally(n,first,next=0){
    const dots=node("div","dot-count"+(n<100?" week-count":""));
    dots.setAttribute("aria-hidden","true");
    for(let j=0;j<n;j++)dots.append(node("i",j<first?"steady":j<first+next?"returning":""));
    host.append(dots);
  }
  function key(n,en,zh,cls){
    const row=node("div","tally-row "+cls),cn=node("span","",zh);
    cn.lang="zh-CN";row.append(node("b","",n),node("span","",en),cn);host.append(row);
  }
  if(i===0){
    heading("Top five destinations","前五位跨省去向");
    tally(254,40,66);
    key(40,"Unchanged every year","逐年相同","steady");
    key(66,"Same at both ends, changed in between","首尾相同，期间有变","returning");
    key(148,"Different in 2019 and 2026","首尾不同","");
    note("One dot per city in a separate 254-city sample. Outbound trips across provinces, 5–18 June each year, 100 to under 1,600 km.",
         "另取 254 城，每点一城。每年 6 月 5—18 日，比较 100 至不足 1,600 公里的跨省流出去向名单。");
  }else if(i===1){
    heading("Retention by year","逐年区际保留率");
    const graph=node("div","year-plot");
    const field=node("div","year-field");
    const ns="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 700 200");svg.setAttribute("preserveAspectRatio","none");
    svg.setAttribute("aria-hidden","true");
    // A fixed 0–100 scale gives both curves the same baseline as the paired bars.
    for(const level of [100,50,0]){
      const axis=node("span","year-rule",level+"%");
      axis.style.top=(100-level)+"%";field.append(axis);
    }
    for(const s of study.regions){
      const line=document.createElementNS(ns,"polyline");
      line.setAttribute("points",s.byYear.map((y,k)=>(50+k*100)+","+(200-y*2)).join(" "));
      line.setAttribute("vector-effect","non-scaling-stroke");svg.append(line);
    }
    field.append(svg);graph.append(field);
    const legend=node("div","year-readout");
    legend.setAttribute("aria-live","polite");
    const controls=[];
    function point(k){
      const a=study.regions[0].byYear[k].toFixed(2)+"%",b=study.regions[1].byYear[k].toFixed(2)+"%";
      legend.replaceChildren(node("b",null,2020+k),node("span",null,"Spring Festival 春节 "+a),node("span",null,"Jun–Oct 六至十月 "+b));
      controls.forEach((el,j)=>el.setAttribute("aria-pressed",String(j===k)));
    }
    for(let k=0;k<7;k++){
      const button=node("button","year-hit");
      button.type="button";button.style.left=(100*k/7)+"%";
      const a=study.regions[0].byYear[k],b=study.regions[1].byYear[k];
      button.setAttribute("aria-label",(2020+k)+" · Spring Festival 春节 "+a.toFixed(2)+"% · June to October 六至十月 "+b.toFixed(2)+"%");
      for(const v of [a,b]){
        const marker=node("i");marker.style.top=100-v+"%";button.append(marker);
      }
      button.append(node("span","",20+k));
      button.onclick=button.onfocus=button.onpointerenter=()=>point(k);
      field.append(button);controls.push(button);
    }
    point(6);
    host.append(legend,graph);
    note("Select a year to compare the two transitions. The lines always show retention after grouping both ends.",
      "选择年份查看两组数值。折线固定展示起终点均归区后的保留率，与上方可切换的指标分开。");
  }else{
    heading("Saturday to Sunday","从周六到周日");
    const strip=node("div","pair-shift");
    strip.append(node("span","","51.17%"),node("span","","48.83%"));host.append(strip);
    note("Ten pairs (left) and the other 6,930 (right), by mean contribution to squared changes in normalized direction.",
         "左侧为十对城市，右侧为其余 6,930 对，按归一化流向变化平方和的平均贡献划分。");
    tally(56,55);
    key("55/56","Closer to the previous Sunday","更接近上周日","steady");
    note("Each dot represents one ordinary Sunday after excluding the ten pairs. Dots are grouped by outcome.",
         "去掉这十对后，每点代表一个普通周日，按比较结果排列。");
  }
}
