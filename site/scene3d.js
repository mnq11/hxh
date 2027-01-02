/* مشاهد الأماكن ثلاثية الأبعاد (#/places/<مفتاح>): المحرّك هنا، وتعريف كل مكان في scene3d_places.js.
   الأشكال مبسّطة ومستلهمة من لقطات المكان: المسافات والمواضع تقريبية.
   three.js محفوظة في vendor/ ولا تُحمَّل إلا عند فتح مشهد. */
(function(){
'use strict';
const LAST = [43,63,119,185,318,339,9999];
let lib = null;
const loadThree = () => lib || (lib = new Promise((ok,no)=>{ if(window.THREE) return ok(); const s=document.createElement('script'); s.src='vendor/three.min.js'; s.onload=()=>ok(); s.onerror=()=>{ lib=null; no(new Error('three')); }; document.head.appendChild(s); }));

function view(key){
  const def = window.HXH_SCENES[key], SPOTS = def.spots, ABOUT = def.about;
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  const TL = window.HXH_TIMELINE, max = TL ? TL.level() : 6;
  const stages = def.stages.filter(s=>s[1]<=LAST[max]);
  X.setTitle(def.title+' ثلاثي الأبعاد');
  const L = window.HXH_LINKS, rel = L ? L.of(def) : {chain:[]};
  X.page(`<div class="crumbs"><a href="#/places">الأماكن</a> › ${rel.chain.map(id=>`<a href="${L.href(id)}">${esc(X.title(E[id]))}</a> › `).join('')}<a href="#/e/${X.enc(def.entity)}">${def.title}</a> › ثلاثي الأبعاد</div>
    <h1>${def.title}</h1>
    <nav class="k3-other" aria-label="أماكن أخرى ثلاثية الأبعاد">${main().map(([k,d])=>`<a class="chip" href="#/places/${k}"${k===key?' aria-current="page"':''}>${d.title}</a>`).join('')}
      <select class="k3-jump" aria-label="كل المشاهد"><option value="">كل الأماكن (${Object.keys(window.HXH_SCENES).length})…</option>${groups().map(([g,L])=>`<optgroup label="${g}">${L.map(([k,d])=>`<option value="${k}"${k===key?' selected':''}>${esc(d.title)}</option>`).join('')}</optgroup>`).join('')}</select></nav>
    <p class="muted">${def.intro} ${def.stages.length?'اختر مرحلة من القصة لترى من كان هناك، واسحب':'اسحب'} للتدوير، وقرّب بالعجلة أو بإصبعين.${def.mini?' <small>شكل تقريبي مستلهم من صورة المكان أو وصفه.</small>':''}</p>
    <div class="k3-stages" role="group" aria-label="مراحل القصة">${stages.map((s,i)=>`<button type="button" data-i="${i}"><b>${s[0]}</b><small>ف${s[1]}${s[2]>s[1]?'–'+s[2]:''}</small></button>`).join('')}</div>
    <p class="k3-desc"></p>
    <div class="k3-wrap${def.stages.length?'':' k3-solo'}">
      <div class="k3-stage"><div class="k3-view"><div class="k3-canvas" tabindex="0" role="img" aria-label="مجسّم ${def.title}. الأسهم للتدوير، و+ و- للتقريب"><p class="muted k3-wait">يُحمَّل المشهد…</p></div>
        <div class="k3-ctl"><button type="button" data-z="in" aria-label="تقريب">+</button><button type="button" data-z="out" aria-label="إبعاد">−</button><button type="button" data-z="time">${def.night?'نهار':'ليل'}</button>${L&&rel.main?'<button type="button" data-z="links" aria-pressed="true">الروابط</button>':''}</div>
        <div class="k3-pop" hidden></div></div>
        <div class="k3-spots">${Object.entries(SPOTS).map(([k,v])=>`<button type="button" data-spot="${k}">${v[0]}</button>`).join('')}</div></div>
      <aside class="k3-side"><div class="k3-info" aria-live="polite"></div><div class="k3-list"></div></aside>
    </div>${L?L.panel(def):''}`);
  const root = document.querySelector('main'), $ = s => root.querySelector(s);
  const host = $('.k3-canvas');
  const st = {i:0, sel:'', night:!!def.night};
  $('.k3-jump').addEventListener('change',e=>{ if(e.target.value) location.hash='#/places/'+e.target.value; });
  const name = id => X.title(E[id]);
  const cast = () => stages[st.i] ? stages[st.i][4].filter(c=>E[c[0]]) : [];
  let scene3 = null;

  function side(){
    const by = {}; cast().forEach(c=>(by[c[1]]=by[c[1]]||[]).push(c));
    $('.k3-list').innerHTML = Object.entries(by).map(([k,L])=>`<h3>${SPOTS[k][0]}</h3><div>${L.map(c=>`<button type="button" data-id="${esc(c[0])}" aria-pressed="${st.sel===c[0]}"><span class="cs-face" aria-hidden="true">${X.avatar(E[c[0]])}</span><span>${esc(name(c[0]))}</span></button>`).join('')}</div>`).join('');
    const c = cast().find(c=>c[0]===st.sel);
    $('.k3-info').innerHTML = c ? `<b>${esc(name(c[0]))}</b><p>${esc(c[2])}</p><small class="muted">${SPOTS[c[1]][0]}</small><p><a class="chip" href="#/e/${X.enc(c[0])}">صفحة الشخصية</a> <a class="chip" href="#/graph/${X.enc(c[0])}">علاقاته</a></p>` : '<p class="muted">انقر شخصية في المشهد أو القائمة لتعرف ما تفعله هنا.</p>';
  }
  const pop = $('.k3-pop');
  const close = () => { pop.hidden = true; };
  function show(html){ pop.innerHTML = '<button type="button" class="k3-x" aria-label="إغلاق">×</button>'+html; pop.hidden=false; }
  function person(c){ show(`<div class="k3-who"><span class="cs-face" aria-hidden="true">${X.avatar(E[c[0]])}</span><div><b>${esc(name(c[0]))}</b><small class="muted">${SPOTS[c[1]][0]}</small></div></div><p>${esc(c[2])}</p><p class="k3-go"><a class="btn" href="#/e/${X.enc(c[0])}">افتح صفحته</a> <a class="chip" href="#/graph/${X.enc(c[0])}">علاقاته</a></p>`); }
  function place(k){
    if(!ABOUT[k]) return;
    const here = cast().filter(c=>c[1]===k), [text,id] = ABOUT[k];
    if(scene3) scene3.fly(k);
    show(`<b>${SPOTS[k][0]}</b><p>${text}</p>${here.length?`<div class="k3-here">${here.map(c=>`<button type="button" data-id="${esc(c[0])}"><span class="cs-face" aria-hidden="true">${X.avatar(E[c[0]])}</span>${esc(name(c[0]))}</button>`).join('')}</div>`:'<p class="muted">لا أحد هنا في هذه المرحلة.</p>'}${id&&E[id]?`<p class="k3-go"><a class="btn" href="#/e/${X.enc(id)}">افتح صفحة ${esc(X.title(E[id]))}</a></p>`:''}`);
  }
  function link(d){ const key=window.HXH_SCENE3D.keyFor(d.id);
    show(`<b>${esc(X.title(E[d.id]))}</b><p>${d.rel}.</p><p class="k3-go"><a class="btn" data-ni="1" href="${window.HXH_LINKS.href(d.id)}">${key?'ادخل المشهد':'افتح صفحته'}</a>${key?` <a class="chip" data-ni="1" href="#/e/${X.enc(d.id)}">صفحته</a>`:''}</p>`); }
  function stage(i){
    st.i=i; st.sel=''; close();
    const s = stages[i];
    if(!s){ $('.k3-desc').textContent=!def.stages.length?'':'أحداث هذا المكان تأتي بعد الأرك الذي حددته في درع الحرق، فالمكان معروض بلا شخصيات.'; side(); return; }
    root.querySelectorAll('.k3-stages button').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.i===i));
    $('.k3-desc').innerHTML = `${esc(s[3])} <a href="#/read/${s[1]}">اقرأ من ف${s[1]}</a>`;
    side(); if(scene3) scene3.cast(cast());
  }
  function select(id){
    st.sel=id; side(); const c = cast().find(c=>c[0]===id);
    if(!c) return;
    person(c);
    if(scene3){ scene3.fly(c[1]); scene3.mark(id); }
    const r = host.getBoundingClientRect(); if(r.bottom<200 || r.top>innerHeight-200) host.scrollIntoView({block:'center', behavior:'smooth'});
  }
  pop.addEventListener('click',e=>{ if(e.target.closest('.k3-x')) return close(); const b=e.target.closest('button[data-id]'); if(b) select(b.dataset.id); });
  root.querySelector('.k3-stage').addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  root.querySelector('.k3-stages').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) stage(+b.dataset.i); });
  $('.k3-list').addEventListener('click',e=>{ const b=e.target.closest('button[data-id]'); if(b) select(b.dataset.id); });
  $('.k3-spots').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.spot==='all'){ close(); if(scene3) scene3.fly('all'); } else place(b.dataset.spot); });
  $('.k3-ctl').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||!scene3) return;
    if(b.dataset.z==='links'){ const on=b.getAttribute('aria-pressed')!=='true'; b.setAttribute('aria-pressed',on); scene3.links(on); }
    else if(b.dataset.z==='time'){ st.night=!st.night; b.textContent=st.night?'نهار':'ليل'; scene3.time(st.night); } else scene3.zoom(b.dataset.z==='in'?.8:1.25); });
  stage(0);
  loadThree().then(()=>{ if(!host.isConnected) return; host.querySelector('.k3-wait').remove(); scene3 = build(host, select, place, def, link); scene3.cast(cast()); })
    .catch(()=>{ const w=host.querySelector('.k3-wait'); if(w) w.textContent='تعذّر عرض المجسّم في هذا المتصفح. قائمة الشخصيات والمراحل تعمل كما هي.'; });
}

