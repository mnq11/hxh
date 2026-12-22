/* قارئ الفصول — يعرض صفحات المانغا من مجلد pages/<رقم الفصل>/ على جهازك.
   لا يجلب شيئاً من الإنترنت: الصور يضعها الفريق بنفسه (انظر scripts/make_pages_index.py). */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, LS=window.localStorage;
const get=(k,d)=>{ try{ const v=LS.getItem(k); return v==null?d:JSON.parse(v); }catch(_){ return d; } };
const set=(k,v)=>{ try{ LS.setItem(k,JSON.stringify(v)); }catch(_){} };
let INDEX=null, autoTimer=0, io=null, cur=null;
const S=Object.assign({mode:'strip',fit:'width',bright:100,speed:3},get('hxh_rd',{}));
const save=()=>set('hxh_rd',S);
/* تقدّم القراءة: أبعد صفحة بلغها القارئ، وعلامة «تمت» عند الوصول لآخر صفحتين (تقرؤها صفحة «تقدّمنا») */
function track(n,p,total){ const mx=get('hxh_rd_max_'+n,0); if(p>mx) set('hxh_rd_max_'+n,p); if(total&&total>=3&&p>=total-1){ const d=get('hxh_rd_done',{}); if(!d[n]){ d[n]=1; set('hxh_rd_done',d); } } }
async function loadIndex(){
  if(INDEX) return INDEX;
  try{ const r=await fetch('pages/index.json',{cache:'no-cache'}); INDEX=r.ok?await r.json():{}; }catch(_){ INDEX={}; }
  /* صفحات محفوظة بأداة الفهرسة المحلية: assets/manga/manifest.json (مفاتيحه «Chapter N») */
  try{
    const r=await fetch('../assets/manga/manifest.json',{cache:'no-cache'});
    if(r.ok){ const m=await r.json(); const ch=(m&&m.chapters)||{};
      Object.keys(ch).forEach(k=>{ const mm=k.match(/^Chapter\s+(\d+)$/); if(!mm) return; const n=String(+mm[1]);
        if(INDEX[n]) return; const pg=(ch[k].pages||[]).filter(x=>x&&x.src);
        if(pg.length) INDEX[n]={urls:pg.map(x=>'../assets/manga/'+x.src.split('/').map(encodeURIComponent).join('/'))}; });
    }
  }catch(_){}
  return INDEX;
}
const pad=n=>String(n);
function chInfo(n){ const E=X().E; return E['Chapter '+n]||null; }
function pagesOf(n){ const c=INDEX&&INDEX[n]; if(c&&c.urls&&c.urls.length) return c.urls.slice(); if(!c||!c.files||!c.files.length) return []; return c.files.map(f=>`pages/${n}/${encodeURIComponent(f)}`); }
function esc(s){ return X().esc(String(s)); }

