// One continuous point field. All distances (including depth) share the same
// unit. A wider frame exposes more of the stream on each side of the crest.
(() => {
  "use strict";
  const canvas=document.getElementById("current"),button=document.getElementById("motion");
  const ctx=canvas?.getContext("2d",{alpha:false});
  if(!ctx||!button)return;
  const {min,round,sqrt}=Math;
  const hero=canvas.closest(".hero"),copy=hero.querySelector(".bio,.section-caption");
  const compact=hero.classList.contains("section-hero");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const phone=matchMedia("(max-width:740px)");
  const speed=.42;
  let visible=true,paused=reduced.matches,raf=0,last=0,t=0;
  try { paused ||= localStorage.getItem("wyh-motion")==="paused"; } catch(_) {}

  // Preserve the five original folds, particle seeds and velocity from 0dc8df7.
  function createScene(compact) {
    const {sin,cos,exp,PI,min,max,sqrt}=Math;
    const unit=540,bands=5,rows=21;
    let w,h,scale,cssScale,x0,y0,tail,left,right,cols,mesh,level,rgba;
    let wide,bioRight,bioBottom;
    let stride=1,version=-1;
    let seed=83432;
    function rand(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const bell=()=>rand()+rand()+rand()-1.5;
    function ease(a,b,x){
      const f=min(1,max(0,(x-a)/(b-a)));
      return f*f*(3-2*f);
    }
    // Keep the low stream continuous and dim only the light crossing the bio.
    function lightAt(x,y){
      if(!wide)return 1;
      const side=ease(-18,116,(x-bioRight)/scale);
      const bottom=ease(-46,56,(y-bioBottom)/scale);
      return 1-.98*wide*(1-side)*(1-bottom);
    }
    const colors=[[32,77,222],[57,105,255],[80,146,255],[107,205,255],
                  [151,154,255],[131,165,255],[181,212,255],[232,250,255]].map(palette);
    const dust=[],fibers=[];
    for(let m=0;m<(compact?37000:59000);m++){
      const k=Math.floor(rand()*bands),f=rand(),size=rand();
      const color=f>.983?7:f>.87?6:k===2&&f>.38?4:k===3?3:Math.floor(rand()*3);
      const spread=.003+.032*rand()**4+.145*rand()**10;
      const u=rand(),v=rand(),rate=(.016+.024*rand())*(.74+.1*k);
      const length=size>.99?1.28+rand()*.76:.38+.87*rand()**2;
      const a=bell()*spread,b=bell()*spread,phase=rand()*2*PI;
      dust.push({k,color,u,v,rate,size:length,a,b,sin:sin(phase),cos:cos(phase)});
    }
    for(let m=0;m<106;m++)fibers.push({k:m%bands,v:rand(),gain:.020+rand()*.060});

    // Five folds share a moving backbone. Each elliptical cross section rotates
    // in 3D, so nearby and distant filaments trade places as they advect.
    function deform(mesh,t,begin=0,end=cols+1){
      for(let i=begin;i<end;i++){
        const u=left+(right-left)*i/cols;
        const rise=ease(-.78,.025,u+.024*sin(t*.41));
        const fan=ease(-.70,-.11,u);
        const crest=exp(-((u-.02)**2)*5.4);
        const swell=sin(6.15*u-.47*t);
        const lead=tail+.029*sin(4.9*u-.34*t)+.012*sin(11*u+.4*t);
        const bend=-.045-.155*sin(4.4*u+.52*sin(.3*t))+.032*sin(9*u-.46*t+.95);
        const axis=lead+(bend-lead)*rise;
        level[i]=.21+.79*ease(-.64,-.16,u);
        for(let k=0;k<bands;k++){
          const phase=1.22*k;
          const turn=phase+7.7*u+.54*t+.9*sin(6.4*u-.51*t+phase);
          const dir=cos(turn);
          const knot=exp(-((u-.055-.053*sin(.32*t))**2)*31);
          const r=(.035+.068*fan+.062*crest)*(1+.15*cos(9*u-.51*t+phase))*(1-(k<3 ? .71 : .08)*knot);
          const y=axis+(.016+.129*fan)*(1-(k<3 ? .92 : .14)*knot)*sin(phase+4.7*u+.36*t)+.018*swell;
          const z=.41*dir+.14*sin(9*u+.48*t+phase);
          const x=u+.065*fan*cos(7*u+.3*t+phase);
          const twist=11*u+phase*2+.65*t+.42*sin(15*u+phase-.42*t);
          for(let j=0;j<rows;j++){
            const v=j/(rows-1)-.5;
            const a=twist+v*4.36+.62*sin(26*u+v*5-.54*t+phase);
            const radius=r*(1+.31*v+.21*sin(21*u+8*v+t*.48));
            const depth=z+radius*(1.31*cos(a)+v*.5);
            const p=1/(1-.23*depth);
            let xx=x+radius*(.48*cos(a)+.35*v);
            let yy=y+radius*(.86*sin(a)+.72*v);
            // Small eddies turn with the flow, continuous across the full width.
            xx+=radius*(.11*sin(22*yy+6*depth+t*.54)+.018*cos(67*u-13*v+t));
            yy+=radius*(.15*sin(21*xx+5*depth-.59*t)+.044*sin(59*xx+12*yy-.8*t)+.015*sin(122*xx+22*depth+t));
            const s=3*((k*(cols+1)+i)*rows+j);
            mesh[s]=unit*xx*(1+(p-1)*crest);
            mesh[s+1]=unit*yy*(1+(p-1)*fan);
            mesh[s+2]=p;
          }
        }
      }
    }

    // Interpolate short intervals of the original flow, so the 3D mesh does
    // not need tens of thousands of trigonometric evaluations on every tick.
    const step=.055;
    let first,second,next,ready,start;
    function surface(t){
      if(t<start || t>=start+step*2){
        start=t;
        deform(first,t);
        deform(second,t+step);
        ready=0;
      }else if(t>=start+step){
        deform(next,start+2*step,ready);
        const swap=first;first=second;second=next;next=swap;
        start+=step;ready=0;
      }
      // Spread preparation of the next surface across several animation ticks.
      if(ready<=cols){
        const end=min(cols+1,ready+Math.ceil((cols+1)/4));
        deform(next,start+2*step,ready,end);
        ready=end;
      }
      const weight=(t-start)/step;
      for(let i=0;i<mesh.length;i++)mesh[i]=first[i]+weight*(second[i]-first[i]);
    }

    // Accumulate only the actual threads and points. There are no large
    // transparent sprites or additive canvas layers to wash out the dark sky.
    // Precompute fractional coverage, then saturate red-blue and green independently.
    function palette(rgb){
      const table=new Uint32Array(1025);
      for(let i=0;i<table.length;i++){
        const t=i/1024;
        table[i]=Math.round(rgb[0]*t)|(Math.round(rgb[1]*t)<<8)|(Math.round(rgb[2]*t)<<16);
      }
      return table;
    }
    function add(p,c,a){
      const index=p>>>2,rgb=rgba[index],addend=c[(a*1024+.5)|0];
      const rb=(rgb&0xff00ff)+(addend&0xff00ff);
      const green=(rgb&0xff00)+(addend&0xff00);
      rgba[index]=0xff000000|((rb|((rb&0x1000100)*255>>>8))&0xff00ff)|min(0xff00,green);
    }
    function dot(x,y,c,gain){
      if(x<0||y<0||x>=w-1||y>=h-1)return;
      const i=x|0,j=y|0,p=4*(j*w+i),u=x-i,v=y-j;
      add(p,c,(1-u)*(1-v)*gain);
      add(p+4,c,u*(1-v)*gain);
      add(p+4*w,c,(1-u)*v*gain);
      add(p+4*w+4,c,u*v*gain);
    }
    // Estimate local density on a sparse grid. Only the blue component gets
    // a strong lift, confined to the path of the five folded ribbons.
    const tint=Array.from({length:80},(_,i)=>(i<<16)+(Math.round(i*.28)<<8)+Math.round(i*.025));
    function ribbons(sky){
      const block=max(8,Math.round(scale*18)),nx=Math.ceil(w/block)+2,ny=Math.ceil(h/block)+2;
      const water=new Float32Array(nx*ny);
      for(let k=0;k<bands;k++){
        for(let i=0;i<=cols;i++){
          const weight=level[i]*level[i];
          if(weight<.06)continue;
          for(let j=2;j<rows;j+=4){
            const s=3*((k*(cols+1)+i)*rows+j);
            const x=(x0+scale*mesh[s])/block,y=(y0+scale*mesh[s+1])/block;
            if(x<0||x>=nx-1||y<0||y>=ny-1)continue;
            const a=x|0,b=y|0,u=x-a,v=y-b,p=b*nx+a;
            water[p]+=weight*(1-u)*(1-v);water[p+1]+=weight*u*(1-v);
            water[p+nx]+=weight*(1-u)*v;water[p+nx+1]+=weight*u*v;
          }
        }
      }
      for(let i=0;i<water.length;i++)water[i]=79*water[i]/(15+water[i])*lightAt(i%nx*block,Math.floor(i/nx)*block);
      for(let y=0;y<h;y++){
        const k=y/block,j=k|0,v=k-j;
        for(let x=0,p=j*nx;x<w;x+=block,p++){
          const left=water[p]+v*(water[p+nx]-water[p]);
          const right=water[p+1]+v*(water[p+nx+1]-water[p+1]);
          if(left+right<1)continue;
          const start=y*w+x,step=(right-left)/block,end=start+min(block,w-x);
          let color=left;
          for(let pos=start;pos<end;pos++,color+=step)rgba[pos]=sky+tint[color|0];
        }
      }
    }

    function threads(){
      for(const f of fibers){
        const v=f.v*(rows-1),j=v|0,b=v-j;
        const color=f.k===2?colors[4]:colors[2];
        const light=.66*scale*f.gain;
        let lastX,lastY;
        for(let i=0;i<=cols;i++){
          const s=3*((f.k*(cols+1)+i)*rows+j);
          const x=x0+scale*(mesh[s]+b*(mesh[s+3]-mesh[s]));
          const y=y0+scale*(mesh[s+1]+b*(mesh[s+4]-mesh[s+1]));
          if(i && Math.max(x,lastX)>=0 && min(x,lastX)<w && Math.max(y,lastY)>=0 && min(y,lastY)<h){
            const dx=x-lastX,dy=y-lastY;
            const distance=sqrt(dx*dx+dy*dy);
            const count=Math.ceil(distance);
            const gain=light*distance/count*lightAt(x,y),stepX=dx/count,stepY=dy/count;
            for(let n=0;n<count;n++)dot(lastX+stepX*n,lastY+stepY*n,color,gain);
          }
          lastX=x;lastY=y;
        }
      }
    }
    function sample(s,a,b){
      const end=s+3*rows;
      const p=mesh[s]+(mesh[s+3]-mesh[s])*b;
      return p+(mesh[end]+(mesh[end+3]-mesh[end])*b-p)*a;
    }
    // A tiny, blue glint only on the brightest individual stars.
    const blue=palette([104,166,255]);
    function glint(x,y,r,gain){
      const reach=min(12,r*3.3);
      for(let j=max(0,Math.ceil(y-reach));j<=min(h-1,y+reach);j++){
        for(let i=max(0,Math.ceil(x-reach));i<=min(w-1,x+reach);i++){
          const k=1-sqrt((x-i)**2+(y-j)**2)/reach;
          if(k>0)add(4*(j*w+i),blue,gain*k*k*k);
        }
      }
    }
    function particles(t){
      const span=right-left,sizeGain=min(1.58,max(1,1/cssScale));
      const alpha=stride===1 ? .94 : 1;
      const c1=.2*cos(t*.64),s1=.2*sin(t*.64),c2=.27*cos(t*.57),s2=.27*sin(t*.57);
      for(let n=0;n<dust.length;n+=stride){
        const q=dust[n];
        const u=((q.u+t*q.rate/span)%1)*cols,v=q.v*(rows-1);
        const i=u|0,j=v|0,a=u-i,b=v-j;
        const s=3*((q.k*(cols+1)+i)*rows+j);
        const x=x0+scale*(sample(s,a,b)+unit*q.a*(.88+c1*q.cos-s1*q.sin));
        if(x < -16||x>w+16)continue;
        const y=y0+scale*(sample(s+1,a,b)+unit*q.b*(1+s2*q.cos+c2*q.sin));
        if(y < -16||y>h+16)continue;
        const r=scale*q.size*mesh[s+2]*sizeGain*(.66+.59*level[i]);
        const gain=alpha*level[i]*lightAt(x,y),color=colors[q.color];
        if(r<=1){
          dot(x+r*.5-.5,y+r*.5-.5,color,gain*r*r);
        }else{
          // Exact pixel coverage keeps the particles sharp at fractional zoom.
          for(let py=max(0,y|0);py<min(h,y+r);py++){
            const amount=gain*(min(y+r,py+1)-max(y,py));
            for(let px=max(0,x|0);px<min(w,x+r);px++){
              add((py*w+px)*4,color,amount*(min(x+r,px+1)-max(x,px)));
            }
          }
        }
        if(q.size>1.4)glint(x,y,r,gain*.86);
      }
    }

    function resize(view){
      const {width,height,edge,foot,small,dpr}=view;
      w=view.w;h=view.h;
      version=view.version;
      wide=compact?0:ease(1440,1680,width);
      bioRight=edge*dpr;
      bioBottom=(height-foot)*dpr;
      if(small){
        cssScale=min(width*.59,foot*1.09)/unit;
        x0=width*.59;
        y0=height-foot*.50;
      }else{
        const free=width-edge;
        cssScale=min(free*.94,height*(compact?1.22:1.04),compact?435:680)/unit;
        // Ease into the wide homepage composition. Limit the shift beyond
        // 2560px so an ultrawide monitor cannot put the crest over the bio.
        const margin=compact?0:max(0,view.inset-60);
        const shift=.15*min(width,2560)*wide;
        x0=edge+.54*(free-margin)-shift;
        y0=height*(compact ? .53 : .50);
      }
      const span=unit*cssScale;
      // Keeping the same scalar for both axes preserves the field on rotation.
      tail=(height-min(foot*.58,span*.16)-y0)/span;
      left=-x0/span-.22;right=(width-x0)/span+.22;
      scale=cssScale*dpr;
      x0*=dpr;y0*=dpr;
      cols=min(660,Math.ceil((right-left)*119));
      mesh=new Float32Array(bands*(cols+1)*rows*3);
      first=new Float32Array(mesh.length);
      second=new Float32Array(mesh.length);
      next=new Float32Array(mesh.length);
      start=-Infinity;
      level=new Float32Array(cols+1);
      stride=small?3:1;
    }
    return (view,t,buffer)=>{
      if(view.version!==version)resize(view);
      if(buffer?.byteLength!==4*w*h)buffer=new ArrayBuffer(4*w*h);
      rgba=new Uint32Array(buffer);
      rgba.fill(view.sky);
      surface(t);
      ribbons(view.sky);
      threads();
      particles(t);
      return buffer;
    };
  }

  function runWorker(create) {
    let draw;
    self.onmessage=({data:{view,time,serial,buffer}})=>{
      draw ||= create(view.compact);
      const pixels=draw(view,time,buffer);
      self.postMessage({pixels,serial,version:view.version},[pixels]);
    };
  }

  const color=getComputedStyle(hero).backgroundColor.match(/\d+/g).slice(0,3);
  const sky=new Uint32Array(new Uint8Array([...color,255]).buffer)[0];
  let view,serial=0,worker=null,busy=false,hasFrame=false,drawHere,buffer;
  function present(pixels){
    const image=new ImageData(new Uint8ClampedArray(pixels),view.w,view.h);
    ctx.putImageData(image,0,0);
    hasFrame=true;
  }
  function fallback(){
    worker?.terminate();
    worker=null;
    busy=false;
    drawHere ||= createScene(compact);
    if(view)render();
  }
  function startWorker(){
    if(worker)return;
    if(!window.Worker){fallback();return;}
    // Bundle the original geometry with its renderer for offline file:// pages.
    const source="("+runWorker.toString()+")("+createScene.toString()+");";
    const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
    try {
      worker=new Worker(url);
      worker.onerror=event=>{event.preventDefault();fallback();};
      worker.onmessage=({data:{pixels,serial:ticket,version}})=>{
        busy=false;
        buffer=pixels;
        if(version!==view.version){render();return;}
        if(ticket===serial||!hasFrame)present(pixels);
      };
    }catch(_){fallback();}
    finally {URL.revokeObjectURL(url);}
  }
  function render(){
    if(worker){
      if(busy)return;
      // Reuse the same buffer. Never queue stale animation frames.
      busy=true;
      worker.postMessage({view,time:t,serial,buffer},buffer?[buffer]:[]);
      buffer=null;
    }else{
      drawHere ||= createScene(compact);
      buffer=drawHere(view,t,buffer);
      present(buffer);
    }
  }
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const bounds=canvas.getBoundingClientRect(),rect=copy.getBoundingClientRect();
    const dpr=min(devicePixelRatio||1,2,sqrt(2400000/(width*height)));
    const edge=rect.right-bounds.left,foot=bounds.bottom-rect.bottom;
    const inset=rect.left-bounds.left;
    if(view&&view.width===width&&view.height===height&&view.dpr===dpr&&view.edge===edge&&view.inset===inset&&view.foot===foot)return;
    const w=round(width*dpr),h=round(height*dpr);
    view={width,height,dpr,edge,inset,foot,w,h,sky,small:phone.matches,compact,version:(view?.version||0)+1};
    canvas.width=w;canvas.height=h;
    hasFrame=false;
    render();
  }
  function frame(now){
    const interval=worker?1000/60:1000/30;
    if(view&&!busy&&now-last>=interval-1){
      if(last)t+=speed*min(80,now-last)/1000;
      last=now;
      render();
    }
    raf=requestAnimationFrame(frame);
  }
  function update(){
    cancelAnimationFrame(raf);last=0;
    if(!paused && visible && !document.hidden){
      startWorker();
      raf=requestAnimationFrame(frame);
    }
    else serial++;
    const label=paused?"Play animation / 播放动效":"Pause animation / 暂停动效";
    button.title=label;
    button.setAttribute("aria-label",label);
    button.setAttribute("aria-pressed",String(paused));
  }
  button.onclick=()=>{
    paused=!paused;
    try { localStorage.setItem("wyh-motion",paused?"paused":"playing"); } catch(_) {}
    update();
  };
  reduced.addEventListener("change",e=>{if(e.matches){paused=true;update();}});
  document.addEventListener("visibilitychange",update);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(copy);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(canvas);
  if(!paused)startWorker();
  resize();button.hidden=false;update();
})();