/* ---------- المحرّك: يبني أي مكان من تعريفه في scene3d_places.js ---------- */
function build(host, onPick, onPlace, def, onLink){
  const T = window.THREE, X = window.HXH_CTX, SPOTS = def.spots, ABOUT = def.about;
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
  const cv = renderer.domElement; host.appendChild(cv);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, 1, 1200);
  const hemi = new T.HemisphereLight(0xffffff, 0x445533, .75), sun = new T.DirectionalLight(0xffffff, .75);
  sun.position.set(-70,90,60); scene.add(hemi, sun);
  let dirty = true;
  const mat = (c, o) => new T.MeshLambertMaterial(Object.assign({color:c, flatShading:true}, o));
  const add = (geo, m, x, y, z, parent) => { const o = new T.Mesh(geo, m); o.position.set(x,y,z); (parent||scene).add(o); return o; };
  let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const world = def.build({T, scene, mat, add, rnd});
  const height = world.height || (()=>0);
  const base = s => s[5]!=null ? s[5] : height(s[1],s[2]);

  /* السماء: نهار أو ليل حسب ألوان المكان */
  function time(night){
    const [day, dusk] = def.sky, sky = new T.Color(night?dusk:day);
    scene.background = sky; scene.fog = new T.Fog(sky, def.fog?def.fog[0]:150, def.fog?def.fog[1]:520);
    sun.color.set(night?(def.moon||0xff9d5c):0xffffff); sun.intensity = night?(def.moon?.35:.75):.75;
    sun.position.set(night?-90:-70, night?40:90, night?20:60);
    hemi.color.set(night?(def.moon?0x8f9dd8:0xd9a0a8):0xffffff); hemi.intensity = night?.55:.75;
    if(night && def.mini){ hemi.intensity=1; sun.intensity=.55; } // المشاهد المصغّرة الليلية تحتاج ضوءاً أكثر
    if(world.time) world.time(night);
    dirty=true;
  }
  time(!!def.night);

  /* لوحات الشخصيات */
  const people = new T.Group(); scene.add(people);
  function badge(id){
    const c=document.createElement('canvas'); c.width=256; c.height=320; const k=c.getContext('2d'), e=X.E[id], label=X.title(e);
    const ring = (e.nen && X.NEN_COLOR[e.nen]) || '#f5c542';
    const tex = new T.CanvasTexture(c);
    const draw = img => { k.clearRect(0,0,256,320);
      k.save(); k.beginPath(); k.arc(128,118,108,0,Math.PI*2); k.fillStyle='#2a2638'; k.fill(); k.clip();
      if(img){ const s=Math.max(216/img.width,216/img.height); k.drawImage(img, 128-img.width*s/2, 10, img.width*s, img.height*s); }
      else { k.fillStyle='#fff'; k.font='bold 100px sans-serif'; k.textAlign='center'; k.fillText(label[0],128,152); }
      k.restore(); k.lineWidth=10; k.strokeStyle=ring.startsWith('var')?getComputedStyle(document.documentElement).getPropertyValue(ring.slice(4,-1)).trim()||'#f5c542':ring; k.beginPath(); k.arc(128,118,108,0,Math.PI*2); k.stroke();
      k.fillStyle='rgba(16,14,24,.88)'; k.fillRect(4,248,248,62); k.fillStyle='#fff'; k.font='bold 34px "IBM Plex Sans Arabic",sans-serif'; k.textAlign='center'; k.direction='rtl'; k.fillText(label.split(' ')[0],128,290,236);
      tex.needsUpdate=true; dirty=true; };
    draw(null);
    const im = X.pickImg(e);
    if(im){ const pic=new Image(); const loc=X.imgThumb(im), rem=X.remoteThumb(im); let tried=false;
      pic.crossOrigin='anonymous'; pic.onload=()=>draw(pic); pic.onerror=()=>{ if(!tried && rem!==loc){ tried=true; pic.src=rem; } }; pic.src=loc; }
    return tex;
  }
  const marker = new T.Mesh(new T.TorusGeometry(2.2,.3,8,28), new T.MeshBasicMaterial({color:0xffe070})); marker.rotation.x=Math.PI/2; marker.visible=false; scene.add(marker);
  let marked = null;
  function cast(list){
    people.children.slice().forEach(o=>{ people.remove(o); if(o.material){ o.material.map&&o.material.map.dispose(); o.material.dispose(); } });
    marker.visible=false;
    const by={}; list.forEach(c=>(by[c[1]]=by[c[1]]||[]).push(c));
    Object.entries(by).forEach(([spot,L])=>{ const s=SPOTS[spot];
      L.forEach((c,i)=>{ const per=s[6]||5, row=Math.floor(i/per), n=Math.min(per,L.length-row*per);
        const x = s[1] + (i%per-(n-1)/2)*4.6, z = s[2] + row*5 + (s[7]!=null?s[7]:3);
        const y = s[5]!=null ? s[5]+row*1.5 : height(x,z);
        const sp = new T.Sprite(new T.SpriteMaterial({map:badge(c[0])})); sp.center.set(.5,0); sp.scale.set(4.4,5.5,1); sp.position.set(x,y+.6,z); sp.userData={id:c[0], x, dx:x-s[1], sx:s[1]}; people.add(sp); }); });
    dirty=true;
  }
  function mark(id){ const s=people.children.find(o=>o.userData.id===id); marked=s||null; marker.visible=!!s; if(s) marker.position.set(s.position.x, s.position.y, s.position.z); dirty=true; }

  /* لافتات الأماكن القابلة للنقر */
  const signs = new T.Group(); scene.add(signs);
  Object.entries(SPOTS).forEach(([k,s])=>{ if(!ABOUT[k]) return;
    const c=document.createElement('canvas'); c.width=384; c.height=72; const q=c.getContext('2d'), tex=new T.CanvasTexture(c);
    const draw=()=>{ q.clearRect(0,0,384,72); q.fillStyle='#f5c542'; q.fillRect(0,0,384,62); q.fillStyle='#16131f'; q.font='bold 32px "IBM Plex Sans Arabic",sans-serif'; q.textAlign='center'; q.direction='rtl'; q.fillText(s[0].replace(/ \(.*\)/,''),192,43,360); q.fillStyle='#f5c542'; q.beginPath(); q.moveTo(176,60); q.lineTo(208,60); q.lineTo(192,72); q.fill(); tex.needsUpdate=true; dirty=true; };
    draw(); if(document.fonts) document.fonts.ready.then(draw);
    const sp=new T.Sprite(new T.SpriteMaterial({map:tex, depthTest:false, fog:false})); sp.renderOrder=2; sp.center.set(.5,0);
    const up=(def.up&&def.up[k])||10;
    sp.position.set(s[1], base(s)+up, s[2]); sp.userData.spot=k; signs.add(sp); });
  const rel3 = window.HXH_LINKS ? window.HXH_LINKS.scene3d({T, scene, mat, def, height, area:world.area}) : {group:new T.Group(), signs:[]};
  const links = on => { rel3.group.visible=on; dirty=true; };
  if(document.fonts) document.fonts.ready.then(()=>{ dirty=true; });
  const hitAt = e => { const r=cv.getBoundingClientRect(), ray=new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1), camera);
    const h = (rel3.group.visible && ray.intersectObjects(rel3.signs)[0]) || ray.intersectObjects(signs.children)[0] || ray.intersectObjects(people.children)[0]; return h ? h.object.userData : null; };

  /* الكاميرا */
  const home = def.cam, cam = {th:home.th, ph:home.ph, r:home.r, t:new T.Vector3(...home.t)}, goal = {th:home.th, ph:home.ph, r:home.r, t:cam.t.clone()};
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = () => { goal.ph=Math.max(.25,Math.min(1.48,goal.ph)); goal.r=Math.max(14,Math.min(home.r*1.7,goal.r)); dirty=true; };
  function fly(k){
    const narrow = cv.clientWidth<500 ? 1.35 : 1;
    if(k==='all'){ goal.t.set(...home.t); goal.r=home.r*narrow; goal.th=home.th; goal.ph=home.ph; }
    else { const s=SPOTS[k]; if(!s) return; goal.t.set(s[1], base(s)+s[4]+3, s[2]); goal.r=s[3]*narrow; goal.th=0; goal.ph=def.ph||1.22; }
    clamp(); }
  const zoom = f => { goal.r*=f; clamp(); };
  const pts = new Map(); let moved=0, pinch=0;
  cv.addEventListener('pointerdown',e=>{ pts.set(e.pointerId,[e.clientX,e.clientY]); moved=0; pinch=0; try{cv.setPointerCapture(e.pointerId);}catch(_){} });
  cv.addEventListener('pointermove',e=>{ const a=pts.get(e.pointerId); if(!a){ cv.style.cursor = hitAt(e) ? 'pointer' : ''; return; } const dx=e.clientX-a[0], dy=e.clientY-a[1]; pts.set(e.pointerId,[e.clientX,e.clientY]); moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size===2){ const [u,v]=[...pts.values()], dist=Math.hypot(u[0]-v[0],u[1]-v[1]); if(pinch) zoom(pinch/dist); pinch=dist; return; }
    goal.th-=dx*.006; goal.ph-=dy*.005; clamp(); });
  const up = e => { const had=pts.delete(e.pointerId); pinch=0; if(!had || e.type!=='pointerup' || moved>8) return;
    const hit = hitAt(e); if(hit) hit.link ? onLink(hit.link) : hit.spot ? onPlace(hit.spot) : onPick(hit.id); };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); zoom(e.deltaY>0?1.12:.89); },{passive:false});
  host.addEventListener('keydown',e=>{ const m={ArrowLeft:['th',.12],ArrowRight:['th',-.12],ArrowUp:['ph',-.08],ArrowDown:['ph',.08]}[e.key];
    if(m){ goal[m[0]]+=m[1]; clamp(); } else if(e.key==='+'||e.key==='=') zoom(.85); else if(e.key==='-') zoom(1.18); else return; e.preventDefault(); });

  let W=0, Hh=0, last=0;
  function frame(now){
    if(!cv.isConnected){ renderer.dispose(); renderer.forceContextLoss(); return; }
    requestAnimationFrame(frame);
    const w=host.clientWidth, h=host.clientHeight; if(!w||!h) return;
    if(w!==W||h!==Hh){ W=w; Hh=h; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); dirty=true; }
    const k=still?1:.12, gap=Math.abs(goal.th-cam.th)+Math.abs(goal.ph-cam.ph)+Math.abs(goal.r-cam.r)/50+goal.t.distanceTo(cam.t)/20;
    if(gap>.001){ cam.th+=(goal.th-cam.th)*k; cam.ph+=(goal.ph-cam.ph)*k; cam.r+=(goal.r-cam.r)*k; cam.t.lerp(goal.t,k); dirty=true; }
    if(!still && world.animate && now-last>66){ world.animate(); last=now; dirty=true; }
    if(!dirty) return; dirty=false;
    camera.position.set(cam.t.x+cam.r*Math.sin(cam.ph)*Math.sin(cam.th), cam.t.y+cam.r*Math.cos(cam.ph), cam.t.z+cam.r*Math.sin(cam.ph)*Math.cos(cam.th));
    camera.lookAt(cam.t);
    // اللوحات تكبر قليلاً عند الابتعاد لتبقى مقروءة
    const f = Math.max(1, Math.min(2, cam.r/65));
    people.children.forEach(o=>{ o.scale.set(4.4*f, 5.5*f, 1); o.position.x = o.userData.sx + o.userData.dx*f; });
    if(marker.visible && marked){ marker.position.copy(marked.position); marker.scale.setScalar(f); }
    const g2 = Math.max(.55, Math.min(2.1, cam.r/75)); signs.children.forEach(o=>o.scale.set(9.6*g2, 1.8*g2, 1));
    const g3=Math.max(.55, Math.min(3, cam.r/70)), narrow=cv.clientWidth<500;
    rel3.signs.forEach(o=>{ const u=o.userData, s=g3*u.k*(narrow?1.1:1); o.scale.set(9.6*s, 1.8*s, 1); if(u.col!==undefined) o.position.x=u.col*Math.max(23, 10.4*s); });
    renderer.render(scene,camera);
  }
  fly('all'); Object.assign(cam,{r:goal.r}); cam.t.copy(goal.t); requestAnimationFrame(frame);
  return {cast, fly, zoom, time, mark, links};
}

