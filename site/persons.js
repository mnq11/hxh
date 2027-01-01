/* بصمات الشخصيات بصرياً — الأشخاص المكتشفون في لقطات الحلقات (scripts/person_scan.py ثم person_index.py) مجمّعين بالتشابه.
   يسمّي المستخدم المجموعة مرة، فتصير لقطاتها مراجع للشخصية، ويُعاد حساب الاقتراحات في كل الحلقات المحمّلة.
   القرارات محلية (hxh_per) وتُصدَّر ملف persons.json يوضع في content/ANIME.
   تحتها طبقة آلية (persons_ai.json) تملأ ما لم يسمّه الفريق، وتسمية الفريق تغلبها دائماً. */
(function(){
'use strict';
/* ───── النموذج: دوال خالصة تُختبر في Node ───── */
const SP={'#unk':'غير معروف','#no':'ليس شخصاً'};
const PW={t:0.07,w:0.35,lo:0.25,hi:0.55,keep:0.75,typ:0.5,nov:0.45,cap:80};      // حرارة softmax، وزن شخصيات الحلقة، ومدى التشابه المطلق (دونه «لم أره من قبل»)
function decode(j){ const raw=typeof atob==='function'?atob(j.e):Buffer.from(j.e,'base64').toString('binary'), d=j.d, n=j.t.length, V=new Float32Array(n*d);
  for(let i=0;i<n;i++){ let q=0; for(let k=0;k<d;k++){ let c=raw.charCodeAt(i*d+k); if(c>127) c-=256; V[i*d+k]=c; q+=c*c; } q=Math.sqrt(q)||1; for(let k=0;k<d;k++) V[i*d+k]/=q; }
  return {n:j.n,N:n,d,V,t:j.t,f:j.f,b:j.b,k:j.k,cand:j.cand||[]}; }
/* refs: [{id,E,i,g}] (g = مفتاح المجموعة). يعيد لأفراد members ترتيب الشخصيات بمتوسط أعلى تشابهَين */
function score(E,members,refs,wk,skipG,skipE){
  const d=E.d, by={}; refs.forEach(r=>{ if(r.g!==skipG&&r.E!==skipE) (by[r.id]=by[r.id]||[]).push(r); });
  const ids=Object.keys(by); if(!ids.length) return null;
  const ms=members.length>12?members.filter((_,x)=>x%Math.ceil(members.length/12)===0):members;
  const s=ids.map(id=>{ let tot=0; const R=by[id]; ms.forEach(m=>{ let a=-1,b=-1; const o=m*d; for(let r=0;r<R.length;r++){ const V=R[r].E.V, p=R[r].i*d; let x=0; for(let k=0;k<d;k++) x+=E.V[o+k]*V[p+k]; if(x>a){ b=a; a=x; } else if(x>b) b=x; } tot+=b>-1?(a+b)/2:a; }); return tot/ms.length; });
  const z=ids.map((id,i)=>s[i]/PW.t+(id[0]==='#'?0:PW.w*Math.log(1+((wk&&wk[id])||0)))); const mx=Math.max(...z); let T=0; z.forEach(v=>T+=Math.exp(v-mx));
  const o=ids.map((_,i)=>i).sort((a,b)=>z[b]-z[a]), p=Math.exp(z[o[0]]-mx)/T, near=Math.max(0,Math.min(1,(s[o[0]]-PW.lo)/(PW.hi-PW.lo)));
  return {id:ids[o[0]],p,s:s[o[0]],c:p*near,novel:Math.max(-1,...s.filter((_,i)=>ids[i][0]!=='#'))<PW.nov,top:o.slice(0,3).map(i=>ids[i])};
}
/* ترتيب أفراد مجموعة من الأقرب إلى الأبعد عن متوسطها: الأبعد غالباً دخيل */
function typical(E,a){ if(a.length<2) return a.map(i=>[i,1]); const d=E.d, m=new Float32Array(d); a.forEach(i=>{ for(let k=0;k<d;k++) m[k]+=E.V[i*d+k]; }); let q=0; for(let k=0;k<d;k++) q+=m[k]*m[k]; q=Math.sqrt(q)||1;
  return a.map(i=>{ let x=0; for(let k=0;k<d;k++) x+=E.V[i*d+k]*m[k]; return [i,x/q]; }).sort((x,y)=>y[1]-x[1]); }
/* مراجع كل مجموعة: 8 موزّعة على أقرب 75٪ من أفرادها لمتوسطها، فلا يلوّث الدخيل التعلّم ولا تطغى مجموعة طويلة */
function buildRefs(eps,get){ const out=[]; eps.forEach(E=>{ const by={}; for(let i=0;i<E.N;i++){ const id=get(E,i); if(id) (by[E.k[i]+'|'+id]=by[E.k[i]+'|'+id]||[]).push(i); }
    Object.keys(by).forEach(key=>{ const id=key.slice(key.indexOf('|')+1), a=typical(E,by[key]).filter((z,x,L)=>x<Math.max(2,Math.ceil(L.length*PW.keep))&&(x<1||z[1]>=PW.typ)).map(z=>z[0]), st=Math.max(1,a.length/8); for(let x=0;x<a.length;x+=st) out.push({id,E,i:a[Math.floor(x)],g:E.n+'|'+E.k[a[Math.floor(x)]]}); }); }); return out; }
/* لا تزيد مراجع الشخصية الواحدة على cap (موزّعة على حلقاتها)، فيبقى الحساب سريعاً مهما كثرت الحلقات */
function capRefs(refs){ const by={}; refs.forEach(r=>(by[r.id]=by[r.id]||[]).push(r)); const out=[]; Object.keys(by).forEach(id=>{ const a=by[id], c=id==='#unk'?PW.cap*3:PW.cap; if(a.length<=c) out.push(...a); else for(let x=0;x<c;x++) out.push(a[Math.floor(x*a.length/c)]); }); return out; }
const clusters=refs=>{ const o={}; refs.forEach(r=>{ const k=r.g+'|'+r.id; (o[k]=o[k]||{E:r.E,id:r.id,g:r.g,m:[]}).m.push(r.i); }); return Object.values(o); };
/* معايرة صادقة على الاقتراحات المسمّاة فقط (توقّع «غير معروف» سهل ويرفع الدقة شكلاً). مع حلقتين مسمّاتين فأكثر تُخفى الحلقة كلها وتُتوقع من غيرها،
   وهو ما يحدث فعلاً في حلقة جديدة؛ ومع حلقة واحدة تُخفى المجموعة وحدها. العتبة = أكبر بادئة مرتبة بالثقة دقتها ≥90٪ */
function calibrate(eps,refs,wkOf,opt){ const o=opt||{}, by=o.byEp!==undefined?o.byEp:new Set(refs.map(r=>r.E.n)).size>1; let C=clusters(refs); if(o.ep) C=C.filter(x=>x.E===o.ep); if(o.max&&C.length>o.max){ const n=C.length; C=Array.from({length:o.max},(_,x)=>C[Math.floor(x*n/o.max)]); }
  const L=[]; C.forEach(x=>{ const p=score(x.E,x.m,refs,wkOf(x.E.n),x.g,by?x.E:undefined); if(p&&p.id[0]!=='#') L.push({c:p.c,hit:p.id===x.id,id:x.id,pr:p.id,g:x.g}); });
  L.sort((a,b)=>b.c-a.c); let h=0,thr=null,prec=0,cnt=0; L.forEach((x,i)=>{ if(x.hit) h++; if(i>=7&&h/(i+1)>=0.9){ thr=x.c; prec=h/(i+1); cnt=i+1; } });
  return {n:L.length,acc:L.length?h/L.length:0,thr,prec,cnt,L,byEp:by}; }
const M={decode,typical,capRefs,score,buildRefs,calibrate,PW};
if(typeof module!=='undefined'&&module.exports){ module.exports=M; return; }

/* ───── الحالة ───── */
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH, LS=window.localStorage, KEY='hxh_per';
const esc=s=>X().esc(String(s)); const F={}; let IDX=null, BASE={}, AI={}, FIX=[], L0=null, ST={ep:0,tab:'top',n:24,sel:new Set(),open:null,cur:null,just:{}}, CAL=null, RL=[], REFS=[], PRED={}, LAST=null;
let VER=0; const pkey=(E,i)=>(E.pk||(E.pk=[]))[i]||(E.pk[i]=pkey0(E,i));
const pkey0=(E,i)=>E.n+'|'+E.t[i].toFixed(2)+'|'+Math.round((E.b[i][0]+E.b[i][2])*50)+','+Math.round((E.b[i][1]+E.b[i][3])*50);
function local(){ if(!L0){ try{ L0=JSON.parse(LS.getItem(KEY)||'{}')||{}; }catch(_){ L0={}; } } return L0; }
function save(){ try{ LS.setItem(KEY,JSON.stringify(L0||{})); return true; }catch(_){ msg('تعذّر الحفظ في المتصفح: صدّر الملف الآن حتى لا تضيع التحديدات.'); return false; } }
/* قيمة الفريق: اسم، أو '!اسم' = أزال الفريق هذا الاسم (فلا يعود، ويبقى الباب مفتوحاً لاسم آلي آخر)، أو 0 و'' من الصيغة الأقدم */
const own=k=>{ const l=local()[k]; return l!==undefined?l:BASE[k]; }, isName=v=>!!v&&v[0]!=='!', auto=k=>{ const v=own(k), a=AI[k]; return !isName(v)&&a&&v!=='!'+a?a:''; };
const get=(E,i)=>{ const k=pkey(E,i), v=own(k); return isName(v)?v:auto(k); };
const isAI=(E,i)=>!!auto(pkey(E,i));
/* القيمة المحلية الخام: التراجع يعيدها كما كانت، فلا تصير التسمية الآلية تسمية فريق */
const raw=(E,i)=>local()[pkey(E,i)]; function setRaw(E,i,v){ VER++; const k=pkey(E,i), l=local(); if(v===undefined) delete l[k]; else l[k]=v; }
function set(E,i,id){ VER++; const k=pkey(E,i), l=local(); if(id) l[k]=id; else { const c=get(E,i); if(c&&(BASE[k]!==undefined||AI[k])) l[k]='!'+c; else if(c||l[k]===undefined) delete l[k]; } }
function merged(){ const m=Object.assign({},BASE), l=local(); Object.keys(l).forEach(k=>{ if(l[k]) m[k]=l[k]; else if(isName(m[k])) delete m[k]; }); return m; }   // تسميات الفريق وحدها، ومعها ما أزاله من أسماء آلية
const nMine=()=>Object.values(merged()).filter(isName).length;
const nameOf=id=>SP[id]||(X().E[id]?X().title(X().E[id]):id);
const wk=n=>{ const c=X(), o=Object.assign({},(c.epWiki&&c.epWiki(n))||{}), v=(c.epVerdict&&c.epVerdict(n))||{}; Object.keys(v).forEach(id=>{ if(v[id]==='yes') o[id]=Math.max(3,o[id]||0); if(v[id]==='no') delete o[id]; }); return o; };
const face=id=>{ const e=X().E[id], t=e?X().thumb(e,'who-img'):''; return t?`<span class="who-th">${t}</span>`:''; };
function msg(t){ const m=D.getElementById('pr-msg'); if(m) m.textContent=t; if(t&&X().toast) X().toast(t); }
async function loadEp(n){ if(F[n]) return F[n]; const r=await fetch(W().url('pidx/E'+String(n).padStart(3,'0')+'.json'),{cache:'no-cache'}); if(!r.ok) throw new Error('E'+n); return F[n]=decode(await r.json()); }
async function loadLabelled(){ const eps=new Set(Object.keys(merged()).map(k=>+k.split('|')[0])), have=new Set(IDX.eps.map(e=>e.n)); await Promise.all([...eps].filter(n=>have.has(n)).map(n=>loadEp(n).catch(()=>{}))); }
const eps=()=>Object.values(F);
function groups(E){ const g=[]; for(let i=0;i<E.N;i++) (g[E.k[i]]=g[E.k[i]]||{k:E.k[i],all:[],todo:[]}).all.push(i); g.forEach(o=>{ o.todo=o.all.filter(i=>!get(E,i)); }); return g; }
function compute(){ REFS=capRefs(buildRefs(eps(),get)); CAL=calibrate(eps(),REFS,wk,{max:400}); RL=calibrate(eps(),REFS,wk,{byEp:false,ep:F[ST.ep]}).L; PRED={}; const E=F[ST.ep], w=wk(ST.ep); groups(E).forEach(g=>{ if(g.todo.length) PRED[g.k]=score(E,g.todo,REFS,w,null); }); }
const sure=p=>p&&CAL.thr!==null&&p.c>=CAL.thr&&p.id[0]!=='#';
/* قبل أن تكفي التسميات للقياس: ترجيح أولي بثقة ≥0.6 (في محاكاة «سمِّ مجموعات الحلقة 5 وتوقّع 6» أصاب 9 من 12، والأخطاء في مجموعات مختلطة)، ولا يُقبل جماعياً */
const maybe=p=>p&&CAL.thr===null&&p.c>=0.6&&p.id[0]!=='#';
const hint=p=>sure(p)||maybe(p);
/* تسميات تستحق المراجعة: أُخفيت المجموعة فتوقّع النموذج شخصية أخرى. الأكبر أثراً أولاً. المؤكَّد يُحفظ في hxh_per_ok */
const okRev=()=>{ try{ return new Set(JSON.parse(LS.getItem(KEY+'_ok')||'[]')); }catch(_){ return new Set(); } };
const members=(E,k,id)=>{ const a=[]; for(let i=0;i<E.N;i++) if(E.k[i]===k&&get(E,i)===id) a.push(i); return a; };
function review(E){ const ok=okRev(); return RL.filter(x=>!x.hit&&x.g.split('|')[0]===String(E.n)&&x.c>=(x.id[0]==='#'?0.5:0.3)).map(x=>{ const k=+x.g.split('|')[1], m=members(E,k,x.id); return {k,id:x.id,pr:x.pr,c:x.c,m,all:m,todo:[]}; }).filter(o=>o.m.length&&!ok.has(E.n+'|'+pkey(E,o.m[0])+'|'+o.id)).sort((a,b)=>b.c*b.m.length-a.c*a.m.length); }

/* ───── العرض ───── */
function crop(E,i,h){ const b=E.b[i], bw=Math.max(.02,b[2]-b[0]), bh=Math.max(.02,b[3]-b[1]); let H=h||112, w=H*bw*16/(bh*9); if(w>170){ H=H*170/w; w=170; }
  const W0=w/bw, src=W().url('kf/E'+String(E.n).padStart(3,'0')+'/'+String(E.f[i]).padStart(5,'0')+'.jpg');
  return `<span class="pr-im" style="width:${w.toFixed(0)}px;height:${H.toFixed(0)}px"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" style="width:${W0.toFixed(0)}px;height:${(W0*9/16).toFixed(0)}px;left:${(-b[0]*W0).toFixed(0)}px;top:${(-b[1]*W0*9/16).toFixed(0)}px"></span>`; }
const cnt=(n,one,two,few,many)=>n===1?one:n===2?two:(n%100>=3&&n%100<=10)?n+' '+few:n+' '+many;
const shots=n=>cnt(n,'لقطة واحدة','لقطتان','لقطات','لقطة');
const spread=(a,n)=>a.length<=n?a:Array.from({length:n},(_,x)=>a[Math.floor(x*a.length/n)]);
const nBtn=(id,x,cls,label)=>`<button type="button" class="pr-n${cls||''}" data-a="name" data-id="${esc(id)}">${face(id)}<span>${label||esc(nameOf(id))}</span>${x<9?`<kbd>${x+1}</kbd>`:''}</button>`;
/* البطاقة الحالية وحدها تعرض الأسماء، والباقي ينتظر دوره؛ وما سُمّي للتو يُطوى إلى سطر فيه «تراجع» */
function card(E,g){
  const J=ST.just[g.k];
  if(J&&(!g.todo.length||ST.tab==='rev')&&ST.cur!==g.k) return `<li class="pr-g just" data-k="${g.k}"><span class="pr-ok" aria-hidden="true">✓</span>${face(J.id)}<b>${esc(nameOf(J.id))}</b><span class="muted">${shots(J.list.length)}</span><button type="button" class="btn" data-a="undo">تراجع</button></li>`;
  const rv=ST.tab==='rev'?REV[g.k]:null; const p=rv?null:PRED[g.k], act=ST.cur===g.k, open=ST.open===g.k, src=rv?rv.m:ST.tab==='done'?g.all.filter(i=>get(E,i)):(g.todo.length?g.todo:g.all), ok=hint(p);
  const ty=src.length>=6?typical(E,src).map(z=>z[0]):[], odd=new Set(ty.slice(-2)), show=open?src.filter(i=>!odd.has(i)).concat([...odd]):(odd.size?spread(ty.slice(0,-2),6).concat([...odd]):spread(src,8));
  const sel=[...ST.sel].filter(i=>E.k[i]===g.k), named={}, auto={}; g.all.forEach(i=>{ const id=get(E,i); if(id){ named[id]=(named[id]||0)+1; if(isAI(E,i)) auto[id]=1; } });
  const done=Object.keys(named).map(id=>`<button type="button" class="sp-w" data-a="unset" data-id="${esc(id)}" title="امسح هذا الاسم من المجموعة">${esc(nameOf(id))} (${named[id]})${auto[id]?' <small>آلي</small>':''} ✕</button>`).join('');
  const ims=`<div class="pr-ims${sel.length?' has-sel':''}">${show.map(i=>{ const id=get(E,i), on=ST.sel.has(i); return `<button type="button" class="pr-i${on?' on':''}${odd.has(i)?' odd':''}" data-a="pick" data-i="${i}" aria-pressed="${on}" title="${odd.has(i)?'الأبعد شبهاً في المجموعة: تأكد أنها للشخص نفسه. ':''}اضغط لتحديدها وحدها" aria-label="لقطة عند ${W().fmt(E.t[i])}${id?' — '+esc(nameOf(id)):''}">${crop(E,i,act?132:84)}${odd.has(i)&&!on&&act?'<span class="pr-od">تأكد منها</span>':''}</button>`; }).join('')}${src.length>show.length?`<button type="button" class="btn" data-a="open">كل اللقطات (${src.length})</button>`:''}</div>`;
  const count=g.todo.length&&g.todo.length!==g.all.length?`${shots(g.todo.length)} بلا اسم من ${g.all.length}`:shots(g.all.length);
  if(!act&&rv) return `<li class="pr-g" data-k="${g.k}"><div class="pr-h"><b>${shots(rv.m.length)}</b><span class="pr-new">سمّيته ${esc(nameOf(rv.id))}، ويشبه ${esc(nameOf(rv.pr))}</span><button type="button" class="btn pr-go" data-a="cur">راجعها</button></div>${ims}</li>`;
  if(!act) return `<li class="pr-g" data-k="${g.k}"><div class="pr-h"><b>${count}</b>${done}${p&&p.novel&&!ok&&g.todo.length?'<span class="pr-new">وجه جديد</span>':''}${ok&&g.todo.length?`<span class="pr-new">${sure(p)?'أظنه':'ربما'} ${esc(nameOf(p.id))}</span>`:''}<button type="button" class="btn pr-go" data-a="cur">${g.todo.length?'سمِّ هذه المجموعة':'غيّر الاسم'}</button></div>${ims}</li>`;
  const N=namesFor(E,g), T=sel.length||(rv?rv.m.length:0)||g.todo.length||g.all.length;
  const what=sel.length?`<b class="pr-tg on">الاسم سيُطبَّق على ${cnt(sel.length,'اللقطة المحددة فقط','اللقطتين المحددتين فقط','لقطات محددة فقط','لقطة محددة فقط')}</b><button type="button" class="btn" data-a="nosel">ألغِ التحديد</button>`:`<b class="pr-tg">الاسم سيُطبَّق على ${T===1?'هذه اللقطة':T===2?'اللقطتين':'اللقطات الـ'+T+' كلها'}</b>${T>1?'<span class="muted">فيها شخص آخر؟ اضغط لقطاته أولاً.</span>':''}`;
  return `<li class="pr-g cur" data-k="${g.k}" tabindex="-1"><div class="pr-h">${rv?`<b class="pr-q1">سمّيته ${esc(nameOf(rv.id))}. هل هو ${esc(nameOf(rv.pr))}؟</b><span class="muted">${shots(rv.m.length)}</span><button type="button" class="btn pr-go" data-a="keep">لا، هو ${esc(nameOf(rv.id))}</button>`:`<b class="pr-q1">من هذا؟</b><span class="muted">${count}</span>${done}`}${p&&p.novel&&!ok&&g.todo.length?'<span class="pr-new">لا يشبه أي شخصية سمّيتها</span>':''}</div>${ims}
    <div class="pr-w">${what}</div>
    <div class="pr-c">${N.map((id,x)=>x===0&&rv?nBtn(id,x,' best',`نعم، ${esc(nameOf(id))}`):x===0&&ok?nBtn(id,x,' best',`${sure(p)?'أظنه':'ربما'} ${esc(nameOf(id))}`):nBtn(id,x)).join('')}</div>
    <div class="pr-c pr-c2"><span class="nr-find pr-find"><input type="search" class="pr-q" placeholder="ابحث عن شخصية أخرى…" aria-label="ابحث عن شخصية أخرى لهذه المجموعة" autocomplete="off"><span class="nr-res pr-res"></span></span><button type="button" class="btn" data-a="name" data-id="#unk">شخص لا أعرف اسمه</button><button type="button" class="btn" data-a="name" data-id="#no">ليس شخصاً</button><button type="button" class="btn" data-a="skip">تخطَّ</button><a class="pr-t" href="#/watch/${E.n}/${Math.max(0,Math.floor(E.t[src[0]]-1))}">شاهده في الحلقة (${W().fmt(E.t[src[0]])})</a></div></li>`;
}
/* الأسماء المعروضة بترتيب ثابت للبطاقة: الترجيح، ثم ما يشبهه، ثم آخر اسم، ثم شخصيات الحلقة */
function namesFor(E,g){ const p=PRED[g.k], w=wk(E.n), o=[]; const add=id=>{ if(id&&id[0]!=='#'&&X().E[id]&&!o.includes(id)) o.push(id); };
  if(ST.tab==='rev'&&REV[g.k]) add(REV[g.k].pr); if(p) p.top.forEach(add); const c={}; for(let i=0;i<E.N;i++){ const id=get(E,i); if(id) c[id]=(c[id]||0)+1; } Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,5).forEach(add); if(LAST) add(LAST); (E.cand[g.k]||[]).forEach(add); Object.keys(w).sort((a,b)=>w[b]-w[a]).forEach(add); return o.slice(0,8); }
function list(E){ const g=groups(E); const val=o=>{ const p=PRED[o.k]; return o.todo.length*(1.05-(p?p.c:0)); };
  if(ST.tab==='rev') return Object.values(REV).sort((a,b)=>b.c*b.m.length-a.c*a.m.length).map(o=>g[o.k]);
  if(ST.tab==='sure') return g.filter(o=>o.todo.length&&hint(PRED[o.k])).sort((a,b)=>PRED[b.k].c-PRED[a.k].c);
  if(ST.tab==='new') return g.filter(o=>o.todo.length&&PRED[o.k]&&PRED[o.k].novel&&!hint(PRED[o.k])).sort((a,b)=>b.todo.length-a.todo.length);
  if(ST.tab==='done') return g.filter(o=>o.todo.length<o.all.length).sort((a,b)=>b.all.length-a.all.length);
  return g.filter(o=>o.todo.length).sort((a,b)=>val(b)-val(a)); }
function libHtml(){ const by={}; eps().forEach(E=>{ for(let i=0;i<E.N;i++){ const id=get(E,i); if(id&&id[0]!=='#') (by[id]=by[id]||[]).push([E,i]); } });
  const ids=Object.keys(by).sort((a,b)=>by[b].length-by[a].length); if(!ids.length) return '<p class="muted">لا بصمات بعد. سمِّ أول مجموعة وستظهر شخصيتها هنا.</p>';
  return `<ul class="pr-list">${ids.map(id=>{ const a=by[id], looks=[]; a.forEach(([E,i])=>{ const d=E.d; let best=null,bs=0.5; looks.forEach(l=>{ let s=0; const q=l.i*d; for(let k=0;k<d;k++) s+=E.V[i*d+k]*l.E.V[q+k]; if(s>bs){ bs=s; best=l; } }); if(best) best.n++; else looks.push({E,i,n:1}); }); looks.sort((x,y)=>y.n-x.n);
    return `<li class="pr-g"><div class="pr-h"><b><a href="${X().href(id)}">${esc(nameOf(id))}</a></b><span class="muted">${shots(a.length)}، ${cnt(looks.length,'شكل واحد','شكلان','أشكال','شكلاً')}، الحلقات: ${[...new Set(a.map(z=>z[0].n))].sort((x,y)=>x-y).join('، ')}</span></div><div class="pr-ims">${looks.slice(0,10).map(l=>`<span class="pr-i">${crop(l.E,l.i,92)}</span>`).join('')}</div></li>`; }).join('')}</ul>`; }
const calTxt=()=>CAL.n<8?`سمِّ مجموعات أخرى لتبدأ الاقتراحات (${CAL.n} من 8 على الأقل، ويلزم أكثر من مجموعة للشخصية الواحدة).`:CAL.thr===null?`الدقة على ${CAL.n} مجموعة سمّيتها ${Math.round(CAL.acc*100)}٪، ولا تكفي بعد لاقتراح موثوق، فما يظهر بكلمة «ربما» ترجيح أولي. سمِّ مجموعات أخرى للشخصيات نفسها.`:`الاقتراحات بكلمة «أظنه» أصابت ${Math.round(CAL.prec*100)}٪ حين جُرّبت على ${CAL.byEp?'حلقات سمّيتها وأُخفيت أسماؤها':'مجموعات سمّيتها وأُخفي اسمها'} (${CAL.cnt} مجموعة).`;
let REV={};
function empty(E,full,nR){ const ns=IDX.eps.map(e=>e.n), nx=ns.find(n=>n>E.n&&!Object.keys(merged()).some(k=>k.startsWith(n+'|')))||ns.find(n=>n>E.n);
  const go=nx?`<a class="btn${nR?'':' primary'}" href="#/persons/${nx}">إلى الحلقة ${nx}</a>`:''; if(!full&&ST.tab!=='top') return `<li class="muted">لا شيء في هذا العرض.</li>`;
  return `<li class="pr-g pr-end"><b class="pr-q1">سمّيت كل لقطات الحلقة ${E.n} ✓</b>${nR?`<p>في ${cnt(nR,'مجموعة واحدة','مجموعتين','مجموعات','مجموعة')} اسم لا يشبه بقية لقطات صاحبه. راجعها أولاً، فالاسم الخاطئ يضلّل التعلّم في كل الحلقات.</p>`:'<p>الأسماء متسقة. تابع إلى حلقة أخرى ليتعلم الموقع أزياء جديدة.</p>'}<p class="cr-tools">${nR?'<button type="button" class="btn primary" data-a="torev">راجِع هذه</button>':''}${go}</p></li>`; }
function draw(){
  compute(); ST.just={}; REV={}; review(F[ST.ep]).forEach(o=>{ if(!REV[o.k]) REV[o.k]=o; }); const nR=Object.keys(REV).length; const E=F[ST.ep], G=groups(E), tot=E.N, done=tot-G.reduce((a,g)=>a+g.todo.length,0), nS=G.filter(g=>g.todo.length&&hint(PRED[g.k])).length, nN=G.filter(g=>g.todo.length&&PRED[g.k]&&PRED[g.k].novel&&!hint(PRED[g.k])).length;
  const lib=ST.tab==='lib', L=lib?[]:list(E); if(!L.some(g=>g.k===ST.cur)) ST.cur=ST.tab!=='done'&&L.length?L[0].k:null; const tab=(k,t)=>`<option value="${k}"${ST.tab===k?' selected':''}>${t}</option>`;
  X().page(`<section class="watch per"><h1>بصمات الشخصيات</h1>
    <p class="muted">كل مجموعة لقطات لشخص واحد غالباً. اضغط اسمه (أو رقمه من لوحة المفاتيح) لتنتقل إلى المجموعة التالية، ويتعلم الموقع من كل اسم.</p>
    <div class="cr-bar"><select id="pr-ep" aria-label="الحلقة">${epOpts(ST.ep)}</select>
      <select id="pr-tab" aria-label="عرض">${tab('top','الأهم أولاً')}${tab('sure',`${CAL.thr===null?'ترجيحات أولية':'اقتراحات موثوقة'} (${nS})`)}${tab('new',`وجوه جديدة (${nN})`)}${tab('rev',`راجِع هذه (${nR})`)}${tab('done','ما سمّيته')}${tab('lib','مكتبة البصمات')}</select>
      <button class="btn" type="button" id="pr-re">أعِد الحساب</button>${ST.tab==='sure'&&nS&&CAL.thr!==null?`<button class="btn" type="button" id="pr-all">قبول الاقتراحات كلها (${nS})</button>`:''}</div>
    <p class="sp-pg spk-pg" role="status">${pgHtml(done,tot)}</p>
    <p class="sp-vm" role="status">${calTxt()}</p>
    ${lib?libHtml():`<ol class="pr-list" id="pr-list">${L.slice(0,ST.n).map(g=>card(E,g)).join('')||empty(E,done===tot,nR)}</ol>${L.length>ST.n?`<p><button class="btn" type="button" id="pr-more">المزيد (${L.length-ST.n})</button></p>`:''}`}
    <h2>ملف البصمات</h2><p class="muted">صدّر ثم ضع الملف باسم <code dir="ltr">persons.json</code> في <code dir="ltr">content/ANIME</code>، فيقرؤه الموقع لكل الفريق.</p>
    <p class="cr-tools"><button class="btn" id="pr-exp" type="button">تصدير البصمات (${nMine()})</button><label class="btn" for="pr-imp">استيراد ملف زميل<input id="pr-imp" type="file" accept="application/json,.json" hidden></label><span class="muted" id="pr-msg" role="status"></span></p></section>`);
  wire();
}
function redraw(t){ const y=scrollY; draw(); scrollTo(0,y); if(t) msg(t); }
/* بعد التسمية تُطوى البطاقة وتُفتح التالية، والترتيب ثابت. تُحدَّث الاقتراحات في مكانها كل 4 تسميات فلا تقفز القائمة */
let SINCE=0;
const liOf=k=>D.querySelector('.pr-g[data-k="'+k+'"]');
function after(k){ const li=liOf(k); if(!li) return null; const E=F[ST.ep], t=D.createElement('template'); t.innerHTML=card(E,groups(E)[k]).trim(); const n=t.content.firstChild; li.replaceWith(n); return n; }
function setCur(k,scroll){ const o=ST.cur; ST.cur=k; if(k!==null){ const E=F[ST.ep], g=groups(E)[k]; REFS=capRefs(buildRefs(eps(),get)); if(g.todo.length) PRED[k]=score(E,g.todo,REFS,wk(E.n),null); } if(o!==null&&o!==k){ [...ST.sel].forEach(i=>{ if(F[ST.ep].k[i]===o) ST.sel.delete(i); }); after(o); } const n=k===null?null:after(k);
  if(n&&scroll){ n.focus({preventScroll:true}); const y=n.getBoundingClientRect().top+scrollY-(parseInt(getComputedStyle(D.documentElement).getPropertyValue('--hdr'),10)||66)-14; scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); } }
