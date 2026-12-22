/* تقدّمنا — ما شاهده الفريق وما قرأه، والفجوات بين المانغا والأنمي.
   كل شيء محفوظ في متصفح هذا الجهاز فقط؛ التصدير والاستيراد لدمج تقدّم عدة أشخاص يدوياً. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH, LS=window.localStorage;
const get=(k,d)=>{ try{ const v=LS.getItem(k); return v==null?d:JSON.parse(v); }catch(_){ return d; } };
const set=(k,v)=>{ try{ LS.setItem(k,JSON.stringify(v)); }catch(_){} };
const esc=s=>X().esc(String(s));
const KEYS=[/^hxh_w_p_\d+$/,/^hxh_w_done$/,/^hxh_w_last$/,/^hxh_rd_p_\d+$/,/^hxh_rd_max_\d+$/,/^hxh_rd_done$/,/^hxh_rd_last$/];
const mine=k=>KEYS.some(r=>r.test(k));
const pct=(a,b)=>b?Math.round(a/b*100):0;

async function collect(){
  const ctx=X(), E=ctx.E, w=W(); await w.load(); const man=w.man();
  const counts=window.HXH_READ?await window.HXH_READ.counts():{};
  const wdone=get('hxh_w_done',{}), rdone=get('hxh_rd_done',{});
  const eps=Object.keys(man.episodes).map(Number).filter(n=>w.has(n)).sort((a,b)=>a-b);
  const watched=new Set(), read=new Set();
  eps.forEach(n=>{ const m=man.episodes[n]; const pos=+get('hxh_w_p_'+n,0)||0; if(wdone[n]||(m.duration&&pos/m.duration>=0.9)) watched.add(n); });
  Object.keys(counts).map(Number).forEach(c=>{ const mx=+get('hxh_rd_max_'+c,0)||+get('hxh_rd_p_'+c,0)||0; if(rdone[c]||(counts[c]&&mx/counts[c]>=0.9)) read.add(c); });
  Object.keys(rdone).forEach(c=>{ if(rdone[c]) read.add(+c); });   // علامات يدوية لفصول بلا صفحات محلية
  Object.keys(wdone).forEach(n=>{ if(wdone[n]&&w.has(+n)) watched.add(+n); });
  let secs=0; watched.forEach(n=>{ secs+=man.episodes[n].duration||0; });
  const chAll=[], epAll=[];
  Object.values(E).forEach(e=>{ if(e.ty==='chapter'&&/^Chapter \d+$/.test(e.id)) chAll.push(e); else if(e.ty==='episode'&&/^Episode \d+ \(2011\)$/.test(e.id)) epAll.push(e); });
  return {ctx,E,w,man,counts,eps,watched,read,secs,chAll,epAll};
}

const bar=(a,b,label)=>`<span class="pg-bar" role="img" aria-label="${esc(label)}"><span style="width:${pct(a,b)}%"></span></span>`;
const hrs=s=>{ const h=Math.floor(s/3600), m=Math.round(s%3600/60); return h?`${h} ساعة ${m?'و'+m+' دقيقة':''}`:`${m} دقيقة`; };

function arcRows(d){
  const {ctx,E,watched,read,man,w}=d, C=ctx.C;
  return ctx.ARC_ORDER.map(a=>{
    const chs=d.chAll.filter(e=>e.arc===a), eps=d.epAll.filter(e=>e.arc===a);
    const chN=chs.length, epAvail=eps.filter(e=>w.has(e.number||+e.id.match(/\d+/)[0]));
    const epN=eps.length; let r=0; chs.forEach(e=>{ if(read.has(+e.id.match(/\d+/)[0])) r++; });
    let v=0; eps.forEach(e=>{ if(watched.has(+e.id.match(/\d+/)[0])) v++; });
    const name=(C.arcs[a]&&C.arcs[a].ar)||a;
    return `<li class="pg-arc"><a class="pg-an" href="#/arc/${ctx.enc(a)}">${esc(name)}</a>
      <div class="pg-ln"><span>حلقات</span>${bar(v,epN,`حلقات ${name}: ${v} من ${epN}`)}<b>${v}<small>/${epN||'—'}</small></b></div>
      <div class="pg-ln"><span>فصول</span>${bar(r,chN,`فصول ${name}: ${r} من ${chN}`)}<b>${r}<small>/${chN}</small></b></div></li>`;
  }).join('');
}

function gaps(d){
  const {E,w,watched,read,counts}=d; const A=[], B=[];
  d.eps.forEach(n=>{ const chs=w.chaptersOf(n);
    const unread=chs.filter(c=>counts[c]&&!read.has(c));
    if(watched.has(n)&&unread.length) A.push({n,cs:unread});
    const done=chs.filter(c=>read.has(c));
    if(!watched.has(n)&&done.length) B.push({n,cs:done}); });
  return {A,B};
}
const gapList=(L,mode,id)=>{
  if(!L.length) return '<p class="muted">لا شيء هنا الآن.</p>';
  const row=g=>`<li><a class="chip" href="#/watch/${g.n}">${mode==='A'?'شاهدنا':'شاهد'} الحلقة ${g.n}</a><span class="muted">${mode==='A'?'والفصول غير المقروءة:':'ومن الفصول المقروءة:'}</span>${g.cs.map(c=>`<a class="chip" href="#/read/${c}">📖 ${c}</a>`).join('')}</li>`;
  const first=L.slice(0,10).map(row).join(''), rest=L.slice(10);
  return `<ul class="pg-gap">${first}</ul>${rest.length?`<details><summary>عرض الباقي (${rest.length})</summary><ul class="pg-gap">${rest.map(row).join('')}</ul></details>`:''}`;
};

async function view(note){
  const ctx=X(); let d;
  try{ d=await collect(); }catch(e){ ctx.page('<section class="progress"><h1>تقدّمنا</h1><p class="muted">تعذّر تحميل بيانات الحلقات.</p></section>'); return; }
  const {watched,read,eps,counts,secs}=d, nRead=Object.keys(counts).length;
  const last=get('hxh_w_last',0), rl=get('hxh_rd_last',null);
  const g=gaps(d);
  const cont=[];
  if(last&&d.w.has(last)) cont.push(`<a class="btn primary" href="#/watch/${last}">تابع المشاهدة: الحلقة ${last}</a>`);
  if(rl&&rl.n) cont.push(`<a class="btn primary" href="#/read/${rl.n}">تابع القراءة: الفصل ${rl.n}${rl.p?' — صفحة '+rl.p:''}</a>`);
  ctx.page(`<section class="progress">
    <h1>تقدّمنا في القصة</h1>
    <p class="muted">يُحسب من مشاهدتك وقراءتك في هذا المتصفح فقط. تُعدّ الحلقة مشاهَدة عند بلوغ 90٪ منها، والفصل مقروءاً عند الوصول إلى آخره.</p>
    <div class="pg-tiles">
      <div class="pg-tile"><b>${watched.size}<small>/${eps.length}</small></b><span>حلقة مشاهَدة</span>${bar(watched.size,eps.length,`المشاهَد ${pct(watched.size,eps.length)}٪`)}</div>
      <div class="pg-tile"><b>${read.size}<small>/${d.chAll.length}</small></b><span>فصل مقروء${nRead?` <small class="muted">(المتاح للقراءة هنا: ${nRead})</small>`:''}</span>${bar(read.size,d.chAll.length,`المقروء ${pct(read.size,d.chAll.length)}٪`)}</div>
      <div class="pg-tile"><b class="pg-sm">${secs?hrs(secs):'—'}</b><span>مدة ما شاهدناه</span></div>
    </div>
    ${cont.length?`<p class="pg-cont">${cont.join(' ')}</p>`:''}
    <h2>بحسب الأرك</h2>
    <ul class="pg-arcs">${arcRows(d)}</ul>
    <h2>فجوات بين المانغا والأنمي</h2>
    <h3>حلقات شاهدناها وفصولها لم تُقرأ <small class="cnt">${g.A.length}</small></h3>${gapList(g.A,'A')}
    <h3>فصول قرأناها وحلقاتها لم تُشاهد <small class="cnt">${g.B.length}</small></h3>${gapList(g.B,'B')}
    <h2>نسخة التقدّم</h2>
    <p class="muted">لدمج تقدّم عدة أشخاص: يصدّر كل واحد ملفه، ثم يستورده الآخرون فيُدمج بأخذ الأبعد تقدّماً. لا يُرسَل شيء عبر الإنترنت.</p>
    <p class="pg-tools"><button class="btn" id="pgexp" type="button">تصدير التقدّم</button>
      <label class="btn" for="pgimp">استيراد ودمج<input id="pgimp" type="file" accept="application/json,.json" hidden></label>
      <button class="btn" id="pgrst" type="button">مسح التقدّم</button><span class="muted" id="pgmsg" role="status">${note?esc(note):''}</span></p>
  </section>`);
  wire();
}

function wire(){
  const msg=t=>{ const m=D.getElementById('pgmsg'); if(m) m.textContent=t; };
  D.getElementById('pgexp').addEventListener('click',()=>{
    const data={}; for(let i=0;i<LS.length;i++){ const k=LS.key(i); if(mine(k)) data[k]=LS.getItem(k); }
    const blob=new Blob([JSON.stringify({schema:1,app:'hxh',data},null,1)],{type:'application/json'});
    const a=D.createElement('a'); a.href=URL.createObjectURL(blob); a.download='hxh-progress-'+new Date().toISOString().slice(0,10)+'.json'; D.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    msg('نُزّل الملف.');
  });
  D.getElementById('pgimp').addEventListener('change',async ev=>{
    const f=ev.target.files&&ev.target.files[0]; if(!f) return;
    try{
      const j=JSON.parse(await f.text()); if(!j||j.app!=='hxh'||!j.data) throw 0; let n=0;
      Object.keys(j.data).forEach(k=>{ if(!mine(k)) return; let v; try{ v=JSON.parse(j.data[k]); }catch(_){ return; }
        const cur=get(k,null);
        if(/_done$/.test(k)){ if(v&&typeof v==='object'){ set(k,Object.assign({},cur||{},v)); n++; } }
        else if(/_last$/.test(k)){ if(cur==null){ set(k,v); n++; } }
        else if(typeof v==='number'){ if(cur==null||v>cur){ set(k,v); n++; } } });
      view('دُمج '+n+' عنصراً.');
    }catch(_){ msg('الملف ليس ملف تقدّم صالحاً.'); }
  });
  D.getElementById('pgrst').addEventListener('click',()=>{
    if(!confirm('سيُمسح تقدّم المشاهدة والقراءة في هذا المتصفح. هل تريد المتابعة؟')) return;
    const del=[]; for(let i=0;i<LS.length;i++){ const k=LS.key(i); if(mine(k)) del.push(k); } del.forEach(k=>LS.removeItem(k)); view();
  });
}

window.HXH_PROGRESS={sets:async()=>{ const d=await collect(); return {watched:d.watched,read:d.read}; }};
window.EXTRA=window.EXTRA||{}; window.EXTRA.progress=view;
})();