/* المشاهد الرئيسية أولاً، والمصغّرة مجمّعة حسب النوع */
const main = () => Object.entries(window.HXH_SCENES).filter(([,d])=>!d.mini);
function groups(){ const g={}; Object.entries(window.HXH_SCENES).forEach(x=>(g[x[1].group||'المشاهد الرئيسية']=g[x[1].group||'المشاهد الرئيسية']||[]).push(x)); return Object.entries(g); }

/* مداخل المشاهد: بطاقة في صفحات المكان وفي خريطة العالم */
function entry(key){
  const X = window.HXH_CTX, d = window.HXH_SCENES[key]; if(!d) return '';
  const e = X.E[d.entity], im = e && X.pickImg(e);
  return `<a class="k3-entry" href="#/places/${key}">${im?`<img alt="" src="${X.esc(X.imgThumb(im))}" data-r="${X.esc(X.remoteThumb(im))}" referrerpolicy="no-referrer" onerror="if(this.dataset.r){this.src=this.dataset.r;this.dataset.r=''}else this.remove()">`:''}<span class="k3-et"><b>ادخل ${d.title} ثلاثي الأبعاد</b><small>${d.teaser}</small><span class="k3-eb">ادخل المكان ←</span></span><i aria-hidden="true">3D</i></a>`;
}
const keyFor = id => Object.keys(window.HXH_SCENES).find(k=>window.HXH_SCENES[k].pages.includes(id));
const gallery = () => `<section class="k3-gallery" aria-label="أماكن ثلاثية الأبعاد"><h2>ادخل الأماكن ثلاثية الأبعاد</h2><div>${main().map(([k])=>entry(k)).join('')}</div>
  <details class="k3-all"><summary>كل المشاهد ثلاثية الأبعاد (${Object.keys(window.HXH_SCENES).length})</summary>${groups().slice(1).map(([g,L])=>`<h3>${g}</h3><p class="k3-other">${L.map(([k,d])=>`<a class="chip" href="#/places/${k}">${window.HXH_CTX.esc(d.title)}</a>`).join('')}</p>`).join('')}</details></section>`;