function next(k){ const E=F[ST.ep], G=groups(E), L=[...D.querySelectorAll('#pr-list .pr-g')].map(l=>+l.dataset.k), at=L.indexOf(k); const nx=L.slice(at+1).concat(L.slice(0,Math.max(0,at))).find(j=>j!==k&&(ST.tab==='rev'?REV[j]&&!REV[j].done:G[j].todo.length)); if(nx===undefined){ setCur(null); redraw(ST.tab==='rev'?'انتهت المراجعة، وأُعيد الحساب.':'انتهت مجموعات هذا العرض.'); } else setCur(nx,true); }
function bar(){ const E=F[ST.ep], d=E.N-groups(E).reduce((a,x)=>a+x.todo.length,0), P=D.querySelector('.per .spk-pg'); if(P) P.innerHTML=pgHtml(d,E.N); }
const pgHtml=(d,n)=>`<b>${d}</b> من ${n} لقطة مسمّاة (${Math.round(100*d/n)}٪)<span class="sp-bar"><i style="width:${100*d/n}%"></i></span>`;
let LOCK=0;
function assign(k,id){ if(performance.now()<LOCK) return; const E=F[ST.ep], g=groups(E)[k], sel=[...ST.sel].filter(i=>E.k[i]===k), rv=ST.tab==='rev'&&REV[k], T=sel.length?sel:rv?rv.m:(g.todo.length?g.todo:g.all); if(!T.length) return; LOCK=performance.now()+700;   // الصفحة تنتقل بعد التسمية، فتُهمل الضغطة الثانية السريعة حتى لا تسمّي المجموعة التالية
  ST.just[k]={id,list:T.map(i=>[i,raw(E,i)])}; T.forEach(i=>set(E,i,id)); sel.forEach(i=>ST.sel.delete(i)); if(!save()) return; if(id[0]!=='#') LAST=id; bar(); const left=rv?0:groups(E)[k].todo.length; if(rv) rv.done=1;
  if(rv){ rv.done=1; compute(); const nw={}; review(E).forEach(o=>{ if(!nw[o.k]) nw[o.k]=o; }); D.querySelectorAll('#pr-list .pr-g:not(.just)').forEach(l=>{ const j=+l.dataset.k; if(j===k||(REV[j]&&REV[j].done)) return; if(!nw[j]){ delete REV[j]; l.remove(); } else { REV[j]=nw[j]; after(j); } }); const v=D.querySelector('.per .sp-vm'); if(v) v.textContent=calTxt(); }
  else if(++SINCE>=4){ SINCE=0; compute(); D.querySelectorAll('#pr-list .pr-g:not(.just)').forEach(l=>{ if(+l.dataset.k!==k) after(+l.dataset.k); }); const v=D.querySelector('.per .sp-vm'); if(v) v.textContent=calTxt(); }
  if(left){ after(k); msg(`${nameOf(id)}: ${shots(T.length)}. بقي ${shots(left)} في هذه المجموعة.`); } else { msg(`${nameOf(id)}: ${shots(T.length)} ✓`); next(k); } }
