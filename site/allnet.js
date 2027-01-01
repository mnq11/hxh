/* «الشبكة الشاملة» — تجمع الأساليب الثلاثة لكل شخصيات القصة:
   لوحة مجموعات (كالوضع الحالي)، وعند اختيار شخصية شبكة مركزية (كالعلاقات العامة) بأسهم عليها عبارات (كشبكة زولديك).
   المسار #/graph/all[/شخصية]. يُحمَّل بعد situation.js وzoldyck.js وقبل app.js. */
(function(){
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const S = window.SITUATION, Z = window.HXH_ZOLDYCK;
const T = { kill:['قتل','--tra',1], attack:['هجوم','--enh',1], hunt:['عداء','--tra',1,1], curse:['لعنة أو تحكّم','--man',1,1], ally:['تحالف وتعاون','--con',0],
  protect:['حماية','--emi',1], teach:['تدريب','--accent',1], love:['مودّة','--con',0], assoc:['ارتباط (من الويكي)','--muted',0], duty:['أوامر وتبعية','--accent',1], family:['قرابة','--spe',0], other:['علاقة متبادلة','--muted',0] };
const ZKIND = { love:'love', bond:'protect', duty:'duty', mix:'other', bad:'hunt' };
const BW = 340, PER = 4, CW = 82, CH = 98, HEAD = 42, GAP = 20, COLS = 5;
let off = new Set(['family','assoc']), zoom = 1, focus = null, revealed = false;
const shielded = () => { try{ const raw=localStorage.getItem('hxh_shield'); if(raw===null) return false; const v=Number(raw); return Number.isInteger(v)&&v>=0&&v<6; }catch(e){ return false; } };
const el = (tag,attrs,parent) => { const n=document.createElementNS(NS,tag); for(const k in attrs) n.setAttribute(k,attrs[k]); if(parent) parent.appendChild(n); return n; };

/* ---------- خريطة الفصائل: الأطراف الكبرى وما بينها ---------- */
const H_ = ' Hui Guo Rou';
const FW = 1200, FH = 800;
const AREAS = [ /* العنوان، اللون، x، y، العرض، الارتفاع */
  ['إمبراطورية كاكين','--tra',820,10,370,640], ['رابطة الصيادين','--emi',390,150,340,640], ['فريق بيوند','--enh',10,10,290,470],
  ['العناكب','--man',10,520,290,270], ['هيسوكا','--con',310,660,72,130], ['وكالات التصاريح','--muted',430,10,260,128] ];
const FACES = { /* المعرّف: x، y، نصف القطر، سطر تحت الاسم */
  'Steiner':[500,62,22], 'IPA Director':[620,62,22],
  ['Nasubi'+H_]:[930,90,48,'الملك'], ['Tserriednich'+H_]:[1090,200,44,'الأمير 4'], ['Woble'+H_]:[900,300,40,'الأمير 14'], 'Oito Hui Guo Rou':[985,315,26,'أمه'], 'Theta':[1150,90,22],
  'Beyond Netero':[155,90,50], 'Pariston Hill':[70,220,26], 'Ging Freecss':[240,220,26], 'Saiyu':[155,230,22], 'Muherr':[50,320,19], 'Curly':[120,320,19], 'Mascher':[190,320,19], 'Golem':[260,320,19], 'Pekotero':[85,400,19], 'Marione':[155,400,19], 'Usamen':[225,400,19],
  'Cheadle Yorkshire':[450,210,24], 'Mizaistom Nana':[530,210,24], 'Botobai Gigante':[610,210,24], 'Leorio Paradinight':[685,250,24],
  'Kurapika':[560,360,62], 'Bill':[670,370,24],
  'Izunavi':[445,520,24], 'Basho':[515,560,24], 'Melody':[585,520,24], 'Hanzo':[655,560,24], 'Biscuit Krueger':[620,650,24],
  'Chrollo Lucilfer':[235,600,36], 'Nobunaga Hazama':[55,580,20], 'Phinks Magcub':[120,580,20], 'Feitan Portor':[55,655,20], 'Machi Komacine':[120,655,20], 'Franklin Bordeau':[55,730,20], 'Shizuku Murasaki':[120,730,20], 'Bonolenov Ndongo':[190,715,20], 'Kalluto Zoldyck':[260,715,20],
  'Hisoka Morow':[346,720,26] };
/* الأمراء الباقون بترتيبهم */
[['Benjamin',1],['Camilla',2],['Zhang Lei',3],['Tubeppa',5],['Tyson',6],['Luzurus',7],['Salé-salé',8],['Halkenburg',9],['Kacho',10],['Fugetsu',11],['Momoze',12],['Marayam',13]]
  .forEach(([n,k],i)=>{ FACES[n+H_]=[870+(i%4)*90, 400+Math.floor(i/4)*78, 24, 'الأمير '+k]; });
/* من، إلى (معرّف أو نقطة)، العبارة، النوع، سهمان؟ ، موضع العبارة، الانحناء */
const ARROWS = [
  ['Beyond Netero',['Nasubi'+H_],'تحالف البعثة','ally',1,.22,-.16],
  ['Cheadle Yorkshire','Beyond Netero','تحتجزه وتراقبه','hunt',0,.45,.08],
  [[560,138],[560,150],'إشراف على البعثة','other',0,.5,0],
  ['Kurapika',['Tserriednich'+H_],'يريد عيون عشيرته','hunt',0,.55,-.05],
  ['Kurapika',['Woble'+H_],'يحرسه','protect',0,.6,0],
  ['Bill',['Woble'+H_],'يحرسه','protect',0,.4,.06],
  ['Kurapika',[560,505],'استأجر الحرّاس','ally',0,.5,0],
  [[722,545],[866,545],'يحرسون الأمراء','protect',0,.5,0],
  ['Theta',['Tserriednich'+H_],'حاولت قتله','attack',0,.45,.1],
  ['Chrollo Lucilfer',[818,470],'يطمعون بكنز السفينة','hunt',0,.25,-.16],
  ['Kurapika','Chrollo Lucilfer','ثأر كورتا','hunt',0,.5,.1],
  ['Chrollo Lucilfer','Hisoka Morow','مطاردة للقتل','kill',1,.5,.3],
  ['Ging Freecss','Pariston Hill','ينافسه ويكبحه','hunt',0,.5,-.85],
  ['Saiyu','Beyond Netero','متواطئ لتحريره','ally',0,.4,0] ];

function factions(box, X, pick){
  const s = el('svg',{viewBox:`0 0 ${FW} ${FH}`,role:'group','aria-label':'خريطة الفصائل'}); defs(s,'fac-a-');
  const bg=el('g',{},s), lines=el('g',{},s), faces=el('g',{},s), labels=el('g',{},s), pills=[];
  AREAS.forEach(([t,c,x,y,w,h])=>{ const r=el('rect',{x,y,width:w,height:h,rx:18,class:'fac-area'},bg); r.style.fill=r.style.stroke=`var(${c})`;
    if(h>150 || w>150) el('text',{x:x+w/2,y:y+h-10,'text-anchor':'middle',class:'sit-head fac-title'},bg).textContent=t;
    else el('text',{x:x+w/2,y:y+18,'text-anchor':'middle',class:'sit-head fac-title'},bg).textContent=t; });
  const at = v => typeof v==='string' ? (FACES[v] ? {x:FACES[v][0],y:FACES[v][1],r:FACES[v][2]} : null) : v.length===1 ? at(v[0]) : {x:v[0],y:v[1],r:0};
  ARROWS.forEach(([from,to,label,type,both,t,bend])=>{
    const a=at(from), b=at(to); if(!a||!b) return; const [,c,,dash]=T[type];
    const cx=(a.x+b.x)/2-(b.y-a.y)*bend, cy=(a.y+b.y)/2+(b.x-a.x)*bend;
    const trim=p=>{ const l=Math.hypot(cx-p.x,cy-p.y)||1, g=p.r?p.r+6:0; return {x:p.x+(cx-p.x)/l*g,y:p.y+(cy-p.y)/l*g}; };
    const p0=trim(a), p1=trim(b);
    const path=el('path',{d:`M${p0.x} ${p0.y}Q${cx} ${cy} ${p1.x} ${p1.y}`,class:'sit-edge hl'+(dash?' dash':'')},lines); path.style.stroke=`var(${c})`;
    path.setAttribute('marker-end',`url(#fac-a-${type})`); if(both){ path.setAttribute('marker-start',`url(#fac-a-${type})`); }
    const lx=(1-t)*(1-t)*p0.x+2*t*(1-t)*cx+t*t*p1.x, ly=(1-t)*(1-t)*p0.y+2*t*(1-t)*cy+t*t*p1.y;
    const g=el('g',{class:'zol-label'},labels), rect=el('rect',{rx:11,height:22,y:ly-11},g); rect.style.stroke=`var(${c})`;
    const txt=el('text',{x:lx,y:ly,dy:'.35em','text-anchor':'middle'},g); txt.textContent=label; pills.push([rect,txt,lx]);
  });
  s.querySelectorAll('marker').forEach(m=>m.setAttribute('orient','auto-start-reverse'));
  for(const [id,[x,y,r,sub]] of Object.entries(FACES)){
    if(!X.E[id]) continue; const st=S&&S.state[id];
    const g=el('g',{class:'sit-node'+(st?' '+st[0]:''),transform:`translate(${x} ${y})`,tabindex:0,role:'button'},faces);
    const n=face(id,r-3,g,X); g.setAttribute('aria-label',n+(st?'، '+st[1]:''));
    el('title',{},g).textContent=n+(st?' — '+st[1]:'');
    el('text',{y:r+15,'text-anchor':'middle',class:'sit-name'},g).textContent=(r>=40?n:short(n))+(sub&&r>=40?' · '+sub:'');
    press(g,()=>pick(id));
  }
  box.replaceChildren(s);
  pills.forEach(([rect,txt,lx])=>{ const w=txt.getComputedTextLength()+18; rect.setAttribute('width',w); rect.setAttribute('x',lx-w/2); });
}

/* ---------- البيانات: مجموعة لكل شخصية، وكل العلاقات بين الشخصيات ---------- */
let M = null;
function model(){
  if(M) return M;
  const X = window.HXH_CTX, E = X.E, OUT = X.OUT;
  const chars = Object.keys(E).filter(k=>E[k].ty==='character');
  const of = new Map(), groups = [];
  const add = (gid, title, color, id) => { let g = groups.find(v=>v.id===gid); if(!g) groups.push(g={id:gid,t:title,c:color,m:[]}); g.m.push(id); of.set(id,g); };
  if(S) S.groups.forEach(g=>g.m.forEach(([id])=>{ if(E[id]&&!of.has(id)) add(g.id,g.t,g.c,id); }));
  /* الباقون: أول منظمة ينتمون إليها (حالياً ثم سابقاً) إن جمعت ثلاثة فأكثر، وإلا فأول أرك ظهروا فيه */
  const orgs = id => ['member_of','former_member_of'].flatMap(r=>(OUT[id]||[]).filter(([t,x])=>x===r&&E[t]&&E[t].ty==='group').map(([t])=>t));
  const size = {}; chars.filter(c=>!of.has(c)).forEach(c=>new Set(orgs(c)).forEach(t=>size[t]=(size[t]||0)+1));
  const rest = [];
  chars.filter(c=>!of.has(c)).forEach(c=>{ const o=orgs(c).find(t=>size[t]>=3); o ? add('o:'+o, X.title(E[o]), '--accent', c) : rest.push(c); });
  /* أرك الظهور الأول من رقم فصله في المانجا */
  const ARCS = [[43,'امتحان الصيادين وآل زولديك'],[63,'ساحة السماء'],[119,'يورك نيو'],[185,'جزيرة الطمع'],[318,'نمل الكيميرا'],[339,'انتخابات الرئيس'],[9999,'القارة المظلمة والخلافة']];
  rest.forEach(c=>{ const n=Number((((E[c].f||{})['manga debut']||{}).t||'').match(/Chapter\s*(\d+)/i)?.[1]); const i=n?ARCS.findIndex(a=>n<=a[0]):-1;
    add('a:'+i, i<0 ? 'بلا ظهور في المانجا أو غير معروف' : 'آخرون: '+ARCS[i][1], '--muted', c); });
  const rels = [], have = new Set();
  const push = (a,b,type,label,note,ch) => { if(a!==b&&of.has(a)&&of.has(b)){ rels.push({a,b,type,label,note:note||label,ch}); have.add([a,b].sort().join('|')); } };
  if(S) S.rels.forEach(([a,b,k,ch,note])=>push(a,b,k,S.types[k][0],note,ch));
  if(Z) Z.rels.forEach(([a,b,k,,short,note])=>push(Z.id(a),Z.id(b),ZKIND[k],short,note));
  const done = new Set();
  const kin = r => { const raw=r.split(':').slice(1).join(':').trim().toLowerCase(); return X.KIN_AR[raw] || X.KIN_AR[raw.split(/[,;]/)[0]] || 'قريب'; };
  chars.forEach(a=>(OUT[a]||[]).forEach(([b,r])=>{
    if(!of.has(b)) return; const key=[a,b].sort().join('|'); if(done.has(key)) return;
    if(r.startsWith('relative')){ done.add(key); const l=kin(r); rels.push({a,b,type:'family',label:l,note:l,kin:true}); }
    else if((r==='member_of'||r==='former_member_of') && !have.has(key)){ done.add(key); const l=r==='member_of'?'ارتباط':'ارتباط سابق'; rels.push({a,b,type:'assoc',label:l,note:l}); }
  }));
  const order = g => g.id.startsWith('a:') ? 2 : g.id.startsWith('o:') ? 1 : 0;
  groups.sort((a,b)=>order(a)-order(b) || (order(a)===1 ? b.m.length-a.m.length : order(a)===2 ? a.id.slice(2)-b.id.slice(2) : 0));
  return M = {groups, of, rels, chars};
}

/* 560 صورة دفعة واحدة تُسقط اتصالات الخادم المحلي: تُحمَّل صور اللوحة عند اقترابها من الشاشة فقط */
const lazy = window.IntersectionObserver ? new IntersectionObserver(es=>es.forEach(v=>{ if(v.isIntersecting){ lazy.unobserve(v.target); v.target._load(); } }),{rootMargin:'150px'}) : null;

function face(id, r, parent, X, later){
  const e=X.E[id], st=S&&S.state[id];
  el('circle',{r:r+3,class:'sit-ring'},parent);
  const n=X.title(e).replace(' هوي غو رو','');
  const letter=el('text',{'text-anchor':'middle',dy:'.35em',class:'sit-letter'},parent); letter.textContent=[...n][0]||'?';
  const im = X.images && X.pickImg(e);
  if(im){
    const pic=el('image',{x:-r,y:-r,width:2*r,height:2*r,preserveAspectRatio:'xMidYMin slice','clip-path':'url(#all-face)'},parent);
    const loc=X.imgThumb(im), rem=X.remoteThumb(im); let tried=false;
    pic.addEventListener('load',()=>letter.remove());
    pic.addEventListener('error',()=>{ if(!tried&&loc!==rem){ tried=true; pic.setAttribute('href',rem); } else pic.remove(); });
    if(later&&lazy){ parent._load=()=>pic.setAttribute('href',loc); lazy.observe(parent); } else pic.setAttribute('href',loc);
  }
  if(st){ el('circle',{cx:r*.8,cy:-r*.75,r:9,class:'sit-badge'},parent); el('text',{x:r*.8,y:-r*.75,dy:'.36em','text-anchor':'middle',class:'sit-mark'},parent).textContent=st[0]==='dead'?'✕':'!'; }
  return n;
}
const defs = (svg, prefix) => { const d=el('defs',{},svg);
  for(const [k,[,c]] of Object.entries(T)){ const m=el('marker',{id:prefix+k,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:11,markerHeight:11,markerUnits:'userSpaceOnUse',orient:'auto'},d); el('path',{d:'M0 0L10 5L0 10z'},m).style.fill=`var(${c})`; }
  el('circle',{cx:.5,cy:.5,r:.5},el('clipPath',{id:'all-face',clipPathUnits:'objectBoundingBox'},d)); };
const short = n => n.length>13 ? (n.split(' ')[0].length>13 ? n.slice(0,12)+'…' : n.split(' ')[0]) : n;
const press = (g, fn) => { g.addEventListener('click',fn); g.addEventListener('keydown',ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); fn(); } }); };

