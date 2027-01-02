/* الكائنات: دليل ميداني مصوّر (#/fauna) وصفحة كائن غنية. يُستدعى من app.js. */
(function(){
'use strict';
/* الفئة من تسمية السجل العربية: [المفتاح، الاسم، لون] */
const KINDS = [['threat','خطِر','--tra',/كوارث|خطِر|خطر/],['beast','وحوش','--enh',/وحش/],['bird','طيور','--emi',/طائر/],['bug','حشرات','--con',/حشرة/],['animal','حيوانات','--man',/حيوان/],['other','أخرى','--spe',/./]];
const kindOf = e => KINDS.find(k=>k[3].test((e.ar&&e.ar.r)||''));
const places = e => ((e.f['located in']||{}).t||'').split(';').map(s=>s.trim()).filter(s=>s && s!=='Unknown');
const X = () => window.HXH_CTX;
/* اسم المكان بالعربية ورابطه إن كان له سجل */
const placeName = p => { const t = X().E[p]; if(t && t.ar) return t.ar.n; const a = X().trSeg(p); return a || p; };
const all = () => Object.values(X().E).filter(e=>e.ty==='fauna').sort((a,b)=>X().title(a).localeCompare(X().title(b),'ar'));
const ability = e => { const v = (e.f['primary ability']||{}).t; return v ? v.split(';').map(s=>X().trSeg(s.trim())||s.trim()).join('، ') : ''; };
function picture(e){
  const x = X(), im = x.images && x.pickImg(e);
  if(!im) return `<span class="fa-noim" aria-hidden="true">${x.esc([...x.title(e)][0])}</span>`;
  const l = x.imgThumb(im), r = x.remoteThumb(im);
  return `<img src="${x.esc(l)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgOnErr(this)"${l!==r?` data-r="${x.esc(r)}"`:''}>`;
}
function card(e){
  const x = X(), k = kindOf(e), at = places(e)[0], ab = ability(e);
  return `<a class="card fa-card" href="${x.href(e.id)}" style="--k:var(${k[2]})"><span class="fa-pic">${picture(e)}</span>
    <span class="fa-kind">${x.esc((e.ar&&e.ar.r)||'كائن')}</span><span class="nm">${x.esc(x.title(e))}</span><span class="en" dir="ltr">${x.esc(e.id)}</span>
    ${at?`<span class="fa-line">الموطن: ${x.esc(placeName(at))}</span>`:''}${ab?`<span class="fa-line">القدرة: ${x.esc(ab)}</span>`:''}</a>`;
}

function list(){
  const x = X(), q = x.parseHash().q, items = all();
  const st = {q:(q.q||'').slice(0,60), k:KINDS.some(k=>k[0]===q.k)?q.k:'', at:q.at||''};
  const habitats = {}; items.forEach(e=>places(e).forEach(p=>habitats[p]=(habitats[p]||0)+1));
  x.setTitle('الكائنات');
  x.page(`<div class="crumbs"><a href="#/">الرئيسية</a> › الكائنات</div>
  <header class="fa-hero"><h1>دليل الكائنات</h1><p class="muted">${items.length} كائناً من عالم هنتر × هنتر: وحوش الغابات، وطيور الامتحان، وكوارث القارة المظلمة.</p></header>
  <div class="fa-kinds" role="group" aria-label="فئة الكائن"><button type="button" data-k="" style="--k:var(--accent)"><b>${items.length}</b><span>الكل</span></button>
    ${KINDS.map(k=>{ const n=items.filter(e=>kindOf(e)===k).length; return n?`<button type="button" data-k="${k[0]}" style="--k:var(${k[2]})"><b>${n}</b><span>${k[1]}</span></button>`:''; }).join('')}</div>
  <div class="filters" role="search"><input id="fa-q" type="search" placeholder="فلترة بالاسم…" aria-label="فلترة بالاسم" value="${x.esc(st.q)}" autocomplete="off">
    <select id="fa-at" aria-label="الموطن"><option value="">كل المواطن</option>${Object.keys(habitats).sort((a,b)=>habitats[b]-habitats[a]).map(p=>`<option value="${x.esc(p)}"${p===st.at?' selected':''}>${x.esc(placeName(p))} (${habitats[p]})</option>`).join('')}</select></div>
  <p class="muted" id="fa-n" aria-live="polite"></p><div class="fa-grid" id="fa-grid"></div>`);
  const draw = () => {
    const needle = x.norm(st.q);
    const shown = items.filter(e=>(!st.k||kindOf(e)[0]===st.k) && (!st.at||places(e).includes(st.at)) && (!needle||x.norm(e.id+' '+x.title(e)).includes(needle)));
    document.getElementById('fa-grid').innerHTML = shown.length ? shown.map(card).join('') : '<p class="muted">لا كائن يطابق هذه التصفية.</p>';
    document.getElementById('fa-n').textContent = shown.length+' نتيجة';
    document.querySelectorAll('.fa-kinds button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.k===st.k));
  };
  const save = () => { const o={}; Object.entries(st).forEach(([k,v])=>{ if(v) o[k]=v; }); x.setHash('#/fauna', o); draw(); };
  document.querySelectorAll('.fa-kinds button').forEach(b=>b.onclick=()=>{ st.k=b.dataset.k; save(); });
  document.getElementById('fa-q').oninput = ev => { st.q=ev.target.value; save(); };
  document.getElementById('fa-at').onchange = ev => { st.at=ev.target.value; save(); };
  draw();
}

function page(e){
  const x = X(), root = document.querySelector('#app .entity'), head = root && root.querySelector('.ehead');
  if(!head) return;
  const k = kindOf(e), at = places(e), ab = ability(e);
  const debut = /^Chapter (\d+)/.exec((((e.f['manga debut']||{}).l||[])[0])||'');
  root.classList.add('cp','fa'); root.style.setProperty('--cc', `var(${k[2]})`); root.style.setProperty('--cc2', `var(${k[2]})`);
  const first = x.images && x.pickImg(e);
  const fact = (label, value) => value ? `<div><span>${label}</span><b>${value}</b></div>` : '';
  head.insertAdjacentHTML('beforeend', `<div class="cp-back" aria-hidden="true"></div><div class="cp-aura" aria-hidden="true"></div>
    <div class="fa-facts">${fact('الفئة', x.esc((e.ar&&e.ar.r)||k[1]))}${fact('الموطن', at.map(p=>x.E[p]?`<a href="${x.href(p)}">${x.esc(placeName(p))}</a>`:x.esc(placeName(p))).join('، '))}${fact('القدرة', x.esc(ab))}${fact('أول ظهور', debut?`<a href="#/read/${debut[1]}">الفصل ${debut[1]}</a>`:'')}</div>`);
  if(first) head.querySelector('.cp-back').style.backgroundImage = `url("${x.imgThumb(first)}")`;
  if(window.HXH_CHARSECTIONS) window.HXH_CHARSECTIONS.data(root);
  // جيران في العالم: الموطن نفسه أولاً ثم الفئة نفسها
  const items = all(), near = items.filter(o=>o.id!==e.id && places(o).some(p=>at.includes(p)));
  const same = items.filter(o=>o.id!==e.id && kindOf(o)===k && !near.includes(o)).slice(0, Math.max(0, 8-near.length));
  const strip = (title, list) => list.length ? `<h2>${title}</h2><div class="fa-grid fa-mini">${list.map(card).join('')}</div>` : '';
  const i = items.findIndex(o=>o.id===e.id), nb = (o, cls, t) => `<a class="chn ${cls}" href="${x.href(o.id)}" rel="${cls}"><span class="chd">${t}</span><b>${x.esc(x.title(o))}</b></a>`;
  const end = root.querySelector('.emain > .srcfoot');
  if(end) end.insertAdjacentHTML('beforebegin', `<section class="fa-more">${strip('من الموطن نفسه', near.slice(0,8))}${strip('من الفئة نفسها', same)}
    <nav class="chnav" aria-label="التنقل بين الكائنات">${nb(items[(i-1+items.length)%items.length],'prev','→ السابق')}<a class="chn idx" href="#/fauna"><span>دليل الكائنات</span></a>${nb(items[(i+1)%items.length],'next','التالي ←')}</nav></section>`);
}
window.HXH_FAUNA = {list, page};
})();
