/* بصمات الشخصيات في كل الحلقات معاً (#/persons/all). جزآن:
   ١) اقتراحات مجمّعة حسب الشخصية من كل الحلقات، تُقبل دفعات بعد استبعاد الخطأ.
   ٢) وجوه عبر الحلقات: مجموعات متشابهة ربطها scripts/person_global.py، يُسمّى كل منها مرة واحدة. */
(function(){
'use strict';
const D=document, LS=localStorage, P=()=>window.HXH_PER, X=()=>window.HXH_CTX, REJ='hxh_per_rej', NB=24;
let G=null, SUG={}, FACES=[], CAL=null, AT=-1, ST={tab:'sug',id:null,face:0,out:new Set(),skip:new Set(),hint:{}}, UNDO=[], LOCK=0, NEWN=0, RUN=0;
const esc=s=>P().esc(s), nm=id=>P().nameOf(id);
const rej=()=>{ try{ return new Set(JSON.parse(LS.getItem(REJ)||'[]')); }catch(_){ return new Set(); } };
const spread=(a,n)=>a.length<=n?a:Array.from({length:n},(_,x)=>a[Math.floor(x*a.length/n)]);
const say=t=>{ const m=D.getElementById('pa-msg'); if(m) m.textContent=t; if(X().toast) X().toast(t); };
const ckey=c=>P().pkey(c.E,c.m0);
/* يحسب مجموعات كل الحلقات غير المسمّاة: اقتراح موثوق أو تذهب إلى الوجوه */
async function compute(onP){
  const p=P(), M=p.M, run=++RUN, eps=Object.values(p.F), cap=M.PW.cap; M.PW.cap=60; const refs=M.capRefs(M.buildRefs(eps.filter(E=>{ for(let i=0;i<E.N;i++) if(p.get(E,i)) return true; return false; }),p.get)); M.PW.cap=cap;
  CAL=M.calibrate(eps,refs,p.wk,{max:400}); const thr=CAL.thr===null?0.7:Math.max(0.6,CAL.thr), R=rej(), sug={}, left={}; let i=0, t=performance.now();
  for(const E of eps.sort((a,b)=>a.n-b.n)){ const g={}, w=p.wk(E.n); for(let x=0;x<E.N;x++) if(!p.get(E,x)) (g[E.k[x]]=g[E.k[x]]||[]).push(x);
    for(const k in g){ const ty=M.typical(E,g[k]).map(z=>z[0]), c={E,k:+k,m:ty,m0:ty[0]}; const s=refs.length?M.score(E,spread(ty,6),refs,w,null):null; if(s) c.top=s.top; if(s&&s.id[0]!=='#'&&s.c>=thr&&!R.has(ckey(c)+'|'+s.id)){ c.c=s.c; (sug[s.id]=sug[s.id]||[]).push(c); } else { const q=(G.g[E.n]||[])[+k]; if(q!==undefined)(left[q]=left[q]||[]).push(c); } }
    i++; if(performance.now()-t>60){ onP(i/eps.length); await new Promise(r=>setTimeout(r)); if(run!==RUN) return false; t=performance.now(); } }
  SUG=sug; Object.values(sug).forEach(a=>a.sort((x,y)=>y.c-x.c));
  const n=a=>a.reduce((s,c)=>s+c.m.length,0); FACES=Object.keys(left).map(q=>({q:+q,c:left[q].sort((a,b)=>b.m.length-a.m.length),n:n(left[q]),co:G.c[q]||0})).filter(f=>f.n>=5&&f.co>=.62).sort((a,b)=>b.n*(b.co-.6)-a.n*(a.co-.6));
  AT=p.ver(); NEWN=0; ST.skip.clear(); ST.face=0; ST.out.clear(); if(!SUG[ST.id]) ST.id=null; return true; }
const cntN=a=>a.reduce((s,c)=>s+c.m.length,0);
const charIds=()=>Object.keys(SUG).filter(id=>SUG[id].length).sort((a,b)=>cntN(SUG[b])-cntN(SUG[a]));
const batch=()=>ST.tab==='sug'?(SUG[ST.id]||[]).slice(0,NB):(FACES[ST.face]?FACES[ST.face].c.slice(0,NB):[]);
function tile(c,x){ const p=P(), out=ST.out.has(x), last=c.m[c.m.length-1]; return `<button type="button" class="pa-t${out?' out':''}" data-x="${x}" aria-pressed="${out}" title="اضغط لاستبعادها">${p.crop(c.E,c.m0,104)}${c.m.length>2?p.crop(c.E,last,104):''}<span class="pa-b">ح${c.E.n}${c.m.length>1?' · '+c.m.length:''}</span></button>`; }
/* الأسماء المرجّحة لمجموعة عابرة للحلقات: من تكرر في طاقم حلقاتها دون أن يكون حاضراً في كل الأنمي */
let DF=null;
function names(f){ const p=P(), eps=[...new Set(f.c.map(c=>c.E.n))], s={}; if(!DF){ DF={}; Object.values(p.F).forEach(E=>Object.keys(p.wk(E.n)).forEach(id=>DF[id]=(DF[id]||0)+1)); }
  const N=Object.keys(p.F).length; eps.forEach(n=>Object.keys(p.wk(n)).forEach(id=>s[id]=(s[id]||0)+Math.log(1+N/(DF[id]||1))/eps.length)); f.c.slice(0,30).forEach(c=>(c.E.cand[c.k]||[]).slice(0,3).forEach((id,r)=>s[id]=(s[id]||0)+(1.5-r*.4)/Math.min(30,f.c.length)));
  f.c.slice(0,30).forEach(c=>(c.top||[]).filter(id=>id[0]!=='#').slice(0,2).forEach((id,r)=>s[id]=(s[id]||0)+(r?.8:3)/Math.min(30,f.c.length)));   /* الأقرب شكلاً مما سمّاه الفريق */
  const o=Object.keys(s).filter(id=>X().E[id]&&X().E[id].ty==='character').sort((a,b)=>s[b]-s[a]), h=ST.hint[f.q]; return (h?[h]:[]).concat(o.filter(id=>id!==h)).slice(0,10); }
function body(){ const p=P(), B=batch(), k=B.length-ST.out.size;
  if(ST.tab==='sug'){ const ids=charIds(); if(!ids.length) return `<div class="pr-g pr-end"><b class="pr-q1">لا اقتراحات معلّقة ✓</b><p>${NEWN?'حدّث الاقتراحات ليستفيد الموقع من أسمائك الأخيرة.':'سمِّ «وجوه عبر الحلقات» ليتعلم الموقع شخصيات أكثر ويقترحها هنا.'}</p><p class="cr-tools">${NEWN?'<button type="button" class="btn primary" data-a="re">حدّث الاقتراحات</button>':''}<button type="button" class="btn" data-a="tofaces">وجوه عبر الحلقات (${FACES.length})</button></p></div>`;
    if(!ST.id||!SUG[ST.id].length) ST.id=ids[0]; const b=batch(), a=SUG[ST.id], kk=b.length-ST.out.size;
    return `<div class="pa-ids" role="group" aria-label="الشخصيات المقترحة">${ids.map(id=>`<button type="button" class="sp-c${id===ST.id?' on':''}" data-a="id" data-id="${esc(id)}" aria-pressed="${id===ST.id}">${p.face(id)}<span>${esc(nm(id))} <small>${cntN(SUG[id])}</small></span></button>`).join('')}</div>
      <div class="pr-g cur pa-box"><div class="pr-h"><b class="pr-q1">هل كل هؤلاء ${esc(nm(ST.id))}؟</b><span class="muted">${b.length} من ${a.length} مجموعة، ${p.shots(cntN(a))} في ${p.cnt(new Set(a.map(c=>c.E.n)).size,'حلقة واحدة','حلقتين','حلقات','حلقة')}</span></div>
      <p class="pa-h">اضغط الصور التي ليست ${esc(nm(ST.id))} لاستبعادها، ثم اقبل الباقي.</p><div class="pa-g">${b.map(tile).join('')}</div>
      <div class="pa-act"><button type="button" class="btn primary" data-a="ok"${kk?'':' disabled'}>${ST.out.size?`اقبل ${kk} واستبعد ${ST.out.size}`:`نعم، اقبل ${b.length===1?'هذه':'الـ'+b.length+' كلها'}`}</button><button type="button" class="btn" data-a="none">لا أحد منهم ${esc(nm(ST.id))}</button></div></div>`; }
  const f=FACES[ST.face]; if(!f) return `<div class="pr-g pr-end"><b class="pr-q1">انتهت الوجوه في هذه الجولة ✓</b><p class="cr-tools"><button type="button" class="btn primary" data-a="re">حدّث الاقتراحات</button></p></div>`;
  const N=names(f), h=ST.hint[f.q];
  return `<div class="pr-g cur pa-box"><div class="pr-h"><b class="pr-q1">من هذا؟</b><span class="muted">${p.shots(f.n)} في ${p.cnt(new Set(f.c.map(c=>c.E.n)).size,'حلقة واحدة','حلقتين','حلقات','حلقة')}${f.c.length>B.length?`، يُعرض ${B.length} من ${f.c.length} مجموعة`:''}</span></div>
    <p class="pa-h">اضغط الصور التي لشخص آخر لاستبعادها، ثم اختر الاسم.</p><div class="pa-g">${B.map(tile).join('')}</div>
    <div class="pr-w"><b class="pr-tg${ST.out.size?' on':''}">الاسم سيُطبَّق على ${ST.out.size?`${k} مجموعة، ويُستبعد ${ST.out.size}`:'كل المعروض'}</b></div>
    <div class="pr-c">${N.map((id,x)=>`<button type="button" class="pr-n${id===h?' best':''}" data-a="name" data-id="${esc(id)}">${p.face(id)}<span>${esc(nm(id))}</span>${x<9?`<kbd>${x+1}</kbd>`:''}</button>`).join('')}</div>
    <div class="pr-c pr-c2"><span class="nr-find pr-find"><input type="search" class="pr-q" placeholder="ابحث عن شخصية أخرى…" aria-label="ابحث عن شخصية أخرى" autocomplete="off"><span class="nr-res pr-res"></span></span><button type="button" class="btn" data-a="name" data-id="#unk">شخص لا أعرف اسمه</button><button type="button" class="btn" data-a="name" data-id="#no">ليس شخصاً</button><button type="button" class="btn" data-a="skip">مختلطة، تخطَّها</button></div></div>`; }
function stats(){ const p=P(); let n=0,d=0; Object.values(p.F).forEach(E=>{ n+=E.N; for(let i=0;i<E.N;i++) if(p.get(E,i)) d++; }); return `<b>${d}</b> من ${n} لقطة مسمّاة (${(100*d/n).toFixed(d/n<.1?1:0)}٪)<span class="sp-bar"><i style="width:${100*d/n}%"></i></span>`; }
function draw(keep){ const y=scrollY, p=P(), nS=charIds().reduce((a,id)=>a+cntN(SUG[id]),0), R=D.querySelector('.pa');
  const inner=`<div class="cr-bar"><select id="pa-ep" aria-label="الحلقة">${p.epOpts('all')}</select>
      <button type="button" class="btn${ST.tab==='sug'?' primary':''}" data-a="tosug" aria-pressed="${ST.tab==='sug'}">اقتراحات (${nS} لقطة)</button><button type="button" class="btn${ST.tab==='face'?' primary':''}" data-a="tofaces" aria-pressed="${ST.tab==='face'}">وجوه عبر الحلقات (${FACES.length})</button>
      <button type="button" class="btn" data-a="re">حدّث الاقتراحات</button>${UNDO.length?'<button type="button" class="btn" data-a="undo">تراجع</button>':''}</div>
    <p class="sp-pg" role="status">${stats()}</p>${NEWN>=5?`<p class="sp-vm">أضفت ${NEWN} تسميات جديدة. حدّث الاقتراحات ليقترح الموقع هذه الشخصيات في بقية الحلقات.</p>`:CAL&&CAL.thr!==null&&ST.tab==='sug'?`<p class="sp-vm">أصابت الاقتراحات ${Math.round(CAL.prec*100)}٪ حين جُرّبت على حلقات سمّيتها وأُخفيت أسماؤها، فتوقّع أخطاء قليلة.</p>`:''}
    <div id="pa-body">${body()}</div>
    <h2>ملف البصمات</h2><p class="cr-tools"><button class="btn" type="button" data-a="exp">تصدير البصمات (${Object.keys(p.merged()).length})</button><span class="muted">ضعه باسم <code dir="ltr">persons.json</code> في <code dir="ltr">content/ANIME</code>.</span><span class="muted" id="pa-msg" role="status"></span></p>`;
  if(R&&keep) R.querySelector('#pa-in').innerHTML=inner; else { X().page(`<section class="watch per pa"><h1>بصمات الشخصيات</h1><p class="muted">كل الحلقات في مكان واحد: اقبل ما عرفه الموقع دفعة دفعة، وسمِّ الوجوه الجديدة مرة واحدة لكل حلقاتها.</p><div id="pa-in">${inner}</div></section>`); wire(); }
  if(keep) scrollTo(0,y); }
function top(){ const b=D.querySelector('.pa-box'); if(b){ const y=b.getBoundingClientRect().top+scrollY-80; if(scrollY>y||y-scrollY>innerHeight*.5) scrollTo({top:y}); } }
function put(cs,id){ const p=P(), l=[]; cs.forEach(c=>c.m.forEach(i=>{ l.push([c.E,i,p.get(c.E,i)]); p.set(c.E,i,id); })); return l; }
function snap(l,rj){ UNDO.push({l,rj,sug:Object.fromEntries(Object.entries(SUG).map(([k,v])=>[k,v.slice()])),faces:FACES.map(f=>({...f,c:f.c.slice()})),face:ST.face,id:ST.id,tab:ST.tab,hint:{...ST.hint},newn:NEWN}); if(UNDO.length>15) UNDO.shift(); }
function reject(cs,id){ const r=rej(), a=[]; cs.forEach(c=>{ const k=ckey(c)+'|'+id; if(!r.has(k)){ r.add(k); a.push(k); } }); try{ LS.setItem(REJ,JSON.stringify([...r])); }catch(_){} return a; }
function accept(none){ const id=ST.id, B=batch(), ok=none?[]:B.filter((_,x)=>!ST.out.has(x)), no=none?B:B.filter((_,x)=>ST.out.has(x)); const u={}; snap([],[]); const s=UNDO[UNDO.length-1]; s.l=put(ok,id); s.rj=reject(no,id); SUG[id]=SUG[id].slice(B.length);
  if(!P().save()) return; ST.out.clear(); say(none?`استُبعد ${no.length} من ${nm(id)}.`:`${nm(id)}: ${P().shots(cntN(ok))} ✓`); draw(true); top(); }
function name(id){ const f=FACES[ST.face], B=batch(), ok=B.filter((_,x)=>!ST.out.has(x)); if(!ok.length){ say('كل الصور مستبعدة. أبقِ صورة واحدة على الأقل.'); return; } const no=B.filter((_,x)=>ST.out.has(x)); snap([],[]); UNDO[UNDO.length-1].l=put(ok,id); NEWN++;
  f.c=f.c.slice(B.length); f.n=cntN(f.c); if(id[0]!=='#') ST.hint[f.q]=id; no.forEach((c,i)=>FACES.push({q:'x'+f.q+'_'+i+'_'+NEWN,c:[c],n:c.m.length,co:.7})); if(!f.c.length) ST.face++; if(!P().save()) return; ST.out.clear(); say(`${nm(id)}: ${P().shots(cntN(ok))} ✓`); draw(true); top(); }
function undo(){ const u=UNDO.pop(); if(!u) return; u.l.forEach(([E,i,o])=>P().set(E,i,o)); if(u.rj&&u.rj.length){ const r=rej(); u.rj.forEach(k=>r.delete(k)); LS.setItem(REJ,JSON.stringify([...r])); } P().save(); SUG=u.sug; FACES=u.faces; ST.face=u.face; ST.id=u.id; ST.tab=u.tab; ST.hint=u.hint; NEWN=u.newn; ST.out.clear(); say('تم التراجع.'); draw(true); top(); }
async function recompute(){ const b=D.getElementById('pa-body'); if(b) b.innerHTML='<p class="pa-pr" role="status">يُحسب التشابه في كل الحلقات… <b id="pa-pc">0٪</b></p>'; const ok=await compute(f=>{ const e=D.getElementById('pa-pc'); if(e) e.textContent=Math.round(100*f)+'٪'; }); if(ok&&D.querySelector('.pa')){ UNDO=[]; if(!charIds().length) ST.tab='face'; draw(true); } }
function wire(){ const R=D.querySelector('.pa'); R.addEventListener('change',e=>{ if(e.target.id==='pa-ep'&&e.target.value!=='all') location.hash='#/persons/'+e.target.value; });
  R.addEventListener('click',ev=>{ const t=ev.target.closest('.pa-t'); if(t){ const x=+t.dataset.x; ST.out.has(x)?ST.out.delete(x):ST.out.add(x); D.getElementById('pa-body').innerHTML=body(); const n=R.querySelector('.pa-t[data-x="'+x+'"]'); if(n) n.focus({preventScroll:true}); return; }
    const b=ev.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a; if(['ok','none','name','skip'].includes(a)){ if(ev.detail>1||performance.now()<LOCK) return; LOCK=performance.now()+700; }
    if(a==='id'){ ST.id=b.dataset.id; ST.out.clear(); draw(true); } else if(a==='ok') accept(false); else if(a==='none') accept(true); else if(a==='name') name(b.dataset.id); else if(a==='skip'){ ST.face++; ST.out.clear(); draw(true); top(); }
    else if(a==='undo') undo(); else if(a==='re') recompute(); else if(a==='exp') P().doExport(); else if(a==='tofaces'){ ST.tab='face'; ST.out.clear(); draw(true); } else if(a==='tosug'){ ST.tab='sug'; ST.out.clear(); if(NEWN) recompute(); else draw(true); } });
  R.addEventListener('input',ev=>{ if(!ev.target.classList.contains('pr-q')) return; const q=X().norm(ev.target.value), box=ev.target.parentNode.querySelector('.pr-res'); if(!q||q.length<2){ box.innerHTML=''; return; } const rs=X().searchHits(q,30).filter(e=>e.ty==='character').slice(0,6);
    box.innerHTML=rs.length?rs.map(e=>`<button type="button" class="nr-ent" data-a="name" data-id="${esc(e.id)}"><span class="who-th">${X().thumb(e,'who-img')}</span><span class="nr-en"><b>${esc(X().title(e))}</b><small class="muted">${esc(e.id)}</small></span></button>`).join(''):'<span class="muted">لا نتائج.</span>'; }); }
function onKey(ev){ if(!D.querySelector('.pa')){ D.removeEventListener('keydown',onKey); return; } if(ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)||ST.tab!=='face'||!FACES[ST.face]) return;
  if(/^[1-9]$/.test(ev.key)){ const id=names(FACES[ST.face])[+ev.key-1]; if(id&&performance.now()>=LOCK){ LOCK=performance.now()+700; ev.preventDefault(); name(id); } } }
async function view(){ const p=P(), all=p.IDX().eps; X().page('<section class="watch per pa"><h1>بصمات الشخصيات</h1><p class="pa-pr" role="status">تُحمَّل بصمات كل الحلقات… <b id="pa-pc">0٪</b></p></section>'); let d=0; const q=all.slice();
  await Promise.all(Array.from({length:6},async()=>{ while(q.length){ const e=q.shift(); try{ await p.loadEp(e.n); }catch(_){} d++; const c=D.getElementById('pa-pc'); if(c) c.textContent=Math.round(100*d/all.length)+'٪'; } }));
  if(!G){ try{ const r=await fetch(p.url('pidx/global.json'),{cache:'no-cache'}); G=r.ok?await r.json():{g:{},c:[]}; }catch(_){ G={g:{},c:[]}; } }
  if(!D.querySelector('.pa')) return; if(AT!==p.ver()||AT<0){ if(!await compute(f=>{ const e=D.querySelector('.pa-pr'); if(e) e.innerHTML='يُحسب التشابه في كل الحلقات… <b>'+Math.round(100*f)+'٪</b>'; })) return; if(!charIds().length) ST.tab='face'; }
  if(!D.querySelector('.pa')) return; D.addEventListener('keydown',onKey); draw(); }
window.HXH_PER_ALL={view,_:()=>({SUG,FACES,CAL})};
})();
