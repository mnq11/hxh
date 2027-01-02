/* العالم كله مجسّماً (#/places/3d): تضاريس فوق بيانات map_data.js نفسها، فلا موقع هنا غير ما في الخريطة المسطحة.
   يُحمَّل عند الطلب من map.js. السواحل والألوان من geo()، والأسماء HTML بأصناف map.css. */
(function(){
'use strict';
const D=document, M=window.HXH_MAP, W3=()=>window.HXH_WORLDMAP.lib, X=()=>window.HXH_CTX, E=id=>X().E[id], P=M.P, esc=s=>X().esc(String(s));
const FOV=40, TAN=Math.tan(FOV*Math.PI/360), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* سلاسل الجبال كما تظهر في خريطة العالم: [نقاط المحور، العرض، الارتفاع] */
const RIDGES=[
 [[[322,132],[372,82],[438,68],[492,100],[522,150],[566,196]],17,24],
 [[[214,158],[226,240],[218,300],[204,368],[250,378]],13,19],
 [[[208,498],[268,528],[340,556],[424,566],[502,548],[566,514]],20,24],
 [[[1184,86],[1212,170],[1248,250],[1284,330],[1300,388]],22,27], [[[1028,366],[1120,384],[1214,400],[1300,398]],19,23],
 [[[958,480],[1040,524],[1126,556],[1220,580],[1256,626],[1228,700],[1204,782]],23,26],
 [[[836,690],[880,728],[922,722],[962,684]],11,14]];
const KNOWN=[-420,-80,1520,900], FAR_BOX=[-9000,-5200,10600,6600];
const PATCH=[[396,764,530,842],[693,577,717,597.5],[197.7,584.9,201.5,587.4]];

let stopOld=null;
function view(){
  if(stopOld) stopOld();
  const L=W3(), G=L.geo(), T=window.THREE;
  X().setTitle('العالم ثلاثي الأبعاد');
  const places=Object.keys(P).filter(id=>id[0]!=='@'&&!L.late(id)), hid=Object.keys(P).filter(id=>id[0]!=='@').length-places.length;
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/places">الأماكن</a> › ثلاثي الأبعاد</div><div class="ng-top"><h1>العالم ثلاثي الأبعاد</h1><p class="lead">${places.length} مكاناً في مواقعها من الخريطة. اسحب للتحريك، وبالزر الأيمن للتدوير، وقرّب بالعجلة أو بإصبعين حتى شوارع يورك نيو.</p></div>
  <p class="mp-3d"><a class="btn" href="#/places/arc1">أرك امتحان الصيادين بمقياس حقيقي</a></p>
  <div class="mp w3"><div class="mp-top"><div class="mp-f"><select id="w3-go" aria-label="اذهب إلى مكان"><option value="">اذهب إلى مكان…</option>${M.REGIONS.map(([t,roots])=>{ const tree=id=>[id,...places.filter(k=>P[k][6]===id).flatMap(tree)], ids=[...new Set(roots.flatMap(tree))].filter(id=>places.includes(id)); return ids.length?`<optgroup label="${esc(t)}">${ids.map(id=>`<option value="${esc(id)}">${esc(L.full(id))}</option>`).join('')}</optgroup>`:''; }).join('')}</select></div>
   <div class="ng-seg mp-lv" role="group" aria-label="انتقل إلى">${M.LEVELS.map(l=>`<button type="button" data-k="${l.k}"${l.s&&L.late(l.s)?' disabled title="بعد الأرك الذي حددته في درع الحرق"':''}>${l.t}</button>`).join('')}</div></div>
   <div class="mp-v w3-v" tabindex="0" role="application" aria-label="العالم مجسّماً. الأسهم للتحريك، Q و E للتدوير، + و - للتقريب"><p class="w3-wait">يُبنى العالم…</p><div class="mp-l"></div><div class="mp-z"><button type="button" data-z="in" aria-label="قرّب">+</button><button type="button" data-z="out" aria-label="أبعد">−</button><button type="button" data-z="l" aria-label="أدر يساراً">↺</button><button type="button" data-z="r" aria-label="أدر يميناً">↻</button><button type="button" data-z="tilt" aria-label="بدّل زاوية النظر">◩</button></div><aside class="mp-p" hidden aria-label="المكان المختار"></aside></div>
   <p class="mp-lg"><span><i class="mp-d p1"></i>على خريطة في المصدر</span><span><i class="mp-d p2"></i>تقريبي داخل منطقته</span><span><i class="mp-d p0"></i>لا يحدد المصدر موقعه (في الإطار غرباً)</span></p></div>
  <p class="muted relnote">الارتفاعات وأشكال السواحل والمباني رسم تقريبي مبسّط، والمواقع النسبية من خريطة العالم وخرائط الدول ونصوص الأماكن.${hid?` أماكن مخفية بدرع الحرق: ${hid}.`:''}</p>`);

  const root=D.querySelector('.w3'), v=root.querySelector('.w3-v'), layer=v.querySelector('.mp-l'), card=v.querySelector('.mp-p');
  let renderer;
  try{ renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true}); }catch(_){ v.querySelector('.w3-wait').textContent='متصفحك لا يدعم العرض ثلاثي الأبعاد. استعمل الخريطة المسطحة.'; return; }
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)); v.prepend(renderer.domElement); v.querySelector('.w3-wait').remove();
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(FOV,1,.01,80000), disposables=[];
  scene.background=new T.Color('#17191d');
  scene.add(new T.HemisphereLight('#ffffff','#3a3550',.78)); const sun=new T.DirectionalLight('#fff1d8',.55); sun.position.set(-1,1.4,-.6); scene.add(sun);

  /* ── الارتفاع ── قناع اليابسة مموّه فيصير الساحل منحدراً، وفوقه السلاسل والقمم */
  const CELL=2, GW=Math.ceil((KNOWN[2]-KNOWN[0])/CELL), GH=Math.ceil((KNOWN[3]-KNOWN[1])/CELL);
  const mc=D.createElement('canvas'); mc.width=GW; mc.height=GH; const m=mc.getContext('2d',{willReadFrequently:true});
  const onMap=(c,b,w,h)=>c.setTransform(w/(b[2]-b[0]),0,0,h/(b[3]-b[1]),-b[0]*w/(b[2]-b[0]),-b[1]*h/(b[3]-b[1]));
  onMap(m,KNOWN,GW,GH); m.fillStyle='#fff'; G.faces.forEach(f=>m.fill(f.p)); m.fillStyle='#000'; G.lakes.forEach(l=>m.fill(l));
  const px=m.getImageData(0,0,GW,GH).data; let base=new Float32Array(GW*GH); for(let i=0;i<base.length;i++) base[i]=px[i*4]>127?1:0;
  const blur=(a,r,dx,dy)=>{ const o=new Float32Array(a.length); for(let y=0;y<GH;y++) for(let x=0;x<GW;x++){ let s=0; for(let k=-r;k<=r;k++) s+=a[clamp(y+k*dy,0,GH-1)*GW+clamp(x+k*dx,0,GW-1)]; o[y*GW+x]=s/(2*r+1); } return o; };
  const soft=blur(blur(base,3,1,0),3,0,1);
  const segD=(x,y,a,b)=>{ const dx=b[0]-a[0], dy=b[1]-a[1], t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1); return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy); };
  const noise=(x,y)=>.72+.28*Math.sin(x*.31+Math.sin(y*.17)*3)*Math.cos(y*.27+Math.sin(x*.13)*2)+.14*Math.sin((x+y)*.83);
  const H=new Float32Array(GW*GH);
  /* المدن والمباني لا تُبنى على قمة: تنخفض السلاسل حولها */
  const towns=places.map(id=>P[id]).filter(p=>p[4]&&(p[5]==='t'||p[5]==='b'));
  for(let j=0;j<GH;j++) for(let i=0;i<GW;i++){ const k=j*GW+i; if(!base[k]) continue; const x=KNOWN[0]+(i+.5)*CELL, y=KNOWN[1]+(j+.5)*CELL; let r=0;
    RIDGES.forEach(([pts,w,h])=>{ let d=1e9; for(let s=1;s<pts.length;s++) d=Math.min(d,segD(x,y,pts[s-1],pts[s])); if(d<w*2.4) r=Math.max(r,h*Math.exp(-(d*d)/(w*w))*noise(x,y)); });
    if(r) for(const p of towns){ const d=Math.abs(p[0]-x)<18&&Math.abs(p[1]-y)<18?Math.hypot(p[0]-x,p[1]-y):18; if(d<18) r*=clamp((d-4)/14,0,1); }
    const s=clamp((soft[k]-.45)*2,0,1); H[k]=.4+s*(3.6+r); }
  const grid=(x,y)=>{ const u=(x-KNOWN[0])/CELL-.5, w=(y-KNOWN[1])/CELL-.5, i=Math.floor(u), j=Math.floor(w); if(i<0||j<0||i>=GW-1||j>=GH-1) return 0; const a=u-i, b=w-j, k=j*GW+i; return (H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+GW]*(1-a)+H[k+GW+1]*a)*b; };
  const height=(x,y)=>{ const g=grid(x,y); if(g<=0) return 0; let h=g; M.PEAKS.forEach(([a,b,z])=>{ const d=Math.hypot(x-a,y-b)/z; if(d<1) h=Math.max(h,g+z*1.5*Math.pow(1-d,1.6)); }); return h; };

  /* ── اللوحات ── كل لوحة قطعة أرض برسمها */
  const tex=(box,w,draw)=>{ const h=Math.round(w*(box[3]-box[1])/(box[2]-box[0])), c=D.createElement('canvas'); c.width=w; c.height=h; const q=c.getContext('2d'); onMap(q,box,w,h); q.lineJoin=q.lineCap='round'; draw(q,(box[2]-box[0])/w); const t=new T.CanvasTexture(c); t.anisotropy=renderer.capabilities.getMaxAnisotropy(); disposables.push(t); return t; };
  const slab=(box,sx,sy,mat,lift,hf)=>{ const w=box[2]-box[0], h=box[3]-box[1], g=new T.PlaneGeometry(w,h,sx,sy); g.rotateX(-Math.PI/2); g.translate(box[0]+w/2,0,box[1]+h/2); const p=g.attributes.position; if(hf){ for(let i=0;i<p.count;i++) p.setY(i,hf(p.getX(i),p.getZ(i))+lift); g.computeVertexNormals(); } else g.translate(0,lift,0); const mesh=new T.Mesh(g,mat); scene.add(mesh); disposables.push(g,mat); return mesh; };
  const secret=L.late('Dark Continent');
  const shown=PATCH.filter((_,n)=>!(n===1&&L.late('Greed Island')||n===2&&L.late('Yorknew City')));
  slab(FAR_BOX,1,1,new T.MeshBasicMaterial({map:tex(FAR_BOX,2048,(c,u)=>{ const b=FAR_BOX; c.fillStyle=secret?'#132646':'#17191d'; c.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
      if(!secret){ c.lineWidth=u*1.4; c.strokeStyle='#454b57'; c.stroke(G.mt); c.strokeStyle='#33463b'; c.stroke(G.tr); c.strokeStyle='#30434f'; c.stroke(G.sw); c.fillStyle='#0f2144'; c.fill(G.lake); c.fillStyle='#132a52'; c.fill(G.edge); c.setLineDash([u*4,u*8]); c.lineWidth=u*2; c.strokeStyle='#6f86b5'; c.stroke(G.edge); c.setLineDash([]); c.strokeStyle='#8a93a5'; c.stroke(G.lake); }
      const q=c.createRadialGradient(750,425,500,750,425,1240); q.addColorStop(0,'#1d3a66'); q.addColorStop(1,'#16294c'); c.beginPath(); c.arc(750,425,1240,0,7); c.fillStyle=q; c.fill(); })}),-.6);
  const land=(c,u,box)=>{ const small=box[2]-box[0]<200;
    if(!small) [[22,'#234474'],[14,'#2d5590']].forEach(([w,col])=>{ c.lineWidth=w; c.strokeStyle=col; G.faces.forEach(f=>c.stroke(f.p)); });
    G.faces.forEach(f=>{ c.fillStyle=f.c; c.fill(f.p); c.save(); c.clip(f.p); c.strokeStyle='#e9d39a55'; c.lineWidth=Math.max(u*6,small?0:7); c.stroke(f.p); c.restore(); });
    c.fillStyle='#2a5a94'; G.lakes.forEach(l=>c.fill(l)); c.strokeStyle='#3b76b8'; c.lineWidth=Math.max(u*2,.25); c.stroke(G.riv);
    c.strokeStyle='#12101acc'; c.lineWidth=u*1.6; c.setLineDash([u*7,u*5]); c.stroke(G.bord); c.setLineDash([]); c.strokeStyle='#0d0f18'; c.lineWidth=u*2; c.stroke(G.coast); };
  slab(KNOWN,Math.round((KNOWN[2]-KNOWN[0])/3),Math.round((KNOWN[3]-KNOWN[1])/3),new T.MeshLambertMaterial({transparent:true,alphaTest:.5,map:tex(KNOWN,Math.min(4096,renderer.capabilities.maxTextureSize),(c,u)=>{ land(c,u,KNOWN); const b=M.INSET; c.fillStyle='#0e1a33ee'; c.fillRect(...b); c.strokeStyle='#5f78a8'; c.lineWidth=u*3; c.strokeRect(...b); shown.forEach(q=>c.clearRect(q[0],q[1],q[2]-q[0],q[3]-q[1])); })}),0,height);
  shown.forEach(box=>slab(box,140,110,new T.MeshLambertMaterial({transparent:true,alphaTest:.02,map:tex(box,1024,(c,u)=>{ land(c,u,box); if(box===PATCH[2]){ c.fillStyle='#8f6c3d'; c.fill(G.city); c.fillStyle='#5f8a5a'; c.fill(G.park); c.fillStyle='#6f747d'; c.fill(G.air); c.fillStyle='#e2cba0'; c.fill(G.bld); } })}),(box[2]-box[0])*.004,height));
  if(!L.late('New Continent')){ const box=[2780,40,3370,940]; slab(box,1,1,new T.MeshLambertMaterial({transparent:true,alphaTest:.02,map:tex(box,1024,(c,u)=>land(c,u,box))}),.5); }

  /* ── المعالم ── أشكال رمزية بحسب نوع المكان */
  const geoms={ box:new T.BoxGeometry(1,1,1), cyl:new T.CylinderGeometry(.32,.42,1,10), cone:new T.ConeGeometry(.6,1,7), gem:new T.OctahedronGeometry(.6), beam:new T.CylinderGeometry(.05,.05,1,6) };
  const mats={ t:new T.MeshLambertMaterial({color:'#f0d9a8'}), b:new T.MeshLambertMaterial({color:'#d8c7ee'}), n:new T.MeshLambertMaterial({color:'#4e9a63'}), i:new T.MeshLambertMaterial({color:'#c8b070'}), x:new T.MeshBasicMaterial({color:'#e2544f'}) };
  disposables.push(...Object.values(geoms),...Object.values(mats));
  const things=[], add=(group,g,mat,x,y,z,sx,sy,sz)=>{ const o=new T.Mesh(geoms[g],mats[mat]); o.position.set(x,y,z); o.scale.set(sx,sy,sz); group.add(o); };
  /* أعلى ما في المكان، لتقف فوقه لافتته */
  const TALL={'Heavens Arena':[3,46],'World Trees':[4,40],'Trick Tower':[3,17]};
  const top={};
  places.forEach(id=>{ const p=P[id], [x,z,max,,prec,kind]=p, y=height(x,z), s=clamp(max*.011,.035,kind==='x'?16:4.5), g=new T.Group(); let h=0;
    if(!prec){ h=2; add(g,'gem','i',x,y+5,z,5,6,5); }
    else if(kind==='x'){ h=420; add(g,'beam','x',x,h/2,z,90,h,90); add(g,'gem','x',x,h+60,z,110,140,110); }
    else if(TALL[id]){ const [w,t]=TALL[id]; h=t; add(g,'cyl','b',x,y+t/2,z,w*1.6,t,w*1.6); }
    else if(kind==='t'){ [[0,0,1.5],[-.75,.35,.9],[.7,.5,.7],[.35,-.7,1.1],[-.5,-.6,.6]].forEach(([a,b,k])=>add(g,'box','t',x+a*s,height(x+a*s,z+b*s)+k*s/2,z+b*s,s*.55,s*k,s*.55)); h=s*1.5; }
    else if(kind==='b'){ h=s*1.8; add(g,'box','b',x,y+h/2,z,s*.8,h,s*.8); }
    else if(kind==='n'&&!M.PEAKS.some(([a,b])=>Math.hypot(a-x,b-z)<2)){ [[0,0,1.2],[-.7,.4,.8],[.6,.5,.9]].forEach(([a,b,k])=>add(g,'cone','n',x+a*s,height(x+a*s,z+b*s)+k*s/2,z+b*s,s*.8,s*k,s*.8)); h=s*1.2; }
    top[id]=y+h;
    if(g.children.length){ scene.add(g); things.push({id,g,max,min:L.minOf(id)}); } });

  /* ── اللافتات ── أزرار HTML بأصناف الخريطة المسطحة */
  const MK=places.map(id=>{ const p=P[id], t=p[5]==='c0'?'t':p[5], b=D.createElement('button'); b.type='button'; b.className=`mp-m k-${t} p${p[4]}`; b.dataset.id=id; b.innerHTML=`${t==='c'||t==='r'?'':'<i></i>'}<span>${esc(L.short(id))}</span>`; layer.append(b); return {id,b,t,max:p[2],min:L.minOf(id),pr:p[3],pos:new T.Vector3(p[0],top[id],p[1]),y0:height(p[0],p[1]),y1:top[id],st:''}; });
  if(!secret) M.TEXTS.forEach(([s,x,y,a,z])=>{ const b=D.createElement('span'); b.className='mp-t'; b.textContent=s; layer.append(b); MK.push({b,t:'s',min:a,max:z,pr:10,pos:new T.Vector3(x,0,y),st:''}); });
  MK.forEach(k=>{ const q=k.b.querySelector('span')||k.b; k.w=q.offsetWidth; k.h=q.offsetHeight; });

  /* ── الكاميرا ── */
  let W=800, HH=560, sel='', cur={x:760,z:440,d:1700,yaw:0,pitch:.92}, goal={...cur}, dirty=true, raf=0;
  const span=d=>2*d*TAN*W/HH, dist=s=>s/(2*TAN*W/HH), vec=new T.Vector3();
  const bound=g=>{ g.x=clamp(g.x,-6800,8300); g.z=clamp(g.z,-3900,4800); g.d=clamp(g.d,dist(1.4),dist(15500)); g.pitch=clamp(g.pitch,.3,1.5); return g; };
  const go=t=>{ goal=bound({...goal,...t}); if(matchMedia('(prefers-reduced-motion:reduce)').matches) cur={...goal}; dirty=true; };
  const worldBox=l=>W>760?l.wide:[l.b[0]-90,l.b[1],l.b[2]+40,l.b[3]];
  const fitBox=b=>({x:(b[0]+b[2])/2,z:(b[1]+b[3])/2,d:dist(Math.max(b[2]-b[0],(b[3]-b[1])*W/HH)*1.05)});
  function place(){ const c=Math.cos(cur.pitch), ty=cur.d<300?height(cur.x,cur.z):0; const cx=cur.x+Math.sin(cur.yaw)*c*cur.d, cz=cur.z+Math.cos(cur.yaw)*c*cur.d; cam.position.set(cx, Math.max(ty+Math.sin(cur.pitch)*cur.d, height(cx,cz)+cur.d*.15), cz); cam.near=cur.d/200; cam.far=cur.d*40+4000; cam.updateProjectionMatrix(); cam.lookAt(cur.x,ty,cur.z); cam.updateMatrixWorld(); }
  function labels(){ const s=span(cur.d), taken=[[0,HH-66,270,HH]], hit=a=>taken.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
    MK.sort((a,b)=>(b.id===sel)-(a.id===sel)||b.pr-a.pr);
    MK.forEach(k=>{ let st=''; const on=k.id&&k.id===sel, inSpan=s<=k.max&&s>=k.min; if(inSpan||on){ if(k.y1!==undefined) k.pos.y=Math.min(k.y1,k.y0+s*.06); vec.copy(k.pos).project(cam); const x=(vec.x+1)*W/2, y=(1-vec.y)*HH/2;
        if(vec.z<1&&x>-30&&x<W+30&&y>-20&&y<HH+20){ const flat=k.t==='c'||k.t==='r'||k.t==='s', w=k.w/2+3, box=flat?[x-w,y-k.h/2,x+w,y+k.h/2]:[x-w,y-9,x+w,y+k.h+5];
          if(!hit(box)||on){ st='a'; taken.push(box); } else if(!flat) st='d';
          if(st) k.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
      const cl=st+(on?' on':''); if(cl!==k.st){ k.b.classList.toggle('a',st==='a'); k.b.classList.toggle('d',st==='d'); k.b.classList.toggle('on',!!on); k.st=cl; } });
    things.forEach(t=>{ t.g.visible=t.id===sel||s<=t.max*1.6&&s>=t.min*.5; }); }
  let last=0;
  function frame(now){ raf=0; if(!root.isConnected) return stop(); let moving=false;
    /* الانتقال بالزمن لا بعدد الإطارات، فلا يبطؤ على الأجهزة الضعيفة */
    const ease=1-Math.exp(-clamp((now||0)-last,16,250)/110); last=now||0;
    for(const k of ['x','z','yaw','pitch']){ const d=goal[k]-cur[k]; if(Math.abs(d)>1e-4){ cur[k]+=d*ease; moving=true; } else cur[k]=goal[k]; }
    const r=Math.log(goal.d/cur.d); if(Math.abs(r)>1e-4){ cur.d*=Math.exp(r*ease); moving=true; } else cur.d=goal.d;
    if(moving||dirty){ dirty=false; place(); renderer.render(scene,cam); labels(); }
    raf=requestAnimationFrame(frame); }
  const size=()=>{ const nar=innerWidth<=760; if(nar!==(card.parentElement!==v)) nar?v.after(card):v.append(card); W=v.clientWidth||800; HH=v.clientHeight||560; renderer.setSize(W,HH); cam.aspect=W/HH; dirty=true; };
  const ro=new ResizeObserver(size); ro.observe(v);
  function stop(){ cancelAnimationFrame(raf); ro.disconnect(); disposables.forEach(o=>o.dispose()); renderer.dispose(); renderer.forceContextLoss(); stopOld=null; }
  stopOld=stop;

  function pick(id,zoom){ sel=id||''; dirty=true; if(!sel){ card.hidden=true; return; }
    const p=P[id], e=E(id), scene3d=window.HXH_SCENE3D&&window.HXH_SCENE3D.keyFor(id), parent=p[6]&&places.includes(p[6])?p[6]:'';
    card.innerHTML=`<button type="button" class="mp-x" data-x aria-label="أغلق البطاقة">✕</button><div class="mp-b">${parent?`<p class="mp-c"><button type="button" class="mp-s" data-go="${esc(parent)}">${esc(L.short(parent))}</button></p>`:''}<h2 tabindex="-1">${esc(L.full(id))}</h2><p class="mp-k"><span class="mp-d p${p[4]}"></span>${L.KIND[p[5]]||''}. ${L.NOTE[L.prec(id)]}.</p>${e&&e.ar&&e.ar.t?`<p class="mp-tx">${esc(e.ar.t)}</p>`:''}<p class="mp-go">${scene3d?`<a class="btn primary" data-ni="1" href="#/places/${scene3d}">ادخل المكان</a>`:''}${e?`<a class="btn" data-ni="1" href="${X().href(id)}">صفحته</a>`:''}<a class="btn" data-ni="1" href="#/places/${encodeURIComponent(id)}">الخريطة المسطحة</a></p></div>`;
    card.hidden=false; card.scrollTop=0;
    if(zoom){ const kids=places.filter(k=>P[k][6]===id); let t;
      const lv=M.LEVELS.find(l=>l.s===id);
      if(lv){ const b=lv.b, q=(b[3]-b[1])*.06; t=fitBox([Math.min(b[0],p[0]-q),Math.min(b[1],p[1]-q*3),Math.max(b[2],p[0]+q),Math.max(b[3],p[1]+q*3)]); }
      else if(kids.length&&p[5]!=='r'){ const xs=kids.concat(id).map(k=>P[k][0]), ys=kids.concat(id).map(k=>P[k][1]), a=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),3)*.6; t=fitBox([Math.min(...xs)-a,Math.min(...ys)-a,Math.max(...xs)+a,Math.max(...ys)+a]); }
      else { const s=p[5]==='r'||p[5]==='x'?Math.max(1900,L.minOf(id)):clamp(p[2]*.6,Math.max(L.minOf(id)*1.2,2),520); t={x:p[0],z:p[1],d:dist(s)}; }
      if(p[5]==='n') t.d=Math.max(t.d,dist(70));
      if(p[5]==='c') t.d=Math.max(t.d,dist(L.minOf(id)*1.2));
      go(t); } }

  /* ── التحكم ── */
  const PT=new Map(); let moved=0, pinch=null, btn=0;
  const pan=(dx,dy)=>{ const u=2*cur.d*TAN/HH, c=Math.cos(goal.yaw), s=Math.sin(goal.yaw), fy=dy/Math.sin(goal.pitch); go({x:goal.x-(dx*c+fy*s)*u,z:goal.z-(-dx*s+fy*c)*u}); cur.x=goal.x; cur.z=goal.z; };
  const zoom=(f,cx,cy)=>{ const r=v.getBoundingClientRect(), d=clamp(goal.d*f,dist(1.4),dist(15500)), k=1-d/goal.d; let x=goal.x, z=goal.z; if(cx!==undefined){ const u=2*goal.d*TAN/HH, ox=(cx-r.left-W/2)*u, oy=(cy-r.top-HH/2)*u/Math.sin(goal.pitch), c=Math.cos(goal.yaw), s=Math.sin(goal.yaw); x+=(ox*c+oy*s)*k; z+=(-ox*s+oy*c)*k; } go({x,z,d}); };
  const two=()=>{ const [a,b]=[...PT.values()]; return {d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}; };
  v.addEventListener('pointerdown',ev=>{ if(ev.target.closest('.mp-p,.mp-z')) return; if(!PT.size) moved=0; btn=ev.button||(ev.shiftKey?2:0); PT.set(ev.pointerId,[ev.clientX,ev.clientY]); if(PT.size===2) pinch=two(); });
  v.addEventListener('pointermove',ev=>{ const p=PT.get(ev.pointerId); if(!p) return; const dx=ev.clientX-p[0], dy=ev.clientY-p[1]; moved+=Math.abs(dx)+Math.abs(dy); if(moved<4) return; if(!v.hasPointerCapture(ev.pointerId)) try{ v.setPointerCapture(ev.pointerId); }catch(_){ } p[0]=ev.clientX; p[1]=ev.clientY;
    if(PT.size===2){ const n=two(); if(pinch&&n.d){ zoom(pinch.d/n.d,n.x,n.y); go({yaw:goal.yaw+n.a-pinch.a}); pan(n.x-pinch.x,n.y-pinch.y); } pinch=n; } else if(btn===2) go({yaw:goal.yaw-dx*.006,pitch:goal.pitch+dy*.005}); else pan(dx,dy); });
  const up=ev=>{ PT.delete(ev.pointerId); pinch=null; }; v.addEventListener('pointerup',up); v.addEventListener('pointercancel',up);
  v.addEventListener('contextmenu',ev=>ev.preventDefault());
  v.addEventListener('wheel',ev=>{ if(ev.target.closest('.mp-p')) return; ev.preventDefault(); zoom(Math.exp(clamp(ev.deltaY*(ev.deltaMode?30:1),-240,240)*.0022),ev.clientX,ev.clientY); },{passive:false});
  v.addEventListener('keydown',ev=>{ if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.closest('.mp-p')) return; const s=HH*.16, k=ev.code, A={ArrowLeft:()=>pan(s,0),ArrowRight:()=>pan(-s,0),ArrowUp:()=>pan(0,s),ArrowDown:()=>pan(0,-s),KeyQ:()=>go({yaw:goal.yaw-.3}),KeyE:()=>go({yaw:goal.yaw+.3}),Equal:()=>zoom(.65),NumpadAdd:()=>zoom(.65),Minus:()=>zoom(1.55),NumpadSubtract:()=>zoom(1.55),Escape:()=>pick('')}[k]; if(A){ ev.preventDefault(); ev.stopPropagation(); A(); } });
  root.addEventListener('click',ev=>{ const t=ev.target.closest('button'); if(!t) return; const d=t.dataset;
    if(t.classList.contains('mp-m')){ if(moved<=6) pick(d.id,ev.detail===0); return; }
    if(d.go) return pick(d.go,true); if(d.x!==undefined){ pick(''); v.focus({preventScroll:true}); return; }
    if(d.k){ const l=M.LEVELS.find(q=>q.k===d.k); pick(''); go({...fitBox(d.k==='world'?worldBox(l):l.b),yaw:0}); return; }
    if(d.z==='in') zoom(.6); else if(d.z==='out') zoom(1.7); else if(d.z==='l') go({yaw:goal.yaw-.5}); else if(d.z==='r') go({yaw:goal.yaw+.5}); else if(d.z==='tilt') go({pitch:goal.pitch>1.2?.55:goal.pitch>.75?1.5:.92}); });
  root.querySelector('#w3-go').addEventListener('change',ev=>{ if(ev.target.value) pick(ev.target.value,true); ev.target.value=''; });

  size(); const first=M.LEVELS[1]; Object.assign(goal,fitBox(worldBox(first))); bound(goal); cur={...goal}; frame();
  window.HXH_WORLD3D._={height,state:()=>({cur,goal,sel,MK,calls:renderer.info.render.calls,tris:renderer.info.render.triangles}),pick,go};
}
window.HXH_WORLD3D={view,shield(){ if(D.querySelector('.w3')) view(); }};
})();
