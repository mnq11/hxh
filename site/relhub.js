/* «العلاقات» في صفحة الشخصية: كل من ارتبط بها من أربعة مصادر (الخط الزمني، الوضع الحالي، القرابة،
   الظهور المشترك في الفصول)، في خريطة تفاعلية ولوحة تفاصيل وقائمة قابلة للتصفية والفرز. */
(function(){
'use strict';
const LAST = [43,63,119,185,318,339,9999];
/* الفئات بترتيب أولويتها عند تلوين الشخص */
const CATS = [['family','العائلة','--spe'],['foe','صراع وعداء','--tra'],['teach','تعليم وتدريب','--enh'],['protect','حماية','--emi'],['ally','تحالف ومودّة','--con'],['co','ظهور مشترك','--man']];
const CAT_OF = {family:'family',kill:'foe',attack:'foe',hunt:'foe',curse:'foe',teach:'teach',protect:'protect',ally:'ally',love:'ally'};
const TYPE_T = {kill:'قتل',attack:'هجوم',hunt:'مطاردة',curse:'لعنة أو تحكّم',teach:'تدريب',protect:'حماية',ally:'تحالف',love:'عاطفة',family:'قرابة'};
const cat = k => CATS.find(c=>c[0]===k);

function collect(e){
  const X = window.HXH_CTX, E = X.E, TL = window.HXH_TIMELINE, me = e.id, max = TL ? TL.level() : 6;
  const people = new Map(), seen = new Set();
  const person = id => { if(id===me || !E[id] || E[id].ty!=='character') return null;
    let p = people.get(id); if(!p) people.set(id, p={id, entries:[], cats:new Set(), shared:0, first:0, kin:''}); return p; };
  const add = (from, to, type, ch, text, when) => {
    const p = from===me ? person(to) : to===me ? person(from) : null; if(!p || !CAT_OF[type]) return;
    const key = from+'|'+to+'|'+text; if(seen.has(key)) return; seen.add(key);
    p.entries.push({from, to, type, ch: ch>0?ch:0, text, when}); p.cats.add(CAT_OF[type]);
  };
  const T = window.TIMELINE;
  if(T){ const names = Object.fromEntries(T.periods.map(x=>[x[0],x[1]]));
    T.events.filter(v=>v[6]<=max).forEach(v=>add(v[1], v[2], v[3], v[4], v[5], v[0]==='staff'?'':names[v[0]]||'')); }
  if(window.HXH_SITUATION) window.HXH_SITUATION.rels().forEach(([a,b,type,ch,note])=>add(a,b,type,ch,note,'الوضع الحالي'));
  const kin = (to, rel) => { const p = person(to); if(!p) return; p.cats.add('family');
    const raw = (rel.split(':')[1]||''), l = raw.toLowerCase().replace(/["“”]/g,'').replace(/\s*\(.*$/,''); if(!p.kin) p.kin = X.KIN_AR[l]||'قريب'; };
  (X.OUT[me]||[]).forEach(([t,r])=>{ if(r.startsWith('relative')) kin(t, r); });
  (X.INC[me]||[]).forEach(([a,r])=>{ if(r.startsWith('relative')){ const p = person(a); if(p){ p.cats.add('family'); if(!p.kin) p.kin='قريب'; } } });
  // الظهور المشترك: لا يضيف شخصاً وحده إلا من ثلاثة فصول
  if(TL){ const count = new Map();
    (TL.appearances(X)[me]||[]).filter(c=>(c.number||0)<=LAST[max]).forEach(c=>X.charactersIn(c).ids.forEach(id=>{ if(id===me) return;
      const v = count.get(id)||{n:0, first:c.number||0}; v.n++; if(!v.first) v.first=c.number||0; count.set(id,v); }));
    count.forEach((v,id)=>{ if(v.n<3 && !people.has(id)) return; const p = person(id); if(!p) return; p.shared=v.n; p.first=v.first; if(!p.cats.size) p.cats.add('co'); });
  }
  people.forEach(p=>{ p.entries.sort((a,b)=>(a.ch||9999)-(b.ch||9999)); p.main = CATS.find(c=>p.cats.has(c[0]))[0];
    p.score = p.entries.length*6 + (p.kin?10:0) + p.shared; });
  return [...people.values()].sort((a,b)=>b.score-a.score);
}

function build(root, e, anchor){
  const X = window.HXH_CTX, E = X.E, esc = X.esc;
  const people = collect(e); if(!people.length) return;
  const name = id => X.title(E[id]);
  const face = id => `<span class="cs-face" aria-hidden="true">${X.avatar(E[id])}</span>`;
  let sec = root.querySelector('#rel');
  if(!sec){ const before = anchor || root.querySelector('#related') || root.querySelector('#archive'); if(!before) return;
    sec = document.createElement('section'); sec.className='esec'; sec.id='rel'; sec.innerHTML='<h2><span>العلاقات</span><small class="cnt"></small></h2>'; before.before(sec); }
  if(sec.querySelector('.rh') || sec.closest('.ux-veil') || sec.classList.contains('ux-veil-in')) return;
  // روابط الويكي السابقة (انتماءات وأدوار) تبقى تحت المركز في قسم يُفتح
  const old = [...sec.children].filter(n=>n.matches('.cs-filters,.cs-rels,h3,.chips'));
  const st = {cat:'', q:'', sort:'score', sel:people[0].id, all:false};
  const has = (p,k) => !k || p.cats.has(k);
  const hub = document.createElement('div'); hub.className='rh';
  hub.innerHTML = `<p class="muted rh-intro">${people.length} شخصية ارتبطت بـ${esc(X.title(e))}. اختر فئة، ثم انقر أي شخصية لترى ما جرى بينهما.</p>
    <div class="rh-cats" role="group" aria-label="فئة العلاقة">${[['','الكل','--accent']].concat(CATS).map(c=>{ const n=people.filter(p=>has(p,c[0])).length; return n?`<button type="button" data-k="${c[0]}" style="--k:var(${c[2]})"><b>${n}</b><span>${c[1]}</span></button>`:''; }).join('')}</div>
    <div class="rh-main"><div class="rh-map" role="group" aria-label="خريطة العلاقات"></div><div class="rh-detail" aria-live="polite"></div></div>
    <div class="rh-tools"><input type="search" class="rh-q" placeholder="ابحث عن اسم…" aria-label="ابحث في العلاقات">
      <label>الترتيب <select class="rh-sort"><option value="score">الأقوى ارتباطاً</option><option value="first">أول ظهور مشترك</option><option value="name">الاسم</option></select></label></div>
    <div class="rh-list"></div><button type="button" class="chip rh-all"></button>`;
  const $ = s => hub.querySelector(s);
  const filtered = () => people.filter(p=>has(p,st.cat));
  const colour = p => cat(st.cat || p.main)[2];

  function map(){
    const n = matchMedia('(max-width:700px)').matches ? 10 : 16;
    const list = filtered().slice(0,n).sort((a,b)=>CATS.findIndex(c=>c[0]===a.main)-CATS.findIndex(c=>c[0]===b.main));
    const top = Math.max(1,...list.map(p=>p.score));
    const pos = list.map((p,i)=>{ const a = (i/list.length)*2*Math.PI - Math.PI/2, r = list.length>8 && i%2 ? 31 : 41; return [50+Math.cos(a)*r, 50+Math.sin(a)*r]; });
    $('.rh-map').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${list.map((p,i)=>`<line data-id="${esc(p.id)}" x1="50" y1="50" x2="${pos[i][0].toFixed(1)}" y2="${pos[i][1].toFixed(1)}" style="--k:var(${colour(p)});stroke-width:${(.35+p.score/top*1.3).toFixed(2)}"/>`).join('')}</svg>
      <span class="rh-me">${face(e.id)}<small>${esc(name(e.id))}</small></span>
      ${list.map((p,i)=>`<button type="button" class="rh-node" data-id="${esc(p.id)}" style="left:${pos[i][0].toFixed(1)}%;top:${pos[i][1].toFixed(1)}%;--k:var(${colour(p)})">${face(p.id)}<small>${esc(name(p.id).split(' ')[0])}</small></button>`).join('')}`;
  }
  function detail(){
    const p = people.find(x=>x.id===st.sel); if(!p) return;
    const tags = CATS.filter(c=>p.cats.has(c[0])).map(c=>`<span class="rh-tag" style="--k:var(${c[2]})">${c[1]}</span>`).join('');
    $('.rh-detail').innerHTML = `<div class="rh-head" style="--k:var(${colour(p)})">${face(p.id)}<div><b>${esc(name(p.id))}</b><div>${tags}</div></div></div>
      <p class="rh-facts">${p.kin?`<span>القرابة: <b>${esc(p.kin)}</b></span>`:''}${p.shared?`<span>فصول مشتركة: <b>${p.shared}</b></span>`:''}${p.first?`<span>أولها: <a href="#/read/${p.first}">ف${p.first}</a></span>`:''}</p>
      ${p.entries.length?`<ol class="rh-events">${p.entries.map(v=>`<li style="--k:var(${cat(CAT_OF[v.type])[2]})"><span class="rh-type">${TYPE_T[v.type]}</span> <span class="muted">${esc(v.from===e.id?name(e.id)+' ← '+name(p.id):name(p.id)+' ← '+name(e.id))}</span><p>${esc(v.text)}</p><small class="muted">${v.when?esc(v.when):''}${v.ch?` · <a href="#/read/${v.ch}">ف${v.ch}</a>`:''}</small></li>`).join('')}</ol>`
        :`<p class="muted">لا حدث موثّقاً بينهما بعد${p.kin?'، والرابط المعروف هو القرابة.':p.shared?'، لكنهما يظهران في فصول مشتركة.':'.'}</p>`}
      <p class="rh-links"><a class="chip" href="#/e/${X.enc(p.id)}">صفحة ${esc(name(p.id))}</a> <a class="chip" href="#/graph/timeline/${X.enc(p.id)}">خط أحداثه</a> <a class="chip" href="#/graph/${X.enc(p.id)}">علاقاته هو</a></p>`;
    hub.querySelectorAll('[data-id]').forEach(n=>{ const on = n.dataset.id===p.id; n.classList.toggle('on',on); if(n.tagName==='BUTTON') n.setAttribute('aria-pressed',on); });
  }
  function list(){
    const needle = X.norm(st.q);
    let L = filtered().filter(p=>!needle || X.norm(p.id+' '+name(p.id)).includes(needle));
    if(st.sort==='name') L = L.slice().sort((a,b)=>name(a.id).localeCompare(name(b.id),'ar'));
    if(st.sort==='first') L = L.slice().sort((a,b)=>(a.first||9999)-(b.first||9999));
    const show = st.all||needle ? L : L.slice(0,18);
    $('.rh-list').innerHTML = show.length ? show.map(p=>`<button type="button" data-id="${esc(p.id)}" style="--k:var(${colour(p)})">${face(p.id)}<span><b>${esc(name(p.id))}</b><small>${esc(p.kin || (p.entries[0] ? TYPE_T[p.entries[0].type] : 'ظهور مشترك'))}${p.shared?' · '+p.shared+' فصلاً':''}</small></span><i aria-hidden="true">${CATS.filter(c=>p.cats.has(c[0])).map(c=>`<s style="--k:var(${c[2]})"></s>`).join('')}</i></button>`).join('') : '<p class="muted">لا اسم يطابق البحث.</p>';
    const more = $('.rh-all'); more.hidden = !!needle || L.length<=18; more.textContent = st.all ? 'أقل' : `عرض الكل (${L.length})`;
  }
  function all(){
    hub.querySelectorAll('.rh-cats button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.k===st.cat));
    const f = filtered(); if(!f.some(p=>p.id===st.sel) && f[0]) st.sel = f[0].id;
    map(); list(); detail();
  }
  hub.addEventListener('click', ev=>{
    const c = ev.target.closest('.rh-cats button'), p = ev.target.closest('button[data-id]');
    if(c){ st.cat = c.dataset.k; st.all=false; all(); }
    else if(p){ st.sel = p.dataset.id; detail(); if(p.closest('.rh-list')) $('.rh-detail').scrollIntoView({block:'nearest', behavior:'smooth'}); }
    else if(ev.target.closest('.rh-all')){ st.all=!st.all; list(); detail(); }
  });
  $('.rh-q').oninput = ev => { st.q = ev.target.value; list(); detail(); };
  $('.rh-sort').onchange = ev => { st.sort = ev.target.value; list(); detail(); };
  const after = sec.querySelector(':scope > .cs-acts') || sec.querySelector(':scope > h2');
  after.after(hub);
  if(old.length){ const d = document.createElement('details'); d.className='rh-wiki'; d.innerHTML='<summary>الانتماءات والأدوار والروابط الأخرى</summary>'; d.append(...old); hub.after(d); }
  all();
  // العدد في العنوان وشريط الأقسام والترويسة = عدد الأشخاص
  const cnt = sec.querySelector('h2 .cnt'); if(cnt) cnt.textContent = people.length;
  const toc = root.querySelector('.tocbar a[data-s=rel] small'); if(toc) toc.textContent = people.length;
  const stat = root.querySelector('.cp-stats [data-stat=rel] b'); if(stat) stat.textContent = people.length;
}

window.HXH_RELHUB = function(root, e, anchor){
  // حساب الظهور المشترك يمر على الفصول، فيؤجَّل حتى تظهر الصفحة
  setTimeout(()=>{ if(root.isConnected) try{ build(root, e, anchor); }catch(err){ console.error(err); } }, 90);
};
/* ---------- المنظمة: أعضاؤها، ما جرى بينهم، وصلاتها بالخارج ---------- */
const ROLE = {lead:['القيادة','--accent'], now:['الأعضاء الحاليون','--con'], past:['أعضاء سابقون','--man']};
function groupBuild(root, g){
  const X = window.HXH_CTX, E = X.E, esc = X.esc, me = g.id, TL = window.HXH_TIMELINE, max = TL ? TL.level() : 6;
  const sec = root.querySelector('#rel'); if(!sec || sec.querySelector('.rh') || sec.closest('.ux-veil') || sec.classList.contains('ux-veil-in')) return;
  const members = new Map();
  const put = (id, role) => { if(!E[id] || E[id].ty!=='character') return; const order = {lead:3,now:2,past:1};
    const m = members.get(id); if(!m) members.set(id,{id, role, inside:[], outside:[]}); else if(order[role]>order[m.role]) m.role = role; };
  (X.INC[me]||[]).forEach(([a,r])=>{ if(r==='member_of'||r==='occupation') put(a,'now'); else if(r==='former_member_of'||r==='former_occupation') put(a,'past'); });
  (X.INC[me]||[]).forEach(([a,r])=>{ if(r==='category_member_of' && !members.has(a)) put(a,'now'); });
  (X.OUT[me]||[]).forEach(([a,r])=>{ if(r==='led_by') put(a,'lead'); if(r==='has_member') put(a,'now'); });
  if(!members.size) return;
  const name = id => X.title(E[id]);
  const face = id => `<span class="cs-face" aria-hidden="true">${X.avatar(E[id])}</span>`;
  // الأحداث: داخلية بين عضوين، وخارجية بين عضو وغيره
  const inside = [], outsiders = new Map(), seen = new Set();
  const add = (from, to, type, ch, text, when) => {
    const a = members.get(from), b = members.get(to); if(!CAT_OF[type] || (!a && !b) || !E[from] || !E[to]) return;
    const key = from+'|'+to+'|'+text; if(seen.has(key)) return; seen.add(key);
    const v = {from, to, type, ch: ch>0?ch:0, text, when};
    if(a && b){ inside.push(v); a.inside.push(v); b.inside.push(v); return; }
    const m = a||b, other = a?to:from; if(E[other].ty!=='character') return;
    m.outside.push(v); let o = outsiders.get(other); if(!o) outsiders.set(other, o={id:other, list:[], cats:new Set()}); o.list.push(v); o.cats.add(CAT_OF[type]);
  };
  const T = window.TIMELINE;
  if(T){ const names = Object.fromEntries(T.periods.map(x=>[x[0],x[1]]));
    T.events.filter(v=>v[6]<=max).forEach(v=>add(v[1], v[2], v[3], v[4], v[5], v[0]==='staff'?'':names[v[0]]||'')); }
  if(window.HXH_SITUATION) window.HXH_SITUATION.rels().forEach(([a,b,type,ch,note])=>add(a,b,type,ch,note,'الوضع الحالي'));
  const byCh = (a,b)=>(a.ch||9999)-(b.ch||9999);
  const kinOf = id => { const out=[]; (X.OUT[id]||[]).forEach(([t,r])=>{ if(!r.startsWith('relative') || !members.has(t)) return;
    const l=(r.split(':')[1]||'').toLowerCase().replace(/["“”]/g,'').replace(/\s*\(.*$/,''); out.push([t, X.KIN_AR[l]||'قريب']); }); return out; };
  const people = [...members.values()].sort((a,b)=>['lead','now','past'].indexOf(a.role)-['lead','now','past'].indexOf(b.role) || (b.inside.length+b.outside.length)-(a.inside.length+a.outside.length));
  const ev = (v, who) => `<li style="--k:var(${cat(CAT_OF[v.type])[2]})"><span class="rh-type">${TYPE_T[v.type]}</span> <span class="muted">${esc(name(v.from)+' ← '+name(v.to))}</span><p>${esc(v.text)}</p><small class="muted">${v.when?esc(v.when):''}${v.ch?` · <a href="#/read/${v.ch}">ف${v.ch}</a>`:''}</small></li>`;
  const st = {tab:'members', role:'', cat:'', q:'', sel:people[0].id, all:false};
  const tabs = [['members','الأعضاء',people.length],['inside','ما جرى بينهم',inside.length],['outside','صلاتها بالخارج',outsiders.size]].filter(t=>t[2]);
  const hub = document.createElement('div'); hub.className='rh';
  hub.innerHTML = `<div class="rh-tabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" data-t="${t[0]}">${t[1]} <b>${t[2]}</b></button>`).join('')}</div>
    <div class="rh-cats" role="group" aria-label="تصفية"></div>
    <div class="rh-tools"><input type="search" class="rh-q" placeholder="ابحث عن اسم…" aria-label="ابحث في الأسماء"></div>
    <div class="rh-split"><div class="rh-body"></div><div class="rh-detail" aria-live="polite"></div></div>`;
  const $ = s => hub.querySelector(s);
  const match = id => !st.q || X.norm(id+' '+name(id)).includes(X.norm(st.q));
  const card = (id, sub, k) => `<button type="button" data-id="${esc(id)}" style="--k:var(${k})">${face(id)}<span><b>${esc(name(id))}</b><small>${esc(sub)}</small></span></button>`;
  function chips(){
    const src = st.tab==='members' ? Object.entries(ROLE).map(([k,v])=>[k,v[0],v[1],people.filter(p=>p.role===k).length])
      : CATS.map(c=>[c[0],c[1],c[2], st.tab==='inside' ? inside.filter(v=>CAT_OF[v.type]===c[0]).length : [...outsiders.values()].filter(o=>o.cats.has(c[0])).length]);
    const key = st.tab==='members' ? st.role : st.cat;
    const total = st.tab==='members' ? people.length : st.tab==='inside' ? inside.length : outsiders.size;
    $('.rh-cats').innerHTML = [['','الكل','--accent',total]].concat(src.filter(c=>c[3])).map(c=>`<button type="button" data-k="${c[0]}" style="--k:var(${c[2]})" aria-pressed="${c[0]===key}"><b>${c[3]}</b><span>${c[1]}</span></button>`).join('');
  }
  function body(){
    const box = $('.rh-body'); let html = '';
    if(st.tab==='members'){
      html = Object.keys(ROLE).filter(r=>!st.role||r===st.role).map(r=>{ const L = people.filter(p=>p.role===r && match(p.id)); if(!L.length) return '';
        return `<h3>${ROLE[r][0]} <small class="cnt">${L.length}</small></h3><div class="rh-list">${L.map(p=>{ const n=p.inside.length+p.outside.length; return card(p.id, n?'أحداث موثّقة: '+n:'عضو', ROLE[r][1]); }).join('')}</div>`; }).join('');
    } else if(st.tab==='inside'){
      const L = inside.filter(v=>(!st.cat||CAT_OF[v.type]===st.cat) && (match(v.from)||match(v.to))).sort(byCh);
      const show = st.all||st.q ? L : L.slice(0,12);
      html = show.length ? `<ol class="rh-events">${show.map(v=>ev(v)).join('')}</ol>${L.length>show.length||st.all?`<button type="button" class="chip rh-all">${st.all?'أقل':`عرض الكل (${L.length})`}</button>`:''}` : '';
    } else {
      const L = [...outsiders.values()].filter(o=>(!st.cat||o.cats.has(st.cat)) && match(o.id)).sort((a,b)=>b.list.length-a.list.length);
      const show = st.all||st.q ? L : L.slice(0,24);
      html = show.length ? `<div class="rh-list">${show.map(o=>{ const c = CATS.find(c=>st.cat?c[0]===st.cat:o.cats.has(c[0])); return card(o.id, c[1]+' · '+o.list.length, c[2]); }).join('')}</div>${L.length>show.length||st.all?`<button type="button" class="chip rh-all">${st.all?'أقل':`عرض الكل (${L.length})`}</button>`:''}` : '';
    }
    box.innerHTML = html || '<p class="muted">لا نتيجة.</p>';
  }
  function detail(){
    const d = $('.rh-detail'); d.hidden = st.tab==='inside'; if(d.hidden) return;
    const m = st.tab==='members' ? members.get(st.sel) : null, o = st.tab==='outside' ? outsiders.get(st.sel) : null;
    if(!m && !o){ d.innerHTML='<p class="muted">انقر اسماً لترى تفاصيله.</p>'; return; }
    const p = m||o, k = m ? ROLE[m.role][1] : cat([...o.cats][0])[2];
    const kin = m ? kinOf(m.id) : [];
    const list = (title, L) => L.length ? `<h4>${title} <small class="cnt">${L.length}</small></h4><ol class="rh-events">${L.slice().sort(byCh).map(v=>ev(v)).join('')}</ol>` : '';
    d.innerHTML = `<div class="rh-head" style="--k:var(${k})">${face(p.id)}<div><b>${esc(name(p.id))}</b><div>${m?`<span class="rh-tag" style="--k:var(${k})">${ROLE[m.role][0]}</span>${X.statusTag(E[p.id])}`:''}</div></div></div>
      ${kin.length?`<p class="rh-facts">${kin.map(([t,r])=>`<span>${esc(r)}: <a href="#/e/${X.enc(t)}">${esc(name(t))}</a></span>`).join('')}</p>`:''}
      ${m ? list('داخل المنظمة', m.inside)+list('خارجها', m.outside) : list('مع أعضائها', o.list)}
      ${m && !m.inside.length && !m.outside.length ? '<p class="muted">لا حدث موثّقاً له بعد.</p>' : ''}
      <p class="rh-links"><a class="chip" href="#/e/${X.enc(p.id)}">صفحة ${esc(name(p.id))}</a> <a class="chip" href="#/graph/${X.enc(p.id)}">علاقاته</a></p>`;
    hub.querySelectorAll('.rh-list button').forEach(b=>{ const on=b.dataset.id===p.id; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  }
  const paint = () => { hub.querySelectorAll('.rh-tabs button').forEach(b=>b.setAttribute('aria-selected', b.dataset.t===st.tab)); hub.querySelector('.rh-split').classList.toggle('solo', st.tab==='inside'); chips(); body(); detail(); };
  hub.addEventListener('click', e=>{
    const t = e.target.closest('.rh-tabs button'), c = e.target.closest('.rh-cats button'), p = e.target.closest('button[data-id]');
    if(t){ st.tab=t.dataset.t; st.cat=''; st.role=''; st.all=false;
      st.sel = st.tab==='outside' ? [...outsiders.values()].sort((a,b)=>b.list.length-a.list.length)[0].id : people[0].id; paint(); }
    else if(c){ st[st.tab==='members'?'role':'cat'] = c.dataset.k; st.all=false; chips(); body(); detail(); }
    else if(p){ st.sel=p.dataset.id; detail(); if(matchMedia('(max-width:900px)').matches) $('.rh-detail').scrollIntoView({block:'nearest', behavior:'smooth'}); }
    else if(e.target.closest('.rh-all')){ st.all=!st.all; body(); detail(); }
  });
  $('.rh-q').oninput = e => { st.q = e.target.value; body(); detail(); };
  const old = [...sec.children].filter(n=>n.tagName!=='H2' && !n.matches('.rel-act'));
  (sec.querySelector(':scope > .rel-act:last-of-type') || sec.querySelector(':scope > h2')).after(hub);
  if(me==='Zoldyck Family') hub.insertAdjacentHTML('beforebegin','<p class="rel-act"><a class="chip" href="#/graph/zoldyck">شجرة عائلة زولديك</a></p>');
  if(old.length){ const d = document.createElement('details'); d.className='rh-wiki'; d.innerHTML='<summary>المقر وبقية روابط الويكي</summary>'; d.append(...old); hub.after(d); }
  paint();
  [sec.querySelector('h2 .cnt'), root.querySelector('.tocbar a[data-s=rel] small')].forEach(c=>{ if(c) c.textContent = people.length; });
}
window.HXH_GROUPHUB = function(root, g){ setTimeout(()=>{ if(root.isConnected) try{ groupBuild(root, g); }catch(err){ console.error(err); } }, 90); };
})();
