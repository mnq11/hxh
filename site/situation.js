/* «الوضع الحالي»: المعسكرات والعلاقات كما هي عند أحدث فصل — المسار #/graph/now[/معسكر|شخصية].
   البيانات في situation_data.js (يولّدها scripts/build_situation.py). يُحمَّل قبل app.js ولا يستعمل HXH_CTX إلا وقت الرسم. */
(function(){
'use strict';
const S = window.SITUATION; if(!S) return;
const NS = 'http://www.w3.org/2000/svg';
const COLS = [['heil','xi','cha'],['troupe','court','queens'],['p4','p1','p2','p3'],['p14','p9','p7','p8'],['p5','p6','p13','p12'],['zod','beyond','ipa','p10','p11','out']];
const DIRECTED = new Set(['kill','attack','curse','hunt','protect','teach']);
const DASHED = new Set(['curse','hunt']);
const BW = 258, PER = 3, CW = 82, CH = 98, HEAD = 40, GAP = 22;
let off = new Set(), all = false, zoom = 1, focus = null;

/* درع الحرق: آخر أركَي القائمة (حرب الخلافة) هو السابع */
const shielded = () => { try{ const raw = localStorage.getItem('hxh_shield'); if(raw===null) return false; const v = Number(raw); return Number.isInteger(v) && v>=0 && v<6; }catch(e){ return false; } };
let revealed = false;
const linked = () => new Set(S.rels.flatMap(r=>[r[0],r[1]]));
const groupOf = id => S.groups.find(g=>g.m.some(m=>m[0]===id));

/* مبدّل العروض المشترك بين صفحات الشبكة */
const nav = on => `<nav class="filters sit-switch" aria-label="نوع الشبكة">${[['all','الشبكة الشاملة'],['','العلاقات العامة'],['now',`الوضع الحالي (ف${S.ch})`],['zoldyck','عائلة زولديك'],['timeline','الخط الزمني']].map(([k,t])=>`<a class="chip${k===on?' on" aria-current="page':''}" href="#/graph/${k||'Gon%20Freecss'}">${t}</a>`).join('')}</nav>`;

function view(arg){
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  const name = id => X.title(E[id]).replace(' هوي غو رو','');
  const total = S.groups.reduce((n,g)=>n+g.m.length,0);
  X.setTitle('الوضع الحالي للعلاقات (الفصل '+S.ch+')');
  focus = arg && (S.groups.some(g=>g.id===arg) || (E[arg] && groupOf(arg))) ? arg : null;
  X.page(`<div class="crumbs"><a href="#/graph">شبكة العلاقات</a> · الوضع الحالي</div><h1>شبكة العلاقات</h1>
  ${nav('now')}
  <div id="sit"></div>`);
  const root = document.getElementById('sit');
  if(shielded() && !revealed){
    root.innerHTML = `<div class="card sit-veil"><p>هذه الشبكة تكشف أحداث حرب الخلافة حتى الفصل ${S.ch}، ودرع الحرق عندك مضبوط قبلها.</p><button class="chip" type="button" id="sit-show">أظهرها</button></div>`;
    document.getElementById('sit-show').onclick = ()=>{ revealed = true; view(arg); };
    return;
  }
  const dead = Object.values(S.state).filter(s=>s[0]==='dead').length;
  root.innerHTML = `<p class="muted">${total} شخصية في ${S.groups.length} معسكراً و${S.rels.length} علاقة موثّقة بفصلها، منهم ${dead} متوفّى. انقر وجهاً أو عنوان معسكر لعزل علاقاته.</p>
  <div class="filters" role="group" aria-label="أنواع العلاقات">${Object.entries(S.types).map(([k,[t,c]])=>`<button type="button" class="chip sit-type${off.has(k)?'':' on'}" aria-pressed="${!off.has(k)}" data-t="${k}"><i class="sit-key${DASHED.has(k)?' dash':''}" style="--k:var(${c})"></i>${t}</button>`).join('')}</div>
  <div class="filters"><button type="button" class="chip${all?' on':''}" aria-pressed="${all}" id="sit-all">أظهر كل الشخصيات (${total})</button>
    <button type="button" class="chip" id="sit-in">تكبير +</button><button type="button" class="chip" id="sit-out">تصغير −</button><button type="button" class="chip" id="sit-clear">إلغاء التحديد</button></div>
  <div class="sit-scroll" tabindex="0" aria-label="لوحة الشبكة، قابلة للتمرير"><div id="sit-canvas"></div></div>
  <div id="sit-panel" aria-live="polite"></div>`;
  root.querySelectorAll('.sit-type').forEach(b=>b.onclick=()=>{ const k=b.dataset.t; off.has(k)?off.delete(k):off.add(k); b.classList.toggle('on',!off.has(k)); b.setAttribute('aria-pressed',!off.has(k)); draw(); });
  document.getElementById('sit-all').onclick = ev=>{ all=!all; ev.currentTarget.classList.toggle('on',all); ev.currentTarget.setAttribute('aria-pressed',all); draw(); };
  const size = ()=>{ const s=document.querySelector('#sit-canvas svg'); if(s) s.style.width=(zoom*100)+'%'; };
  document.getElementById('sit-in').onclick = ()=>{ zoom=Math.min(3,zoom*1.25); size(); };
  document.getElementById('sit-out').onclick = ()=>{ zoom=Math.max(.6,zoom/1.25); size(); };
  document.getElementById('sit-clear').onclick = ()=>{ focus=null; apply(); };

  let nodes, edges, heads;
  const el = (tag, attrs, parent) => { const n=document.createElementNS(NS,tag); for(const k in attrs) n.setAttribute(k,attrs[k]); if(parent) parent.appendChild(n); return n; };

  function draw(){
    const rels = S.rels.filter(r=>!off.has(r[2]));
    const keep = linked(); if(focus && E[focus]) keep.add(focus);
    const pos = {}; let W = 0, Hh = 0; const boxes = [];
    let x = GAP;
    for(const col of COLS){
      let y = GAP, used = false;
      for(const gid of col){
        const g = S.groups.find(v=>v.id===gid); if(!g) continue;
        const m = g.m.filter(v=>all || keep.has(v[0])); if(!m.length) continue;
        const h = HEAD + Math.ceil(m.length/PER)*CH + 6;
        boxes.push({g,x,y,h,count:g.m.length});
        m.forEach((v,i)=>{ const row=Math.floor(i/PER), n=Math.min(PER,m.length-row*PER), pad=(BW-n*CW)/2;
          pos[v[0]] = {x: x+BW-pad-(i%PER)*CW-CW/2, y: y+HEAD+row*CH+34, role:v[1]}; });
        y += h+GAP; used = true; Hh = Math.max(Hh,y);
      }
      if(used){ x += BW+GAP*2; W = x-GAP; }
    }
    const svg = el('svg',{viewBox:`0 0 ${W} ${Hh}`, role:'group', 'aria-label':'معسكرات الوضع الحالي وعلاقاتها'});
    const defs = el('defs',{},svg);
    for(const [k,[,c]] of Object.entries(S.types)){
      const mk = el('marker',{id:'sit-a-'+k, viewBox:'0 0 10 10', refX:9, refY:5, markerWidth:11, markerHeight:11, markerUnits:'userSpaceOnUse', orient:'auto'},defs);
      el('path',{d:'M0 0L10 5L0 10z'},mk).style.fill = `var(${c})`;
    }
    const clip = el('clipPath',{id:'sit-face', clipPathUnits:'objectBoundingBox'},defs); el('circle',{cx:.5,cy:.5,r:.5},clip);
    heads = [];
    for(const b of boxes){
      const r = el('rect',{x:b.x,y:b.y,width:BW,height:b.h,rx:16,class:'sit-box'},svg); r.style.stroke = `var(${b.g.c})`;
      const t = el('text',{x:b.x+BW/2,y:b.y+26,'text-anchor':'middle',class:'sit-head',tabindex:0,role:'button'},svg); t.textContent = `${b.g.t} · ${b.count}`;
      const pick = ()=>{ focus = focus===b.g.id?null:b.g.id; apply(); };
      t.addEventListener('click',pick); t.addEventListener('keydown',ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pick(); } });
      heads.push([b.g.id,t]);
    }
    const eg = el('g',{},svg), seen = {};
    edges = rels.filter(r=>pos[r[0]]&&pos[r[1]]).map(r=>{
      const a=pos[r[0]], b=pos[r[1]], key=[r[0],r[1]].sort().join('|'), k=seen[key]=(seen[key]||0)+1;
      const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||1;
      const bend=(k===1?.14:k%2?.14+.1*(k-1):-.1*k), cx=(a.x+b.x)/2-dy*bend, cy=(a.y+b.y)/2+dx*bend;
      const trim=(p,q)=>{ const l=Math.hypot(q.x-p.x,q.y-p.y)||1; return {x:p.x+(q.x-p.x)/l*29, y:p.y+(q.y-p.y)/l*29}; };
      const c={x:cx,y:cy}, s=trim(a,c), t=trim(b,c);
      const p = el('path',{d:`M${s.x} ${s.y}Q${cx} ${cy} ${t.x} ${t.y}`, class:'sit-edge'+(DASHED.has(r[2])?' dash':'')},eg);
      p.style.stroke = `var(${S.types[r[2]][1]})`;
      if(DIRECTED.has(r[2])) p.setAttribute('marker-end',`url(#sit-a-${r[2]})`);
      return {r,p};
    });
    nodes = Object.entries(pos).map(([id,p])=>{
      const e=E[id], st=S.state[id];
      const g = el('g',{class:'sit-node'+(st?' '+st[0]:''), transform:`translate(${p.x} ${p.y})`, tabindex:0, role:'button', 'aria-label':name(id)+(st?'، '+st[1]:'')},svg);
      el('title',{},g).textContent = name(id)+(p.role?' — '+p.role:'')+(st?' — '+st[1]:'');
      el('circle',{r:27,class:'sit-ring'},g);
      const letter = el('text',{'text-anchor':'middle',dy:'.35em',class:'sit-letter'},g); letter.textContent=[...name(id)][0]||'?';
      const im = X.images && X.pickImg(e);
      if(im){
        const pic = el('image',{x:-24,y:-24,width:48,height:48,preserveAspectRatio:'xMidYMin slice','clip-path':'url(#sit-face)'},g);
        const loc=X.imgThumb(im), rem=X.remoteThumb(im); let tried=false;
        pic.addEventListener('load',()=>letter.remove());
        pic.addEventListener('error',()=>{ if(!tried&&loc!==rem){ tried=true; pic.setAttribute('href',rem); } else pic.remove(); });
        pic.setAttribute('href',loc);
      }
      if(st){ el('circle',{cx:20,cy:-19,r:9,class:'sit-badge'},g); el('text',{x:20,y:-19,dy:'.36em','text-anchor':'middle',class:'sit-mark'},g).textContent = st[0]==='dead'?'✕':'!'; }
      const label = el('text',{y:45,'text-anchor':'middle',class:'sit-name'},g);
      const n = name(id); label.textContent = n.length>12 ? (n.split(' ')[0].length>12 ? n.slice(0,11)+'…' : n.split(' ')[0]) : n;
      const pick = ()=>{ focus = focus===id?null:id; apply(); };
      g.addEventListener('click',pick); g.addEventListener('keydown',ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pick(); } });
      return {id,g};
    });
    const box = document.getElementById('sit-canvas'); box.replaceChildren(svg); size(); apply();
  }

  function apply(){
    const g = focus && S.groups.find(v=>v.id===focus);
    const core = new Set(g ? g.m.map(m=>m[0]) : focus ? [focus] : []);
    const shown = S.rels.filter(r=>!off.has(r[2]) && (!focus || core.has(r[0]) || core.has(r[1])));
    const near = new Set(core); shown.forEach(r=>{ near.add(r[0]); near.add(r[1]); });
    nodes.forEach(n=>{ n.g.classList.toggle('dim', !!focus && !near.has(n.id)); n.g.classList.toggle('sel', n.id===focus); n.g.setAttribute('aria-pressed', n.id===focus); });
    edges.forEach(e=>{ const on = !focus || core.has(e.r[0]) || core.has(e.r[1]); e.p.classList.toggle('dim',!on); e.p.classList.toggle('hl',!!focus&&on); });
    heads.forEach(([id,t])=>t.classList.toggle('sel',id===focus));

    const who = id => `<button type="button" class="sit-who" data-id="${esc(id)}">${esc(name(id))}</button>`;
    const row = r => `<li><span class="sit-pair"><i class="sit-key${DASHED.has(r[2])?' dash':''}" style="--k:var(${S.types[r[2]][1]})"></i>${who(r[0])} ${DIRECTED.has(r[2])?'←':'—'} ${who(r[1])}</span> <span>${esc(r[4])}</span> <a href="#/read/${r[3]}">ف${r[3]}</a></li>`;
    let head = `<h2>كل العلاقات (${shown.length})</h2>`;
    if(g) head = `<h2>${esc(g.t)}</h2><p class="muted">${g.m.map(m=>who(m[0])+(m[1]?` <small>(${esc(m[1])})</small>`:'')+(S.state[m[0]]?` <small class="sit-st">${esc(S.state[m[0]][1])}</small>`:'')).join('، ')}</p>`;
    else if(focus){ const grp=groupOf(focus), role=(grp.m.find(m=>m[0]===focus)||[])[1], st=S.state[focus];
      head = `<h2>${esc(name(focus))}</h2><p class="muted">${esc(grp.t)}${role?' · '+esc(role):''}${st?' · <b class="sit-st">'+esc(st[1])+'</b>':''} · <a href="#/e/${X.enc(focus)}">صفحته</a> · <a href="#/graph/${X.enc(focus)}">شبكته العامة</a></p>`; }
    const byType = Object.entries(S.types).map(([k,[t]])=>{ const L=shown.filter(r=>r[2]===k).sort((a,b)=>b[3]-a[3]); return L.length?`<h3>${t} (${L.length})</h3><ul class="sit-list">${L.map(row).join('')}</ul>`:''; }).join('');
    const panel = document.getElementById('sit-panel');
    panel.innerHTML = head + (byType || '<p class="muted">لا علاقة موثّقة هنا حتى هذا الفصل ضمن الأنواع المختارة.</p>');
    panel.querySelectorAll('.sit-who').forEach(b=>b.onclick=()=>{ focus=b.dataset.id; if(!nodes.some(n=>n.id===focus)) draw(); else apply(); document.getElementById('sit-canvas').scrollIntoView({behavior:'smooth',block:'nearest'}); });
  }
  draw();
}
window.HXH_SITUATION = { view, nav, data:S, rels: () => (shielded() && !revealed) ? [] : S.rels };
})();