/* شارة 3D على دبابيس الخريطة لكل مكان له مشهد */
function pins(){ const ids=["Kukuroo Mountain", "Heavens Arena", "Yorknew City", "Greed Island", "Whale Island", "Zaban City", "Trick Tower", "Zevil Island", "NGL", "Royal Palace of East Gorteau", "Swardani City", "Meteor City"].concat(Object.values(window.HXH_SCENES).filter(d=>d.mini).map(d=>d.entity));
  const s=document.createElement('style'); s.textContent=`.mp-m:is(${ids.map(i=>`[data-id="${i.replace(/"/g,'')}"]`).join(',')}) span::after{content:"3D";display:inline-block;vertical-align:middle;margin-inline-start:5px;font:700 10px/1 sans-serif;text-shadow:none;background:var(--accent);color:#16131f;padding:3px 4px;border-radius:4px}`; document.head.appendChild(s); }
pins();
window.HXH_SCENE3D = {view, entry, gallery, keyFor, isKey:k=>Object.prototype.hasOwnProperty.call(window.HXH_SCENES,k)};
document.addEventListener('hxh:render', ()=>{
  const m = location.hash.match(/^#\/e\/([^?]+)/); if(!m) return;
  let id; try{ id=decodeURIComponent(m[1]); }catch(_){ return; }
  const key = keyFor(id); if(!key || document.querySelector('main .k3-entry')) return;
  const top = document.querySelector('main .crumbs'); if(top) top.insertAdjacentHTML('afterend', entry(key));
});
})();