function view(arg){
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  X.setTitle('الشبكة الشاملة للشخصيات');
  X.page(`<div class="crumbs"><a href="#/graph">شبكة العلاقات</a> · الشاملة</div><h1>شبكة العلاقات</h1>${window.HXH_SITUATION?HXH_SITUATION.nav('all'):''}<div id="all"></div>`);
  const root = document.getElementById('all');
  if(shielded() && !revealed){
    root.innerHTML = `<div class="card sit-veil"><p>الشبكة الشاملة تكشف أحداث القصة حتى أحدث فصل، ودرع الحرق عندك مضبوط قبل ذلك.</p><button class="chip" type="button" id="all-show">أظهرها</button></div>`;
    document.getElementById('all-show').onclick = ()=>{ revealed=true; view(arg); };
    return;
  }
  const {groups, of, rels, chars} = model();
  if(lazy) lazy.disconnect();
  const name = id => X.title(E[id]).replace(' هوي غو رو','');
  focus = arg && of.has(arg) ? arg : null;
  root.innerHTML = `<p class="muted">كل شخصيات القصة (${chars.length}) في ${groups.length} مجموعة. اختر وجهاً أو ابحث عن اسم لتظهر شبكته في المركز بعباراتها.</p>
  <div class="filters"><input id="all-q" type="search" list="all-l" placeholder="ابحث عن شخصية…" aria-label="ابحث عن شخصية"><datalist id="all-l">${chars.map(c=>`<option value="${esc(name(c))}">`).join('')}</datalist>
    <button type="button" class="chip" id="all-in">تكبير +</button><button type="button" class="chip" id="all-out">تصغير −</button></div>
  <div class="filters" role="group" aria-label="أنواع العلاقات">${Object.entries(T).map(([k,[t,c,,dash]])=>`<button type="button" class="chip all-type${off.has(k)?'':' on'}" aria-pressed="${!off.has(k)}" data-t="${k}"><i class="sit-key${dash?' dash':''}" style="--k:var(${c})"></i>${t}</button>`).join('')}</div>
  <div id="all-ego"></div>
  <h2>خريطة الفصائل <small class="muted">(الوضع حتى ف${S.ch})</small></h2>
  <div class="sit-scroll all-fac-wrap" tabindex="0" aria-label="خريطة الفصائل، قابلة للتمرير"><div class="all-fac"></div></div>
  <h2>كل الشخصيات</h2>
  <div class="sit-scroll" tabindex="0" aria-label="لوحة المجموعات، قابلة للتمرير"><div id="sit-canvas"></div></div>`;

  /* لوحة المجموعات */
  const cols = Array(COLS).fill(GAP), pos = {}, boxes = [];
  groups.forEach(g=>{ const h=HEAD+Math.ceil(g.m.length/PER)*CH+8, i=cols.indexOf(Math.min(...cols)), x=GAP+(COLS-1-i)*(BW+GAP), y=cols[i]; cols[i]+=h+GAP; boxes.push({g,x,y,h}); });
  const W = GAP+COLS*(BW+GAP), H = Math.max(...cols);
  const svg = el('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'مجموعات الشخصيات'}); defs(svg,'all-a-');
  const bg=el('g',{},svg), eg=el('g',{},svg), ng=el('g',{},svg), nodes={};
  boxes.forEach(({g,x,y,h})=>{
    el('rect',{x,y,width:BW,height:h,rx:16,class:'sit-box'},bg).style.stroke=`var(${g.c})`;
    el('text',{x:x+BW/2,y:y+27,'text-anchor':'middle',class:'sit-head'},bg).textContent=`${g.t} · ${g.m.length}`;
    g.m.forEach((id,i)=>{ const row=Math.floor(i/PER), n=Math.min(PER,g.m.length-row*PER), pad=(BW-n*CW)/2;
      const p=pos[id]={x:x+BW-pad-(i%PER)*CW-CW/2, y:y+HEAD+row*CH+34}, st=S&&S.state[id];
      const node=el('g',{class:'sit-node'+(st?' '+st[0]:''),transform:`translate(${p.x} ${p.y})`,tabindex:0,role:'button','aria-label':name(id)},ng);
      el('title',{},node).textContent=name(id)+(st?' — '+st[1]:'');
      face(id,24,node,X,true);
      el('text',{y:45,'text-anchor':'middle',class:'sit-name'},node).textContent=short(name(id));
      press(node,()=>select(focus===id?null:id,true)); nodes[id]=node;
    });
  });
  document.getElementById('sit-canvas').replaceChildren(svg);
  const size = ()=>{ svg.style.width=(zoom*100)+'%'; }; size();
  document.getElementById('all-in').onclick = ()=>{ zoom=Math.min(4,zoom*1.3); size(); };
  document.getElementById('all-out').onclick = ()=>{ zoom=Math.max(.7,zoom/1.3); size(); };

  function board(){
    eg.replaceChildren();
    const mine = rels.filter(r=>!off.has(r.type) && (focus ? r.a===focus||r.b===focus : true));
    const near = new Set([focus]); mine.forEach(r=>{ near.add(r.a); near.add(r.b); });
    for(const id in nodes){ nodes[id].classList.toggle('dim',!!focus&&!near.has(id)); nodes[id].classList.toggle('sel',id===focus); }
    mine.forEach(r=>{ const a=pos[r.a], b=pos[r.b], [,c,dir,dash]=T[r.type], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||1;
      const cx=(a.x+b.x)/2-dy*.14, cy=(a.y+b.y)/2+dx*.14, l=Math.hypot(cx-b.x,cy-b.y)||1;
      const p=el('path',{d:`M${a.x} ${a.y}Q${cx} ${cy} ${b.x+(cx-b.x)/l*29} ${b.y+(cy-b.y)/l*29}`,class:'sit-edge'+(dash?' dash':'')+(focus?' hl':'')},eg);
      p.style.stroke=`var(${c})`; if(dir) p.setAttribute('marker-end',`url(#all-a-${r.type})`);
    });
  }

  /* الشبكة المركزية للشخصية المختارة */
  function ego(){
    const box = document.getElementById('all-ego');
    if(!focus){ box.innerHTML=''; return; }
    const mine = rels.filter(r=>r.a===focus||r.b===focus);
    const by = new Map(); mine.forEach(r=>{ const o=r.a===focus?r.b:r.a; if(!by.has(o)) by.set(o,[]); by.get(o).push(r); });
    /* الأحداث أولاً ثم القرابة ثم التبعية */
    const rank = L => Math.min(...L.map(r=>r.type==='assoc'?2:r.type==='family'?1:0));
    const all = [...by].sort((a,b)=>rank(a[1])-rank(b[1]) || X.importance(E[b[0]])-X.importance(E[a[0]]));
    const list = all.slice(0,30), n=list.length, two=n>14;
    const W=1100, H=two?1000:n>7?780:620, cx=W/2, cy=H/2;
    const s = el('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'شبكة '+name(focus)}); defs(s,'ego-a-');
    const lines=el('g',{},s), faces=el('g',{},s), labels=el('g',{},s), pills=[];
    list.forEach(([o,L],i)=>{
      const ang=-Math.PI/2+i*2*Math.PI/n+(n===2?Math.PI/2:0), far=!two||i%2===0, R=far?1:.64;
      const x=cx+Math.cos(ang)*(cx-75)*R, y=cy+Math.sin(ang)*(cy-80)*R;
      const r = L.slice().sort((a,b)=>(a.type==='assoc')-(b.type==='assoc') || (b.ch||0)-(a.ch||0))[0];
      const [,c,dir,dash]=T[r.type];
      const label = r.kin ? (mine.find(v=>v.kin&&v.a===focus&&v.b===o)||{label:'قريب'}).label : r.label;
      const from = dir&&r.a!==focus ? [x,y,cx,cy,50] : [cx,cy,x,y,34];
      const [ax,ay,bx,by2,gap]=from, d=Math.hypot(bx-ax,by2-ay)||1, ux=(bx-ax)/d, uy=(by2-ay)/d;
      const p=el('path',{d:`M${ax+ux*(gap===50?34:50)} ${ay+uy*(gap===50?34:50)}L${bx-ux*gap} ${by2-uy*gap}`,class:'sit-edge hl'+(dash?' dash':'')},lines);
      p.style.stroke=`var(${c})`; if(dir) p.setAttribute('marker-end',`url(#ego-a-${r.type})`);
      const t=two&&!far?.52:.62, lx=cx+(x-cx)*t, ly=cy+(y-cy)*t;
      const g=el('g',{class:'zol-label'},labels); el('title',{},g).textContent=L.map(v=>v.note).join('، ');
      const rect=el('rect',{rx:11,height:22,y:ly-11},g); rect.style.stroke=`var(${c})`;
      const txt=el('text',{x:lx,y:ly,dy:'.35em','text-anchor':'middle'},g); txt.textContent=label+(L.length>1?` +${L.length-1}`:''); pills.push([rect,txt,lx]);
      const node=el('g',{class:'sit-node'+(S&&S.state[o]?' '+S.state[o][0]:''),transform:`translate(${x} ${y})`,tabindex:0,role:'button','aria-label':name(o)},faces);
      face(o,31,node,X); el('text',{y:52,'text-anchor':'middle',class:'sit-name zol-name'},node).textContent=short(name(o));
      press(node,()=>select(o));
    });
    const c=el('g',{class:'sit-node sel'+(S&&S.state[focus]?' '+S.state[focus][0]:''),transform:`translate(${cx} ${cy})`},faces);
    face(focus,47,c,X); el('text',{y:70,'text-anchor':'middle',class:'sit-name zol-name'},c).textContent=name(focus);

    const st=S&&S.state[focus], who=id=>`<button type="button" class="sit-who" data-id="${esc(id)}">${esc(name(id))}</button>`;
    box.innerHTML = `<h2>${esc(name(focus))}</h2><p class="muted">${esc(of.get(focus).t)}${st?' · <b class="sit-st">'+esc(st[1])+'</b>':''} · <a href="#/e/${X.enc(focus)}">صفحته</a> · <button type="button" class="sit-who" id="all-x">إلغاء الاختيار</button></p>
      <div class="sit-scroll all-ego-wrap"><div class="all-ego"></div></div>
      ${mine.length?`<p class="muted">${mine.length} علاقة مع ${all.length}${all.length>n?` (في الرسم أبرز ${n})`:''}</p><ul class="sit-list">${mine.slice().sort((a,b)=>(b.ch||0)-(a.ch||0)).map(r=>{ const [t,c,dir,dash]=T[r.type];
        return `<li><span class="sit-pair"><i class="sit-key${dash?' dash':''}" style="--k:var(${c})"></i>${who(r.a)} ${dir?'←':'—'} ${who(r.b)}</span> <span><b>${t}:</b> ${esc(r.kin?name(r.b)+' — '+r.label+' لـ'+name(r.a):r.note)}</span>${r.ch?` <a href="#/read/${r.ch}">ف${r.ch}</a>`:''}</li>`; }).join('')}</ul>`:'<p class="muted">لا علاقة موثّقة مع شخصية أخرى في البيانات.</p>'}`;
    box.querySelector('.all-ego').appendChild(s);
    pills.forEach(([rect,txt,lx])=>{ const w=txt.getComputedTextLength()+18; rect.setAttribute('width',w); rect.setAttribute('x',lx-w/2); });
    box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>select(b.dataset.id));
    document.getElementById('all-x').onclick=()=>select(null);
  }

  function select(id, scroll){ focus=id; board(); ego(); if(id&&scroll) document.getElementById('all-ego').scrollIntoView({behavior:'smooth',block:'start'}); }
  root.querySelectorAll('.all-type').forEach(b=>b.onclick=()=>{ const k=b.dataset.t; off.has(k)?off.delete(k):off.add(k); b.classList.toggle('on',!off.has(k)); b.setAttribute('aria-pressed',!off.has(k)); board(); });
  const q=document.getElementById('all-q');
  const find=()=>{ const v=q.value.trim(); if(!v) return; const hit=chars.find(c=>name(c)===v) || chars.find(c=>name(c).includes(v)||c.toLowerCase().includes(v.toLowerCase())); if(hit&&of.has(hit)) select(hit,true); };
  q.addEventListener('change',find); q.addEventListener('keydown',ev=>{ if(ev.key==='Enter') find(); });
  factions(root.querySelector('.all-fac'), X, id=>{ if(of.has(id)) select(id,true); });
  select(focus);
}
window.HXH_ALLNET = { view };
})();