function undo(k){ const J=ST.just[k]; if(!J) return; const E=F[ST.ep]; J.list.forEach(([i,o])=>setRaw(E,i,o)); delete ST.just[k]; if(REV[k]) delete REV[k].done; LOCK=0; save(); bar(); setCur(k,true); }
function onKey(ev){ if(!D.querySelector('.per')){ D.removeEventListener('keydown',onKey); return; } if(ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)||ST.cur===null||ST.tab==='lib') return;
  if(/^[1-8]$/.test(ev.key)){ const E=F[ST.ep], id=namesFor(E,groups(E)[ST.cur])[+ev.key-1]; if(id){ ev.preventDefault(); assign(ST.cur,id); } } else if(ev.key==='Escape'&&ST.sel.size){ ST.sel.clear(); after(ST.cur); } }
function doExport(){ const m=merged(), o={}; Object.keys(m).forEach(k=>{ const x=k.indexOf('|'); (o[k.slice(0,x)]=o[k.slice(0,x)]||{})[k.slice(x+1)]=m[k]; });
    const u=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,note:'الشخص في اللقطة: الحلقة ← «الثانية|مركز الصندوق٪» ← معرّف الشخصية (أو #unk غير معروف، #no ليس شخصاً)',episodes:o},null,1)],{type:'application/json'})), a=D.createElement('a'); a.href=u; a.download='persons.json'; D.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); msg('نُزّل الملف.'); }
