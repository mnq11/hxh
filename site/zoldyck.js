/* شبكة عائلة زولديك وخدمها عند أزمة ألوكا (قوس الانتخابات) — المسار #/graph/zoldyck[/شخصية].
   يستعمل أنماط situation.css، ويُحمَّل بعد situation.js وقبل app.js. */
(function(){
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const W = 1200, H = 860;
const P = { Killua:[600,80], Illumi:[1070,100], Tsubone:[110,90], Amane:[110,270], Alluka:[545,305], Zeno:[290,410], Silva:[765,440],
  Kikyo:[1085,440], Gotoh:[100,600], Canary:[215,780], Milluki:[515,770], Maha:[815,775], Kalluto:[1085,760] };
const id = k => (k==='Tsubone'||k==='Amane'||k==='Gotoh'||k==='Canary') ? k : k+' Zoldyck';
const KINDS = { love:['مودّة','--con'], bond:['ولاء ورعاية','--emi'], duty:['أوامر وطاعة','--accent'], mix:['علاقة متبادلة','--spe'], bad:['نفور أو سيطرة','--tra'] };
/* من، إلى، النوع، في الاتجاهين، عبارة السهم، الشرح، الانحناء، موضع العبارة */
const R = [
 ['Killua','Alluka','love',1,'محبة متبادلة','ألوكا تثق به، وهو الوحيد الذي يعاملها بحنان',0,.5],
 ['Illumi','Killua','bad',0,'يسيطر عليه','يحبه حباً متملّكاً، وزرع في دماغه إبرة ليضمن طاعته',-.11,.5],
 ['Killua','Illumi','bad',0,'يخافه ويتمرّد','ظل يخشاه حتى انتزع الإبرة',-.11,.5],
 ['Illumi','Alluka','bad',0,'يطمع بقدرتها','يريد التحكّم بقدرة ألوكا ولا يعدّها من العائلة',.07,.4],
 ['Killua','Tsubone','bad',0,'يتضايق منها','رافقته رغماً عنه، وتنذره بإعادته بالقوة إن خالف الشروط',.1,.5],
 ['Tsubone','Killua','bond',0,'تحبه وتراقبه','تعترف بأنها مولعة به، ومكلفة بمراقبته',.1,.5],
 ['Tsubone','Amane','mix',1,'جدة وحفيدتها','كُلّفتا معاً بمرافقة كيلوا وألوكا',0,.5],
 ['Tsubone','Silva','duty',0,'ولاء تام','تنفّذ أوامر سيلفا دون تردد',-.22,.42],
 ['Silva','Amane','duty',0,'يكلّفها','أمرها بمراقبة كيلوا وانتزاع ألوكا إن ابتعد عنها',-.14,.84],
 ['Silva','Killua','love',0,'يراه وريثه','يقدّره كثيراً وجعله وريث العائلة',.1,.5],
 ['Killua','Silva','mix',0,'يحترمه','يحترمه، ثم تمرّد حين أدرك موافقته المبطّنة على قتل ألوكا',.1,.5],
 ['Killua','Zeno','mix',0,'يحترمه','يحترم جده',.06,.5],
 ['Killua','Kikyo','bad',0,'تزعجه','يجدها مزعجة',.08,.68],
 ['Kikyo','Killua','love',0,'تدلّله بإفراط','تفرط في تدليله وتريده قاتلاً بارداً',.14,.22],
 ['Silva','Kikyo','love',1,'زوجان','علاقتهما طيبة ويحبها',0,.5],
 ['Silva','Zeno','mix',1,'أخذ وعطاء','علاقة ندّية مع أبيه، وإن كان لا يطيق ثرثرته',0,.5],
 ['Silva','Illumi','duty',0,'يأمره','بأمره زرع إيلومي الإبرة في كيلوا',-.06,.68],
 ['Kikyo','Illumi','mix',1,'أخذ وعطاء','تتعامل مع ابنها الأكبر بالمثل',0,.5],
 ['Kikyo','Alluka','bad',0,'تريد ضبط قدرتها','لا توافق على قتلها، لكنها تريد التحكّم بقدرتها وحماية كيلوا منها',.06,.36],
 ['Milluki','Silva','duty',0,'يطيعه','أجبن من أن يعصي أباه',-.04,.45],
 ['Milluki','Zeno','duty',0,'يطيعه','أجبن من أن يعصي جده',.04,.5],
 ['Milluki','Killua','mix',1,'إخوة يتشاجرون','يتشاجران كثيراً ويتعاونان أحياناً',-.04,.23],
 ['Kalluto','Alluka','bad',0,'يغار منها','يُقال إنه يغار من ألوكا لسبب لم يُكشف',.06,.27],
 ['Kalluto','Illumi','duty',0,'يطيعه ويحترمه','رافقه كثيراً في مهام الاغتيال',.17,.25],
 ['Maha','Kalluto','mix',1,'مهمة مشتركة','شارك كالوتو وإيلومي اغتيال «الدونات العشرة» في يورك نيو',0,.5],
 ['Gotoh','Killua','bond',0,'رعاه كابنه','اعتنى بكيلوا كأنه ابنه',.3,.2],
 ['Canary','Killua','bond',0,'وفية له','خالفت أوامرها أكثر من مرة من أجله',.24,.14],
];
const shielded = () => { try{ const raw=localStorage.getItem('hxh_shield'); if(raw===null) return false; const v=Number(raw); return Number.isInteger(v)&&v>=0&&v<5; }catch(e){ return false; } };
let revealed = false;

function view(arg){
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  const name = k => X.title(E[id(k)]).replace(/ (زولديك|زولدايك)/,'');
  const keys = Object.keys(P).filter(k=>E[id(k)]);
  let focus = keys.find(k=>id(k)===arg) || null;
  X.setTitle('شبكة عائلة زولديك');
  X.page(`<div class="crumbs"><a href="#/graph">شبكة العلاقات</a> · عائلة زولديك</div><h1>شبكة العلاقات</h1>
  ${window.HXH_SITUATION?HXH_SITUATION.nav('zoldyck'):''}<div id="zol"></div>`);
  const root = document.getElementById('zol');
  if(shielded() && !revealed){
    root.innerHTML = `<div class="card sit-veil"><p>هذه الشبكة تكشف أحداث قوس الانتخابات، ودرع الحرق عندك مضبوط قبله.</p><button class="chip" type="button" id="zol-show">أظهرها</button></div>`;
    document.getElementById('zol-show').onclick = ()=>{ revealed=true; view(arg); };
    return;
  }
  root.innerHTML = `<p class="muted">العائلة وخدمها عند أزمة ألوكا (قوس الانتخابات). انقر وجهاً لعزل علاقاته.</p>
  <div class="legend">${Object.values(KINDS).map(([t,c])=>`<span><i style="background:var(${c})"></i>${t}</span>`).join('')}</div>
  <div class="sit-scroll" tabindex="0" aria-label="لوحة الشبكة، قابلة للتمرير"><div id="sit-canvas"></div></div><div id="sit-panel" aria-live="polite"></div>`;
  const el = (tag,attrs,parent) => { const n=document.createElementNS(NS,tag); for(const k in attrs) n.setAttribute(k,attrs[k]); if(parent) parent.appendChild(n); return n; };
  const svg = el('svg',{viewBox:`0 0 ${W} ${H}`, role:'group', 'aria-label':'علاقات عائلة زولديك'});
  const defs = el('defs',{},svg);
  for(const [k,[,c]] of Object.entries(KINDS)){
    const mk = el('marker',{id:'zol-a-'+k, viewBox:'0 0 10 10', refX:9, refY:5, markerWidth:12, markerHeight:12, markerUnits:'userSpaceOnUse', orient:'auto-start-reverse'},defs);
    el('path',{d:'M0 0L10 5L0 10z'},mk).style.fill=`var(${c})`;
  }
  el('circle',{cx:.5,cy:.5,r:.5},el('clipPath',{id:'zol-face', clipPathUnits:'objectBoundingBox'},defs));
  const lines = el('g',{},svg), faces = el('g',{},svg), labels = el('g',{},svg);
  const edges = R.filter(r=>keys.includes(r[0])&&keys.includes(r[1])).map(r=>{
    const [a,b,kind,both,short,,bend,t] = r, [ax,ay]=P[a], [bx,by]=P[b];
    const cx=(ax+bx)/2-(by-ay)*bend, cy=(ay+by)/2+(bx-ax)*bend;
    const trim=(x,y)=>{ const l=Math.hypot(cx-x,cy-y)||1; return [x+(cx-x)/l*44, y+(cy-y)/l*44]; };
    const s=trim(ax,ay), e=trim(bx,by);
    const path = el('path',{d:`M${s}Q${cx} ${cy} ${e}`, class:'sit-edge'},lines);
    path.style.stroke=`var(${KINDS[kind][1]})`;
    path.setAttribute('marker-end',`url(#zol-a-${kind})`); if(both) path.setAttribute('marker-start',`url(#zol-a-${kind})`);
    const lx=(1-t)*(1-t)*s[0]+2*t*(1-t)*cx+t*t*e[0], ly=(1-t)*(1-t)*s[1]+2*t*(1-t)*cy+t*t*e[1];
    const g = el('g',{class:'zol-label'},labels);
    const box = el('rect',{rx:11, height:22, y:ly-11},g); box.style.stroke=`var(${KINDS[kind][1]})`;
    const text = el('text',{x:lx, y:ly, dy:'.35em', 'text-anchor':'middle'},g); text.textContent=short;
    return {r,path,g,box,text,lx};
  });
  const nodes = keys.map(k=>{
    const e=E[id(k)], [x,y]=P[k];
    const g = el('g',{class:'sit-node', transform:`translate(${x} ${y})`, tabindex:0, role:'button', 'aria-label':name(k)},faces);
    el('circle',{r:42,class:'sit-ring'},g);
    const letter = el('text',{'text-anchor':'middle',dy:'.35em',class:'sit-letter'},g); letter.textContent=[...name(k)][0];
    const im = X.images && X.pickImg(e);
    if(im){
      const pic = el('image',{x:-39,y:-39,width:78,height:78,preserveAspectRatio:'xMidYMin slice','clip-path':'url(#zol-face)'},g);
      const loc=X.imgThumb(im), rem=X.remoteThumb(im); let tried=false;
      pic.addEventListener('load',()=>letter.remove());
      pic.addEventListener('error',()=>{ if(!tried&&loc!==rem){ tried=true; pic.setAttribute('href',rem); } else pic.remove(); });
      pic.setAttribute('href',loc);
    }
    el('text',{y:62,'text-anchor':'middle',class:'sit-name zol-name'},g).textContent=name(k);
    const pick=()=>{ focus = focus===k?null:k; apply(); };
    g.addEventListener('click',pick); g.addEventListener('keydown',ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pick(); } });
    return {k,g};
  });
  document.getElementById('sit-canvas').replaceChildren(svg);
  const fit = ()=>edges.forEach(x=>{ const w=x.text.getComputedTextLength()+18; x.box.setAttribute('width',w); x.box.setAttribute('x',x.lx-w/2); });
  fit(); if(document.fonts) document.fonts.ready.then(fit);

  function apply(){
    const on = r => !focus || r[0]===focus || r[1]===focus;
    const near = new Set(focus?[focus]:keys); if(focus) R.forEach(r=>{ if(on(r)){ near.add(r[0]); near.add(r[1]); } });
    nodes.forEach(n=>{ n.g.classList.toggle('dim',!near.has(n.k)); n.g.classList.toggle('sel',n.k===focus); n.g.setAttribute('aria-pressed',n.k===focus); });
    edges.forEach(x=>{ x.path.classList.toggle('dim',!on(x.r)); x.path.classList.toggle('hl',!!focus&&on(x.r)); x.g.classList.toggle('dim',!on(x.r)); });
    const who = k => `<button type="button" class="sit-who" data-k="${k}">${esc(name(k))}</button>`;
    const shown = R.filter(r=>keys.includes(r[0])&&keys.includes(r[1])&&on(r));
    const panel = document.getElementById('sit-panel');
    panel.innerHTML = (focus?`<h2>${esc(name(focus))}</h2><p class="muted"><a href="#/e/${X.enc(id(focus))}">صفحته</a> · <a href="#/graph/${X.enc(id(focus))}">شبكته العامة</a></p>`:`<h2>كل العلاقات (${shown.length})</h2>`)
      + `<ul class="sit-list">${shown.map(r=>`<li><span class="sit-pair"><i class="sit-key" style="--k:var(${KINDS[r[2]][1]})"></i>${who(r[0])} ${r[3]?'↔':'←'} ${who(r[1])}</span> <span><b>${r[4]}:</b> ${r[5]}</span></li>`).join('')}</ul>`;
    panel.querySelectorAll('.sit-who').forEach(b=>b.onclick=()=>{ focus=b.dataset.k; apply(); document.getElementById('sit-canvas').scrollIntoView({behavior:'smooth',block:'nearest'}); });
  }
  apply();
}
window.HXH_ZOLDYCK = { view, rels:R, id };
})();
