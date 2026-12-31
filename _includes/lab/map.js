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
