/* مراجعة حدود الفصول — يعرض كل بداية فصل قدّرها السكربت مع سطور الحوار حولها،
   فينقر المراجع على السطر الذي يبدأ عنده الفصل فعلاً. التصحيحات محلية وتُصدَّر ملفاً يضعه الفريق في content/ANIME. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH, LS=window.localStorage;
const KEY='hxh_cm_fix';
const getFix=()=>{ try{ return JSON.parse(LS.getItem(KEY)||'{}')||{}; }catch(_){ return {}; } };
const putFix=f=>{ try{ LS.setItem(KEY,JSON.stringify(f)); }catch(_){} };
const esc=s=>X().esc(String(s));
const VTT=new Map();
let STATE={filter:'todo',ep:'',shown:12};
const CONF={high:'موثوق',mid:'متوسط',low:'ضعيف',fixed:'مصحَّح'};

function ts(x){ const p=x.replace(',','.').split(':').map(parseFloat); return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1]; }
async function cuesOf(n){
  if(VTT.has(n)) return VTT.get(n); const w=W(), m=w.man().episodes[n]; let out=[];
  try{
    const r=await fetch(w.url(m.vtt)); const txt=(await r.text()).replace(/\r/g,'');
    txt.split(/\n\s*\n/).forEach(b=>{ const ls=b.split('\n').filter(l=>l.trim()); const i=ls.findIndex(l=>l.includes('-->')); if(i<0) return;
      const [a,c]=ls[i].split('-->').map(t=>t.trim().split(' ')[0]); const t=ls.slice(i+1).join(' ').replace(/<[^>]+>/g,'').trim(); if(t) out.push({t:ts(a),e:ts(c),x:t}); });
  }catch(_){ }
  out.sort((a,b)=>a.t-b.t); VTT.set(n,out); return out;
}

function items(){
  const w=W(), CM=w.cmap()||{}, fx=getFix(), out=[];
  Object.keys(CM).forEach(e=>{ Object.keys(CM[e]).forEach(c=>{ const o=CM[e][c]; if(!o||!(o.t>0)) return; // الفصل الأول في الحلقة بلا حد
      const f=fx[e]&&fx[e][c]; out.push({e:+e,c:+c,t:f?f.t:o.t,auto:o.t,conf:f?'fixed':o.conf,s:o.s||0,reviewed:!!f}); }); });
  out.sort((a,b)=>a.e-b.e||a.c-b.c); return out;
}
const need=i=>!i.reviewed&&i.conf!=='high';

function card(i){
  const ctx=X(), E=ctx.E, w=W(); const ch=E['Chapter '+i.c]; const ar=(ch&&ch.ar)||{};
  const ttl=ar.n?ar.n.replace(/^الفصل\s*\d+\s*[—-]\s*/,''):'';
  const sum=(ar.t||'').replace(/\s+/g,' ').slice(0,230);
  return `<article class="cr-card" data-e="${i.e}" data-c="${i.c}" data-v="${i.t}" data-b="${i.t}">
    <header><b>الحلقة ${i.e}</b> <span>·</span> <b>الفصل ${i.c}</b>${ttl?` — ${esc(ttl)}`:''}
      <span class="cr-conf ${i.conf}">${CONF[i.conf]||i.conf}</span><span class="cr-t" dir="ltr">${w.fmt(i.t)}</span></header>
    ${sum?`<p class="muted cr-sum">الملخّص: ${esc(sum)}${(ar.t||'').length>230?'…':''}</p>`:''}
    <div class="cr-ctx" aria-live="polite"><p class="muted">يُحمَّل الحوار…</p></div>
    <p class="cr-act"><button class="btn" type="button" data-a="back">◀ 40 ثانية أبكر</button><button class="btn" type="button" data-a="fwd">40 ثانية أحدث ▶</button>
      <a class="btn" href="#/watch/${i.e}/${Math.max(0,Math.floor(i.t-2))}">▶ شاهد</a>
      ${i.reviewed?'':'<button class="btn primary" type="button" data-a="ok">✓ الوقت صحيح</button>'}
      ${i.reviewed?'<button class="btn" type="button" data-a="undo">↺ ألغِ التصحيح</button>':''}</p>
  </article>`;
}
async function fill(a){
  const e=+a.dataset.e, v=+a.dataset.v, cs=await cuesOf(e), w=W(), box=a.querySelector('.cr-ctx');
  const cur=+a.dataset.b;
  const lo=v-40, hi=v+40; const rows=cs.filter(c=>c.t>=lo&&c.t<=hi).slice(0,16);
  if(!rows.length){ box.innerHTML='<p class="muted">لا حوار في هذه النافذة. جرّب «أبكر» أو «أحدث».</p>'; return; }
  box.innerHTML=rows.map(c=>`<button type="button" class="cr-line${Math.abs(c.t-cur)<0.6?' on':''}" data-t="${c.t}"><span dir="ltr">${w.fmt(c.t)}</span><span class="cr-x" dir="ltr">${esc(c.x)}</span></button>`).join('')+'<p class="muted cr-hint">اضغط السطر الذي يبدأ عنده الفصل فعلاً.</p>';
}
function save(e,c,t){ const f=getFix(); (f[e]||(f[e]={}))[c]={t:Math.round(t*10)/10,ok:1}; putFix(f); }