async function view(a){
  const n=parseInt(a,10); const ctx=X();
  await loadIndex();
  const W=window.HXH_WATCH; let eps=[]; try{ if(W){ await W.load(); await W.chapterMap(); eps=W.episodesOf(n); } }catch(_){ }
  const watchBtns=eps.slice(0,3).map(k=>{ const t=W.sceneOf(k,n); return `<a class="rd-btn rd-watch" href="#/watch/${k}${t?'/'+Math.floor(t):''}" title="شاهد اقتباس هذا الفصل في الأنمي${t?' (الوقت تقدير آلي)':''}">▶ الحلقة ${k}${t?' ≈'+W.fmt(t):''}</a>`; }).join('');
  const e=chInfo(n); const ttl=e?ctx.title(e):('الفصل '+n);
  const files=pagesOf(n); cur={n,files,page:1};
  const hasPrev=!!chInfo(n-1), hasNext=!!chInfo(n+1);
  const nav=(m,txt)=>chInfo(m)?`<a class="rd-btn" href="#/read/${m}">${txt}</a>`:'';
  ctx.page(`<section class="reader" data-mode="${S.mode}" data-fit="${S.fit}" style="--rd-b:${S.bright}%">
    <div class="rd-bar" role="toolbar" aria-label="أدوات القراءة">
      <a class="rd-btn" href="#/e/${ctx.enc('Chapter '+n)}" title="صفحة الفصل (Esc)">← ${esc(ttl)}</a>
      <span class="rd-ctr" aria-live="polite"><b id="rdp">1</b> / ${files.length||'—'}</span>
      <span class="rd-gap"></span>
      ${watchBtns}
      ${hasPrev?nav(n-1,'السابق'):''}${hasNext?nav(n+1,'التالي'):''}
      <button class="rd-btn" id="rdmode" type="button" aria-pressed="${S.mode==='page'}">${S.mode==='page'?'وضع الصفحات':'وضع الشريط'}</button>
      <button class="rd-btn" id="rdset" type="button" aria-expanded="false" aria-controls="rdpanel">الإعدادات</button>
      <button class="rd-btn" id="rdfs" type="button" title="F">ملء الشاشة</button>
    </div>
    <div class="rd-panel" id="rdpanel" hidden>
      <label>ملاءمة الصورة
        <select id="rdfit"><option value="width">عرض الشاشة</option><option value="height">ارتفاع الشاشة</option><option value="orig">الحجم الأصلي</option></select></label>
      <label>السطوع <input id="rdbr" type="range" min="40" max="120" value="${S.bright}"></label>
      <label>سرعة التمرير التلقائي (S) <input id="rdsp" type="range" min="1" max="10" value="${S.speed}"></label>
      <p class="rd-help">الأسهم للتنقل بين الصفحات · Home / End للأول والأخير · F ملء الشاشة · S تمرير تلقائي · Esc رجوع</p>
    </div>
    ${files.length?`<div class="rd-pages" id="rdpages" dir="rtl">${files.map((u,i)=>pageImg(u,i,n)).join('')}</div>
    <div class="rd-end"><p>انتهى ${esc(ttl)}</p>${hasNext?`<a class="rd-btn big" href="#/read/${n+1}">الفصل التالي →</a>`:`<span class="muted">هذا آخر فصل متاح</span>`}</div>`
    :`<div class="rd-empty"><h2>لا توجد صفحات لهذا الفصل بعد</h2>
      <p>ضع ملفات الصفحات في المجلد <code dir="ltr">site/pages/${pad(n)}/</code> بأسماء مرتّبة (001.jpg, 002.jpg …) ثم شغّل:</p>
      <pre dir="ltr">python scripts/make_pages_index.py</pre>
      <p>ثم أعد تحميل الصفحة. القارئ يعرض ما يضعه الفريق فقط ولا يجلب شيئاً من الإنترنت.</p></div>`}
  </section>`);
  D.title=(ttl+' — قراءة');
  wire(n,files);
}
function pageImg(u,i,n){
  return `<figure class="rd-pg" data-i="${i+1}"><img src="${esc(u)}" alt="${esc('الفصل '+n+' — صفحة '+(i+1))}" ${i<2?'':'loading="lazy"'} decoding="async"><button type="button" class="rd-retry" hidden>تعذّر التحميل — أعد المحاولة</button></figure>`;
}
function wire(n,files){
  const root=D.querySelector('.reader'); if(!root) return;
  const $=s=>root.querySelector(s);
  $('#rdfit').value=S.fit;
  const setP=p=>{ cur.page=p; const el=$('#rdp'); if(el) el.textContent=p; set('hxh_rd_last',{n,p}); set('hxh_rd_p_'+n,p); track(n,p,files.length); };
  // أخطاء الصور
  root.querySelectorAll('.rd-pg').forEach(f=>{
    const img=f.querySelector('img'), b=f.querySelector('.rd-retry');
    img.addEventListener('error',()=>{ b.hidden=false; img.style.visibility='hidden'; });
    b.addEventListener('click',()=>{ b.hidden=true; img.style.visibility=''; const s=img.src; img.src=''; img.src=s; });
  });
  // رصد الصفحة الحالية في وضع الشريط
  if(io) io.disconnect();
  io=new IntersectionObserver(es=>{ es.forEach(en=>{ if(en.isIntersecting&&root.dataset.mode==='strip') setP(+en.target.dataset.i); }); },{rootMargin:'-45% 0px -45% 0px'});
  root.querySelectorAll('.rd-pg').forEach(f=>io.observe(f));
  // استئناف
  const saved=get('hxh_rd_p_'+n,1);
  if(files.length&&saved>1&&saved<=files.length){ showPage(saved,true); }
  else showPage(1,true);
  $('#rdmode').addEventListener('click',()=>{ S.mode=S.mode==='page'?'strip':'page'; save(); root.dataset.mode=S.mode; $('#rdmode').textContent=S.mode==='page'?'وضع الصفحات':'وضع الشريط'; $('#rdmode').setAttribute('aria-pressed',String(S.mode==='page')); showPage(cur.page,true); });
  $('#rdset').addEventListener('click',()=>{ const p=$('#rdpanel'); p.hidden=!p.hidden; $('#rdset').setAttribute('aria-expanded',String(!p.hidden)); });
  $('#rdfit').addEventListener('change',e=>{ S.fit=e.target.value; save(); root.dataset.fit=S.fit; });
  $('#rdbr').addEventListener('input',e=>{ S.bright=+e.target.value; save(); root.style.setProperty('--rd-b',S.bright+'%'); });
  $('#rdsp').addEventListener('input',e=>{ S.speed=+e.target.value; save(); });
  $('#rdfs').addEventListener('click',fs);
  // نقر على جانبَي الصفحة في وضع الصفحات (RTL: اليسار = التالي)
  const pg=$('#rdpages'); if(pg) pg.addEventListener('click',ev=>{
    if(root.dataset.mode!=='page'||ev.target.closest('button')) return;
    const r=pg.getBoundingClientRect(); const left=ev.clientX<r.left+r.width/2; go(left?1:-1);
  });
}
function showPage(p,instant){
  const root=D.querySelector('.reader'); if(!root||!cur) return;
  const total=cur.files.length; if(!total) return; p=Math.max(1,Math.min(total,p)); cur.page=p;
  const el=root.querySelector('#rdp'); if(el) el.textContent=p;
  set('hxh_rd_last',{n:cur.n,p}); set('hxh_rd_p_'+cur.n,p); track(cur.n,p,total);
  root.querySelectorAll('.rd-pg').forEach(f=>{ const i=+f.dataset.i; f.classList.toggle('cur',i===p);
    if(root.dataset.mode==='page'&&Math.abs(i-p)<=1){ const im=f.querySelector('img'); im.loading='eager'; } });
  if(root.dataset.mode==='strip'){ const f=root.querySelector(`.rd-pg[data-i="${p}"]`); if(f&&(p>1||!instant)) f.scrollIntoView({block:'start',behavior:instant?'instant':'smooth'}); }
  else window.scrollTo({top:0,behavior:'instant'});
}
function go(d){
  if(!cur||!cur.files.length) return; const t=cur.files.length, np=cur.page+d;
  if(np>t){ const nx=chInfo(cur.n+1); if(nx){ location.hash='#/read/'+(cur.n+1); } return; }
  if(np<1){ if(chInfo(cur.n-1)) location.hash='#/read/'+(cur.n-1); return; }
  showPage(np);
}
function fs(){ if(D.fullscreenElement) D.exitFullscreen(); else (D.querySelector('.reader')||D.documentElement).requestFullscreen&&(D.querySelector('.reader')||D.documentElement).requestFullscreen().catch(()=>{}); }
function toggleAuto(){
  if(autoTimer){ clearInterval(autoTimer); autoTimer=0; return; }
  autoTimer=setInterval(()=>{ window.scrollBy(0,S.speed*0.8); },16);
}
function stopAuto(){ if(autoTimer){ clearInterval(autoTimer); autoTimer=0; } }
function onRead(){ return /^#\/read\//.test(location.hash); }
D.addEventListener('keydown',ev=>{
  if(!onRead()||ev.ctrlKey||ev.metaKey||ev.altKey) return;
  const t=ev.target; if(t&&/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
  const k=ev.key; let used=true;
  if(k==='ArrowLeft'||k==='PageDown') go(1);
  else if(k==='ArrowRight'||k==='PageUp') go(-1);
  else if(k==='Home') showPage(1);
  else if(k==='End') showPage(cur?cur.files.length:1);
  else if(k==='f'||k==='F') fs();
  else if(k==='s'||k==='S') toggleAuto();
  else if(k==='Escape'){ if(D.fullscreenElement) return; stopAuto(); location.hash='#/e/'+encodeURIComponent('Chapter '+(cur?cur.n:'')); }
  else used=false;
  if(used){ ev.preventDefault(); ev.stopImmediatePropagation(); }
},true);
window.addEventListener('hashchange',()=>{ if(!onRead()){ stopAuto(); if(io){ io.disconnect(); io=null; } } });

/* زر «اقرأ» في صفحة الفصل + «تابع القراءة» */
async function decorate(){
  const m=location.hash.match(/^#\/e\/Chapter(?:%20|\s)(\d+)$/); if(!m) return;
  await loadIndex(); const n=+m[1]; const files=pagesOf(n); if(!files.length) return;
  const h=D.querySelector('main .ehead'); if(!h||h.querySelector('.rd-go')) return;
  const p=get('hxh_rd_p_'+n,1);
  const a=D.createElement('a'); a.className='btn primary rd-go'; a.href='#/read/'+n; a.textContent=p>1?`تابع القراءة (صفحة ${p})`:'اقرأ الفصل';
  const actions=D.querySelector('main .actions, main .eact, main .ehead + *')||h; (actions.querySelector&&actions.querySelector('button')?actions.querySelector('button').parentNode:h).prepend(a);
}
D.addEventListener('hxh:render',()=>{ decorate().catch(()=>{}); });
window.HXH_READ={has:async n=>{ const I=await loadIndex(); return !!(I&&I[String(n)]); },
  /* عدد صفحات كل فصل متاح: {رقم: عدد} */
  counts:async()=>{ const I=await loadIndex(), o={}; Object.keys(I||{}).forEach(k=>{ const c=I[k]; const n=c&&(c.urls?c.urls.length:(c.files?c.files.length:0)); if(n) o[+k]=n; }); return o; }};
window.EXTRA=window.EXTRA||{}; window.EXTRA.read=view;
})();