const epOpts=cur=>`<option value="all"${cur==='all'?' selected':''}>كل الحلقات معاً</option>`+IDX.eps.map(e=>`<option value="${e.n}"${e.n===cur?' selected':''}>الحلقة ${e.n} — ${e.k} مجموعة</option>`).join('');
function wire(){ const R=D.querySelector('.per'), on=(s,ev,f)=>{ const e=R.querySelector(s); if(e) e.addEventListener(ev,f); };
  on('#pr-ep','change',async e=>{ location.hash='#/persons/'+e.target.value; }); on('#pr-tab','change',e=>{ ST.tab=e.target.value; ST.n=24; ST.sel.clear(); ST.open=null; ST.cur=null; redraw(); });
  on('#pr-re','click',()=>{ SINCE=0; redraw('أُعيد الحساب.'); }); on('#pr-more','click',()=>{ ST.n+=24; redraw(); });
  on('#pr-all','click',()=>{ const E=F[ST.ep]; let c=0; groups(E).forEach(g=>{ const p=PRED[g.k]; if(g.todo.length&&sure(p)){ g.todo.forEach(i=>set(E,i,p.id)); c++; } }); save(); redraw('قُبل '+c+' اقتراحاً. راجعها في «ما سمّيته».'); });
  on('#pr-list','click',ev=>{ const b=ev.target.closest('[data-a]'); if(!b) return; const li=b.closest('.pr-g'), k=+li.dataset.k, a=b.dataset.a; if(ev.detail>1&&(a==='name'||a==='keep'||a==='skip')) return;
    if(a==='pick'){ const i=+b.dataset.i; if(ST.cur!==k) setCur(k); ST.sel.has(i)?ST.sel.delete(i):ST.sel.add(i); const n=after(k), q=n&&n.querySelector('.pr-i[data-i="'+i+'"]'); if(q) q.focus({preventScroll:true}); return; }
    if(a==='open'){ ST.open=k; after(k); return; }
    if(a==='cur'){ setCur(k,true); return; }
    if(a==='nosel'){ ST.sel.clear(); after(k); return; }
    if(a==='skip'){ if(REV[k]&&ST.tab==='rev') REV[k].done=1; next(k); return; }
    if(a==='torev'){ ST.tab='rev'; ST.cur=null; draw(); const c=D.querySelector('.pr-g.cur'); if(c) setCur(+c.dataset.k,true); return; }
    if(a==='keep'){ const E=F[ST.ep], o=okRev(), v=REV[k]; o.add(E.n+'|'+pkey(E,v.m[0])+'|'+v.id); try{ LS.setItem(KEY+'_ok',JSON.stringify([...o])); }catch(_){} v.done=1; msg('أُبقي الاسم.'); next(k); return; }
    if(a==='undo'){ undo(k); return; }
    if(a==='name'){ assign(k,b.dataset.id); return; }
    if(a==='unset'){ const E=F[ST.ep]; for(let i=0;i<E.N;i++) if(E.k[i]===k&&get(E,i)===b.dataset.id) set(E,i,''); save(); compute(); bar(); after(k); } });
  on('#pr-list','input',ev=>{ if(!ev.target.classList.contains('pr-q')) return; const q=X().norm(ev.target.value), box=ev.target.parentNode.querySelector('.pr-res'); if(!q||q.length<2){ box.innerHTML=''; return; }
    const rs=X().searchHits(q,30).filter(e=>e.ty==='character').slice(0,6); box.innerHTML=rs.length?rs.map(e=>`<button type="button" class="nr-ent" data-a="name" data-id="${esc(e.id)}"><span class="who-th">${X().thumb(e,'who-img')}</span><span class="nr-en"><b>${esc(X().title(e))}</b><small class="muted">${esc(e.id)}</small></span></button>`).join(''):'<span class="muted">لا نتائج.</span>'; });
  on('#pr-exp','click',doExport);
  on('#pr-imp','change',async ev=>{ const f=ev.target.files[0]; if(!f) return; try{ const j=JSON.parse(await f.text()), l=local(); let c=0; Object.keys(j.episodes).forEach(n=>Object.keys(j.episodes[n]).forEach(k=>{ const id=j.episodes[n][k]; if(/^\d+$/.test(n)&&/^\d+\.\d\d\|\d+,\d+$/.test(k)&&(id===''||SP[id.replace(/^!/,'')]||X().E[id.replace(/^!/,'')])){ l[n+'|'+k]=id||0; c++; } })); save(); await loadLabelled(); redraw('دُمجت '+c+' لقطة.'); }catch(_){ msg('الملف ليس ملف بصمات صالحاً.'); } });
}
async function view(a){
  const ctx=X(), w=W(); await w.load(); ctx.page('<section class="watch per"><h1>بصمات الشخصيات</h1><p class="muted">تُحمَّل البصمات…</p></section>');
  try{ const r=await fetch(w.url('pidx/index.json'),{cache:'no-cache'}); if(!r.ok) throw 0; IDX=await r.json(); }catch(_){ ctx.page('<section class="watch per"><h1>بصمات الشخصيات</h1><div class="w-empty"><h2>لم تُمسح أي حلقة بعد</h2><p>شغّل من جذر المشروع بالترتيب:</p><p><code dir="ltr">python scripts/kf_extract.py</code><br><code dir="ltr">python scripts/person_scan.py 1e9</code><br><code dir="ltr">python scripts/person_index.py</code></p></div></section>'); return; }
  try{ const r=await fetch(w.url('persons.json'),{cache:'no-cache'}); if(r.ok){ const j=await r.json(); BASE={}; Object.keys(j.episodes||{}).forEach(n=>Object.keys(j.episodes[n]).forEach(k=>{ BASE[n+'|'+k]=j.episodes[n][k]; })); } }catch(_){}
  try{ const r=await fetch(w.url('persons_ai.json'),{cache:'no-cache'}); if(r.ok){ const j=await r.json(); AI={}; FIX=j.review||[]; Object.keys(j.episodes||{}).forEach(n=>Object.keys(j.episodes[n]).forEach(k=>{ AI[n+'|'+k]=j.episodes[n][k]; })); } }catch(_){}
  if(window.HXH_PER_ALL&&(a==='all'||(!a&&new Set(Object.keys(merged()).map(k=>k.slice(0,k.indexOf('|')))).size>1))){ return window.HXH_PER_ALL.view(); }
  const want=parseInt(a,10), nums=IDX.eps.map(e=>e.n), prev=ST.ep; ST.ep=nums.includes(want)?want:(nums.includes(ST.ep)?ST.ep:nums[0]); if(prev!==ST.ep){ ST.n=24; ST.sel.clear(); ST.open=null; ST.cur=null; } D.addEventListener('keydown',onKey);
  await loadEp(ST.ep); await loadLabelled(); SINCE=0; draw();
}
window.HXH_PER={M,merged,nMine,isAI,raw,setRaw,fix:()=>FIX,okKey:KEY+'_ok',okRev,F,loadEp,get,set,save,wk,crop,face,nameOf,esc,shots,cnt,doExport,epOpts,pkey,IDX:()=>IDX,ver:()=>VER,url:p=>W().url(p),fmt:t=>W().fmt(t),reset:()=>{ L0=null; }}; window.EXTRA=window.EXTRA||{}; window.EXTRA.persons=view;
})();
