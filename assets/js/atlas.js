(() => {
// Orthographic basemap. Topology stays in geographic coordinates until the camera moves.
function createAtlasMap(raw,study) {
  const tau=2*Math.PI,rad=Math.PI/180;
  const xyz=(x,y)=>[Math.cos(y*rad)*Math.sin(x*rad),Math.sin(y*rad),Math.cos(y*rad)*Math.cos(x*rad)];
  function shape(coords,code){
    const points=coords.map(p=>xyz(p[0],p[1]));
    // A bounding sphere rejects off-screen islands before we project individual vertices.
    const first=points[0];
    let radius=0;
    for(const p of points)radius=Math.max(radius,Math.hypot(p[0]-first[0],p[1]-first[1],p[2]-first[2]));
    return {points,radius,code,coords};
  }
  function unpack(s){
    const buf=new DataView(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),out=[];
    let i=0;
    while(i<buf.byteLength){
      const size=buf.getUint16(i,true),code=buf.getUint8(i+2),coords=[];i+=3;
      for(let j=0;j<size;j++,i+=4)coords.push([buf.getInt16(i,true)/160,buf.getInt16(i+2,true)/160]);
      out.push(shape(coords,code));
    }
    return out;
  }
  const land=unpack(raw.land),water=unpack(raw.lakes),rivers=unpack(raw.rivers);
  const home=study?.paths?study.paths.map(([c,p])=>shape(p,c)):unpack(raw.provinces);
  const cities=new Map(Object.entries(study?.cityAreas||{}).map(([code,polys])=>
    [Number(code),polys.flatMap(poly=>poly.map(ring=>shape(ring,Number(code))))]));
  const contextOnly=!study.paths;
  const names=raw.countries.map(([x,y,en,zh,rank])=>({v:xyz(x,y),en,zh,rank}));
  const places=raw.capitals.map(([x,y,en,rank])=>({v:xyz(x,y),en,rank}));
  if(contextOnly)places.unshift({v:xyz(116.4,39.9),en:"Beijing",rank:1});
  const config={borders:true,cities:true,water:true,labels:true,grid:true};
  function draw(g,W,H,X,Y,R,lon,lat,mini=false,cityCode=0){
    const sx=Math.sin(lon),cx=Math.cos(lon),sy=Math.sin(lat),cy=Math.cos(lat);
    const rel=(p)=>[p[0]*cx-p[2]*sx,(p[0]*sx+p[2]*cx)*sy-p[1]*cy,(p[0]*sx+p[2]*cx)*cy+p[1]*sy];
    const angle=(x,y)=>Math.atan2(y,x);
    const epsilon=mini?1.1:R>2200 ? .55:.83;
    const pen=(ring,fill,stroke,width,append=false)=>{
      const {points,radius}=ring;
      const [u,v,z]=rel(points[0]);
      if(z < -radius||Math.abs(X+u*R)>W+R*radius||X+u*R < -R*radius||Y+v*R < -R*radius||Y+v*R>H+R*radius||R*radius<.26)return;
      let start=0;
      if(z<0){
        while(start<points.length&&rel(points[start])[2]<0)start++;
        if(start===points.length)return;
      }
      // Close a polygon along the visible limb, never through the back of the globe.
      if(!append)g.beginPath();
      let lx=-Infinity,ly=-Infinity,lastX,lastY,lastZ,exit=null;
      const first=fill?start:0,end=fill?first+points.length:first+points.length-1;
      for(let k=first;k<=end;k++){
        const p=points[k%points.length],b=p[0]*sx+p[2]*cx;
        const x=p[0]*cx-p[2]*sx,y=b*sy-p[1]*cy,d=b*cy+p[1]*sy;
        if(k>first&&(lastZ<0)!==(d<0)){
          const f=lastZ/(lastZ-d),a=angle(lastX+f*(x-lastX),lastY+f*(y-lastY));
          if(d<0){
            g.lineTo(X+R*Math.cos(a),Y+R*Math.sin(a));exit=a;
          }else{
            if(fill&&exit!==null){
              const turn=Math.atan2(Math.sin(a-exit),Math.cos(a-exit));
              g.arc(X,Y,R,exit,exit+turn,turn<0);
            }else g.moveTo(X+R*Math.cos(a),Y+R*Math.sin(a));
            exit=null;lx=-Infinity;
          }
        }
        if(d>=0){
          const x1=X+x*R,y1=Y+y*R;
          if(k===first)g.moveTo(x1,y1);
          else if(k===end||Math.abs(x1-lx)+Math.abs(y1-ly)>epsilon)g.lineTo(x1,y1);
          else continue;
          lx=x1;ly=y1;
        }
        lastX=x;lastY=y;lastZ=d;
      }
      if(append){if(fill)g.closePath();return;}
      if(fill){g.closePath();g.fillStyle=fill;g.fill();}
      if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
    };
    g.save();g.lineJoin="round";g.lineCap="round";
    g.beginPath();g.arc(X,Y,R,0,tau);g.clip();
    const sea=g.createRadialGradient(X,Y,0,X,Y,R);
    sea.addColorStop(0,"#071726");sea.addColorStop(.8,"#071321");sea.addColorStop(1,"#0c2134");
    g.fillStyle=sea;g.fillRect(0,0,W,H);
    for(const r of land)pen(r,r.code?"#112a47":mini?"#0f2234":"#162c3e",config.borders?(mini?"#23394d":"#506778"):"#162c3e",mini ? .6:.86);
    for(const r of home)pen(r,r.code?(mini?"#0d2136":"#102a47"):null,config.borders?(r.code?"#41617f":"#728fa7"):null,r.code ? .78:1.15);
    if(config.water){
      for(const r of water)pen(r,"#06172b","#35607b",.58);
      if(R>270)for(const r of rivers)pen(r,null,mini?"#24516f":contextOnly?"#4785a9":R>1450?"#29658a":"#2c5778",R>1600?1.12:.7);
    }
    if(config.cities&&cities.has(cityCode)){
      // One stroke for shared borders. A compound path preserves holes and islands.
      g.beginPath();
      for(const [code,rings] of cities)if(code!==cityCode){
        for(const ring of rings)pen(ring,null,null,0,true);
      }
      g.lineWidth=.8;g.strokeStyle="rgba(116,170,210,.51)";g.stroke();
      g.beginPath();
      for(const ring of cities.get(cityCode))pen(ring,true,null,0,true);
      g.fillStyle="rgba(38,180,236,.33)";g.fill("evenodd");
      g.lineWidth=1.7;g.strokeStyle="#78dcff";g.stroke();
    }
    g.restore();
    return rel;
  }
  function labels(g,W,H,X,Y,R,lon,lat){
    if(!config.labels)return;
    const sx=Math.sin(lon),cx=Math.cos(lon),sy=Math.sin(lat),cy=Math.cos(lat);
    const blocked=[];
    function drawName(p,city){
      const [a,b,c]=p.v,u=a*sx+c*cx,depth=u*cy+b*sy;
      if(depth<.25)return;
      const x=X+R*(a*cx-c*sx),y=Y+R*(u*sy-b*cy);
      if(y<59||y>H-70||x<14||x>W-14)return;
      const small=R<480,size=city?13:small?12:14;
      const str=city?p.en:(p.zh&&R>820&&W>495?p.en+" · "+p.zh:p.en);
      g.font=(city?"400 ":"500 ")+size+'px "Segoe UI",Arial,"Microsoft YaHei",sans-serif';
      const width=g.measureText(str).width+10;
      if(x-width/2<5||x+width/2>W-5||blocked.some(([a,b,w])=>Math.abs(x-a)<(w+width)/2+4&&Math.abs(y-b)<25))return;
      blocked.push([x,y,width]);
      if(city){g.fillStyle="#82b1c6";g.beginPath();g.arc(x,y+9,2,0,tau);g.fill();}
      g.lineWidth=3;g.strokeStyle="#091525bf";g.strokeText(str,x,y);
      g.fillStyle=city?"#86a6b8":"#a2b9c9";g.fillText(str,x,y);
    }
    g.save();g.textAlign="center";
    if(contextOnly&&R>470)drawName(places[0],true);
    for(const p of names)if(p.rank<=(R<350?2:R<660?4:8))drawName(p,false);
    if(R>470)for(const p of places)if(p.rank<=(R<1000?2:6))drawName(p,true);
    g.restore();
  }
  return {draw,labels,config};
}

// The transparent figure is orthographic, centred on 105° E, 35° N. Its
// side is one globe radius. No per-city records are used for the two views.
function createNetworkLayer(img){
  const rad=Math.PI/180,lon0=105*rad,lat0=35*rad;
  const s0=Math.sin(lat0),c0=Math.cos(lat0);
  const centre=[c0*Math.sin(lon0),s0,c0*Math.cos(lon0)];
  const canvas=document.createElement("canvas"),pen=canvas.getContext("2d",{willReadFrequently:true});
  // Filter fine strokes before shrinking to a small globe. Each level
  // stores only the rendered colour and opacity of the same illustration.
  const levels=new Map();
  for(let size=img.naturalWidth;size>=64;size/=2){
    canvas.width=canvas.height=size;
    pen.imageSmoothingQuality="high";
    pen.drawImage(img,0,0,size,size);
    levels.set(size,new Uint32Array(pen.getImageData(0,0,size,size).data.buffer));
  }
  let frame,rgba;
  return function draw(g,W,H,X,Y,R,lon,lat,ratio,project){
    const [mx,my,depth]=project(centre);
    // All visible ink lies within half a radius of the figure centre.
    const pad=.52*R;
    const left=Math.max(0,Math.floor(mx-pad)),right=Math.min(W,Math.ceil(mx+pad));
    const top=Math.max(0,Math.floor(my-pad)),bottom=Math.min(H,Math.ceil(my+pad));
    if(depth<-.52||left>=right||top>=bottom)return;
    g.save();
    g.globalCompositeOperation="lighter";
    if(lon===lon0&&lat===lat0){
      g.imageSmoothingQuality="high";
      g.drawImage(img,X-R/2,Y-R/2,R,R);
    }else{
      // Invert the current camera on the visible hemisphere, then project
      // onto the original plate. Reject the antipode of the source as well.
      const scale=Math.min(ratio,Math.sqrt(1200000/((right-left)*(bottom-top))));
      const w=Math.ceil((right-left)*scale),h=Math.ceil((bottom-top)*scale);
      if(!frame||canvas.width!==w||canvas.height!==h){
        canvas.width=w;canvas.height=h;
        frame=pen.createImageData(w,h);
        rgba=new Uint32Array(frame.data.buffer);
      }else rgba.fill(0);
      const size=Math.min(img.naturalWidth,Math.max(64,2**Math.round(Math.log2(R*scale))));
      const source=levels.get(size);
      const sd=Math.sin(lon-lon0),cd=Math.cos(lon-lon0),sl=Math.sin(lat),cl=Math.cos(lat);
      const dx=(right-left)/w,dy=(bottom-top)/h;
      for(let j=0;j<h;j++){
        const v=(top+(j+.5)*dy-Y)/R;
        for(let i=0;i<w;i++){
          const u=(left+(i+.5)*dx-X)/R,r=1-u*u-v*v;
          if(r<0)continue;
          const z=Math.sqrt(r),north=z*sl-v*cl,forward=z*cl+v*sl;
          const t=forward*cd-u*sd;
          if(t*c0+north*s0<0)continue;
          const x=Math.floor((.5+u*cd+forward*sd)*size),y=Math.floor((.5+t*s0-north*c0)*size);
          if(x>=0&&x<size&&y>=0&&y<size)rgba[j*w+i]=source[y*size+x];
        }
      }
      pen.putImageData(frame,0,0);
      g.drawImage(canvas,left,top,right-left,bottom-top);
    }
    g.restore();
  };
}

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
    document.title=defaultTitle;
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

// Portable intercity flow explorer. No requests, cookies or persistent state.
(() => {
  "use strict";
  const labelFont='15px "Segoe UI",'+getComputedStyle(document.documentElement).getPropertyValue("--zh").trim();
  const $=id=>document.getElementById(id);
  const view=$("sphere"), ctx=view.getContext("2d");
  const otherView=$("sphere-b"),otherCtx=otherView?.getContext("2d");
  const secondBase=otherView?document.createElement("canvas"):null;
  let sideB=null,sideBEdges=[],mirror=[],primary=[],report=null;
  const {sin,cos,PI,acos,atan2,min,max,hypot,round}=Math, rad=PI/180;
  const clamp=(x,a,b)=>min(b,max(a,x));
  const header="origin,origin_lon,origin_lat,destination,destination_lon,destination_lat,weight";
  const places=[
    ["云津 Yunjin", 4,8],["林岸 Lin'an",-36,30],["川桥 Chuanqiao",38,28],
    ["西浦 Xipu",-56,-8],["星城 Xingcheng",52,-9],["汀洲 Tingzhou",24,-33],
    ["泉港 Quangang",-19,-29],["湖原 Huyuan",-16,53],["南岬 Nanjia",-2,-53],
    ["岚湾 Lanwan",57,49],["霜岭 Shuangling",-69,46],["松丘 Songqiu",-21,0]
  ];
  const pairs=[[0,1,86],[0,2,72],[0,3,52],[0,4,63],[0,5,41],[0,6,34],[0,7,28],[0,8,15],[0,9,22],[0,10,12],[0,11,57],
    [1,0,51],[2,0,85],[3,0,27],[5,0,74],[11,0,44],[8,0,39],[7,0,36],[4,0,20],[9,0,14],[10,0,30],[6,0,88],
    [3,6,69],[6,8,65],[8,5,53],[5,4,23],[4,2,56],[2,9,57],[9,7,43],[7,1,39],[1,10,32],[10,3,48],[11,1,41],
    [1,3,59],[3,11,73],[11,6,51],[6,5,35],[5,2,39],[2,1,46],[4,9,48],[9,5,57],[8,4,11],[7,2,52],[10,11,26]];
  const demo=header+"\n"+pairs.map(([a,b,w])=>[...places[a],...places[b],w].join(",")).join("\n");
  const format=new Intl.NumberFormat("en-US",{maximumSignificantDigits:6});
  const number=x=>format.format(x);
  function vector(lon,lat){return [cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon)];}
  function parse(text){
    const lines=text.trim().split(/\r?\n/);
    const invalid=i=>{throw Error("Invalid row "+i+" / 第 "+i+" 行格式或数值有误");};
    if(lines.length<2||lines.length>5001||lines[0].replace(/"/g,"").trim()!==header)
      throw Error("Check the sample header and row count. / 请核对示例表头和行数");
    const names=new Map(),nodes=[],links=new Map();
    function node(name,x,y,row){
      if(!name.trim()||name.length>72||!x.trim()||!y.trim()||!(Math.abs(+x)<=180&&Math.abs(+y)<=90))invalid(row);
      if(names.has(name)){
        const n=names.get(name);
        if(n.x!==+x||n.y!==+y)invalid(row);
        return n;
      }
      const n={id:nodes.length,name,x:+x,y:+y,v:vector(x*rad,y*rad),incoming:[],outgoing:[]};
      nodes.push(n);names.set(name,n);return n;
    }
    lines.slice(1).forEach((line,i)=>{
      const fields=line.trim().split(",").map(s=>s.trim().replace(/^"(.*)"$/,"$1").trim());
      const row=i+2;
      if(fields.length!==7||fields.some(v=>v.includes('"')))invalid(row);
      const [a,x,y,b,s,q,w]=fields;
      const from=node(a,x,y,row),to=node(b,s,q,row);
      if(from===to||!(+w>0&&+w<=1e15))invalid(row);
      const key=from.id+"/"+to.id;
      if(!links.has(key)){
        const edge={from,to,weight:0};
        from.outgoing.push(edge);to.incoming.push(edge);links.set(key,edge);
      }
      links.get(key).weight+=+w;
    });
    if(nodes.length>500)throw Error("Limit of 500 cities. / 最多 500 个城市");
    return {nodes,links:[...links.values()]};
  }
  let nodes,focus,inward=false,chosen=[],topWeight,ink,positions=[],hover=null;
  let W,H,R,cx,cy,lon=0,lat=0,zoom=1,clock=0,drag=null,frame=0,last=0,visible=true;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let paused=motion.matches;
  function project(v){
    const [x,y,z]=v, d=x*sin(lon)+z*cos(lon);
    return [cx+R*(x*cos(lon)-z*sin(lon)),cy-R*(y*cos(lat)-d*sin(lat)),d*cos(lat)+y*sin(lat)];
  }
  // Raise a great-circle path off the sphere, offsetting it slightly sideways
  // to keep direction visible even when viewed perpendicular to the surface.
  function arc(edge){
    const a=edge.from.v,b=edge.to.v, dot=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1);
    const angle=acos(dot);
    const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    let m=hypot(...cross);
    if(m<1e-9){
      const alt=Math.abs(a[1])<.9?[a[2],0,-a[0]]:[0,-a[2],a[1]];
      cross.splice(0,3,...alt);m=hypot(...cross);
    }
    const n=cross.map(c=>c/m);
    const tangent=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]];
    return Array.from({length:49},(_,i)=>{
      const f=i/48,arch=sin(PI*f)*min(1,angle);
      return a.map((c,j)=>(c*cos(angle*f)+tangent[j]*sin(angle*f))*(1+.17*arch)+.102*arch*n[j]);
    });
  }
  const grid=[];
  for(let j=-75;j<=75;j+=15){
    grid.push(Array.from({length:181},(_,i)=>vector(2*i*rad,j*rad)));
  }
  for(let j=0;j<360;j+=15){
    grid.push(Array.from({length:91},(_,i)=>vector(j*rad,(i*2-90)*rad)));
  }
  // Add a finer graticule when the strongest links are all regional.
  const regionalGrid=[];
  for(let j=16;j<=56;j+=2)regionalGrid.push(Array.from({length:161},(_,i)=>vector((66+i/2)*rad,j*rad)));
  for(let j=66;j<=146;j+=2)regionalGrid.push(Array.from({length:81},(_,i)=>vector(j*rad,(16+i/2)*rad)));
  const sky=Array.from({length:260},(_,i)=>[(i*.618)%1,(i*i*.03231)%1,(i%4+1)*.31]);
  const base=document.createElement("canvas"),g=base.getContext("2d");
  let ratio=1;
  function size(){
    stopWheel();
    W=view.clientWidth; H=view.clientHeight;
    ratio=min(2,window.devicePixelRatio||1);
    base.width=view.width=round(W*ratio);base.height=view.height=round(H*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    g.setTransform(ratio,0,0,ratio,0,0);
    if(otherView&&sideB){
      // Both rasters use the same CSS pixel extent even on odd-width grids.
      otherView.style.width=W+"px";otherView.style.height=H+"px";
      secondBase.width=otherView.width=view.width;
      secondBase.height=otherView.height=view.height;
      for(const pen of [otherCtx,secondBase.getContext("2d")])pen.setTransform(ratio,0,0,ratio,0,0);
    }
    if(observed||summaryOnly)fit();
    redraw();
  }
  const canSee=([x,y,z])=>z>=0||(x-cx)**2+(y-cy)**2>R*R+1;
  function redraw(){
    if(!W||!H||(!focus&&!summaryOnly))return;
    cx=W/2;cy=H/2;R=min(W,H)*.425*zoom;
    primary=sideB?chosen.filter(r=>r.a):chosen;
    drawLinks(g,primary);
    if(sideB)drawLinks(secondBase.getContext("2d"),mirror);
    paint();
  }
  function drawLinks(g,chosen){
    g.clearRect(0,0,W,H);
    if(observed||summaryOnly){
      g.fillStyle="#071222";g.fillRect(0,0,W,H);
      boundaries(g);
    }else{
    g.fillStyle="#b3d2ff66";
    sky.forEach(([x,y,r])=>g.fillRect(W*x,H*y,r,r));
    const glow=g.createRadialGradient(cx,cy,0,cx,cy,R*1.16);
    for(const [p,c] of [[0,"#123a71"],[.6,"#0a264d"],[.835,"#0a2144"],[.86,"#245791"],[.863,"#287dd366"],[1,"#386ae900"]])glow.addColorStop(p,c);
    g.fillStyle=glow;g.fillRect(0,0,W,H);
    }
    g.lineWidth=.72;g.strokeStyle=(observed||summaryOnly)?"#649bd52a":"#78d4ff49";g.beginPath();
    for(const line of ((observed||summaryOnly)&&geo&&!geo.config.grid?[]:observed&&zoom>6&&!world?regionalGrid:grid)){
      let down=false;
      for(const v of line){
        const [x,y,z]=project(v);
        if(z<0){down=false;continue;}
        if(down)g.lineTo(x,y);else g.moveTo(x,y);
        down=true;
      }
    }
    g.stroke();
    g.strokeStyle="#63caff88";g.lineWidth=1.25;g.beginPath();g.arc(cx,cy,R,0,2*PI);g.stroke();
    if(summaryOnly)return;
    const ordered=observed?[...chosen].reverse():chosen;
    for(const route of ordered){
      const line=route.path.map(project);
      route.line=line;
      const highlight=observed&&(route.other===hover||route.other.id===partner);
      g.lineWidth=(highlight&&!sideB?1.8:.7)+2.8*Math.sqrt(route.weight/topWeight);
      g.strokeStyle=highlight?"#f6fcff":ink;
      g.globalAlpha=highlight?1:(chosen.length>60 ? .26 : .58)+.40*Math.sqrt(route.weight/topWeight);
      g.beginPath();let down=false;
      for(const p of line){
        if(!canSee(p)){down=false;continue;}
        if(down)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);
        down=true;
      }
      g.stroke();
      const mid=line[26],before=line[25];
      if(hypot(line[0][0]-line[48][0],line[0][1]-line[48][1])<28)continue;
      if(canSee(mid)){
        g.save();g.translate(mid[0],mid[1]);g.rotate(atan2(mid[1]-before[1],mid[0]-before[0]));
        g.beginPath();g.moveTo(5,0);g.lineTo(-4,3);g.lineTo(-4,-3);g.closePath();g.fillStyle=ink;g.fill();g.restore();
      }
    }
    g.globalAlpha=1;
    positions=nodes.map(node=>({node,p:project(node.v)})).filter(e=>e.p[2]>=-1e-8);
    const active=new Set(chosen.map(r=>r.other));
    positions.sort((a,b)=>Number(active.has(a.node))-Number(active.has(b.node)));
    positions.sort((a,b)=>Number(a.node===focus)-Number(b.node===focus));
    for(const {node,p:[x,y]} of positions){
      const main=node===focus, dense=observed&&chosen.length>60;
      const r=main?5:active.has(node)?(dense?2.2:3.5):observed?1.6:2.3;
      g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=main?"#fff":active.has(node)?ink:observed?"#87a8d0af":"#8597b4";g.fill();
      if(main||active.has(node)&&(!dense||node.id===partner||node===hover)){
        g.beginPath();g.arc(x,y,main?12:7.3,0,2*PI);
        g.strokeStyle=main?"#ffffffcf":ink+"77";g.lineWidth=1;g.stroke();
      }
    }
    const selected=observed&&chosen.find(e=>e.other.id===partner)?.other;
    const labels=observed&&zoom<1.55?[focus,hover]:[focus,hover,selected,...chosen.slice(0,W<420?7:W<550?9:12).map(s=>s.other)];
    const used=[];
    g.font=labelFont;
    for(const n of new Set(labels)){
      if(!n)continue;
      const found=positions.find(e=>e.node===n);
      if(!found)continue;
      const [x,y]=found.p;
      const name=n.name.length>24?n.name.slice(0,23)+"…":n.name;
      const width=g.measureText(name).width+12;
      if(x<0||x>W||y<0||y>H)continue;
      const options=[[x-width/2,y-34],[x-width/2,y+13],[x+12,y-11],[x-width-12,y-11]];
      if(observed&&(n===focus||n===hover||n===chosen[0]?.other)){
        options.push([x-width-16,y-36],[x+16,y-36],[x-width-16,y+15],[x+16,y+15],
          [x-width/2,y-58],[x-width/2,y+37]);
      }
      const clear=([l,t])=>l>=3&&l+width<W-3&&t>=3&&t<H-26&&
        !(t<55&&(observed||l<237))&&!(t>H-74&&(observed||l+width>W-210))&&
        !positions.some(o=>(o.node===focus||active.has(o.node))&&o.p[0]>l-6&&o.p[0]<l+width+6&&o.p[1]>t-6&&o.p[1]<t+27)&&
        !used.some(r=>l<r[1]+3&&l+width>r[0]-3&&Math.abs(t-r[2])<24);
      let slot=options.find(clear);
      if(!slot&&observed&&(n===focus||n===hover||n===selected)){
        // Dense networks need a leader outside the cluster.
        for(let radius=42;radius<min(W/2,240)&&!slot;radius+=18){
          for(let i=0;i<12;i++){
            const xy=[x+radius*cos(i*PI/6)-width/2,y+radius*sin(i*PI/6)-10];
            if(clear(xy)){slot=xy;break;}
          }
        }
      }
      if(!slot)continue;
      const [left,top]=slot;
      if(options.indexOf(slot)<0||options.indexOf(slot)>=4){
        g.beginPath();g.moveTo(x,y);g.lineTo(clamp(x,left,left+width),clamp(y,top,top+21));
        g.strokeStyle="#c0dfffaa";g.lineWidth=.8;g.stroke();
      }
      used.push([left,left+width,top]);
      g.fillStyle=n===focus?"#eaf8ff":"#05142cdc";g.fillRect(left,top,width,21);
      g.fillStyle=n===focus?"#031d3f":"#dcefff";g.fillText(name,left+6,top+15);
    }
  }
  function paint(){
    decorate(ctx,base,primary);
    if(sideB)decorate(otherCtx,secondBase,mirror);
  }
  function decorate(ctx,base,chosen){
    ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0,W,H);
    ctx.fillStyle="#f9ffff";ctx.shadowColor=ink;ctx.shadowBlur=chosen.length<40?5:0;
    for(const r of chosen){
      if(!r.line)continue;
      const u=((clock*.22+r.other.id*.236)%1)*48,i=Math.floor(u),a=r.line[i],b=r.line[i+1];
      if(!canSee(a))continue;
      ctx.beginPath();ctx.arc(a[0]+(b[0]-a[0])*(u-i),a[1]+(b[1]-a[1])*(u-i),1.45+1.3*r.weight/topWeight,0,2*PI);ctx.fill();
    }
    ctx.shadowBlur=0;
  }
  function loop(now){
    if(now-last>=32){
      if(last)clock+=min(now-last,90)/1700;
      last=now;paint();
    }
    frame=requestAnimationFrame(loop);
  }
  function play(){
    cancelAnimationFrame(frame);last=0;
    if(!summaryOnly&&!paused&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
    $("orbit-play").textContent=paused?"▶":"Ⅱ";
    $("orbit-play").title=paused?"Play / 播放":"Pause / 暂停";
    $("orbit-play").setAttribute("aria-label",$("orbit-play").title);
    $("orbit-play").setAttribute("aria-pressed",String(paused));
  }
  // A catalog can only be attached to the private file preview. It is never
  // part of the public build, the portable source or the sample CSV.
  const catalog=location.protocol==="file:"&&$("obs-toolbar")?window.localObservations:null;
  let observed=null;
  // The web edition has aggregate findings, geography and a raster flow figure.
  const study=catalog?window.localStudy:$("obs-toolbar")&&window.atlasResults;
  const summaryOnly=!!study&&!catalog;
  let networkLayer=null;
  let world=false;
  const zones = study?.groups || {};
  let national=false, partner=null, annual=true, windowData=new Map();
  const mapCanvas=document.createElement('canvas');
  const mapPen=mapCanvas.getContext('2d');
  let mapKey="";
  const geo=study&&window.atlasGeography?createAtlasMap(window.atlasGeography,study):null;
  if(geo)for(const button of $("geo-tools").querySelectorAll("[data-layer]")){
    const key=button.dataset.layer;
    button.onclick=()=>{
      geo.config[key]=!geo.config[key];
      button.setAttribute("aria-pressed",String(geo.config[key]));
      redraw();
    };
  }
  function boundaries(g){
    if(!geo)return;
    const cityCode=observed&&!national&&!world&&study.cityAreas?.[focus.code]?focus.code:0;
    const key=[lon,lat,R,cx,cy,W,H,ratio,cityCode,...Object.values(geo.config)].join();
    if(mapKey!==key){
      if(observed){
        $("municipal-layer").hidden=!cityCode;
        $("geo-tools").querySelector(".geo-support").textContent=cityCode&&geo.config.cities?
          "亮蓝色为所选市域 · 2024 年行政区划":"国际地理参照 · 仅展示中国城际联系";
      }
      if(mapCanvas.width!==base.width||mapCanvas.height!==base.height){
        mapCanvas.width=base.width;mapCanvas.height=base.height;
        mapPen.setTransform(ratio,0,0,ratio,0,0);
      }
      mapPen.clearRect(0,0,W,H);
      geo.draw(mapPen,W,H,cx,cy,R,lon,lat,false,cityCode);
      if(networkLayer)networkLayer(mapPen,W,H,cx,cy,R,lon,lat,ratio,project);
      geo.labels(mapPen,W,H,cx,cy,R,lon,lat);
      mapKey=key;
    }
    g.drawImage(mapCanvas,0,0,W,H);
  }
  function sameZone(a,b){
    return !zones[a.code]||!zones[b.code] ? null : zones[a.code]===zones[b.code];
  }
  let cityLimit="12";
  function setView(all,globe=false){
    world=globe;
    $("national-view").setAttribute("aria-pressed",String(all&&!world));
    $("world-view").setAttribute("aria-pressed",String(world));
    if(summaryOnly){$("local-view").setAttribute("aria-pressed","false");fit();redraw();return;}
    if(national!==all){
      if(all)cityLimit=$("obs-limit").value;
      $("obs-limit").value=all?"371":cityLimit;
    }
    national=all;
    $("local-view").setAttribute("aria-pressed",String(!all));
    update(true);
  }
  // Reuse the compact directional table. Its rows are sorted by origin and
  // destination in the source export. Missing rows are never zero-filled.
  function dataFor(item){
    if(!windowData.has(item)){
      const text=atob(item.rows),data=new Uint8Array(text.length);
      if(data.length!==13*item.count)throw Error("Invalid observation length");
      for(let i=0;i<text.length;i++)data[i]=text.charCodeAt(i);
      windowData.set(item,new DataView(data.buffer));
    }
    return windowData.get(item);
  }
  function find(item,from,to){
    const buf=dataFor(item),target=from*65536+to;
    let lo=0,hi=item.count-1;
    while(lo<=hi){
      const mid=(lo+hi)>>1,pos=mid*13;
      const code=buf.getUint16(pos,true)*65536+buf.getUint16(pos+2,true);
      if(code===target)return {value:buf.getFloat64(pos+4,true),days:buf.getUint8(pos+12)};
      if(code<target)lo=mid+1;else hi=mid-1;
    }
    return null;
  }
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    return el;
  };
  const reading=r=>r?r.value.toFixed(4)+"‰":"—";
  const currentPair=()=>nodes[partner];
  const periods={"节前":"Pre","节后":"Post","六月":"Jun","十月":"Oct"};
  function compare(){
    if(!observed)return;
    const dest=currentPair();
    if(!dest||dest===focus)return;
    $("partner").value=dest.id;
    const pairName=focus.name+" ⇄ "+dest.name;
    $("pair-names").textContent=pairName;
    const relation=sameZone(focus,dest);
    $("pair-zone").textContent=!study?"":relation===null?"Unassigned / 无区属记录":relation?"Same region / 同一联系区":"Different regions / 不同联系区";
    const list=catalog.periods.filter(p=>annual?p.season===observed.season:p.year===observed.year)
      .sort((a,b)=>a.from.localeCompare(b.from))
      .map(item=>({item,values:[find(item,focus.id,dest.id),find(item,dest.id,focus.id)]}));
    const current=list.find(e=>e.item===observed);
    const best=Math.max(0,...list.flatMap(e=>e.values.map(r=>r?.value||0)));
    $("two-routes").replaceChildren();
    for(const [i,r] of current.values.entries()){
      const row=node("div",i?"incoming":"outgoing");
      const dir=node("span","route-dir",i?"Inbound · 流入":"Outbound · 流出");
      row.append(dir,node("b",null,reading(r)),node("small",null,r?r.days+"/14 days":"Insufficient / 不足"));
      $("two-routes").append(row);
    }
    $("chart-unit").textContent=(annual?$("obs-season").selectedOptions[0].textContent:observed.year)+"  ·  ‰";
    $("by-year").setAttribute("aria-pressed",String(annual));
    $("coverage-note").hidden=!annual;
    $("by-season").setAttribute("aria-pressed",String(!annual));
    const chart=$("pair-chart"),details=$("pair-readout");
    chart.replaceChildren();
    const caption=({item,values})=>item.from+" – "+item.to+"　→\u00a0"+reading(values[0])+"　←\u00a0"+reading(values[1]);
    details.textContent=caption(current);
    for(const e of list){
      const {item,values}=e;
      const b=node("button","time-column"),bar=node("span","columns");
      b.type="button";b.setAttribute("aria-pressed",String(item===observed));
      b.setAttribute("aria-label",caption(e));b.title=caption(e);
      values.forEach((r,i)=>{
        const mark=node("i",i?"incoming":"outgoing");
        if(r)mark.style.height=(100*r.value/best)+"%";
        else {mark.textContent="—";mark.classList.add("absent");}
        bar.append(mark);
      });
      const label=node("span","period-label");
      if(annual)label.append(node("span","century",item.year.slice(0,2)),item.year.slice(2));
      else label.textContent=periods[item.season]+"\n"+item.season;
      b.append(bar,label);
      b.onmouseenter=b.onfocus=()=>{details.textContent=caption(e);};
      b.onmouseleave=b.onblur=()=>{details.textContent=caption(current);};
      b.onclick=()=>{
        const keyboard=b===document.activeElement&&b.matches(":focus-visible");
        $("obs-year").value=item.year;$("obs-season").value=item.season;
        observations();
        if(keyboard)chart.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      };
      chart.append(b);
    }
  }
  function setPartner(id,scroll=false){
    if(!observed||id===focus.id)return;
    partner=id;
    $("swap").disabled=$("pair-content").hidden=false;
    $("pair-empty").hidden=true;
    compare();
    for(const b of $("routes").querySelectorAll("button"))b.setAttribute("aria-pressed",String(+b.dataset.id===partner));
    redraw();
    if(scroll){
      const title=$("pair-title");
      if($("pair-chart").getBoundingClientRect().bottom>innerHeight)
        title.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }
  }
  function showRates(){
    const labels=["Spring Festival · 春节前后","June to October · 六月至十月"];
    const key=$("metric").value;
    const plot=$("region-bars");plot.replaceChildren();
    study.regions.forEach((row,i)=>{
      const line=node("div","rate-row"),title=node("div","scale-line");
      title.append(node("span",null,labels[i]),node("b",null,row[key].toFixed(2)+"%"));
      const track=node("div","bar-track"),bar=node("span");
      bar.style.width=row[key]+"%";track.append(bar);
      line.append(title,track);plot.append(line);
    });
    $("region-note").textContent={
      retention:"Share remaining after grouping both ends · 起终点均归区后的重配保留率",
      partner:"Share remaining after grouping destinations only · 仅将目的地归区后的重配保留率",
      overlap:"Overlap of shifts in the same direction across adjacent years · 相邻年份同一转换的区际同向重合率"
    }[key];
  }
  function studyTab(i){
    const rec=study.findings[i];
    const [heading,headingZh]=[
      ["Stable city ranks and a rising share of nearby travel","城市位序稳定，近邻联系份额上升"],
      ["Regional networks retain more of the Spring Festival shift","春节前后的流向变化在区域尺度上保留更多"],
      ["Weekly patterns persist beyond the ten leading city pairs","剔除十对主要城市后，周内节律仍然存在"],
      ["Cross-province flows on the last day of a holiday","假期末日跨省净流的梯度与旋度构成"]
    ][i];
    Array.from($("study-tabs").children).forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    const zh=node("span",null,headingZh);zh.lang="zh-CN";
    $("study-title").replaceChildren(heading,zh);
    $("study-en").textContent=rec.text;
    $("study-cn").textContent=rec.note;
    $("study-figure").hidden=!rec.figure;
    if(rec.figure)$("study-figure").href=$("figure-preview").href=rec.figure;
    if(rec.num)$("study-figure").firstChild.nodeValue="Open Fig. "+rec.num+" ";
    if($("holiday-table"))$("holiday-table").hidden=i!==3;
    $("retention").hidden=i!==1;
    $("figure-preview").hidden=!rec.figure||i===1||i===3;
    renderFinding(i,study,node,$);
    if(i===1)showRates();
    else if(!$("figure-preview").hidden){$("study-image").alt=headingZh;$("study-image").src=rec.figure;}
  }
  function initStudy(){
    document.querySelector('#obs-info a[href="#method"]').onclick=()=>{$("method").open=true;};
    $("local-view").onclick=()=>setView(false);
    $("obs-zone").onchange=()=>{range();update(true);};
    $("partner").onchange=()=>setPartner(+$("partner").value);
    $("swap").onclick=()=>{
      const old=focus;
      select(currentPair(),old.id);
    };
    $("by-year").onclick=()=>{annual=true;compare();};
    $("by-season").onclick=()=>{annual=false;compare();};
    const lookup=$("city-lookup"),field=$("city-search"),box=$("city-matches");
    const lookupMode=open=>{
      lookup.setAttribute("aria-expanded",String(open));
      field.parentElement.hidden=!open;
      field.value="";box.hidden=true;
      if(open)field.focus({preventScroll:true});
    };
    lookup.onclick=()=>lookupMode(field.parentElement.hidden);
    field.oninput=()=>{
      const q=field.value.trim();
      const found=nodes.filter(n=>n.name.includes(q)||String(n.code).startsWith(q));
      box.replaceChildren();
      box.hidden=!q;
      for (const n of found.slice(0,7)){
        const b=node("button",null,n.name+" · "+n.code);
        b.type="button";b.onclick=()=>{lookupMode(false);select(n);lookup.focus({preventScroll:true});};
        box.append(b);
      }
      if(!found.length)box.textContent="No matches / 未找到城市";
    };
    field.onkeydown=e=>{
      if(e.key==="Escape"){lookupMode(false);lookup.focus({preventScroll:true});}
      if(e.key==="Enter"&&!e.isComposing&&!box.hidden){e.preventDefault();box.querySelector("button")?.click();}
    };
    document.addEventListener("pointerdown",e=>{
      if(!field.parentElement.hidden&&!lookup.contains(e.target)&&!field.parentElement.contains(e.target))lookupMode(false);
    });
    if(!study)return;
    $("zone-label").hidden=$("study-source").hidden=false;
    const assigned=catalog.points.map(p=>zones[p[0]]).filter(Boolean);
    const regions=new Set(assigned).size,unassigned=catalog.points.length-assigned.length;
    $("coverage-en").textContent=regions+" regions cover "+assigned.length+" units. "+unassigned+" remain unassigned.";
    $("coverage-zh").textContent=regions+" 区覆盖 "+assigned.length+" 个单元，另 "+unassigned+" 个单元无当年区属。";
    initFindings();
  }
  function initFindings(){
    study.findings.forEach((r,i)=>{
      const button=node("button",null,r.tab+" "),zh=node("span",null,r.zh);
      zh.lang="zh-CN";button.append(zh);
      button.type="button";button.onclick=()=>studyTab(i);$("study-tabs").append(button);
    });
    $("metric").onchange=showRates;
    buildHolidayBars(study,$,node);
    studyTab(1);
  }

  // Index only the active city's edges. All other controls read the same
  // immutable window bytes; advancing time never rebuilds a nationwide graph.
  function linksFor(item,id){
    const buf=dataFor(item),incoming=[],outgoing=[];
    for(let offset=0;offset<buf.byteLength;offset+=13){
      const a=buf.getUint16(offset,true),b=buf.getUint16(offset+2,true);
      if(a!==id&&b!==id)continue;
      const weight=buf.getFloat64(offset+4,true),days=buf.getUint8(offset+12);
      if(!nodes[a]||!nodes[b]||a===b||!(weight>0)||days<9||days>14)throw Error("Invalid local observation");
      (a===id?outgoing:incoming).push({from:nodes[a],to:nodes[b],weight,days});
    }
    return {incoming,outgoing};
  }
  const direction=pair=>inward?pair.incoming:pair.outgoing;
  const otherCity=edge=>inward?edge.from:edge.to;
  let cycleFrame=false;
  function observations(tick=false){
    const item=catalog.periods.find(p=>p.year===$("obs-year").value&&p.season===$("obs-season").value);
    const previous=observed?partner:null;
    const city=observed?focus:null;
    if(!observed){
      inward=false;
      nodes=catalog.points.map(([code,name,x,y],id)=>({code,name,x,y,id,v:vector(x*rad,y*rad)}));
      $("place").replaceChildren(...nodes.map(n=>new Option(n.name+" · "+n.code,n.id)));
      $("obs-toolbar").classList.remove("sample");
      $("obs-toolbar").hidden=$("obs-info").hidden=false;
      $("obs-return").hidden=true;
      $("city-lookup").hidden=$("map-tools").hidden=$("map-note").hidden=false;
      $("sample-help").hidden=true;
      $("findings").hidden=!study;
      $("geo-tools").hidden=!geo;
      $("atlas").classList.add("measured");
    }
    observed=item;
    if(!tick)report?.stop();
    if(report)sideB=report.period(item);
    $("atlas").classList.toggle("split-view",!!sideB);
    $("orbit-b").hidden=$("columns-ab").hidden=!sideB;
    $("sample-flag").textContent=sideB?"A   "+item.from+" – "+item.to:"Driving share · 实驾份额 ‰";
    if(sideB)$("date-b").textContent="B   "+sideB.from+" – "+sideB.to;
    const span=p=>p.from+" — "+p.to+"　·　"+nodes.length+" cities / 城　·　"+number(p.count)+" directed links / 条达标有向联系";
    $("obs-window").textContent=sideB?"A   "+span(item)+"\nB   "+span(sideB):span(item);
    $("file-note").textContent="";
    cycleFrame=tick;
    select(city||nodes.find(n=>n.code===610100)||nodes[0],previous);
    cycleFrame=false;
    if(sideB&&(secondBase.width!==view.width||secondBase.height!==view.height))size();
  }
  function initCatalog(){
    if(!catalog)return false;
    initStudy();
    if(study?.story)report=createMobilityReport({
      catalog,study,dataFor,node,$,motion,linksFor,
      openWindow(item,tick=false){
        $("obs-year").value=item.year;$("obs-season").value=item.season;
        observations(tick);
      },
      showCity(id){select(nodes[id]);},
      showPair(id){setPartner(id,true);},
      getPeriod(){return observed;},
      getDirection(){return inward;},
      showFinding(i){studyTab(i);}
    });
    const years=[...new Set(catalog.periods.map(p=>p.year))].sort().reverse();
    $("obs-year").replaceChildren(...years.map(y=>new Option(y,y)));
    $("obs-season").value="十月";
    $("obs-year").onchange=$("obs-season").onchange=$("obs-return").onclick=()=>{pending++;observations();};
    $("obs-limit").onchange=()=>update(true);
    observations();
    return true;
  }
  function range(){
    if(!observed)return;
    sideBEdges=sideB?direction(linksFor(sideB,focus.id)):[];
    const available=direction(focus).concat(sideBEdges);
    topWeight=max(0,...available.map(e=>e.weight))||1;
    $("cutoff").max=topWeight;
    $("cutoff").step=topWeight/1000;
    $("cutoff").value=0;
  }
  function select(node,keep=null){
    const changed=focus!==node;
    focus=node;hover=null;partner=keep;
    $("place").value=node.id;
    if(observed) {
      Object.assign(focus,linksFor(observed,node.id));
      if(changed)$("partner").replaceChildren(...nodes.filter(n=>n!==node).map(n=>new Option(n.name+" · "+n.code,n.id)));
      $("obs-zone").disabled=!zones[focus.code];
      if(!zones[focus.code])$("obs-zone").value="all";
    }
    range();
    update(!cycleFrame,true);
  }
  function fit(){
    stopWheel();
    if(!W||!H)return;
    if(observed&&world){lon=104*rad;lat=30*rad;zoom=1;return;}
    if(summaryOnly){
      lon=105*rad;lat=35*rad;
      zoom=world?1:clamp(min((W-20)/1.04,(H-78)/.75)/(min(W,H)*.425),1,2.75);
      return;
    }
    lon=focus.x*rad;lat=focus.y*rad;
    if(observed&&national){
      lon=104*rad;lat=30*rad;
      zoom=clamp(min((W-44)/1.15,(H-102)/.94)/(min(W,H)*.425),1,2.35);
      return;
    }
    if(observed&&chosen.length){
      const points=[focus,...chosen.map(r=>r.other)];
      const xs=points.map(n=>n.x),ys=points.map(n=>n.y);
      lon=(min(...xs)+max(...xs))*rad/2;lat=(min(...ys)+max(...ys))*rad/2;
      const factors=points.map(({v:[x,y,z]})=>{
        const u=x*cos(lon)-z*sin(lon),v=y*cos(lat)-(x*sin(lon)+z*cos(lon))*sin(lat);
        return max(Math.abs(u)/max(60,W/2-58),Math.abs(v)/max(60,H/2-84));
      });
      zoom=clamp(1/(max(...factors,.00001)*min(W,H)*.425),1,135);
      return;
    }
    const targets=nodes.filter(n=>n!==focus);
    const gaps=targets.map(n=>acos(clamp(n.v.reduce((sum,c,j)=>sum+c*focus.v[j],0),-1,1))).sort((a,b)=>a-b);
    const extent=gaps[Math.floor(gaps.length*.8)];
    zoom=clamp(.84/max(.002,extent),1,observed?70:300);
  }
  function update(refit=false,refresh=false){
    const threshold=+$("cutoff").value;
    $("amount").textContent=observed?threshold.toFixed(4)+"‰":number(threshold);
    ink=inward?"#ffc17c":"#74daff";
    $("atlas").style.setProperty("--link",ink);
    $("inbound").setAttribute("aria-pressed",String(inward));
    $("outbound").setAttribute("aria-pressed",String(!inward));
    const region=observed&&study?$("obs-zone").value:"all";
    // Match by city identity before thresholding, ranking or setting widths.
    // An absent direction stays absent, including for the B − A column.
    const links=new Map();
    for(const e of direction(focus))links.set(otherCity(e),{a:e});
    for(const e of sideBEdges){
      const n=otherCity(e);
      if(!links.has(n))links.set(n,{});
      links.get(n).b=e;
    }
    const matches=[];
    for(const [other,{a,b}] of links){
      const peak=max(a?.weight??-Infinity,b?.weight??-Infinity);
      if(peak>=threshold&&(region==="all"||sameZone(focus,other)===(region==="in")))
        matches.push({a,b,other,peak});
    }
    matches.sort((a,b)=>b.peak-a.peak||a.other.id-b.other.id);
    chosen=matches.slice(0,observed?+$("obs-limit").value:matches.length)
      .map(r=>({...r,weight:r.a?.weight,days:r.a?.days,path:arc(r.a||r.b)}));
    mirror=sideB?chosen.filter(r=>r.b).map(r=>({other:r.other,path:r.path,weight:r.b.weight})):[];
    if(observed){
      if(partner==null){
        const links=[...focus.outgoing,...focus.incoming];
        const top=links.sort((a,b)=>b.weight-a.weight)[0];
        partner=chosen[0]?.other.id ?? (top && (top.from===focus?top.to:top.from).id);
      }
      $("partner").value=partner??"";
      $("swap").disabled=partner==null;
      $("pair-content").hidden=partner==null;
      $("pair-empty").hidden=partner!=null;
      if(refresh)compare();
      $("layer-city").textContent=focus.name;
      $("map-note").textContent=focus.name+" · "+(inward?"In / 流入":"Out / 流出");
      $("map-note").title="Arrow keys or drag to rotate / 方向键或拖动旋转";
      $("note-b").textContent=$("map-note").textContent;
      report?.profile(focus,observed,sideB);
    }
    if(refit)fit();
    const sum=observed?0:chosen.reduce((s,e)=>s+e.weight,0);
    $("route-count").textContent=observed?"Links "+chosen.length+" / "+matches.length+" · Share ‰ / 份额":chosen.length+" links / 条   ·   Σ "+number(sum);
    $("routes").replaceChildren();
    $("routes").scrollTop=0;
    if(!chosen.length)$("routes").textContent="No qualifying links / 无达标记录";
    for(const r of chosen){
      const li=document.createElement("li"),b=document.createElement("button"),label=document.createElement("span");
      b.className="route";b.type="button";b.style.setProperty("--pct",(100*r.peak/topWeight)+"%");
      label.textContent=(inward?"← ":"→ ")+r.other.name;
      if(sideB){
        const delta=r.a&&r.b?r.b.weight-r.a.weight:null;
        const value=e=>e?e.weight.toFixed(4):"—";
        b.append(label,node("span",null,value(r.a)),node("span",null,value(r.b)),
          node("span",delta>0?"rise":delta<0?"fall":"",delta==null?"—":(delta>0?"+":"")+delta.toFixed(4)));
        b.title=r.other.name+"　A "+value(r.a)+"　B "+value(r.b)+" (‰)";
      }else{
        b.append(label,document.createTextNode(observed?r.weight.toFixed(4)+"‰":number(r.weight)));
        b.title=r.other.name+" · "+r.weight+(observed?"‰ · "+r.days+"/14 days / 天":"");
      }
      if(observed){
        b.dataset.id=r.other.id;
        b.setAttribute("aria-pressed",String(r.other.id===partner));
        b.onmouseenter=()=>{hover=r.other;redraw();};
        b.onmouseleave=()=>{hover=null;redraw();};
        b.onclick=()=>setPartner(r.other.id,true);
      }else b.onclick=()=>{select(r.other);$("place").focus({preventScroll:true});};
      li.append(b);$("routes").append(li);
    }
    redraw();
  }
  function load(data,sample){
    observed=sideB=null;sideBEdges=[];
    if(catalog){
      report?.suspend();
      $("geo-tools").hidden=true;
      $("atlas").classList.remove("split-view");
      $("orbit-b").hidden=$("columns-ab").hidden=true;
      $("obs-toolbar").classList.add("sample");
      $("obs-info").hidden=$("map-tools").hidden=$("map-note").hidden=$("city-lookup").hidden=true;
      $("city-search").parentElement.hidden=true;
      $("city-lookup").setAttribute("aria-expanded","false");
      $("sample-help").hidden=$("obs-return").hidden=false;
      $("atlas").classList.remove("measured");
    }
    nodes=data.nodes;
    $("place").replaceChildren(...nodes.map(n=>new Option(n.name,n.id)));
    topWeight=Math.max(...data.links.map(e=>e.weight));
    $("cutoff").max=topWeight;
    $("cutoff").step=data.links.every(e=>Number.isInteger(e.weight))&&topWeight<2000?1:topWeight/1000;
    $("cutoff").value=0;
    inward=false;
    $("sample-flag").textContent=sample?"Simulation / 虚构城市 · 模拟数据":"Local CSV / 本地数据";
    select(nodes[0]);
  }
  $("place").onchange=e=>select(nodes[+e.target.value]);
  $("cutoff").oninput=()=>update();
  $("outbound").onclick=()=>{inward=false;range();update(!!observed);};
  $("inbound").onclick=()=>{inward=true;range();update(!!observed);};
  // Invert the orthographic projection at the pointer, then solve for
  // the new camera centre that leaves that point in the same screen pixel.
  let wheelFrame=0, wheelGoal=1, wheelTime=0, anchorX=0, anchorY=0;
  function stopWheel(){
    cancelAnimationFrame(wheelFrame);
    wheelFrame=0;
  }
  function zoomAt(next,x,y){
    const a=x/R,b=y/R,c=a*zoom/next,d=b*zoom/next;
    const r0=1-a*a-b*b,r1=1-c*c-d*d;
    // The empty sky and the far rim have no stable surface point to lock to.
    if(r0>.001&&r1>.001){
      const z=Math.sqrt(r0);
      const north=b*cos(lat)+z*sin(lat),forward=z*cos(lat)-b*sin(lat);
      const square=1-c*c-north*north;
      if(square>.000001){
        const projected=Math.sign(forward)*Math.sqrt(square);
        const angle=atan2(north,projected)-atan2(d,Math.sqrt(r1));
        if(Math.abs(angle)<PI/2){
          lon+=atan2(a,forward)-atan2(c,projected);
          lat=angle;
        }
      }
    }
    zoom=next;
    redraw();
  }
  function wheelTick(now){
    const dt=clamp(now-wheelTime,1,64);
    const diff=Math.log(wheelGoal/zoom);
    wheelTime=now;
    const end=motion.matches||Math.abs(diff)<.001;
    zoomAt(end?wheelGoal:zoom*Math.exp(diff*(1-Math.exp(-dt/38))),anchorX,anchorY);
    wheelFrame=end?0:requestAnimationFrame(wheelTick);
  }
  const zoomLimit=summaryOnly?10:500;
  $("plus").onclick=()=>{stopWheel();zoomAt(min(zoomLimit,zoom*1.3),0,0);};
  $("minus").onclick=()=>{stopWheel();zoomAt(max(.65,zoom/1.3),0,0);};
  if($("map-tools")){
    $("national-view").onclick=()=>setView(true);
    $("world-view").onclick=()=>setView(true,true);
    $("world-view").hidden=!geo;
  }
  $("center").onclick=()=>{if(summaryOnly)setView(true,world);else if(observed)setView(false);else select(focus);};
  $("orbit-play").onclick=()=>{paused=!paused;play();};
  function bindCamera(view){
    view.addEventListener("wheel",e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||!e.deltaY||!R||drag)return;
      const unit=e.deltaMode===1?32:e.deltaMode===2?H:1;
      const step=clamp(e.deltaY*unit,-180,180);
      const start=wheelFrame?wheelGoal:zoom;
      const next=clamp(start*Math.exp(-.002*step),.65,zoomLimit);
      if(next===start)return;
      e.preventDefault();
      const bounds=view.getBoundingClientRect();
      anchorX=e.clientX-bounds.left-cx;
      anchorY=cy-(e.clientY-bounds.top);
      wheelGoal=next;
      if(!wheelFrame){
        wheelTime=performance.now()-8;
        wheelFrame=requestAnimationFrame(wheelTick);
      }
    },{passive:false});
    const pick=e=>{
      const r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      let near=16,node=null;
      for(const o of positions){
        const d=hypot(o.p[0]-x,o.p[1]-y);
        if(d<near){node=o.node;near=d;}
      }
      return node;
    };
    view.onpointerdown=e=>{
      if(drag)return;
      stopWheel();
      drag={x:e.clientX,y:e.clientY,lon,lat,id:e.pointerId,moved:false};
      view.setPointerCapture(e.pointerId);
    };
    view.onpointermove=e=>{
      if(!drag){
        const n=pick(e);
        if(n!==hover){hover=n;view.style.cursor=hover?"pointer":"";redraw();}
      }else if(e.pointerId===drag.id){
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(hypot(dx,dy)>4)drag.moved=true;
        if(!drag.moved)return;
        hover=null;lon=drag.lon-dx/R;lat=clamp(drag.lat+dy/R,-PI/2,PI/2);
        redraw();
      }
    };
    view.onpointerup=e=>{
      if(drag&&drag.id===e.pointerId){
        const n=!drag.moved&&pick(e);
        drag=null;
        if(n)select(n);
      }
    };
    view.onpointercancel=view.onlostpointercapture=()=>{drag=null;};
    view.onpointerleave=()=>{if(hover){hover=null;redraw();}};
    view.onkeydown=e=>{
      const step=.13/zoom;
      if(e.key==="ArrowUp")lat+=step;
      else if(e.key==="ArrowDown")lat-=step;
      else if(e.key==="ArrowLeft")lon-=step;
      else if(e.key==="ArrowRight")lon+=step;
      else return;
      e.preventDefault();stopWheel();lat=clamp(lat,-PI/2,PI/2);redraw();
    };
  }
  bindCamera(view);
  if(otherView)bindCamera(otherView);
  $("get-csv").onclick=()=>{
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob(["\ufeff",demo],{type:"text/csv;charset=utf-8"}));
    link.download="simulated-flows.csv";link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  let pending=0;
  $("read-csv").onclick=()=>$("upload").click();
  $("upload").onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const token=++pending;
    e.target.value="";
    try{
      if(file.size>2000000)throw Error("File exceeds 2 MB. / 文件超过 2 MB");
      const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
      if(token!==pending)return;
      const data=parse(text);
      load(data,false);
      $("file-note").textContent=data.nodes.length+" cities · "+data.links.length+" directed links / "+data.nodes.length+" 个城市 · "+data.links.length+" 条有向联系";
    }catch(err){
      if(token===pending)$("file-note").textContent="Import failed. / 未导入 "+(err instanceof TypeError?"Use UTF-8. / 请使用 UTF-8":err.message);
    }
  };
  $("restore").onclick=()=>{pending++;load(parse(demo),true);$("file-note").textContent="Simulation restored. / 已恢复模拟数据";};
  motion.addEventListener("change",e=>{if(e.matches){paused=true;play();}});
  document.addEventListener("visibilitychange",play);
  if(summaryOnly){
    mountSummary($);
    initFindings();
    setView(true);
    mountFlowPlate($,setView,layer=>{
      networkLayer=layer;
      mapKey="";
      redraw();
    });
    const deepLink=()=>{
      const id=location.hash.slice(1);
      if(id==="holiday-table")studyTab(3);
      if(id==="method")$("method").open=true;
      if(["holiday-table","explorer","method","findings"].includes(id)){
        requestAnimationFrame(()=>$(id==="holiday-table"?"findings":id).scrollIntoView({block:"start",behavior:"instant"}));
      }
    };
    window.addEventListener("hashchange",deepLink);
    deepLink();
  }else if(!initCatalog())load(parse(demo),true);
  size();play();
  new ResizeObserver(size).observe(view);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;play();}).observe(view.closest(".twin-maps")||view);
})();

})();
