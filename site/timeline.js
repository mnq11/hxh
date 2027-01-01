/* «الخط الزمني» للعلاقات بترتيب أحداث القصة لا ترتيب النشر — المسار #/graph/timeline[/شخصية].
   البيانات في timeline_data.js (يولّدها scripts/build_timeline.py)، ومبدّل العروض من situation.js. */
(function(){
'use strict';
const T = window.TIMELINE, Sit = window.HXH_SITUATION; if(!T || !Sit) return;
const S = Sit.data;
const DIRECTED = new Set(['kill','attack','curse','hunt','protect','teach']);
const TYPES = Object.assign({}, S.types, { love:['عاطفة','--tra'] });
const level = () => { try{ const raw = localStorage.getItem('hxh_shield'); if(raw===null) return 6; const v = Number(raw); return Number.isInteger(v) && v>=0 && v<6 ? v : 6; }catch(e){ return 6; } };
let off = new Set(), revealed = false, who = '', seen = null;
/* آخر فصل يسمح به كل مستوى من درع الحرق */
const LIMIT = [43,63,119,185,318,339,9999];
/* فصول ظهور كل شخصية — بالاستخراج نفسه الذي تعرضه صفحة الفصل، ويُحسب مرة واحدة */
function appearances(X){
  if(seen) return seen;
  seen = {};
  Object.values(X.E).filter(c=>c.ty==='chapter').sort((a,b)=>(a.number||0)-(b.number||0))
    .forEach(c=>X.charactersIn(c).ids.forEach(id=>(seen[id]=seen[id]||[]).push(c)));
  return seen;
}

function view(arg){
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  const name = id => X.title(E[id]).replace(' هوي غو رو','');
  const max = revealed ? 6 : level();
  who = arg && E[arg] ? arg : '';
  const events = T.events.filter(e=>e[6]<=max), periods = T.periods.filter(p=>p[3]<=max && (events.some(e=>e[0]===p[0]) || (T.debut[p[0]]||[]).length));
  const people = Object.values(E).filter(e=>e.ty==='character').map(e=>e.id).filter(id=>max===6 || (appearances(X)[id]||[]).some(c=>(c.number||0)<=LIMIT[max]) || id===who).sort((a,b)=>name(a).localeCompare(name(b),'ar'));
  X.setTitle('الخط الزمني للعلاقات' + (who?' — '+name(who):''));
  X.page(`<div class="crumbs"><a href="#/graph">شبكة العلاقات</a> · الخط الزمني</div><h1>شبكة العلاقات</h1>
  ${Sit.nav('timeline')}
  <div id="tl">
  <p class="muted">العلاقات مرتّبة بزمن وقوعها في القصة لا بترتيب نشر الفصول. تواريخ أيام السفينة من صفحة الخط الزمني في الويكي، أما الفترات السابقة فتاريخها تقريبي، والأحداث داخل الفترة الواحدة مرتّبة بفصل ظهورها. رقم الفصل هو موضع ظهور الحدث.</p>
  ${max<6?`<div class="card sit-veil"><p>درع الحرق يخفي ما بعد أرك معيّن، فلا تظهر هنا إلا الفترات السابقة له.</p><button class="chip" type="button" id="tl-show">أظهر الخط كاملاً</button></div>`:''}
  <div class="filters" role="group" aria-label="أنواع العلاقات">${Object.entries(TYPES).map(([k,[t,c]])=>`<button type="button" class="chip tl-type${off.has(k)?'':' on'}" aria-pressed="${!off.has(k)}" data-t="${k}"><i class="sit-key" style="--k:var(${c})"></i>${t}</button>`).join('')}</div>
  <div class="filters"><label class="tl-pick">تتبّع شخصية <select id="tl-who"><option value="">الجميع</option>${people.map(id=>`<option value="${esc(id)}"${id===who?' selected':''}>${esc(name(id))}</option>`).join('')}</select></label></div>
  <nav class="filters tl-jump" aria-label="الانتقال إلى فترة">${periods.map(p=>`<button type="button" class="chip" data-p="${p[0]}">${esc(p[1])}</button>`).join('')}</nav>
  <div id="tl-list" aria-live="polite"></div><div id="tl-chapters"></div></div>`);
  const root = document.getElementById('tl');
  const show = document.getElementById('tl-show');
  if(show) show.onclick = ()=>{ revealed = true; view(arg); };
  root.querySelectorAll('.tl-type').forEach(b=>b.onclick=()=>{ const k=b.dataset.t; off.has(k)?off.delete(k):off.add(k); b.classList.toggle('on',!off.has(k)); b.setAttribute('aria-pressed',!off.has(k)); draw(); });
  document.getElementById('tl-who').onchange = ev => { who = ev.target.value; X.setHash('#/graph/timeline'+(who?'/'+X.enc(who):''), {}); draw(); chapters(); };
  root.querySelectorAll('.tl-jump button').forEach(b=>b.onclick=()=>{ const s=document.getElementById('tl-p-'+b.dataset.p); if(s) s.scrollIntoView({behavior:'smooth',block:'start'}); });

  const person = id => `<a class="tl-person" href="#/graph/timeline/${X.enc(id)}">${X.avatar(E[id])}<span>${esc(name(id))}</span></a>`;
  const row = e => { const [t,c] = TYPES[e[3]];
    return `<li class="tl-ev" style="--k:var(${c})">${person(e[1])}<div class="tl-mid"><span class="tl-kind">${t} ${DIRECTED.has(e[3])?'<b aria-hidden="true">←</b>':'<b aria-hidden="true">—</b>'}</span><p>${esc(e[5])}</p>${e[4]>0?`<a href="#/read/${e[4]}">ف${e[4]}</a>`:''}</div>${person(e[2])}</li>`; };

  function draw(){
    let total = 0;
    const html = periods.map(p=>{
      const L = events.filter(e=>e[0]===p[0] && !off.has(e[3]) && (!who || e[1]===who || e[2]===who));
      const enter = (T.debut[p[0]]||[]).filter(id=>!who || id===who);
      total += L.length;
      if(!L.length && !enter.length) return '';
      return `<section class="tl-period" id="tl-p-${p[0]}"><header><h2>${esc(p[1])}</h2><span class="muted">${esc(p[2])}</span></header>
        ${!L.length?'': p[0]==='staff' && !who ? `<details class="tl-debut tl-roster"><summary>حرّاس وخدم وأعضاء عائلات (${L.length})</summary><ul class="tl-list">${L.map(row).join('')}</ul></details>` : `<ul class="tl-list">${L.map(row).join('')}</ul>`}
        ${enter.length?`<details class="tl-debut" data-p="${p[0]}"><summary>شخصيات تدخل القصة هنا (${enter.length})</summary><div class="tl-faces"></div></details>`:''}</section>`;
    }).join('');
    const list = document.getElementById('tl-list');
    list.innerHTML = `<p class="muted">${total} حدثاً${who?' يخصّ '+esc(name(who))+` · <a href="#/e/${X.enc(who)}">صفحته</a>`:''}.</p>` + (html || '<p class="muted">لا حدث مؤرّخ ضمن هذا الاختيار.</p>');
    /* وجوه الداخلين تُرسم عند الفتح فقط: مئات الصور دفعةً تُثقل الصفحة */
    list.querySelectorAll('.tl-debut[data-p]').forEach(d=>d.addEventListener('toggle',()=>{ const box=d.querySelector('.tl-faces'); if(d.open && !box.childElementCount) box.innerHTML = (T.debut[d.dataset.p]||[]).filter(id=>!who||id===who).map(person).join(''); }));
  }
  /* خط أحداث الشخصية: كل فصل تظهر فيه، فلا تبقى شخصية بلا خط */
  function chapters(){
    const box = document.getElementById('tl-chapters');
    if(!who){ box.innerHTML = ''; return; }
    const L = (appearances(X)[who]||[]).filter(c=>(c.number||0)<=LIMIT[max]);
    const item = c => { const a = c.ar||{}, t = String(a.n||'').split('—').slice(1).join('—').trim(), x = String(a.t||'');
      return `<li>${c.number>=1?`<a href="#/read/${c.number}">ف${c.number}</a>`:`<a href="#/e/${X.enc(c.id)}">خاص</a>`}<div>${t?`<b>${esc(t)}</b>`:''}<p class="muted">${esc(x.length>180?x.slice(0,x.lastIndexOf(' ',180))+'…':x)}</p></div></li>`; };
    box.innerHTML = `<section class="tl-period"><header><h2>خط أحداثه في الفصول</h2><span class="muted">${L.length} فصلاً</span></header>
      ${L.length?`<ol class="tl-chs">${L.map(item).join('')}</ol><p class="muted relnote">القائمة مستخرجة من ملخصات الفصول العربية وحقول الظهور الأول، فقد لا تشمل كل ظهور.</p>`:'<p class="muted">لا فصل مانغا يظهر فيه ضمن بيانات الموقع.</p>'}</section>`;
  }
  draw(); chapters();
}
window.HXH_TIMELINE = {appearances,level, view };
})();