function draw(){
  const all=items(), todo=all.filter(need), done=all.filter(i=>i.reviewed);
  let L=STATE.filter==='todo'?todo:STATE.filter==='done'?done:all; if(STATE.ep) L=L.filter(i=>String(i.e)===STATE.ep);
  const eps=[...new Set(all.map(i=>i.e))];
  const page=X();
  page.page(`<section class="chrev">
    <h1>مراجعة حدود الفصول</h1>
    <p class="muted">بداية كل فصل داخل حلقته مقدَّرة آلياً من تطابق ملخّصه مع الحوار. لكل حدّ سطور الحوار حوله: اضغط السطر الذي يبدأ عنده الفصل فعلاً، أو «الوقت صحيح» إن كان التقدير سليماً. تُحفظ تصحيحاتك في هذا المتصفح وتسري في الموقع فوراً.</p>
    <div class="cr-bar">
      <span class="cr-stat"><b>${todo.length}</b> بحاجة مراجعة</span><span class="cr-stat"><b>${done.length}</b> مراجَع</span><span class="cr-stat"><b>${all.length}</b> الكل</span>
      <select id="crf" aria-label="تصفية"><option value="todo"${STATE.filter==='todo'?' selected':''}>غير الموثوق فقط</option><option value="done"${STATE.filter==='done'?' selected':''}>المراجَع</option><option value="all"${STATE.filter==='all'?' selected':''}>الكل</option></select>
      <select id="cre" aria-label="الحلقة"><option value="">كل الحلقات</option>${eps.map(e=>`<option value="${e}"${String(e)===STATE.ep?' selected':''}>الحلقة ${e}</option>`).join('')}</select>
    </div>
    <div class="cr-list">${L.slice(0,STATE.shown).map(card).join('')||'<p class="muted">لا شيء للمراجعة هنا.</p>'}</div>
    ${L.length>STATE.shown?`<p><button class="btn" id="crmore" type="button">عرض المزيد (${L.length-STATE.shown})</button></p>`:''}
    <h2>ملف التصحيحات</h2>
    <p class="muted">صدّر تصحيحاتك ثم ضع الملف باسم <code dir="ltr">chapter_map.fixes.json</code> في <code dir="ltr">content/ANIME</code> وشغّل <code dir="ltr">python scripts/build_chapter_map.py</code> فتدخل في الخريطة الدائمة. ويمكنك استيراد ملف زميل لدمجه مع تصحيحاتك.</p>
    <p class="cr-tools"><button class="btn" id="crexp" type="button">تصدير التصحيحات (${done.length})</button>
      <label class="btn" for="crimp">استيراد ملف زميل<input id="crimp" type="file" accept="application/json,.json" hidden></label><span class="muted" id="crmsg" role="status"></span></p>
  </section>`);
  wire(); D.querySelectorAll('.cr-card').forEach(a=>fill(a));
}

