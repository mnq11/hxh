/* البحث في الحوار: يفهرس ترجمة كل حلقة (content/ANIME/subs/E###.ar.vtt) في المتصفح ثم يفتح الحلقة عند الجملة.
   لا يرسل شيئاً إلى أي مكان؛ الفهرس يُبنى عند فتح الصفحة ويبقى في الذاكرة. المسار: #/dialogue/<عبارة البحث> */
(function(){
'use strict';
const D=document, W=()=>window.HXH_WATCH, X=()=>window.HXH_CTX;
const EXEN=['Nen','Hunter License','Chimera Ants','Phantom Troupe'];
const EX=['النن','الصيادين','العنكبوت','غون','كيلوا','هيسوكا','كورابيكا','الامتحان'];
let IDX=null, loading=null;
/* مرادفات الإملاء: الترجمة تكتب «النين» و«جون» بينما الموقع يكتب «النن» و«غون».
   المجموعات تأتي من glossary.json (scripts/build_name_glossary.py) مع هذه القاعدة الثابتة. */
const ALT=new Map();
const pair=(a,b)=>{ if(!a||!b||a===b) return; (ALT.get(a)||ALT.set(a,new Set()).get(a)).add(b); (ALT.get(b)||ALT.set(b,new Set()).get(b)).add(a); };
async function loadAlias(){
  const W_=W(); pair('النن','النين');
  try{ const r=await fetch(W_.url('glossary.json'),{cache:'no-cache'}); if(!r.ok) return; const g=fixGloss(await r.json());
    Object.keys(g).forEach(sub=>{ const o=g[sub]; if(!o||o.score<0.9) return; const a=W_.norm(sub), b=W_.norm(o.site); pair(a,b);
      const as=a.split(' '), bs=b.split(' '); if(as.length>1&&as.length===bs.length) as.forEach((t,i)=>pair(t,bs[i])); });
  }catch(_){ }
}
/* قرارات الفريق المحلية من صفحة «مراجعة الأسماء» تتقدّم على القاموس الآلي */
function fixGloss(G){
  let fx={}; try{ fx=JSON.parse(window.localStorage.getItem('hxh_gl_fix')||'{}')||{}; }catch(_){ }
  const E=X().E;
  Object.keys(fx).forEach(sub=>{ const i=fx[sub]&&fx[sub].id; if(i==null){ delete G[sub]; return; } const e=E[i]; if(!e) return;
    const base=((e.ar&&e.ar.n)||'').replace(/\s*\(.*?\)\s*/g,' ').trim(); const site=sub.split(' ').length>1?base:(base.split(' ')[0]||base);
    G[sub]={n:0,id:i,site,method:'manual',score:1,ambiguous:false,ids:[i]}; });
  return G;
}
const alts=t=>[t,...(ALT.get(t)||[])];

function parse(txt,n){
  const out=[]; const blocks=txt.replace(/^\uFEFF/,'').split(/\r?\n\r?\n/);
  for(const b of blocks){ const L=b.split(/\r?\n/); const i=L.findIndex(l=>l.includes('-->')); if(i<0) continue;
    const m=L[i].match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); if(!m) continue;
    const t=(+m[1]||0)*3600+(+m[2])*60+(+m[3])+(+('0.'+m[4]));
    const x=L.slice(i+1).join('\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim();
    if(x) out.push({n,t,x,k:W().norm(x.replace(/\n/g,' '))}); }
  return out;
}
async function build(onProg){
  if(IDX) return IDX; if(loading) return loading.then(()=>IDX);
  loading=(async()=>{
    await W().load(); await loadAlias(); const man=W().man(); const nums=Object.keys(man.episodes).map(Number).filter(n=>man.episodes[n].vtt).sort((a,b)=>a-b);
    const rows=[]; let done=0, next=0; const per={};
    const worker=async()=>{ while(next<nums.length){ const n=nums[next++]; try{ const r=await fetch(W().url(man.episodes[n].vtt)); if(r.ok){ per[n]=parse(await r.text(),n); } }catch(_){ } done++; if(onProg) onProg(done,nums.length); } };
    await Promise.all(Array.from({length:Math.min(8,nums.length||1)},worker));
    nums.forEach(n=>{ if(per[n]) for(const c of per[n]) rows.push(c); });
    IDX={rows,eps:nums.filter(n=>per[n])};
  })();
  await loading; return IDX;
}
/* فهرس الإنجليزية: من subs_en/*.en.vtt (توقيت تقديري) وإن لم يوجد فمن النص الخام subs_en_text (بلا توقيت) */
let ENX=null, enLoading=null;
const enNorm=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
async function buildEn(onProg){
  if(ENX) return ENX; if(enLoading) return enLoading.then(()=>ENX);
  enLoading=(async()=>{
    const w=W(); await w.load(); const man=w.man(); const nums=Object.keys(man.episodes).map(Number).filter(n=>man.episodes[n].enVtt||man.episodes[n].enText).sort((a,b)=>a-b);
    const per={}; let done=0,next=0, timed=0;
    const worker=async()=>{ while(next<nums.length){ const n=nums[next++], e=man.episodes[n];
      try{ if(e.enVtt){ const r=await fetch(w.url(e.enVtt)); if(r.ok){ per[n]=w.parseEn(await r.text()).map(c=>({n,t:c.s,x:c.tx.replace(/\n/g,' '),k:enNorm(c.tx),c:c.c,tm:true})); timed++; } }
        if(!per[n]&&e.enText){ const r=await fetch(w.url(e.enText)); if(r.ok){ per[n]=(await r.text()).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>({n,t:null,x,k:enNorm(x),c:'l',tm:false})); } } }catch(_){ }
      done++; if(onProg) onProg(done,nums.length); } };
    await Promise.all(Array.from({length:Math.min(8,nums.length||1)},worker));
    const rows=[]; nums.forEach(n=>{ if(per[n]) for(const c of per[n]) rows.push(c); });
    ENX={rows,eps:nums.filter(n=>per[n]),timed};
  })();
  await enLoading; return ENX;
}
const enRx=terms=>{ const ts=[...new Set(terms.filter(Boolean))].sort((a,b)=>b.length-a.length); if(!ts.length) return null;
  try{ return new RegExp(ts.map(t=>[...t].map(ch=>ch.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('[’\']?')).join('|'),'gi'); }catch(_){ return null; } };
const arcOf=n=>{ const e=W().epE(n); const r=e&&e.ar&&e.ar.r||''; const m=r.match(/أرك\s+([^·]+?)(?:\s*·|$)/); return m?m[1].trim():''; };

async function view(a){
  const ctx=X(), w=W(); await w.load();
  const man=w.man(); const has=man&&man.episodes&&Object.keys(man.episodes).some(n=>man.episodes[n].vtt);
  if(!has){ ctx.page(`<section class="watch dq"><h1>البحث في الحوار</h1><div class="w-empty"><h2>لا توجد ترجمة مفهرسة بعد</h2>
    <p>يحتاج البحث ملفات الترجمة في <code dir="ltr">content/ANIME/subs</code>. شغّل من جذر المشروع:</p><pre dir="ltr">python scripts/organize_anime.py\npython scripts/extract_subs.py</pre></div></section>`); return; }
  const q0=a||'';
  ctx.page(`<section class="watch dq">
    <h1>البحث في الحوار</h1>
    <p class="lead">اكتب كلمة أو جملة من الحوار، فتظهر كل المواضع التي قيلت فيها، وبضغطة واحدة يفتح الفيديو عندها. البحث يتجاهل التشكيل وفروق الهمزات، ويفهم أن «النن» تُكتب في الترجمة «النين» وأن «غون» تُكتب «جون».</p>
    <div class="dq-bar"><input id="dq-q" type="search" class="w-tr-q dq-in" placeholder="مثال: النن · أو بالإنجليزية: Nen" aria-label="ابحث في الحوار بالعربية أو بالإنجليزية" autocomplete="off" value="${w.esc(q0)}">
      <select id="dq-arc" aria-label="تصفية بحسب الأرك"><option value="">كل الأركات</option></select>
      <select id="dq-sp" aria-label="تصفية بحسب المتحدث"><option value="">كل المتحدثين</option><option value="nar">الراوي فقط</option><option value="vo">صوت خارجي (أفكار وتعليق)</option><option value="no">الحوار العادي فقط</option></select></div>
    <p class="dq-st muted" id="dq-st" role="status" aria-live="polite">جارٍ فهرسة الحوار…</p>
    <div id="dq-ex" class="dq-ex"></div>
    <div id="dq-res"></div></section>`);
  const $=id=>D.getElementById(id), inp=$('dq-q'), st=$('dq-st'), res=$('dq-res'), sel=$('dq-arc');
  const idx=await build((d,t)=>{ if(st.isConnected) st.textContent='جارٍ فهرسة الحوار… '+d+' من '+t; });
  if(!st.isConnected) return;
  const arcs=[...new Set(idx.eps.map(arcOf).filter(Boolean))]; sel.innerHTML='<option value="">كل الأركات</option>'+arcs.map(x=>`<option>${w.esc(x)}</option>`).join('');
  const total=idx.rows.length;
  const HAS_EN=Object.keys(man.episodes).some(n=>man.episodes[n].enVtt||man.episodes[n].enText);
  const ex=$('dq-ex'); ex.innerHTML=EX.map(t=>({t,c:count(idx,t)})).filter(o=>o.c>0).slice(0,8).map(o=>`<button type="button" class="chip" data-q="${w.esc(o.t)}">${w.esc(o.t)} <small>${o.c}</small></button>`).join('');
  if(HAS_EN) ex.insertAdjacentHTML('beforeend',EXEN.map(t=>`<button type="button" class="chip" lang="en" dir="ltr" data-q="${w.esc(t)}">${w.esc(t)}</button>`).join(''));
  ex.addEventListener('click',ev=>{ const b=ev.target.closest('button[data-q]'); if(!b) return; inp.value=b.dataset.q; run(true); inp.focus(); });
  let shown=0, hits=[], rx=null; const PAGE=200;
  let mode='ar'; const spOk=(sp,k)=>sp==='nar'?k==='n':sp==='vo'?k==='v':k==='';
  const rowHtml=r=>mode==='en'
    ? `<a class="dq-r dq-en${r.c==='l'?' lo':''}" href="#/watch/${r.n}${r.t==null?'':'/'+Math.max(0,Math.floor(r.t-1))}"><span class="dq-t">${r.t==null?'—':'≈'+w.fmt(r.t)}</span><span class="w-raw" dir="ltr" lang="en">${w.hl(r.x,rx)}</span></a>`
    : (()=>{ const kd=w.kindOf(r.n,r.t,r.x); return `<a class="dq-r${kd?' dq-nar':''}" href="#/watch/${r.n}/${Math.max(0,Math.floor(r.t-1))}"><span class="dq-t">${w.fmt(r.t)}</span>${kd?`<span class="dq-nb${kd==='v'?' vo':''}">${kd==='n'?'الراوي':'صوت خارجي'}</span>`:''}<span class="w-raw" dir="ltr">${w.hl(r.x,rx)}</span></a>`; })();
  const draw=(more)=>{
    const slice=hits.slice(shown,shown+PAGE); let html='', last=-1;
    if(!more) res.textContent='';
    for(const r of slice){ if(r.n!==last){ if(last!==-1) html+='</div>'; last=r.n; const e=w.epE(r.n); const c=hits.filter(h=>h.n===r.n).length;
        html+=`<div class="dq-g"><h3><a href="#/watch/${r.n}">الحلقة ${r.n}</a> <span class="muted">${w.esc(e?X().title(e).replace(/^الحلقة\s*\d+\s*[—-]\s*/,''):'')} · ${c} موضع</span></h3>`; }
      html+=rowHtml(r); }
    if(last!==-1) html+='</div>';
    const old=res.querySelector('.dq-more'); if(old) old.remove();
    res.insertAdjacentHTML('beforeend',html); shown+=slice.length;
    if(shown<hits.length){ res.insertAdjacentHTML('beforeend',`<p class="dq-more"><button class="btn" type="button">عرض المزيد (${hits.length-shown})</button></p>`); res.querySelector('.dq-more button').addEventListener('click',()=>draw(true)); }
  };
  let tok=0;
  const run=async(push)=>{
    const my=++tok; const q=inp.value.trim(); const arc=sel.value;
    const latin=/[A-Za-z]/.test(q)&&!/[\u0600-\u06FF]/.test(q);
    if(push&&history.replaceState) history.replaceState(null,'',q?'#/dialogue/'+encodeURIComponent(q):'#/dialogue');
    if(latin){      // كتابة بحروف لاتينية ⇒ البحث في النص الإنجليزي
      mode='en'; const terms=enNorm(q).split(' ').filter(Boolean);
      if(!terms.length){ hits=[]; shown=0; res.textContent=''; return; }
      if(!HAS_EN){ hits=[]; shown=0; res.textContent=''; st.textContent='لا يوجد نص إنجليزي مفهرس بعد. شغّل: python scripts/split_english_text.py'; return; }
      st.textContent='جارٍ فهرسة النص الإنجليزي…';
      const X2=await buildEn((d,t)=>{ if(my===tok&&st.isConnected) st.textContent='جارٍ فهرسة النص الإنجليزي… '+d+' من '+t; }); if(my!==tok||!st.isConnected) return;
      rx=enRx(terms);
      hits=X2.rows.filter(r=>terms.every(t=>r.k.includes(t))&&(!arc||arcOf(r.n)===arc));
      shown=0; const eps=new Set(hits.map(h=>h.n)).size;
      const note=X2.timed?'الأوقات تقديرية (≈): النص الإنجليزي مطابَق بالترجمة العربية وقد يتقدّم أو يتأخر ثواني.':'النص الإنجليزي بلا توقيت: تفتح النتيجة الحلقة نفسها.';
      st.textContent=(hits.length?hits.length.toLocaleString('en')+' موضعاً في '+eps+' حلقة. ':'لا نتائج بالإنجليزية. جرّب كلمة أقصر. ')+note;
      draw(false); return;
    }
    mode='ar'; const terms=w.norm(q).split(' ').filter(Boolean);
    if(!terms.length&&['nar','vo'].includes($('dq-sp').value)){ const sp0=$('dq-sp').value; rx=null; hits=idx.rows.filter(r=>spOk(sp0,w.kindOf(r.n,r.t,r.x))&&(!arc||arcOf(r.n)===arc)); shown=0; st.textContent=hits.length.toLocaleString('en')+(sp0==='nar'?' سطراً للراوي':' سطراً بصوت خارجي (راوٍ أو أفكار شخصيات)')+' — التصنيف تقديري ويُصحَّح يدوياً.'; draw(false); return; }
    if(!terms.length){ hits=[]; shown=0; res.textContent=''; st.textContent=total.toLocaleString('en')+' سطراً في '+idx.eps.length+' حلقة جاهزة للبحث.'+(HAS_EN?' اكتب بحروف لاتينية للبحث في النص الإنجليزي.':''); return; }
    const AL=terms.map(alts); rx=w.termRx([...new Set(AL.flat())]);
    const spk=$('dq-sp').value;
    hits=idx.rows.filter(r=>AL.every(A=>A.some(x=>r.k.includes(x)))&&(!arc||arcOf(r.n)===arc)&&(!spk||spOk(spk,w.kindOf(r.n,r.t,r.x))));
    shown=0; const eps=new Set(hits.map(h=>h.n)).size;
    st.textContent=hits.length?hits.length.toLocaleString('en')+' موضعاً في '+eps+' حلقة':'لا نتائج. جرّب كلمة أقصر أو بدون «ال» التعريف.';
    draw(false);
  };
  let tm=0; inp.addEventListener('input',()=>{ clearTimeout(tm); tm=setTimeout(()=>run(true),160); }); sel.addEventListener('change',()=>run(false)); $('dq-sp').addEventListener('change',()=>run(false));
  inp.addEventListener('keydown',ev=>ev.stopPropagation());
  run(false); if(!q0) inp.focus();
}
function count(idx,t){ const k=W().norm(t); if(!k) return 0; const A=alts(k); return idx.rows.reduce((c,r)=>c+(A.some(x=>r.k.includes(x))?1:0),0); }

/* ───── مشاهد في الأنمي داخل موسوعة النن ───── */
let TERMS=null;
const PRE='(?:و|ف|ب|ل|ك|ال|وال|بال|لل|فال|كال)?', SUF='(?:ه|ها|هم|ك|ي|نا|ون|ين|ان|ات|ا)?';
const wordRx=t=>{ const n=W().norm(t); return n?new RegExp('(?:^|\\s)'+PRE+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+SUF+'(?=\\s|$)'):null; };
async function nenTerms(){
  if(TERMS) return TERMS;
  try{ const r=await fetch('data/nen_terms.json'); TERMS=r.ok?await r.json():{}; }catch(_){ TERMS={}; }
  return TERMS;
}
function scenes(idx,terms){
  const rxs=terms.map(wordRx).filter(Boolean); const hits=idx.rows.filter(r=>rxs.some(x=>x.test(r.k)));
  if(!hits.length) return null;
  const first=hits[0], seen=new Set([first.n]), pick=[first];
  [...hits].sort((a,b)=>b.x.length-a.x.length).forEach(r=>{ if(pick.length<5&&!seen.has(r.n)){ seen.add(r.n); pick.push(r); } });
  for(const r of hits){ if(pick.length>=3) break; if(!pick.includes(r)) pick.push(r); }
  pick.sort((a,b)=>a.n-b.n||a.t-b.t);
  return {n:hits.length,eps:new Set(hits.map(h=>h.n)).size,first,pick};
}
let decoBusy=false;
async function decorateNen(){
  if(decoBusy||!/^#\/nen-guide/.test(location.hash)) return; const list=D.getElementById('nlist'); if(!list) return;
  decoBusy=true;
  try{
    const w=W(); await w.load(); const man=w.man(); if(!man||!Object.keys(man.episodes||{}).some(n=>man.episodes[n].vtt)) return;
    const T=await nenTerms(); const idx=await build(); const ctx=X();
    list.querySelectorAll('.card[id^="n-"]:not([data-sc])').forEach(card=>{
      card.dataset.sc='1'; const id=card.id.slice(2); const terms=T[id]; if(!terms||!terms.length) return;
      const S=scenes(idx,terms); if(!S) return; const rx=w.termRx(terms.map(t=>w.norm(t)));
      const e=n=>{ const en=w.epE(n); return en?ctx.title(en).replace(/^الحلقة\s*\d+\s*[—-]\s*/,''):''; };
      const row=r=>`<a class="sc-r" href="#/watch/${r.n}/${Math.max(0,Math.floor(r.t-1))}"><span class="sc-e">الحلقة ${r.n}</span><span class="dq-t">${w.fmt(r.t)}</span><span class="w-raw" dir="ltr">${w.hl(r.x,rx)}</span></a>`;
      const box=D.createElement('div'); box.className='sc-box';
      box.innerHTML=`<div class="sc-h"><b>في الأنمي</b><span class="muted">${S.n.toLocaleString('en')} موضعاً في ${S.eps} حلقة · أول ذكر: الحلقة ${S.first.n} عند ${w.fmt(S.first.t)}</span></div>
        ${S.pick.map(row).join('')}<a class="sc-all" href="#/dialogue/${encodeURIComponent(terms[0])}">كل المواضع في الحوار</a>`;
      card.appendChild(box);
    });
  }finally{ decoBusy=false; }
}
D.addEventListener('hxh:render',()=>{ decorateNen().catch(()=>{}); if(/^#\/nen-guide/.test(location.hash)){ const l=D.getElementById('nlist'); if(l&&!l.dataset.obs){ l.dataset.obs='1'; new MutationObserver(()=>decorateNen().catch(()=>{})).observe(l,{childList:true}); } } });

/* ───── من يُذكر في كل حلقة، وأول ذكر لكل شخصية (يُستخرج من أسماء الحوار) ───── */
let APP=null, GLOSS=null;
const PRES=['وال','بال','كال','فال','لل','ال','و','ب','ل','ك','ف'], SUFS=['ات','ون','ين','ان','ها','هم','نا','ه','ك','ي','ا'];
const vars=w=>{ const o=[w]; for(const p of PRES) if(w.startsWith(p)&&w.length-p.length>=3) o.push(w.slice(p.length)); const b=[...o]; for(const x of b) for(const sf of SUFS) if(x.endsWith(sf)&&x.length-sf.length>=3) o.push(x.slice(0,-sf.length)); return o; };
/* مُطابِق الأسماء: يعيد دالة تُرجع مجموعة معرّفات الشخصيات المذكورة في سطر حوار (مع قرارات الأسطر اليدوية) */
let MATCH=null;
async function matcher(){
  if(MATCH) return MATCH; const w=W(), ctx=X(), E=ctx.E; const idx=await build(); await w.load();
  let G={}; try{ const r=await fetch(w.url('glossary.json')); if(r.ok) G=await r.json(); }catch(_){ } G=fixGloss(G);
  // الأسماء في الترجمة تُكتب بين قوسين، فهي مرجعنا للتحقق من أن الكلمة اسم لا كلمة عادية
  const PAR=new Set(); const prx=/\(([^()\n]{2,28})\)/g;
  for(const r of idx.rows) for(const m of r.x.matchAll(prx)){ const n=w.norm(m[1]); if(!n) continue; PAR.add(n); n.split(' ').forEach(t=>{ if(t.length>=3) PAR.add(t); }); }
  const F1=new Map(), F2=new Map(), first2=new Set();
  const addTo=(M,f,id)=>{ (M.get(f)||M.set(f,new Set()).get(f)).add(id); };
  Object.keys(E).forEach(id=>{ const e=E[id]; if(!e||e.ty!=='character'||!e.ar||!e.ar.n||/^(Chapter|Episode|Volume) \d/.test(id)) return;
    const nb=w.norm(e.ar.n.replace(/\s*\(.*?\)\s*/g,' ')); const toks=nb.split(' ').filter(Boolean);
    if(toks.length>1) addTo(F2,toks.slice(0,2).join(' '),id);
    toks.forEach(t=>{ if(t.length>=3&&!t.startsWith('ال')&&PAR.has(t)) addTo(F1,t,id); }); });
  const GL=new Map(); Object.keys(G).forEach(sub=>{ const o=G[sub]; if(o&&o.score>=0.9&&E[o.id]&&E[o.id].ty==='character'){ const f=w.norm(sub); if(f.split(' ').length===1) GL.set(f,o.id); } });
  /* كلمة عربية عادية قد تطابق اسم شخصية («بين» ← Bean، «دون» ← Don): نُسقِط الاسم الأول إن كانت كثرة ورودها خارج الأقواس،
     لأن الترجمة تكتب الأسماء بين قوسين. القياس على ورود الكلمة في كل الحوار لا على قائمة يدوية. */
  { const tot=new Map(), par=new Map(); const cand=new Set([...F1.keys(),...GL.keys()]);
    for(const r of idx.rows){ const seen=new Set(), inP=new Set();
      for(const m of r.x.matchAll(prx)) w.norm(m[1]).split(' ').forEach(t=>{ if(t) inP.add(t); });
      for(const tkn of r.k.split(' ')){ if(!tkn) continue; for(const v of vars(tkn)){ if(cand.has(v)&&!seen.has(v)){ seen.add(v); tot.set(v,(tot.get(v)||0)+1); if(inP.has(tkn)||inP.has(v)) par.set(v,(par.get(v)||0)+1); } } } }
    [...cand].forEach(t=>{ const T=tot.get(t)||0, P=par.get(t)||0; if(T>=40&&P/T<0.35){ F1.delete(t); GL.delete(t); } });
  }
  const ni=id=>(E[id]&&E[id].ni)||0;
  const pickOne=(M,over)=>{ const R=new Map(); M.forEach((set,f)=>{ const a=[...set].sort((x,y)=>ni(y)-ni(x)); if(a.length===1||(ni(a[0])>=10&&ni(a[0])>=2*ni(a[1]))) R.set(f,a[0]); }); if(over) over.forEach((v,k)=>R.set(k,v)); return R; };
  const M1=pickOne(F1,GL), M2=pickOne(F2,null); M2.forEach((id,f)=>first2.add(f.split(' ')[0]));
  /* قرارات السطر الواحد من «مراجعة الأسماء»: المفتاح «الاسم|الحلقة|الثانية»؛ تُرتَّب هنا بحسب «الثانية|الحلقة» */
  const LFIX={}; try{ const lf=JSON.parse(window.localStorage.getItem('hxh_gl_line')||'{}')||{}; Object.keys(lf).forEach(k=>{ const [sub,n,t]=k.split('|'); (LFIX[t+'|'+n]=LFIX[t+'|'+n]||[]).push({sub,id:lf[k]&&lf[k].id}); }); }catch(_){ }
  MATCH=r=>{
    const tk=r.k.split(' ').filter(Boolean); const hit=new Set();
    for(let i=0;i<tk.length;i++){
      let done=false;
      if(i+1<tk.length){ const v1=vars(tk[i]); if(v1.some(x=>first2.has(x))){ const v2=vars(tk[i+1]); for(const a of v1){ for(const b of v2){ const id=M2.get(a+' '+b); if(id){ hit.add(id); done=true; break; } } if(done) break; } } }
      if(done){ i++; continue; }
      for(const v of vars(tk[i])){ const id=M1.get(v); if(id){ hit.add(id); break; } }
    }
    { const ov=LFIX[Math.round(r.t*10)/10+'|'+r.n]; if(ov) ov.forEach(o=>{ const b=GL.get(w.norm(o.sub))||M1.get(w.norm(o.sub)); if(b) hit.delete(b); if(o.id&&E[o.id]&&E[o.id].ty==='character') hit.add(o.id); }); }
    return hit;
  };
  MATCH.size=M1.size+M2.size; return MATCH;
}
async function appearances(){
  if(APP) return APP; const idx=await build(); const hitsOf=await matcher();
  const per={}, first={}, firstIn={}, tot={};
  for(const r of idx.rows){
    const hit=hitsOf(r); if(!hit.size) continue; const P=per[r.n]||(per[r.n]={}), FI=firstIn[r.n]||(firstIn[r.n]={});
    hit.forEach(id=>{ P[id]=(P[id]||0)+1; tot[id]=(tot[id]||0)+1; if(!FI[id]) FI[id]=r; if(!first[id]) first[id]=r; });
  }
  APP={per,first,firstIn,tot,names:hitsOf.size}; return APP;
}
const link=r=>'#/watch/'+r.n+'/'+Math.max(0,Math.floor(r.t-1));
function whoHtml(A,n){
  const ctx=X(), w=W(), P=A.per[n]; if(!P) return '';
  const ids=Object.keys(P).sort((a,b)=>P[b]-P[a]).slice(0,30); if(!ids.length) return '';
  return `<section class="who" aria-labelledby="who-t"><h2 id="who-t">يُذكرون في حوار هذه الحلقة <small class="cnt">${ids.length}</small></h2>
    <p class="muted relnote">مستخرجون من أسماء الحوار في الترجمة، فقد يُذكر من لا يظهر على الشاشة. اضغط الوقت لتفتح الفيديو عند أول ذكر في هذه الحلقة.</p>
    <ul class="who-g">${ids.map(id=>{ const e=ctx.E[id]; const r=A.firstIn[n][id]; const isFirst=A.first[id]&&A.first[id].n===n;
      return `<li class="who-c"><a class="who-e" href="#/e/${ctx.enc(id)}" data-ni="1"><span class="who-th">${ctx.thumb(e,'who-img')}</span><span class="who-n">${w.esc(ctx.title(e))}</span></a>
        <span class="who-m"><a class="who-t" href="${link(r)}" title="أول ذكر في هذه الحلقة">▶ ${w.fmt(r.t)}</a><span class="who-k">×${P[id]}</span>${isFirst?'<b class="who-new" title="أول ذكر في المسلسل كله">أول ذكر</b>':''}</span></li>`; }).join('')}</ul></section>`;
}
function charHtml(A,id){
  const w=W(), ctx=X(), t=A.tot[id]; if(!t) return '';
  const eps=Object.keys(A.per).filter(n=>A.per[n][id]).map(Number); const top=[...eps].sort((a,b)=>A.per[b][id]-A.per[a][id]).slice(0,14).sort((a,b)=>a-b); const f=A.first[id];
  return `<section class="esec" id="anime" aria-labelledby="anime-t"><h2 id="anime-t"><span>في الأنمي</span><small class="cnt">${eps.length} حلقة</small></h2>
    <p class="muted relnote">من حوار الترجمة: يُذكر اسمه ${t.toLocaleString('en')} مرة في ${eps.length} حلقة. أول ذكر: <a href="${link(f)}">الحلقة ${f.n} عند ${w.fmt(f.t)}</a>. الذكر لا يعني الظهور على الشاشة دائماً.</p>
    <p class="who-eps">${top.map(n=>`<a class="chip" href="${link(A.firstIn[n][id])}" title="الحلقة ${n}: ${A.per[n][id]} مرة">ح ${n} <small>×${A.per[n][id]}</small></a>`).join(' ')}</p></section>`;
}
/* «الشخصيات في هذه الحلقة» تُبنى من ملخص الفصول المقتبسة ومن أول ظهور في المانغا، فتشمل من لا يظهر في الحلقة نفسها.
   هنا نقارنها بما في الترجمة: مؤكَّد = ورد اسمه في حوار الحلقة أو وُسم متحدثاً فيها؛ وإلا يُعلَّم «غير مؤكد» ويُؤخَّر.
   لا نحذف أحداً، فقد يظهر من لا يُذكر اسمه. */
async function confirmChars(A,n){
  const sec=D.querySelector('main section.chars'); if(!sec||sec.dataset.cf) return;
  const man=W().man(); if(!man||!man.episodes||!man.episodes[n]||!man.episodes[n].vtt) return;
  const ok=new Set(Object.keys(A.per[n]||{}));
  if(window.HXH_SEEN){ await HXH_SEEN.load(); HXH_SEEN.ids(n).forEach(id=>ok.add(id)); }   // ظهر في لقطات سمّاها الفريق
  if(window.HXH_SPK){ try{ await HXH_SPK.load(); const m=HXH_SPK.merged(); Object.keys(m).forEach(k=>{ if(+k.split('|')[0]===n&&m[k]&&String(m[k])[0]!=='#') ok.add(m[k]); }); }catch(_){} }
  const idOf=a=>{ const m=(a.getAttribute('href')||'').match(/^#\/e\/([^?]+)/); if(!m) return ''; try{ return decodeURIComponent(m[1]); }catch(_){ return m[1]; } };
  const ctx=X(), wk=(ctx.epWiki&&ctx.epWiki(n))||{}; const vd=(ctx.epVerdict&&ctx.epVerdict(n))||{};
  let yes=0,no=0; const box=sec.querySelector('.chips'), unc=[];
  if(box){
    const as=[...box.querySelectorAll('a.chip')], fold=box.querySelector('.foldbtn');
    /* أسماء وردت في الحوار 3 مرات فأكثر ولم ترد في القائمة: تُضاف (أمثلة: كيلوا في الحلقة 22 كان غائباً رغم ذكره 32 مرة) */
    const listed=new Set(as.map(idOf)); Object.keys(A.per[n]||{}).filter(id=>A.per[n][id]>=3&&!listed.has(id)&&ctx.E[id]&&ctx.E[id].ty==='character').sort((a,b)=>A.per[n][b]-A.per[n][a]).forEach(id=>{ const a=D.createElement('a'); a.className='chip chip-add'; a.href=ctx.href(id); a.textContent=ctx.title(ctx.E[id]); a.title='أُضيفت لأن اسمها ورد في حوار الحلقة '+A.per[n][id]+' مرة'; const f=box.querySelector('.foldbtn'); if(f) box.insertBefore(a,f); else box.appendChild(a); listed.add(id); yes++; });
    [...box.querySelectorAll('a.chip')].forEach(a=>{ if(a.classList.contains('chip-add')) return; const id=idOf(a); if(vd[id]==='yes'){ yes++; a.title='أكّد فريق العمل ظهورها في الحلقة بالمشاهدة'; } else if(ok.has(id)||wk[id]>=2){ yes++; } else { no++; a.classList.add('chip-unc'); a.title=vd[id]==='unsure'?'راجعه فريق العمل بالمشاهدة ولم يحسم ظهوره في الحلقة':'لم يُذكر اسمه في حوار هذه الحلقة ولا ارتبط ظهوره في ملخصها بالويكي؛ ورد من ملخص الفصول المقتبسة وقد لا يظهر فيها'; unc.push(a); } });
    unc.forEach(a=>{ if(fold) box.insertBefore(a,fold); else box.appendChild(a); });
    const cn=sec.querySelector('h2 .cnt'); if(cn) cn.textContent=box.querySelectorAll('a.chip:not(.foldbtn)').length;
  }
  sec.querySelectorAll('p.relnote').forEach(p=>{ if(/ظهرت لأول مرة هنا/.test(p.textContent)) p.querySelectorAll('a').forEach(a=>{ if(!ok.has(idOf(a))&&vd[idOf(a)]!=='yes'){ a.classList.add('chip-unc-t'); a.title='ظهورها الأول في فصل المانغا؛ لم يُذكر اسمها في حوار هذه الحلقة'; } }); });
  const notes=sec.querySelectorAll('p.relnote'), last=notes[notes.length-1];
  if(last&&(yes||no)){
    last.insertAdjacentHTML('afterend',`<p class="muted relnote cf-note"><b>${yes}</b> من الأسماء ظهر على الشاشة أو ورد في حوار الحلقة أو ارتبط في ملخصها بالويكي${no?`، و<b>${no}</b> بإطار منقّط لم يُذكر في الحوار ولا في ملخص الويكي: مصدرها ملخص الفصول المقتبسة أو أول ظهور في المانغا، فقد لا تظهر في الحلقة المعروضة. لا يعني غياب الاسم غياب الشخصية، فقد تظهر بلا ذكر.`:'.'}</p>`);
  }
  sec.dataset.cf='1';
}
let whoBusy=false;
async function decorateWho(){
  if(whoBusy) return; const h=location.hash; const mEp=h.match(/^#\/e\/Episode(?:%20|\s)(\d+)(?:%20|\s)\(2011\)$/); const mW=h.match(/^#\/watch\/(\d+)/); const mC=!mEp&&h.match(/^#\/e\/([^?]+)/);
  if(!mEp&&!mW&&!mC) return;
  whoBusy=true;
  try{
    const w=W(); await w.load(); const man=w.man(); if(!man||!Object.keys(man.episodes||{}).some(n=>man.episodes[n].vtt)) return;
    const ctx=X(); let kind,key; if(mEp){ kind='ep'; key=+mEp[1]; } else if(mW){ kind='w'; key=+mW[1]; } else { let id; try{ id=decodeURIComponent(mC[1]); }catch(_){ id=mC[1]; } const e=ctx.E[id]; if(!e||e.ty!=='character') return; kind='ch'; key=id; }
    const A=await appearances(); if(location.hash!==h) return;
    if(D.querySelector('.who,#anime')) return;
    if(kind==='ch'){ const html=charHtml(A,key); const host=D.getElementById('summary'); if(html&&host) host.insertAdjacentHTML('afterend',html); }
    else {
      if(kind==='ep'){ try{ await confirmChars(A,key); }catch(e){ console.warn('confirm',e); } }
      const html=whoHtml(A,key); if(!html) return; const host=kind==='ep'?(D.querySelector('main section.chars')||D.querySelector('main .metarow')):D.querySelector('main .w-info'); if(host) host.insertAdjacentHTML(kind==='ep'?'afterend':'beforeend',html); }
  }finally{ whoBusy=false; }
}
D.addEventListener('hxh:render',()=>{ decorateWho().catch(e=>console.warn('who',e)); });
/* فهرس أسماء الحوار بين قوسين: الاسم المُوحَّد ← {eps, first, last} لصفحة «مراجعة الأسماء» */
let NIDX=null;
async function nameIndex(){
  if(NIDX) return NIDX; const idx=await build(); const M=new Map(), rx=/\(([^()\n]{2,28})\)/g;
  for(const r of idx.rows){ for(const m of r.x.matchAll(rx)){ const k=W().norm(m[1]); if(!k) continue; let o=M.get(k); if(!o) M.set(k,o={eps:new Set(),first:r,last:r,rows:[]}); o.eps.add(r.n); o.last=r; o.rows.push(r); } }
  NIDX=M; return M;
}
window.HXH_DIALOGUE={build,nameIndex,matcher,appearances};
/* ───── صفحة الراوي ───── */
async function narrView(){
  const ctx=X(), w=W(); await w.load(); const man=w.man();
  const has=man&&man.episodes&&Object.keys(man.episodes).some(n=>man.episodes[n].vtt);
  if(!has){ ctx.page('<section class="watch dq"><h1>الراوي</h1><div class="w-empty"><h2>لا توجد ترجمة مفهرسة بعد</h2><p>يحتاج هذا إلى ملفات الترجمة في <code dir="ltr">content/ANIME/subs</code>.</p></div></section>'); return; }
  ctx.page(`<section class="watch dq nv">
    <h1>الراوي</h1>
    <p class="lead">صوت لا اسم له يظهر بين وقتٍ وآخر في أنمي 2011: يقرأ عنوان الحلقة القادمة، ويلخّص ما سبق، ويشرح القدرات والاختبارات. الترجمة العربية لا تذكر المتحدث، لكنها تضع كل ما يُقال من خارج المشهد بين علامتي تنصيص.</p>
    <p class="w-note" role="note">هذه العلامة تشمل الراوي وأفكار الشخصيات معاً، ولا تفرّق بينهما. لذلك يُعدّ السطر «راوياً» تلقائياً فقط حين يكون عنوان «الحلقة القادمة»، وكل سطر آخر بين تنصيص يُسمّى «صوتاً خارجياً» حتى يحدّده الفريق. اضغط «للراوي» على ما تعرفه، أو «ليس راوياً» لتصحيح خطأ؛ يُحفظ ذلك في متصفحك ويمكن تبادله بالنسخ أدناه.</p>
    <p class="dq-st muted" id="nv-st" role="status" aria-live="polite">جارٍ الفهرسة…</p>
    <div class="dq-bar"><input id="nv-q" type="search" class="w-tr-q dq-in" placeholder="ابحث في كلام الراوي…" aria-label="ابحث في كلام الراوي" autocomplete="off"><select id="nv-arc" aria-label="تصفية بحسب الأرك"><option value="">كل الأركات</option></select>
      <select id="nv-md" aria-label="ما يُعرض"><option value="n">الراوي (المؤكَّد)</option><option value="v">مرشّحون: صوت خارجي</option></select></div>
    <div id="nv-top" class="dq-ex"></div>
    <section id="nv-who" class="who" aria-live="polite"></section><div id="nv-res"></div>
    <details class="nv-fix"><summary>نسخ التصحيحات أو استيراد تصحيحات الفريق</summary>
      <p class="muted">التصحيحات تُحفظ في هذا المتصفح فقط. انسخها وأرسلها لزميلك، أو الصق تصحيحاته هنا لدمجها.</p>
      <textarea id="nv-js" dir="ltr" rows="4" aria-label="تصحيحات الراوي بصيغة JSON"></textarea>
      <p><button class="btn" type="button" id="nv-cp">نسخ</button> <button class="btn" type="button" id="nv-ap">دمج ما في الصندوق</button> <span class="muted" id="nv-msg" role="status"></span></p></details></section>`);
  const $=id=>D.getElementById(id), st=$('nv-st'), res=$('nv-res'), inp=$('nv-q'), sel=$('nv-arc');
  const idx=await build((d,t)=>{ if(st.isConnected) st.textContent='جارٍ الفهرسة… '+d+' من '+t; }); if(!st.isConnected) return;
  const arcs=[...new Set(idx.eps.map(arcOf).filter(Boolean))]; sel.innerHTML='<option value="">كل الأركات</option>'+arcs.map(x=>`<option>${w.esc(x)}</option>`).join('');
  const draw=()=>{
    const md=$('nv-md').value; const kinds=idx.rows.map(r=>w.kindOf(r.n,r.t,r.x));
    const nN=kinds.filter(k=>k==='n').length, nV=kinds.filter(k=>k==='v').length;
    const arc=sel.value, t=w.norm(inp.value).split(' ').filter(Boolean), rx=w.termRx(t);
    const all=idx.rows.filter((r,i)=>kinds[i]===md);
    const list=all.filter(r=>(!arc||arcOf(r.n)===arc)&&t.every(x=>r.k.includes(x)));
    const per={}; idx.rows.forEach((r,i)=>{ if(kinds[i]==='n') per[r.n]=(per[r.n]||0)+1; });
    st.textContent=nN.toLocaleString('en')+' سطراً للراوي في '+Object.keys(per).length+' حلقة · '+nV.toLocaleString('en')+' مرشّحاً بصوت خارجي'+(list.length!==all.length?' · المعروض '+list.length.toLocaleString('en'):'')+'.';
    $('nv-top').innerHTML=Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([n,c])=>`<a class="chip" href="#/watch/${n}">الحلقة ${n} <small>${c}</small></a>`).join('');
    const by={}; list.forEach(r=>{ (by[r.n]=by[r.n]||[]).push(r); });
    const act=md==='n'?'ليس راوياً':'للراوي';
    res.innerHTML=(Object.keys(by).map(Number).sort((a,b)=>a-b).slice(0,60).map(n=>{ const e=w.epE(n);
      return `<div class="dq-g"><h3><a href="#/watch/${n}">الحلقة ${n}</a> <span class="muted">${w.esc(e?X().title(e).replace(/^الحلقة\s*\d+\s*[—-]\s*/,''):'')} · ${by[n].length} سطر</span></h3>`+
        by[n].map(r=>`<div class="dq-rw"><a class="dq-r dq-nar" href="#/watch/${n}/${Math.max(0,Math.floor(r.t-1))}"><span class="dq-t">${w.fmt(r.t)}</span><span class="w-raw" dir="ltr">${w.hl(r.x,rx)}</span></a><button type="button" class="dq-x" data-n="${n}" data-t="${r.t}" aria-label="${act}: هذا السطر">${act}</button></div>`).join('')+'</div>'; }).join('')
      +(Object.keys(by).length>60?`<p class="muted">عُرضت أول 60 حلقة؛ استعمل البحث أو الأرك لتضييق القائمة.</p>`:''))||'<p class="muted">لا نتائج.</p>';
    if(D.activeElement!==$('nv-js')) $('nv-js').value=JSON.stringify(w.nfix());
    drawWho(all.filter(r=>!arc||arcOf(r.n)===arc),md);
  };
  /* من يُذكر في كلام الراوي (أو الصوت الخارجي): نفس مطابِق الأسماء المستعمل في «يُذكرون في الحلقة» */
  let wt=0;
  const drawWho=async(rows,md)=>{
    const my=++wt; const box=$('nv-who'); if(!box) return; box.innerHTML='<p class="muted">جارٍ حساب من يُذكر…</p>';
    const hitsOf=await matcher(); if(my!==wt||!box.isConnected) return;
    const tot={}, eps={}, first={};
    rows.forEach(r=>{ hitsOf(r).forEach(id=>{ tot[id]=(tot[id]||0)+1; (eps[id]=eps[id]||new Set()).add(r.n); if(!first[id]) first[id]=r; }); });
    const ids=Object.keys(tot).sort((a,b)=>tot[b]-tot[a]).slice(0,12);
    const lab=md==='n'?'كلام الراوي':'الصوت الخارجي (راوٍ أو أفكار شخصيات)';
    if(!ids.length){ box.innerHTML='<p class="muted">لا شخصيات مذكورة في هذه الأسطر.</p>'; return; }
    box.innerHTML=`<h2>من يُذكر في ${lab} <small class="cnt">${ids.length}</small></h2>
      <p class="muted relnote">الأسماء مستخرجة من الحوار بالمطابقة نفسها المستعملة في «يُذكرون في الحلقة»، وتحترم قرارات الأسطر من مراجعة الأسماء. ذكر الشخصية لا يعني أنها تتكلم.</p>
      <ul class="who-g">${ids.map(id=>{ const e=X().E[id], f=first[id]; const ep=[...eps[id]].sort((a,b)=>a-b);
        return `<li class="who-c"><a class="who-e" href="#/e/${X().enc(id)}" data-ni="1"><span class="who-th">${X().thumb(e,'who-img')}</span><span class="who-n">${w.esc(X().title(e))}</span></a>
          <span class="who-m"><a class="who-t" href="${link(f)}" title="أول موضع">▶ ح ${f.n} · ${w.fmt(f.t)}</a><span class="who-k">×${tot[id]} في ${ep.length} حلقة</span></span></li>`; }).join('')}</ul>`;
  };
  res.addEventListener('click',ev=>{ const b=ev.target.closest('.dq-x'); if(!b) return; const n=+b.dataset.n, t=parseFloat(b.dataset.t); const r=idx.rows.find(z=>z.n===n&&z.t===t); if(r) w.kindSet(n,t,r.x,w.nextKind(n,t,r.x)); draw(); });
  $('nv-md').addEventListener('change',draw);
  let tm=0; inp.addEventListener('input',()=>{ clearTimeout(tm); tm=setTimeout(draw,160); }); sel.addEventListener('change',draw); inp.addEventListener('keydown',ev=>ev.stopPropagation());
  $('nv-cp').addEventListener('click',async()=>{ const m=$('nv-msg'); try{ await navigator.clipboard.writeText($('nv-js').value); m.textContent='نُسخ.'; }catch(_){ $('nv-js').select(); m.textContent='حدّد النص وانسخه يدوياً.'; } });
  $('nv-ap').addEventListener('click',()=>{ const m=$('nv-msg'); try{ const o=JSON.parse($('nv-js').value||'{}'); if(!o||typeof o!=='object'||Array.isArray(o)) throw 0; const f=Object.assign({},w.nfix(),o); window.localStorage.setItem('hxh_nar_fix',JSON.stringify(f)); m.textContent='دُمجت '+Object.keys(o).length+' تصحيحاً.'; draw(); }catch(_){ m.textContent='الصيغة غير صالحة.'; } });
  draw();
}
window.EXTRA=window.EXTRA||{}; window.EXTRA.dialogue=view; window.EXTRA.narrator=narrView;
})();