function wire(){
  const R=D.querySelector('.chrev'); if(!R) return;
  R.querySelector('#crf').addEventListener('change',ev=>{ STATE.filter=ev.target.value; STATE.shown=12; draw(); });
  R.querySelector('#cre').addEventListener('change',ev=>{ STATE.ep=ev.target.value; STATE.shown=12; draw(); });
  const more=R.querySelector('#crmore'); if(more) more.addEventListener('click',()=>{ STATE.shown+=12; draw(); });
  R.querySelector('.cr-list').addEventListener('click',ev=>{
    const a=ev.target.closest('.cr-card'); if(!a) return; const e=+a.dataset.e, c=+a.dataset.c;
    const ln=ev.target.closest('.cr-line'); const bt=ev.target.closest('button[data-a]');
    if(ln){ save(e,c,parseFloat(ln.dataset.t)); draw(); return; }
    if(!bt) return;
    const act=bt.dataset.a;
    if(act==='ok'){ save(e,c,+a.dataset.v); draw(); }
    else if(act==='undo'){ const f=getFix(); if(f[e]){ delete f[e][c]; if(!Object.keys(f[e]).length) delete f[e]; } putFix(f); draw(); }
    else if(act==='back'||act==='fwd'){ a.dataset.v=String(Math.max(0,(+a.dataset.v)+(act==='back'?-40:40))); fill(a); }
  });
  const msg=t=>{ const m=R.querySelector('#crmsg'); if(m) m.textContent=t; };
  R.querySelector('#crexp').addEventListener('click',()=>{
    const fx=getFix(); const eps={}; Object.keys(fx).forEach(e=>{ eps[e]={}; Object.keys(fx[e]).forEach(c=>{ eps[e][c]={t:fx[e][c].t}; }); });
    const blob=new Blob([JSON.stringify({schemaVersion:1,note:'تصحيحات يدوية لبدايات الفصول داخل الحلقات',episodes:eps},null,1)],{type:'application/json'});
    const a=D.createElement('a'); a.href=URL.createObjectURL(blob); a.download='chapter_map.fixes.json'; D.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    msg('نُزّل الملف.');
  });
  R.querySelector('#crimp').addEventListener('change',async ev=>{
    const f=ev.target.files&&ev.target.files[0]; if(!f) return;
    try{ const j=JSON.parse(await f.text()); if(!j||!j.episodes) throw 0; const cur=getFix(); let n=0;
      Object.keys(j.episodes).forEach(e=>Object.keys(j.episodes[e]||{}).forEach(c=>{ const t=+(j.episodes[e][c]||{}).t; if(t>=1){ (cur[e]||(cur[e]={}))[c]={t,ok:1}; n++; } }));
      putFix(cur); draw(); const m=D.querySelector('#crmsg'); if(m) m.textContent='دُمج '+n+' تصحيحاً.';
    }catch(_){ msg('الملف ليس ملف تصحيحات صالحاً.'); }
  });
}

async function view(){
  const w=W(), ctx=X();
  try{ await w.load(); await w.chapterMap(); }catch(_){ }
  if(!w.cmap()||!Object.keys(w.cmap()).length){ ctx.page('<section class="chrev"><h1>مراجعة حدود الفصول</h1><div class="w-empty"><h2>لا توجد خريطة فصول بعد</h2><p>شغّل من جذر المشروع:</p><pre dir="ltr">python scripts/build_chapter_map.py</pre></div></section>'); return; }
  STATE={filter:'todo',ep:'',shown:12}; draw();
}
window.EXTRA=window.EXTRA||{}; window.EXTRA['chapter-review']=view;
})();
