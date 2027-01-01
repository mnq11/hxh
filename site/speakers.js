/* تحديد المتحدثين — لكل سطر حوار من قاله. الترجمة لا تحمل أسماء المتحدثين، فالتحديد يدوي بمساعدة:
   شريط حاضرين (من يُذكر في الحلقة وأكثر المتحدثين تكراراً)، تحديد متحدث ثم ضغط أسطره، مدى بالشيفت،
   واقتراحات آلية محدودة (الراوي، «أنا (فلان)»). القرارات محلية (hxh_spk) وتُصدَّر ملفاً speakers.json يضعه الفريق في content/ANIME. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH, DL=()=>window.HXH_DIALOGUE, LS=window.localStorage;
const KEY='hxh_spk';
const SPECIAL={'#n':'الراوي','#crowd':'عدة متحدثين','#unk':'غير معروف'};
const tk=t=>(Math.round(t*10)/10).toFixed(1);
const key=(n,t,h)=>n+'|'+tk(t)+(h?'b':'');   // 'b' = النصف الثاني من سطر يتكلم فيه شخصان
const esc=s=>X().esc(String(s));
let BASE={}, LP=null, AI=null;   // AI: اقتراح تعلّم من أصوات كل الحلقات (scripts/speaker_learn.py)
const local=()=>{ try{ return JSON.parse(LS.getItem(KEY)||'{}')||{}; }catch(_){ return {}; } };
const putLocal=o=>{ try{ LS.setItem(KEY,JSON.stringify(o)); }catch(_){} };
function load(){
  if(LP) return LP;
  LP=(async()=>{ try{ const w=W(); await w.load(); const r=await fetch(w.url('speakers.json'),{cache:'no-cache'}); if(!r.ok) return; const j=await r.json(); const eps=j.episodes||{};
      Object.keys(eps).forEach(n=>Object.keys(eps[n]||{}).forEach(t=>{ const v=eps[n][t], m=/^(\d+(?:\.\d+)?)(b?)$/.exec(t); if(v&&m) BASE[n+'|'+(+m[1]).toFixed(1)+m[2]]=v; })); }catch(_){ }
    try{ const r=await fetch(W().url('speakers_ai.json'),{cache:'no-cache'}); if(r.ok){ const j=await r.json(); if(j.episodes&&j.eval) AI=j; } }catch(_){ } })();
  return LP;
}
/* القيمة المحلية 0 = «مسحتُ قرار الملف المشترك» */
function get(n,t,h){ const k=key(n,t,h), l=local()[k]; if(l!==undefined) return l===0?'':l; return BASE[k]||''; }
function setSp(n,t,id,h){ const k=key(n,t,h), l=local(); if(id){ l[k]=id; } else if(BASE[k]) l[k]=0; else delete l[k]; putLocal(l); }
function merged(){ const m=Object.assign({},BASE), l=local(); Object.keys(l).forEach(k=>{ if(l[k]===0) delete m[k]; else m[k]=l[k]; }); return m; }
function name(id){ if(!id) return ''; if(id==='OTHER') return 'أصوات أخرى'; if(SPECIAL[id]) return SPECIAL[id]; const e=X().E[id]; return e?X().title(e):id; }
function counts(){ const c={}; const m=merged(); Object.keys(m).forEach(k=>{ const n=+k.split('|')[0]; c[n]=(c[n]||0)+1; }); return c; }
/* اقتراح السطر {id,p,ok}: ok = ثقته بلغت العتبة التي أصابت 90٪ حين أُخفيت كل حلقة موسومة كاملة */
const aiThr=heard=>{ const t=AI.eval[heard?'thr':'thrNew']; return t&&t['90']?t['90'].p*100:101; };   // من لم يُحدَّد له سطر بعد: عتبته أعلى
function aiOf(n,k){ const v=AI&&AI.episodes[n]&&AI.episodes[n][k]; if(!v||v[1]<30) return null; const id=AI.ids[v[0]], off=offEp(n,id); return {id,p:v[1],off,ok:!off&&v[1]>=aiThr(AI.heard[v[0]]>0)}; }
/* من يظهر على الشاشة (بصمات الأشخاص، data/ep_seen.json): من لا يظهر في الحلقة لا يُقترح بثقة، وشريط الأشخاص يبدأ بمن يظهر فيها */
const SNC={};
function seenIn(n){ if(SNC[n]) return SNC[n]; const S=window.HXH_SEEN, L=S?S.of(n):[]; if(!L.length) return null; return SNC[n]=new Map(L.map(o=>[o.id,o])); }
const offEp=(n,id)=>{ const m=id&&id[0]!=='#'&&seenIn(n); return !!m&&!m.has(id); };
function sceneOf(r,pad){ const m=seenIn(r.n); if(!m) return []; const e=ENDS[tk(r.t)]||r.t+3, out=[]; m.forEach((o,id)=>{ let v=0; o.s.forEach(([a,b])=>{ v+=Math.max(0,Math.min(b,e+pad)-Math.max(a,r.t-pad)); }); if(v>0) out.push([id,v]); }); return out.sort((a,b)=>b[1]-a[1]).map(x=>x[0]); }
const scene=r=>{ const a=sceneOf(r,.5); return a.length?a:sceneOf(r,6); };
/* ما حُدِّد هنا ولم يصل إلى الملف بعد */
const pending=()=>{ const l=local(); return Object.keys(l).filter(k=>(l[k]||'')!==(BASE[k]||'')).length; };
function exportFile(){ const m=merged(), eps={}; Object.keys(m).forEach(k=>{ const [n,t]=k.split('|'); (eps[n]=eps[n]||{})[t]=m[k]; });
    const blob=new Blob([JSON.stringify({schemaVersion:1,note:'المتحدث لكل سطر حوار: الحلقة ← الثانية ← معرّف الشخصية (أو #n الراوي، #crowd عدة متحدثين، #unk غير معروف)',episodes:eps},null,1)],{type:'application/json'});
    const a=D.createElement('a'); a.href=URL.createObjectURL(blob); a.download='speakers.json'; D.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
window.HXH_SPK={ai:()=>AI,put,sk:r=>sk(r),expand:x=>expand(x),pending,exportFile,aiOf,load,get,getB:(n,t)=>get(n,t,1),set:setSp,name,merged,SPECIAL};


/* دقة الصوت لكل متحدث (ترك-واحد-خارجاً على تحديداتك) وأكثر التباسين */
function perHtml(){
  const P=VS&&VS.per2, Q=VS&&VS.per3; if(!(P&&Object.keys(P.per).length)&&!(Q&&Object.keys(Q.per).length)) return '';
  const pp=P?P.per:{}, qq=Q?Q.per:{}, ids=Array.from(new Set(Object.keys(pp).concat(Object.keys(qq)))).sort((a,b)=>((pp[b]||qq[b]).n)-((pp[a]||qq[a]).n));
  const pc=o=>o?`${o.h}/${o.n} <small class="muted">(${Math.round(o.h/o.n*100)}٪)</small>`:'<small class="muted">—</small>';
  const rows=ids.map(id=>`<li><b>${esc(name(id))}</b> ${Q?`<span class="sp-pm" title="الصوت مع صورة الشخصية وشخصيات الحلقة، وهي التي تُبنى عليها الاقتراحات">${pc(qq[id])}</span>`:''}${P?` <span class="sp-pv" title="مقارنة الصوت وحدها">· صوت فقط ${pc(pp[id])}</span>`:''}</li>`).join('');
  const cfOf=X_=>X_&&X_.conf&&X_.conf.length?X_.conf.map(c=>`${esc(name(c.a))} يُخطَأ فيه بـ${esc(name(c.b))} (${c.c})`).join('، '):'';
  const cf=cfOf(Q||P)?`<p class="muted relnote">أكثر التباس${Q?' (بعد إضافة الصورة والويكي)':''}: ${cfOf(Q||P)}. أصوات متقاربة، فالمقارنة وحدها لا تكفي بينهما.</p>`:'';
  const note=Q?'<p class="muted relnote">الرقم الأول: الصوت مع الصورة وشخصيات الحلقة (تقسيم 5 طيّات على تحديداتك)، وهو ما تبني عليه الاقتراحات. «صوت فقط»: مقارنة الصوت وحدها.</p>':'';
  return `<details class="sp-per"><summary>دقة التعرف لكل متحدث على تحديداتك</summary>${note}<ul class="sp-perl">${rows}</ul>${cf}</details>`;
}
/* حلقات مقترحة للمعايرة: قصيرة نسبياً وتكثر فيها الشخصيات المتكررة، فتُدرَّب بصمة كل منها على عدة أسطر */
let CALIB=null;
async function loadCalib(){
  if(CALIB) return; CALIB=[];
  try{ const A=await window.HXH_DIALOGUE.appearances(); const eps={}; Object.keys(A.per).forEach(n=>Object.keys(A.per[n]).forEach(id=>{ (eps[id]=eps[id]||new Set()).add(+n); }));
    const rec=new Set(Object.keys(eps).filter(id=>eps[id].size>=20)); const cnt={}; ST.idx.rows.forEach(r=>{ cnt[r.n]=(cnt[r.n]||0)+1; });
    CALIB=Object.keys(A.per).map(n=>({n:+n,rows:cnt[n]||0,ids:Object.keys(A.per[n]).filter(id=>rec.has(id)&&A.per[n][id]>=2)})).filter(o=>o.rows>=120&&o.rows<=330&&o.ids.length>=5).sort((a,b)=>b.ids.length-a.ids.length||a.rows-b.rows).slice(0,4);
  }catch(_){ }
}
function calibHtml(){
  if(AI&&AI.next&&AI.next.length){ const cs=counts(); return `<details class="sp-per"><summary>أنفع الحلقات للتحديد الآن</summary><p class="muted relnote">شخصيات هذه الحلقات لم يحدّد الفريق لها أي سطر، فلا يُقترح لها «أظنه» إلا نادراً. تحديد 5 أسطر أو أكثر لكل منها يفيد كل الحلقات التي تتكلم فيها.</p><ul class="sp-perl">${AI.next.map(([n,ids])=>`<li><a href="#/speakers/${n}">الحلقة ${n}</a> <small class="muted">${ids.map(id=>esc(name(id))).join('، ')}${cs[n]?' · محدَّد '+cs[n]:''}</small></li>`).join('')}</ul></details>`; }
  if(!CALIB||!CALIB.length) return '';
  const cs=counts();
  return `<details class="sp-per"><summary>حلقات مقترحة لمعايرة بصمة الصوت</summary><p class="muted relnote">وسم حلقة كاملة بالاستماع يعطي النموذج أسطراً كافية لكل صوت متكرر، ويقيس دقته الحقيقية في «دقة المقارنة» أعلاه. هذه حلقات متوسطة الطول تتكرر فيها شخصيات رئيسية:</p><ul class="sp-perl">${CALIB.map(o=>`<li><a href="#/speakers/${o.n}">الحلقة ${o.n}</a> <small class="muted">${o.rows} سطراً · ${o.ids.length} شخصيات متكررة${cs[o.n]?' · محدَّد '+cs[o.n]:''}</small></li>`).join('')}</ul></details>`;
}

/* ───── الصفحة ───── */
let ST={ep:0,armed:'',flt:'all',adv:true,extra:[],last:-1,cur:-1,listen:true,auto:true,v:null,vEp:0,stop:0}, ROWS=[], CAST=[], CASTSRC={}, MT=null, SUG={}, VOICE=null, VS=null, VC=null, ENDS={};
const EXKEY='hxh_spk_cast';
const getEx=()=>{ try{ return JSON.parse(LS.getItem(EXKEY)||'[]')||[]; }catch(_){ return []; } };

/* ───── مقارنة الصوت داخل الحلقة ─────
   لا نثق بالبصمة وحدها: الاقتراح لا يظهر إلا بعد أن تُقاس دقته على تحديدات الفريق في هذه الحلقة
   بطريقة «استبعاد سطر واحد» (نخفي تحديد سطر، نتوقعه من البقية، نقارن). نعتمد عتبة ثقة تجعل الدقة ≥ 90٪
   على 8 تنبؤات مؤكَّدة على الأقل، وإلا لا نقترح شيئاً. */
async function loadEnds(n){
  ENDS={}; try{ const w=W(), m=w.man().episodes[n]; if(!m||!m.vtt) return; const r=await fetch(w.url(m.vtt)); if(!r.ok) return; const tm=x=>{ const p=x.trim().replace(',','.').split(':').map(parseFloat); return p.reduce((a,b)=>a*60+b,0); };
    (await r.text()).replace(/\r/g,'').split(/\n\s*\n/).forEach(b=>{ const L=b.split('\n'); const l=L.find(x=>x.includes('-->')); if(!l) return; const [a,e]=l.split('-->').map(x=>tm(x.trim().split(/\s/)[0])); if(isFinite(a)&&isFinite(e)) ENDS[tk(a)]=e; }); }catch(_){ }
}
async function loadVoice(n){
  VOICE=null; try{ const r=await fetch(W().url('voice/E'+String(n).padStart(3,'0')+'.json'),{cache:'no-cache'}); if(!r.ok) return; const j=await r.json();
    const idx={}; j.t.forEach((t,i)=>{ idx[t.toFixed(1)]=i; });
    const d=j.dims, N=j.f.length, mu=new Array(d).fill(0), sd=new Array(d).fill(0);
    j.f.forEach(v=>v.forEach((x,k)=>{ mu[k]+=x/N; })); j.f.forEach(v=>v.forEach((x,k)=>{ sd[k]+=(x-mu[k])**2/N; }));
    const z=j.f.map(v=>v.map((x,k)=>(x-mu[k])/(Math.sqrt(sd[k])||1)));
    VOICE={idx,z,d}; }catch(_){ VOICE=null; }
}
const vdist=(a,b)=>{ let s=0; for(let k=0;k<a.length;k++){ const q=a[k]-b[k]; s+=q*q; } return Math.sqrt(s); };
/* أقرب سطر معلَّم من كل متحدث؛ يعيد {id,m} حيث m = (أقرب مختلف)/(أقرب من نفس المتحدث) */
function vpredict(zi,refs,skip){
  const best={}; refs.forEach(r=>{ if(r.i===skip) return; const d=vdist(zi,r.z); if(best[r.id]===undefined||d<best[r.id]) best[r.id]=d; });
  const ids=Object.keys(best); if(ids.length<2) return null;
  ids.sort((a,b)=>best[a]-best[b]); return {id:ids[0],m:best[ids[1]]/(best[ids[0]]||1e-6),d:best[ids[0]]};
}
/* ───── بصمات GE2E (voice2): مقارنة عبر الحلقات كلها ─────
   لكل سطر (ولكل نصف في أسطر المتحدثَين) متجه 256 بُعداً من نموذج مدرَّب على تمييز الأصوات. المرجع = كل ما حدّدته أنت في أي حلقة.
   الشرطان كما قبل: دقة كلية ≥90٪ بطريقة «استبعاد سطر واحد» على 8 تنبؤات على الأقل، ولا يُقترح متحدث دقته ≥90٪ على 4 أسطر على الأقل. */
const V2={}, V2P={};
function loadV2(n){ if(V2P[n]) return V2P[n]; return V2P[n]=(async()=>{ try{ const r=await fetch(W().url('voice2/E'+String(n).padStart(3,'0')+'.json'),{cache:'no-cache'}); if(!r.ok) return; const j=await r.json();
    const raw=atob(j.e), d=j.dims, m=new Map(); for(let i=0;i<j.t.length;i++){ const v=new Float32Array(d); let q=0; for(let k=0;k<d;k++){ const x=raw.charCodeAt(i*d+k)/255*j.scale; v[k]=x; q+=x*x; } q=Math.sqrt(q)||1; for(let k=0;k<d;k++) v[k]/=q; m.set(tk(j.t[i])+(j.h[i]===1?'b':''),v); }
    V2[n]=m; }catch(_){ } })(); }
async function ensureBank(){ const eps=new Set(Object.keys(merged()).map(k=>+k.split('|')[0])); eps.add(ST.ep); await Promise.all([...eps].map(loadV2)); await Promise.all([loadPort(),...[...eps].map(loadFace)]); }
const dot=(a,b)=>{ let s=0; for(let k=0;k<a.length;k++) s+=a[k]*b[k]; return s; };
function v2predict(q,refs,skip){
  const by={}; refs.forEach(r=>{ if(r===skip) return; (by[r.id]=by[r.id]||[]).push(dot(q,r.v)); });
  const ids=Object.keys(by); if(ids.length<2) return null;
  const sc={}; ids.forEach(id=>{ const a=by[id].sort((x,y)=>y-x); sc[id]=a.length>1?(a[0]+a[1])/2:a[0]; });
  ids.sort((a,b)=>sc[b]-sc[a]); return {id:ids[0],m:sc[ids[0]]-sc[ids[1]],s:sc[ids[0]]};
}
/* ───── بصمات الصورة (face): لقطة عند بداية كل سطر ← CLIP ← مقارنتها بصور الشخصيات في الويكي ─────
   لكل سطر 3 مقاطع مربعة من اللقطة (يسار/وسط/يمين) × 512 بُعداً. تُقاس الدرجة بأعلى تشابه مع صور الشخصية ثم تُوحَّد (z) بحسب الشخصية.
   الصورة وحدها ضعيفة (47٪ داخل طاقم الحلقة)، لكنها تُكمل الصوت: على 7 حلقات موسومة رفعت الدقة من 78٪ إلى 80٪ والتغطية عند دقة 95٪ من 52٪ إلى نحو 62٪. */
const FA={}, FAP={}; let PORT=null, PORTP=null; const FZC=new Map(); const FACE_W=0.2;
function b64i8(str){ const raw=atob(str), n=raw.length, a=new Int8Array(n); for(let i=0;i<n;i++){ const c=raw.charCodeAt(i); a[i]=c>127?c-256:c; } return a; }
function loadPort(){ if(PORTP) return PORTP; return PORTP=(async()=>{ try{ const r=await fetch(W().url('face/refs.json'),{cache:'no-cache'}); if(!r.ok) return; const j=await r.json();
    const q=b64i8(j.e), d=j.d, n=q.length/d, E=new Float32Array(n*d);
    for(let i=0;i<n;i++){ let nn=0; for(let k=0;k<d;k++){ const x=q[i*d+k]*j.s/127; E[i*d+k]=x; nn+=x*x; } nn=Math.sqrt(nn)||1; for(let k=0;k<d;k++) E[i*d+k]/=nn; }
    const idx=new Map(), by=j.ids.map(()=>[]); j.ids.forEach((id,i)=>idx.set(id,i)); j.owner.forEach((o,r)=>by[o].push(r));
    PORT={idx,by,E,d,mu:j.mu,sd:j.sd}; }catch(_){ PORT=null; } })(); }
function loadFace(n){ if(FAP[n]) return FAP[n]; return FAP[n]=(async()=>{ try{ const r=await fetch(W().url('face/E'+String(n).padStart(3,'0')+'.json'),{cache:'no-cache'}); if(!r.ok) return; const j=await r.json();
    const q=b64i8(j.e), d=j.d, c=j.c, m=new Map();
    for(let i=0;i<j.t.length;i++){ const v=new Float32Array(c*d); for(let u=0;u<c;u++){ let nn=0; for(let k=0;k<d;k++){ const x=q[(i*c+u)*d+k]*j.s/127; v[u*d+k]=x; nn+=x*x; } nn=Math.sqrt(nn)||1; for(let k=0;k<d;k++) v[u*d+k]/=nn; } m.set(tk(j.t[i]),v); }
    FA[n]=m; }catch(_){ } })(); }
function faceZ(n,t,id){
  const m=FA[n]; if(!m||!PORT) return NaN; const f=m.get(t); if(!f) return NaN; const ci=PORT.idx.get(id); if(ci===undefined) return NaN;
  const key=n+'|'+t+'|'+id; let z=FZC.get(key); if(z!==undefined) return z;
  const d=PORT.d; let best=-1; PORT.by[ci].forEach(r=>{ for(let u=0;u<3;u++){ let s=0; for(let k=0;k<d;k++) s+=f[u*d+k]*PORT.E[r*d+k]; if(s>best) best=s; } });
  z=(best-PORT.mu[ci])/PORT.sd[ci]; FZC.set(key,z); return z;
}
const hasFace=(n,t)=>!!(FA[n]&&PORT&&FA[n].has(t));
/* درجة سطر لكل صنف: z للصوت (متوسط أعلى تشابهَين) + FACE_W × z للصورة، ثم الهامش بين الأول والثاني */
function v2facepredict(q,fn,ft,refs,skip){
  const by={}; refs.forEach(r=>{ if(r===skip) return; (by[r.id]=by[r.id]||[]).push(dot(q,r.v)); });
  const ids=Object.keys(by); if(ids.length<2) return null;
  const sv={}; ids.forEach(id=>{ const a=by[id].sort((x,y)=>y-x); sv[id]=a.length>1?(a[0]+a[1])/2:a[0]; });
  const zs=a=>{ const m=a.reduce((x,y)=>x+y,0)/a.length, sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length)||1e-6; return v=>(v-m)/sd; };
  const zv=zs(ids.map(id=>sv[id]));
  const iv={}; ids.forEach(id=>{ if(id!=='OTHER'){ const z=faceZ(fn,ft,id); if(!Number.isNaN(z)) iv[id]=z; } });
  const ik=Object.keys(iv); let zi=null; if(ik.length>=3) zi=zs(ik.map(id=>iv[id]));
  const sc={}; ids.forEach(id=>{ sc[id]=zv(sv[id])+(zi&&iv[id]!==undefined?FACE_W*zi(iv[id]):0); });
  ids.sort((a,b)=>sc[b]-sc[a]); return {id:ids[0],m:sc[ids[0]]-sc[ids[1]],s:sv[ids[0]],img:!!zi};
}
/* «ابدأ بهذه»: أسطر تمثّل أصوات الحلقة (تغطية المرافق: كل خطوة تختار السطر الذي يرفع أكثر تشابه بقية الأسطر بمرجع محدَّد).
   قيس على تحديدات الفريق: يغطي كل المتحدثين الرئيسيين ويرفع الدقة 6–17 نقطة عن اختيار عشوائي بالعدد نفسه.
   تُحسب من جديد بعد كل تحديد، فتظهر الأصوات التي لم تُغطَّ بعد. */
let SEEDC={k:'',S:null,ix:null};
function seedSet(rows,K=20){
  const out=new Set(); const V=V2[ST.ep]; if(!V) return out;
  /* الاختيار النشط: متى توفّر المقارن فالأسطر المقترحة هي الأقل ثقة عنده (فرق الاحتمال بين أول احتمالين). قيس بوسم 10 أسطر ثم إعادة الحساب على 7 حلقات موسومة:
     بعد 60 سطراً الدقة 88٪ والتغطية بثقة 90٪ نحو 96٪، مقابل 77٪ و67٪ باختيار عشوائي و80٪ و77٪ باختيار التغطية السابق. */
  if(VS&&VS.unc&&VS.unc.length){ VS.unc.slice(0,12).forEach(i=>out.add(i)); return out; }
  const P=[]; rows.forEach((r,i)=>{ if(r.dash) return; const v=V.get(sk(r)); if(v) P.push({i,v,r}); });
  if(P.length<12) return out;
  const key=ST.ep+'|'+P.length; if(SEEDC.k!==key){ const S=P.map(a=>Float32Array.from(P,b=>dot(a.v,b.v))); SEEDC={k:key,S}; }
  const S=SEEDC.S, best=new Float32Array(P.length);
  P.forEach((a,x)=>{ if(g(a.r)) P.forEach((_,y)=>{ if(S[x][y]>best[y]) best[y]=S[x][y]; }); });
  const cand=[]; P.forEach((a,x)=>{ if(!g(a.r)&&!SUG[sk(a.r)]&&a.r.x.length>=12) cand.push(x); });
  for(let k=0;k<K&&cand.length;k++){
    let bj=-1,bg=-1; cand.forEach((x,j)=>{ let gn=0; for(let y=0;y<P.length;y++){ const d=S[x][y]-best[y]; if(d>0) gn+=d; } if(gn>bg){ bg=gn; bj=j; } });
    const x=cand.splice(bj,1)[0]; out.add(P[x].i); for(let y=0;y<P.length;y++) if(S[x][y]>best[y]) best[y]=S[x][y];
  }
  return out;
}
function voicePlan2(rows){
  /* «أصوات أخرى»: الجمهور وغير المعروف والمتحدثون الذين حُدِّد لهم أقل من 3 أسطر تُجمع في صنف OTHER يُستخدم مرجعاً سلبياً فقط
     (لا يُقترح لأحد)، فلا يُنسب صوت غريب (ثانوي/جمهور) إلى أقرب رئيسي. الراوي صنف حقيقي لأن صوته ثابت عبر الحلقات. */
  const m=merged(), raw=[], lc={};
  Object.keys(m).forEach(k=>{ const id=m[k]; if(!id) return; const [n,t]=k.split('|'); const v=V2[+n]&&V2[+n].get(t); if(!v) return; raw.push({id,v}); lc[id]=(lc[id]||0)+1; });
  const refs=[], used={};
  raw.forEach(r=>{ let id=r.id; if(id==='#unk'||id==='#crowd'||lc[id]<3) id='OTHER'; const cap=id==='OTHER'?200:120; const c=used[id]=(used[id]||0)+1; if(c<=cap) refs.push({id,v:r.v}); });
  const per={}; refs.forEach(r=>{ per[r.id]=(per[r.id]||0)+1; }); const ok=Object.keys(per).filter(k=>per[k]>=3); const R=refs.filter(r=>ok.includes(r.id));
  if(ok.filter(k=>k!=='OTHER').length<2){ VS={state:'few',n:refs.length,need:'حدّد 3 أسطر على الأقل لمتحدثَين مختلفَين (من أي حلقة)'}; return; }
  const L=R.map(r=>{ const p=v2predict(r.v,R,r); return p&&{m:p.m,s:p.s,hit:p.id===r.id,id:r.id,pr:p.id}; }).filter(Boolean).sort((a,b)=>b.m-a.m);
  const PS={}, CF={}; L.forEach(x=>{ const o=PS[x.id]||(PS[x.id]={n:0,h:0}); o.n++; if(x.hit) o.h++; else { const k=x.id+'>'+x.pr; CF[k]=(CF[k]||0)+1; } });
  const conf=Object.keys(CF).sort((a,b)=>CF[b]-CF[a]).slice(0,2).map(k=>{ const [a,b]=k.split('>'); return {a,b,c:CF[k]}; });
  const per2={per:PS,conf}; let thr=null, prec=0, cnt=0, hit=0; for(let k=0;k<L.length;k++){ hit+=L[k].hit?1:0; const n=k+1, p=hit/n; if(n>=8&&p>=0.9){ thr=L[k].m; prec=p; cnt=n; } }
  const all=L.length?L.filter(x=>x.hit).length/L.length:0;
  if(thr===null){ VS={state:'weak',per2,n:R.length,acc:all,need:L.length<8?'حدّد المزيد من الأسطر (8 على الأقل)':'الصوت وحده لا يميّز المتحدثين هنا بثقة كافية'}; return; }
  const sh=L.filter(x=>x.hit&&x.id!=='OTHER').map(x=>x.s).sort((a,b)=>a-b), smin=sh.length?sh[Math.floor(sh.length*0.25)]:0;   // حدّ أدنى للتشابه المطلق: الربع الأدنى من التطابقات الصحيحة المقاسة
  const okId=id=>{ if(id==='OTHER') return false; const o=PS[id]; return !!o&&o.n>=4&&o.h/o.n>=0.9; };
  const sug={}; rows.forEach(r=>{ if(g(r)) return; const v=V2[ST.ep]&&V2[ST.ep].get(sk(r)); if(!v) return; const p=v2predict(v,R,null); if(p&&p.m>=thr&&p.s>=smin&&okId(p.id)) sug[sk(r)]=p.id; });
  VS={state:'ok',per2,thr,prec,cnt,acc:all,sug,n:R.length,v2:true};
}
/* الخطة المدمجة (صوت + صورة): لا تُستعمل إلا لأسطر لها لقطة محسوبة؛ وتُعاير بالطريقة نفسها (دقة ≥90٪ باستبعاد سطر واحد على 8 تنبؤات على الأقل) */
function voicePlanC(rows){
  const m=merged(), raw=[], lc={};
  Object.keys(m).forEach(k=>{ const id=m[k]; if(!id) return; const [n,t]=k.split('|'); const v=V2[+n]&&V2[+n].get(t); if(!v) return; raw.push({id,v,n:+n,t:t.replace(/b$/,'')}); lc[id]=(lc[id]||0)+1; });
  const refs=[], used={};
  raw.forEach(r=>{ let id=r.id; if(id==='#unk'||id==='#crowd'||lc[id]<3) id='OTHER'; if(!hasFace(r.n,r.t)) return; const cap=id==='OTHER'?200:120; const c=used[id]=(used[id]||0)+1; if(c<=cap) refs.push({id,v:r.v,n:r.n,t:r.t}); });
  const per={}; refs.forEach(r=>{ per[r.id]=(per[r.id]||0)+1; }); const ok=Object.keys(per).filter(k=>per[k]>=3); const R=refs.filter(r=>ok.includes(r.id));
  if(ok.filter(k=>k!=='OTHER').length<2) return {state:'few'};
  const L=R.map(r=>{ const p=v2facepredict(r.v,r.n,r.t,R,r); return p&&{m:p.m,s:p.s,hit:p.id===r.id,id:r.id,pr:p.id}; }).filter(Boolean).sort((a,b)=>b.m-a.m);
  const PS={}; L.forEach(x=>{ const o=PS[x.id]||(PS[x.id]={n:0,h:0}); o.n++; if(x.hit) o.h++; });
  let thr=null, prec=0, cnt=0, hit=0; for(let k=0;k<L.length;k++){ hit+=L[k].hit?1:0; const n=k+1, p=hit/n; if(n>=8&&p>=0.9){ thr=L[k].m; prec=p; cnt=n; } }
  if(thr===null) return {state:'weak',n:R.length};
  const sh=L.filter(x=>x.hit&&x.id!=='OTHER').map(x=>x.s).sort((a,b)=>a-b), smin=sh.length?sh[Math.floor(sh.length*0.25)]:0;
  const okId=id=>{ if(id==='OTHER') return false; const o=PS[id]; return !!o&&o.n>=4&&o.h/o.n>=0.9; };
  const sug={}; rows.forEach(r=>{ if(g(r)) return; const v=V2[ST.ep]&&V2[ST.ep].get(sk(r)); if(!v||!hasFace(ST.ep,tk(r.t))) return; const p=v2facepredict(v,ST.ep,tk(r.t),R,null); if(p&&p.img&&p.m>=thr&&p.s>=smin&&okId(p.id)) sug[sk(r)]=p.id; });
  return {state:'ok',thr,prec,cnt,sug,n:R.length};
}
/* ───── السياق (النص): من تكلّم قبل السطر وبعده، ومن تكرّر في الحلقة، ومن نودي بالاسم في الأسطر المجاورة ─────
   أُوزان الدمج من انحدار softmax على تحديدات الفريق (7 حلقات، 1,272 سطراً، 34 شخصية، ضبط الأوزان على 6 حلقات واختبارها على السابعة):
   الصوت وحده دقة 73٪ يغطي 25٪ من الأسطر بدقة 98٪ ← +الصورة 77٪ يغطي 34٪ ← +السياق 80٪ يغطي 48٪ بدقة 96٪.
   معظم المكسب من تبادل الأدوار وتكرار الحاضرين لا من الكلمات (قاموس مفردات كل متحدث لم يضف شيئاً يُذكر). */
const CTXW={v:2.63,i:0.52,nl:-0.33,nn:0.36,p1:0.44,p2:0.79,x1:0.52,x2:0.76,ef:0.54};
const EPR={};
function rowsOfEp(n){ if(EPR[n]) return EPR[n]; const rows=(n===ST.ep&&ROWS.length)?ROWS:expand(ST.idx.rows.filter(r=>r.n===n).sort((a,b)=>a.t-b.t)); const ix={}; rows.forEach((r,j)=>{ ix[sk(r)]=j; });
  const nm=rows.map(r=>{ try{ return MT?[...MT(r)]:[]; }catch(_){ return []; } }); return EPR[n]={rows,ix,nm}; }
const hash01=(a,b)=>{ let h=(a*73856093)^(b*19349663); h=(h^(h>>>13))*1274126177; h=(h^(h>>>16))>>>0; return (h%1000)/1000; };
function ctxOf(n,j,m,mask,efc,self){
  const E=rowsOfEp(n), N=E.rows.length;
  const lab=d=>{ const q=j+d; if(q<0||q>=N) return ''; if(mask&&!mask(q)) return ''; const id=m[n+'|'+sk(E.rows[q])]; return id&&id[0]!=='#'?id:''; };
  const nl=new Set(E.nm[j]||[]), nn={}; [-2,-1,1,2].forEach(d=>{ const q=j+d; if(q>=0&&q<N) (E.nm[q]||[]).forEach(id=>{ nn[id]=(nn[id]||0)+1; }); });
  return {nl,nn,p1:lab(-1),p2:lab(-2),x1:lab(1),x2:lab(2),efc,self};
}
/* درجة كل صنف = أوزان × (z الصوت، z الصورة، السياق) ثم softmax؛ الثقة = أعلى احتمال */
function xpredict(q,fn,ft,refs,skip,cx){
  const by={}; refs.forEach(r=>{ if(r===skip) return; (by[r.id]=by[r.id]||[]).push(dot(q,r.v)); });
  const ids=Object.keys(by); if(ids.length<2) return null;
  const sv={}; ids.forEach(id=>{ const a=by[id].sort((x,y)=>y-x); sv[id]=a.length>1?(a[0]+a[1])/2:a[0]; });
  const zs=a=>{ const m=a.reduce((x,y)=>x+y,0)/a.length, sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length)||1e-6; return v=>(v-m)/sd; };
  const zv=zs(ids.map(id=>sv[id]));
  const iv={}; ids.forEach(id=>{ if(id[0]!=='#'&&id!=='OTHER'){ const z=faceZ(fn,ft,id); if(!Number.isNaN(z)) iv[id]=z; } });
  const ik=Object.keys(iv); let zi=null; if(ik.length>=3) zi=zs(ik.map(id=>iv[id]));
  const sc={}; ids.forEach(id=>{ let s=CTXW.v*zv(sv[id])+(zi&&iv[id]!==undefined?CTXW.i*zi(iv[id]):0);
    if(id[0]!=='#'&&id!=='OTHER'){ const ef=Math.log(1+Math.max(0,((cx.efc[id]||0)-(cx.self===id?1:0))));
      s+=CTXW.nl*(cx.nl.has(id)?1:0)+CTXW.nn*(cx.nn[id]||0)+CTXW.p1*(cx.p1===id?1:0)+CTXW.p2*(cx.p2===id?1:0)+CTXW.x1*(cx.x1===id?1:0)+CTXW.x2*(cx.x2===id?1:0)+CTXW.ef*ef; }
    sc[id]=s; });
  ids.sort((a,b)=>sc[b]-sc[a]); const mx=sc[ids[0]]; let tot=0; ids.forEach(id=>{ tot+=Math.exp(sc[id]-mx); });
  return {id:ids[0],p:1/tot,m:sc[ids[0]]-sc[ids[1]],s:sv[ids[0]],img:!!zi};
}
/* الخطة الكاملة (صوت + صورة + سياق): تُعاير بالطريقة نفسها (دقة ≥90٪ باستبعاد سطر واحد على 8 تنبؤات على الأقل).
   في المعايرة تُخفى تسميات الأسطر المجاورة عشوائياً بنسبة غير المحدَّد من الحلقة، حتى لا تبدو الدقة أعلى مما سيُرى على أسطر لم تُحدَّد بعد. */
function voicePlanX(rows){
  const m=merged(), raw=[], lc={}, efAll={};
  Object.keys(m).forEach(k=>{ const id=m[k]; if(!id) return; const [n,t]=k.split('|'); const v=V2[+n]&&V2[+n].get(t); if(!v) return; raw.push({id,v,n:+n,kt:t,t:t.replace(/b$/,'')}); lc[id]=(lc[id]||0)+1; const e=efAll[+n]||(efAll[+n]={}); e[id]=(e[id]||0)+1; });
  const refs=[], used={};
  raw.forEach(r=>{ let id=r.id; if(id==='#unk'||id==='#crowd'||lc[id]<3) id='OTHER'; if(!hasFace(r.n,r.t)) return; const cap=id==='OTHER'?200:120; const c=used[id]=(used[id]||0)+1; if(c<=cap) refs.push({id,v:r.v,n:r.n,t:r.t,kt:r.kt,raw:r.id}); });
  const per={}; refs.forEach(r=>{ per[r.id]=(per[r.id]||0)+1; }); const ok=Object.keys(per).filter(k=>per[k]>=3); const R=refs.filter(r=>ok.includes(r.id));
  if(ok.filter(k=>k!=='OTHER').length<2) return {state:'few'};
  const frac={}; Object.keys(efAll).forEach(n=>{ const N=rowsOfEp(+n).rows.length||1; frac[n]=Math.min(1,Object.values(efAll[n]).reduce((a,b)=>a+b,0)/N); });
  const L=R.map(r=>{ const E=rowsOfEp(r.n), j=E.ix[r.kt]; if(j===undefined) return null; const f=frac[r.n]||0;
    const cx=ctxOf(r.n,j,m,q=>hash01(r.n,q)<f,efAll[r.n]||{},r.raw); const p=xpredict(r.v,r.n,r.t,R,r,cx); return p&&{p:p.p,m:p.m,s:p.s,hit:p.id===r.id,id:r.id,pr:p.id}; }).filter(Boolean).sort((a,b)=>b.p-a.p||b.m-a.m);
  const PS={}; L.forEach(x=>{ const o=PS[x.id]||(PS[x.id]={n:0,h:0}); o.n++; if(x.hit) o.h++; });
  let thr=null, prec=0, cnt=0, hit=0; for(let k=0;k<L.length;k++){ hit+=L[k].hit?1:0; const n=k+1, p=hit/n; if(n>=8&&p>=0.9){ thr=L[k].p; prec=p; cnt=n; } }
  if(thr===null) return {state:'weak',n:R.length};
  const sh=L.filter(x=>x.hit&&x.id!=='OTHER').map(x=>x.s).sort((a,b)=>a-b), smin=sh.length?sh[Math.floor(sh.length*0.25)]:0;
  const okId=id=>{ if(id==='OTHER') return false; const o=PS[id]; return !!o&&o.n>=4&&o.h/o.n>=0.9; };
  const ef=efAll[ST.ep]||{}, E0=rowsOfEp(ST.ep); const sug={};
  rows.forEach(r=>{ if(g(r)) return; const v=V2[ST.ep]&&V2[ST.ep].get(sk(r)); if(!v||!hasFace(ST.ep,tk(r.t))) return; const j=E0.ix[sk(r)]; if(j===undefined) return;
    const p=xpredict(v,ST.ep,tk(r.t),R,null,ctxOf(ST.ep,j,m,null,ef,null)); if(p&&p.img&&p.p>=thr&&p.s>=smin&&okId(p.id)) sug[sk(r)]=p.id; });
  return {state:'ok',thr,prec,cnt,sug,n:R.length,ctx:true};
}
/* ───── مقارن LDA + الصورة + شخصيات الحلقة في الويكي (نتائج الاختبارات الشاملة على 7 حلقات موسومة، 1,272 سطراً) ─────
   • حلقة جديدة (ترك حلقة خارجاً): الدقة 37٪ بمقارنة أقرب مرجعين ← 47٪ بـLDA وحده ← 55٪ مع الصورة والويكي؛ ومع 20 سطراً محدداً 50٪ ← 67٪.
   • معايرة الصفحة (5 طيّات عشوائية على الأسطر الموسومة): الدقة 81٪ والتغطية بثقة ≥90٪ نحو 79٪ (كانت نحو 48٪).
   • شخصيات الحلقة من الويكي أقوى إشارة إضافية بعد الصوت؛ سياق الأسطر المجاورة لم يضف شيئاً فوقها. الأوزان: LDA 5.2، الصورة 0.6، الويكي 3.2. */
const LDAW={l:5.21,f:0.6,w:3.2}, LDA_SHR=0.7;
function ldaFit(R){
  const by={}; R.forEach(r=>{ (by[r.id]=by[r.id]||[]).push(r.v); });
  const ids=Object.keys(by).filter(id=>by[id].length>=2); if(ids.length<2) return null;
  const d=R[0].v.length, mu={}; let n=0;
  ids.forEach(id=>{ const m=new Float64Array(d); by[id].forEach(v=>{ for(let k=0;k<d;k++) m[k]+=v[k]; }); for(let k=0;k<d;k++) m[k]/=by[id].length; mu[id]=m; n+=by[id].length; });
  const sd=new Float64Array(d); ids.forEach(id=>by[id].forEach(v=>{ for(let k=0;k<d;k++){ const x=v[k]-mu[id][k]; sd[k]+=x*x; } })); for(let k=0;k<d;k++) sd[k]=Math.sqrt(sd[k]/n)+1e-6;
  const S=new Float64Array(d*d), z=new Float64Array(d);
  ids.forEach(id=>by[id].forEach(v=>{ for(let k=0;k<d;k++) z[k]=(v[k]-mu[id][k])/sd[k]; for(let a=0;a<d;a++){ const za=z[a], off=a*d; for(let b=0;b<=a;b++) S[off+b]+=za*z[b]; } }));
  for(let a=0;a<d;a++){ for(let b=0;b<=a;b++){ let x=S[a*d+b]/n*(1-LDA_SHR); if(a===b) x+=LDA_SHR; S[a*d+b]=x; } }
  /* Cholesky: Σ = L Lᵀ (النصف السفلي) */
  const Lc=new Float64Array(d*d);
  for(let i=0;i<d;i++){ for(let j=0;j<=i;j++){ let sum=S[i*d+j]; for(let k=0;k<j;k++) sum-=Lc[i*d+k]*Lc[j*d+k]; if(i===j) Lc[i*d+i]=Math.sqrt(Math.max(sum,1e-9)); else Lc[i*d+j]=sum/Lc[j*d+j]; } }
  const A={}, B={}, y=new Float64Array(d), a=new Float64Array(d);
  ids.forEach(id=>{ const mz=new Float64Array(d); for(let k=0;k<d;k++) mz[k]=mu[id][k]/sd[k];
    for(let i=0;i<d;i++){ let sum=mz[i]; for(let k=0;k<i;k++) sum-=Lc[i*d+k]*y[k]; y[i]=sum/Lc[i*d+i]; }
    for(let i=d-1;i>=0;i--){ let sum=y[i]; for(let k=i+1;k<d;k++) sum-=Lc[k*d+i]*a[k]; a[i]=sum/Lc[i*d+i]; }
    let q=0; for(let k=0;k<d;k++) q+=mz[k]*a[k]; A[id]=Float64Array.from(a); B[id]=-0.5*q+Math.log(by[id].length/n); });
  return {ids,A,B,sd,d};
}
function ldaScores(M,v){ const xz=new Float64Array(M.d); for(let k=0;k<M.d;k++) xz[k]=v[k]/M.sd[k]; const o={}; M.ids.forEach(id=>{ let s=M.B[id]; const a=M.A[id]; for(let k=0;k<M.d;k++) s+=xz[k]*a[k]; o[id]=s; }); return o; }
function lpredict(M,v,fn,ft,wk){
  const ls=ldaScores(M,v), ids=M.ids; const zs=a=>{ const m=a.reduce((x,y)=>x+y,0)/a.length, sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length)||1e-6; return x=>(x-m)/sd; };
  const zl=zs(ids.map(id=>ls[id]));
  const iv={}; ids.forEach(id=>{ if(id[0]!=='#'&&id!=='OTHER'){ const z=faceZ(fn,ft,id); if(!Number.isNaN(z)) iv[id]=z; } });
  const ik=Object.keys(iv); const zi=ik.length>=3?zs(ik.map(id=>iv[id])):null;
  const sc={}; ids.forEach(id=>{ const named=id[0]!=='#'&&id!=='OTHER'; sc[id]=LDAW.l*zl(ls[id])+(zi&&iv[id]!==undefined?LDAW.f*zi(iv[id]):0)+LDAW.w*(named?Math.log(1+((wk&&wk[id])||0)):1); });
  const o=ids.slice().sort((a,b)=>sc[b]-sc[a]); const mx=sc[o[0]]; let tot=0; o.forEach(id=>{ tot+=Math.exp(sc[id]-mx); });
  return {id:o[0],p:1/tot,p2:o.length>1?Math.exp(sc[o[1]]-mx)/tot:0,img:!!zi};
}
function voicePlanL(rows){
  const m=merged(), raw=[], lc={}; const ctx=X();
  Object.keys(m).forEach(k=>{ const id=m[k]; if(!id) return; const [n,t]=k.split('|'); const v=V2[+n]&&V2[+n].get(t); if(!v) return; raw.push({id,v,n:+n,t:t.replace(/b$/,'')}); lc[id]=(lc[id]||0)+1; });
  const refs=[], used={};
  raw.forEach(r=>{ let id=r.id; if(id==='#unk'||id==='#crowd'||lc[id]<3) id='OTHER'; if(!hasFace(r.n,r.t)) return; const cap=id==='OTHER'?120:80; const c=used[id]=(used[id]||0)+1; if(c<=cap) refs.push({id,v:r.v,n:r.n,t:r.t}); });
  const per={}; refs.forEach(r=>{ per[r.id]=(per[r.id]||0)+1; }); const ok=Object.keys(per).filter(k=>per[k]>=3); const R=refs.filter(r=>ok.includes(r.id));
  if(ok.filter(k=>k!=='OTHER').length<2) return {state:'few'};
  const wkOf=n=>(ctx.epWiki&&ctx.epWiki(n))||{};
  const L=[]; const F=5;
  for(let f=0;f<F;f++){ const tr=R.filter((_,i)=>i%F!==f), te=R.filter((_,i)=>i%F===f); const M=ldaFit(tr); if(!M) continue;
    te.forEach(r=>{ const p=lpredict(M,r.v,r.n,r.t,wkOf(r.n)); L.push({p:p.p,hit:p.id===r.id,id:r.id,pr:p.id}); }); }
  L.sort((a,b)=>b.p-a.p);
  const PS={}, CF3={}; L.forEach(x=>{ const o=PS[x.id]||(PS[x.id]={n:0,h:0}); o.n++; if(x.hit) o.h++; else { const k=x.id+'>'+x.pr; CF3[k]=(CF3[k]||0)+1; } });
  const per3={per:PS,conf:Object.keys(CF3).sort((a,b)=>CF3[b]-CF3[a]).slice(0,2).map(k=>{ const [a,b]=k.split('>'); return {a,b,c:CF3[k]}; })};
  let thr=null, prec=0, cnt=0, hit=0; for(let k=0;k<L.length;k++){ hit+=L[k].hit?1:0; const n=k+1, p=hit/n; if(n>=8&&p>=0.9){ thr=L[k].p; prec=p; cnt=n; } }
  if(thr===null) return {state:'weak',n:R.length,per3};
  const okId=id=>{ if(id==='OTHER'||id[0]==='#') return false; const o=PS[id]; return !!o&&o.n>=4&&o.h/o.n>=0.9; };
  const M=ldaFit(R); if(!M) return {state:'weak',n:R.length}; const wk=wkOf(ST.ep); const sug={};
  const unc=[]; rows.forEach((r,i)=>{ if(g(r)) return; const v=V2[ST.ep]&&V2[ST.ep].get(sk(r)); if(!v||!hasFace(ST.ep,tk(r.t))) return; const p=lpredict(M,v,ST.ep,tk(r.t),wk); if(p.img&&p.p>=thr&&okId(p.id)) sug[sk(r)]=p.id; else if(!r.dash&&r.x.length>=8&&!SUG[sk(r)]) unc.push({i,m:p.p-p.p2}); });
  unc.sort((a,b)=>a.m-b.m);
  return {state:'ok',thr,prec,cnt,sug,n:R.length,lda:true,per3,unc:unc.map(u=>u.i)};
}
function voicePlan(rows){
  VS=null; if(V2[ST.ep]){ voicePlan2(rows); VC=null; EPR[ST.ep]=null; try{ VC=voicePlanL(rows); }catch(e){ console.warn('lda',e); try{ VC=voicePlanX(rows); }catch(e1){ console.warn('ctx',e1); try{ VC=voicePlanC(rows); }catch(e2){ console.warn('face',e2); } } } if(VS&&VC&&VC.per3&&VC.state!=='ok') VS.per3=VC.per3; if(VS&&VS.state==='ok'&&VC&&VC.state==='ok'){ const base=VS.sug||{}; VS.sug=Object.assign({},base,VC.sug); VS.face=new Set(Object.keys(VC.sug)); VS.fprec=VC.prec; VS.fcnt=VC.cnt; VS.fadd=Object.keys(VC.sug).filter(k=>!base[k]).length; VS.unc=VC.unc||null; VS.per3=VC.per3||null; } else if(VS&&VS.state!=='ok'&&VC&&VC.state==='ok'){ VS={state:'ok',per2:VS.per2,thr:VS.thr,prec:VC.prec,cnt:VC.cnt,acc:VS.acc,sug:VC.sug,n:VC.n,v2:true,face:new Set(Object.keys(VC.sug)),fprec:VC.prec,fcnt:VC.cnt,fadd:Object.keys(VC.sug).length,faceOnly:true,per3:VC.per3||null,unc:VC.unc||null}; } return; } if(!VOICE) return;
  const refs=[]; rows.forEach(r=>{ if(r.dash) return; const id=g(r); if(!id||id==='#n'||id==='#crowd'||id==='#unk') return; const i=VOICE.idx[tk(r.t)]; if(i!==undefined) refs.push({i,id,z:VOICE.z[i]}); });
  const per={}; refs.forEach(r=>{ per[r.id]=(per[r.id]||0)+1; }); const ok=Object.keys(per).filter(k=>per[k]>=3);
  const R=refs.filter(r=>ok.includes(r.id));
  if(ok.length<2){ VS={state:'few',n:refs.length,need:'حدّد 3 أسطر على الأقل لمتحدثَين مختلفَين'}; return; }
  const L=R.map(r=>{ const p=vpredict(r.z,R,r.i); return p&&{m:p.m,d:p.d,hit:p.id===r.id,id:r.id,pr:p.id}; }).filter(Boolean).sort((a,b)=>b.m-a.m);
  const PS={}, CF={}; L.forEach(x=>{ const o=PS[x.id]||(PS[x.id]={n:0,h:0}); o.n++; if(x.hit) o.h++; else { const k=x.id+'>'+x.pr; CF[k]=(CF[k]||0)+1; } });
  const conf=Object.keys(CF).sort((a,b)=>CF[b]-CF[a]).slice(0,2).map(k=>{ const [a,b]=k.split('>'); return {a,b,c:CF[k]}; });
  const per2={per:PS,conf};
  let thr=null, prec=0, cnt=0, hit=0; for(let k=0;k<L.length;k++){ hit+=L[k].hit?1:0; const n=k+1, p=hit/n; if(n>=8&&p>=0.9){ thr=L[k].m; prec=p; cnt=n; } }
  const dh=L.filter(x=>x.hit).map(x=>x.d).sort((a,b)=>a-b); const dmax=dh.length?dh[Math.min(dh.length-1,Math.ceil(dh.length*0.9)-1)]:0;
  const all=L.length?L.filter(x=>x.hit).length/L.length:0;
  if(thr===null){ VS={state:'weak',per2,n:R.length,acc:all,need:L.length<8?'حدّد المزيد من الأسطر (8 على الأقل)':'الصوت وحده لا يميّز المتحدثين هنا بثقة كافية'}; return; }
  const okId=id=>{ const o=PS[id]; return !!o&&o.n>=4&&o.h/o.n>=0.9; };   // لا نقترح متحدثاً لم تثبت دقته ≥90٪ على 4 أسطر على الأقل من تحديداتك
  const sug={}; rows.forEach(r=>{ if(r.dash||g(r)) return; const i=VOICE.idx[tk(r.t)]; if(i===undefined) return; const p=vpredict(VOICE.z[i],R,-1); if(p&&p.m>=thr&&p.d<=dmax&&okId(p.id)) sug[tk(r.t)]=p.id; });
  VS={state:'ok',per2,thr,dmax,prec,cnt,acc:all,sug,n:R.length};
}
/* تعلّم كل الحلقات أدق من مقارنة الصفحة (80٪ مقابل 63٪ في حلقة جديدة)، فيحلّ محلها حيث توفّر */
function aiPlan(rows){ if(!AI||!AI.episodes[ST.ep]) return; const sug={}, set=new Set(); rows.forEach(r=>{ if(g(r)) return; const a=aiOf(ST.ep,sk(r)); if(a&&a.ok){ sug[sk(r)]=a.id; set.add(sk(r)); } }); const unc=rows.map((r,i)=>({i,r,a:aiOf(ST.ep,sk(r))})).filter(o=>!g(o.r)&&!SUG[sk(o.r)]&&!o.r.dash&&o.r.x.length>=8&&o.a&&!o.a.ok).sort((x,y)=>x.a.p-y.a.p).map(o=>o.i); VS=Object.assign({},VS||{},{state:'ok',sug,ai:set,unc}); }
function suggestions(rows){
  const w=W(), S={}; const intro=/(?:أنا|انا|اسمي|اسمى)\s*(?:هو|هي)?\s*\(([^()\n]{2,28})\)/;
  rows.forEach(r=>{ const kd=w.kindOf(r.n,r.t,r.x);
    if(kd==='n'){ S[sk(r)]='#n'; return; }
    const m=r.x.match(intro); if(m&&MT){ const hit=MT({k:w.norm(m[1]),t:r.t,n:r.n}); if(hit.size===1){ const id=[...hit][0]; S[sk(r)]=id; } } });
  return S;
}
function castFor(n,rows){
  const E=X().E, c={}; const add=(id,wgt)=>{ if(id&&E[id]&&E[id].ty==='character') c[id]=(c[id]||0)+wgt; };
  const cm={}; rows.forEach(r=>{ MT&&MT(r).forEach(id=>{ cm[id]=(cm[id]||0)+1; }); });
  /* الأساس من يظهر على الشاشة في الحلقة. ذِكر الاسم في الحوار يرجّح من يظهر، ولا يُدخل من لا يظهر */
  const sn=seenIn(n); if(sn) sn.forEach((o,id)=>add(id,1+2*Math.log2(1+o.n)));
  Object.keys(cm).forEach(id=>{ if(!sn) add(id,cm[id]); else if(sn.has(id)) add(id,Math.min(cm[id],6)*.5); });
  rows.forEach(r=>{ const a=aiOf(n,sk(r)); if(a&&!a.off) add(a.id,a.ok?1:.3); });
  const m=merged(); const glob={};
  Object.keys(m).forEach(k=>{ const id=m[k]; if(E[id]) glob[id]=(glob[id]||0)+1; if(+k.split('|')[0]===n) add(id,50); });
  /* شخصيات الحلقة نفسها («الشخصيات في هذه الحلقة»): تُضاف إن دعمها الحوار أو ارتباطها في ملخص الويكي (مرتان فأكثر) أو حكم الفريق بالمشاهدة، حتى لو لم يُذكر اسمها في الحوار */
  CASTSRC={};
  try{ const ctx=X(), ep=E['Episode '+n+' (2011)']; if(ep&&ctx.charactersIn){ const wk=(ctx.epWiki&&ctx.epWiki(n))||{}, vd=(ctx.epVerdict&&ctx.epVerdict(n))||{};
    ctx.charactersIn(ep).ids.forEach(id=>{ if(!E[id]||E[id].ty!=='character') return; const yes=vd[id]==='yes', sup=sn?sn.has(id)||yes:cm[id]||wk[id]>=2||yes; if(!sup) return;
      add(id,2+Math.min(wk[id]||0,8)*0.5+(yes?3:0)); if(!(sn&&sn.has(id))&&!cm[id]&&!(c[id]>=50)) CASTSRC[id]=yes?'team':'wiki'; }); } }catch(e){ console.warn('cast',e); }
  if(Object.keys(c).length<5) Object.keys(glob).sort((a,b)=>glob[b]-glob[a]).slice(0,6).forEach(id=>add(id,0.4));   /* الأكثر تسمية عالمياً: احتياطي للحلقات قليلة الشخصيات فقط، حتى لا يظهر من غاب عن الحلقة */
  getEx().forEach(id=>add(id,1.5)); ST.extra.forEach(id=>add(id,2));
  return Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,24);
}
function nowHtml(){ const r=ROWS[ST.cur]; if(!r||!seenIn(ST.ep)) return ''; const L=scene(r).slice(0,6); return `<b>على الشاشة عند ${W().fmt(r.t)}</b>${L.length?L.map(id=>chipHtml(id,99)).join(''):'<span class="muted">لا أحد سمّيناه في هذا المشهد.</span>'}`; }
function drawNow(){ const b=D.getElementById('sp-now'); if(b){ b.innerHTML=nowHtml(); b.hidden=!b.innerHTML; } }
function chipHtml(id,i){
  const ctx=X(), sp=id[0]==='#', so=!sp&&seenIn(ST.ep)&&seenIn(ST.ep).get(id); const e=sp?null:ctx.E[id];
  return `<button type="button" class="sp-c${ST.armed===id&&!(ST.listen&&ST.v)?' on':''}" data-id="${esc(id)}" aria-pressed="${ST.armed===id&&!(ST.listen&&ST.v)}" title="${(so?'يظهر في '+so.n+' من لقطات الحلقة. ':CASTSRC[id]==='wiki'?'ضمن شخصيات الحلقة (ملخص الويكي)؛ لم يُذكر اسمه في الحوار. ':CASTSRC[id]==='team'?'أكّد الفريق ظهورها في الحلقة. ':'')+(i<9?'مفتاح '+(i+1):'')}">${sp?'':`<span class="who-th">${ctx.thumb(e,'who-img')}</span>`}<span>${esc(name(id))}</span>${i<9?`<kbd>${i+1}</kbd>`:''}</button>`;
}
function sgThumb(id){ try{ if(!id||id[0]==='#') return ''; const c=X(), e=c.E[id]; const t=e?c.thumb(e,'who-img'):''; return t?`<span class="who-th sp-sth">${t}</span>`:''; }catch(_){ return ''; } }
/* لا اقتراح قوي للسطر: وجوه من يظهر في مشهده، والضغط على الوجه يحدده */
const alts=r=>{ const v=AI&&AI.episodes[r.n]&&AI.episodes[r.n][sk(r)]||[], o=[]; for(let i=0;i<v.length;i+=2) if(v[i+1]>=15&&AI.ids[v[i]][0]!=='#') o.push(AI.ids[v[i]]); return o; };
function faces(r,not){ const L=[...new Set(alts(r).concat(scene(r)))].filter(id=>id!==not).slice(0,4); return L.length?`<span class="sp-fs" role="group" aria-label="مرشحون لهذا السطر">${L.map(id=>`<button type="button" class="sp-fc" data-a="pick" data-id="${esc(id)}" title="${esc(name(id))}. اضغط لتحديده" aria-label="حدّد ${esc(name(id))}">${sgThumb(id)||esc(name(id))}</button>`).join('')}</span>`:''; }
function rowHtml(r,i){
  const w=W(), id=g(r), vs=VS&&VS.sug&&VS.sug[sk(r)], ai=vs?null:aiOf(r.n,sk(r)), sg=SUG[sk(r)]||vs||(ai&&ai.id); const kd=w.kindOf(r.n,r.t,r.x);
  const who=id?`<button type="button" class="sp-w" data-a="clr" title="امسح التحديد">${esc(name(id))} ✕</button>`:(sg?`<button type="button" class="sp-s${SUG[sk(r)]?'':' vs'}${!SUG[sk(r)]&&!vs?' lo':''}" data-a="acc" title="${SUG[sk(r)]?'اقتراح من النص: اضغط لقبوله':VS&&VS.ai&&(!vs||VS.ai.has(sk(r)))?(vs?'من صوته ومن يظهر في المشهد: اضغط لقبوله':ai&&ai.off?'صوته قريب، لكنه لا يظهر في لقطات الحلقة: استمع قبل قبوله':'ترجيح ضعيف من الصوت والمشهد: استمع قبل قبوله'):(VS&&VS.face&&VS.face.has(sk(r))?'اقتراح من الصوت والصورة وشخصيات الحلقة (مُقاس على تحديداتك): اضغط لقبوله':'اقتراح من تشابه الصوت (مُقاس على تحديداتك): اضغط لقبوله')}">${sgThumb(sg)}<span class="sp-sn">${SUG[sk(r)]?'اقتراح':VS&&VS.ai&&(!vs||VS.ai.has(sk(r)))?(vs?'أظنه':'ربما'):(VS&&VS.face&&VS.face.has(sk(r))?'يشبه صوته وصورته':'يشبه صوته')}: ${esc(name(sg))} ✓</span></button>`:'<span class="sp-no">— غير محدد</span>')+(SUG[sk(r)]||vs||kd==='n'?'':faces(r,sg));
  return `<li class="sp-r${id?' done':''}${kd?' k-'+kd:''}${ST.cur===i?' cur':''}" data-i="${i}" data-t="${r.t}" data-h="${r.h||0}"><span class="sp-t">${r.dash&&r.h?'<span class="sp-h2" title="النصف الثاني من سطر يتكلم فيه شخصان">↳ الثاني</span>':ST.v?`<button type="button" class="sp-p" data-a="play" title="شغّل هذا السطر في الفيديو أعلاه" aria-label="شغّل السطر عند ${w.fmt(r.t)}"><span dir="ltr">▶ ${w.fmt(r.t)}</span></button>`:`<span dir="ltr">${w.fmt(r.t)}</span>`}<a class="sp-o" href="#/watch/${r.n}/${Math.max(0,Math.floor(r.t-1))}" title="افتح في صفحة المشاهدة" aria-label="افتح في صفحة المشاهدة">↗</a></span>
    <button type="button" class="sp-x" data-a="set" dir="auto">${esc(r.x.replace(/\n/g,' ⏎ '))}</button><span class="sp-who">${who}</span></li>`;
}
/* ───── الفيديو على نفس الصفحة ───── */
function ensureVideo(){
  const w=W(), m=w.man().episodes[ST.ep]; if(ST.v&&ST.vEp===ST.ep) return;
  if(ST.v){ try{ ST.v.pause(); }catch(_){ } ST.v=null; }
  const src=m&&(m.mp4||m.mkv); if(!src) return;
  const v=D.createElement('video'); v.preload='metadata'; v.playsInline=true; v.src=w.url(src); v.setAttribute('aria-label','فيديو الحلقة '+ST.ep);
  if(m.vtt){ const tr=D.createElement('track'); tr.kind='subtitles'; tr.srclang='ar'; tr.label='العربية'; tr.src=w.url(m.vtt); tr.default=true; v.appendChild(tr); }
  v.addEventListener('timeupdate',()=>{ if(ST.stop&&v.currentTime>=ST.stop){ v.pause(); ST.stop=0; } });
  v.addEventListener('pointerdown',()=>{ ST.stop=0; });
  v.addEventListener('error',()=>{ const h=D.getElementById('sp-vh'); if(h) h.textContent='تعذّر تشغيل الفيديو: تحقّق أن ملف الحلقة موجود في content/ANIME/web.'; });
  const box=D.createElement('div'); box.className='w-stage'; box.innerHTML='<div class="w-vid"></div>'; box.firstChild.appendChild(v); box.firstChild.insertAdjacentHTML('beforeend',window.HXH_PLAYER.html({compact:true})); const kd='kf/E'+String(ST.ep).padStart(3,'0')+'/';
  window.HXH_PLAYER.attach(box,v,{duration:m.duration,thumbs:{list:w.url(kd+'done.json'),url:i=>w.url(kd+String(i).padStart(5,'0')+'.jpg')}}); ST.box=box;
  ST.v=v; ST.vEp=ST.ep;
}
const g=r=>get(r.n,r.t,r.h);
const sk=r=>tk(r.t)+(r.h?'b':'');
function expand(rows){ const out=[]; rows.forEach(r=>{ const L=String(r.x).split('\n').map(z=>z.trim()).filter(Boolean); const dash=L.length===2&&L.every(l=>/^[\s.!؟?،"]*-/.test(l)||/-\s*$/.test(l)); if(!dash){ out.push(r); return; } L.forEach((l,h)=>out.push(Object.assign({},r,{x:l,h,dash:true}))); }); return out; }
const liOf=i=>D.querySelector('.sp-r[data-i="'+i+'"]');
function cueTo(i,play){ const r=ROWS[i], v=ST.v; if(!r||!v) return; ST.stop=(ENDS[tk(r.t)]||r.t+4)+0.2;
  const go=()=>{ try{ v.currentTime=Math.max(0,r.t-0.25); }catch(_){ } if(play) v.play().catch(()=>{}); };
  if(v.readyState>=1) go(); else v.addEventListener('loadedmetadata',go,{once:true}); }
function seeRow(li){ const d=D.getElementById('sp-dock'), b=d?d.getBoundingClientRect().bottom:0, r=li.getBoundingClientRect(), lim=innerHeight-(innerWidth<=700?80:20);
  if(r.top<b+8||r.bottom>lim) window.scrollBy({top:r.top-(b+Math.min(120,(lim-b)/3)),behavior:'smooth'}); }
function setCur(i,play,noScroll){ const o=liOf(ST.cur); if(o) o.classList.remove('cur'); ST.cur=i; const li=liOf(i); if(li){ li.classList.add('cur'); if(!noScroll) seeRow(li); } drawNow(); if(i>=0) cueTo(i,play); }
function nextTodo(from){ for(let k=from+1;k<ROWS.length;k++){ if(!g(ROWS[k])) return k; } return -1; }
function assignCur(id){ const R=D.querySelector('.spk'); const m=R&&R.querySelector('#sp-msg');
  if(ST.cur<0||!ROWS[ST.cur]){ if(m) m.textContent='اضغط ▶ على سطر أولاً.'; return; }
  const li=liOf(ST.cur); if(!li) return; const r=ROWS[ST.cur]; const same=g(r)===id; assign(li,same?'':id);
  if(!same){ const nx=nextTodo(ST.cur); if(nx>=0) setCur(nx,ST.auto); } }
function progress(){ const done=ROWS.filter(r=>g(r)).length; return {done,total:ROWS.length}; }
function drawProg(){ const p=progress(), b=D.getElementById('sp-pg'); if(!b) return; b.innerHTML=`<b>${p.done}</b> من ${p.total} سطراً محدَّد (${p.total?Math.round(100*p.done/p.total):0}٪)<span class="sp-bar"><i style="width:${p.total?100*p.done/p.total:0}%"></i></span>`; }
function draw(){
  const w=W(), ctx=X(), man=w.man(), nums=Object.keys(man.episodes).filter(n=>man.episodes[n].vtt).map(Number).sort((a,b)=>a-b), cs=counts();
  const idx=ST.idx; ROWS=expand(idx.rows.filter(r=>r.n===ST.ep).sort((a,b)=>a.t-b.t)); SUG=suggestions(ROWS); voicePlan(ROWS); aiPlan(ROWS); CAST=castFor(ST.ep,ROWS);
  if(ST.armed&&!CAST.includes(ST.armed)&&!SPECIAL[ST.armed]) ST.armed='';
  ensureVideo(); if(ST.cur<0||ST.cur>=ROWS.length) ST.cur=Math.max(0,nextTodo(-1)); if(ST.cur<0||ST.cur>=ROWS.length) ST.cur=0;
  const e=w.epE(ST.ep); const nSug=ROWS.filter(r=>!g(r)&&SUG[sk(r)]).length; const nVs=VS&&VS.sug?ROWS.filter(r=>!g(r)&&!SUG[sk(r)]&&VS.sug[sk(r)]).length:0;
  const vmsg=VS&&VS.ai?`<span>الاقتراحات من صوت السطر ومن يظهر في مشهده، بعد تعلّم أصوات الشخصيات من كل الحلقات. «أظنه»: أصابت نحو 90٪ حين جُرّبت على ${AI.eval.episodes} حلقة حدّدتم متحدثيها وأُخفيت أسماؤهم. «ربما»: أضعف، فاستمع قبل قبولها. من لا يظهر في لقطات الحلقة لا يُقترح بـ«أظنه» أبداً، وشريط الأشخاص يبدأ بمن يظهر فيها. الوجوه بجانب السطر هي لمن على الشاشة عنده. بعد تحديد أسطر جديدة وتصدير الملف شغّل <code dir="ltr">python scripts/speaker_learn.py</code> لتتحسن الاقتراحات.</span>`:(!VOICE&&!V2[ST.ep])?'<span class="muted">مقارنة الصوت غير متاحة: لا ملف بصمة لهذه الحلقة (شغّل <code dir="ltr">python3 -I scripts/voice_features.py</code>).</span>':VS.state==='ok'?`<span>مقارنة الصوت: أقترح فقط ما يتطابق بثقة عالية وتُثبت دقتُه على تحديداتك (ولا أقترح لصوت بعيد عن كل المتحدثين المعروفين) — الدقة المقاسة ${Math.round(VS.prec*100)}٪ على ${VS.cnt} تنبؤاً مؤكَّداً.${!FA[ST.ep]?' بصمة الصورة لم تُحسب لهذه الحلقة بعد، فالاقتراح هنا بالصوت وحده.':''}${VS.fcnt&&FA[ST.ep]?` ومع مقارنة LDA وبصمة الصورة وشخصيات الحلقة في الويكي: ${Math.round(VS.fprec*100)}٪ على ${VS.fcnt} تنبؤاً${VS.fadd?`، وأضافت ${VS.fadd} اقتراحاً`:''}.`:''} ${nVs?'':'لا اقتراحات جديدة الآن.'}</span>`:`<span class="muted">مقارنة الصوت متوقفة: ${esc(VS.need||'')}${VS.state==='weak'&&VS.n?` (الدقة الخام على تحديداتك ${Math.round(VS.acc*100)}٪ فقط)`:''}. لا أقترح شيئاً لا أثق به.</span>`;
  const SEED=seedSet(ROWS);
  const view=ROWS.map((r,i)=>[r,i]).filter(([r,i])=>{ const d=!!g(r); return ST.flt==='all'||(ST.flt==='seed'?SEED.has(i):ST.flt==='todo'?!d:d); });
  ctx.page(`<section class="watch spk">
    <h1>تحديد المتحدثين</h1>
    <p class="lead">لكل سطر حوار: من قاله؟ الترجمة لا تذكر المتحدثين، فاختر متحدثاً من الشريط ثم اضغط على أسطره (شيفت+ضغط يحدّد مدىً كاملاً). السطور بين علامتي تنصيص التي هي أفكار شخصية تُنسب لصاحب الفكرة.</p>
    <div class="cr-bar"><select id="sp-ep" aria-label="الحلقة">${nums.map(n=>`<option value="${n}"${n===ST.ep?' selected':''}>الحلقة ${n}${cs[n]?' — '+cs[n]+' محدَّد':''}</option>`).join('')}</select>
      <select id="sp-f" aria-label="تصفية"><option value="all"${ST.flt==='all'?' selected':''}>كل السطور</option><option value="todo"${ST.flt==='todo'?' selected':''}>غير المحدَّدة</option><option value="done"${ST.flt==='done'?' selected':''}>المحدَّدة</option>${SEED.size||ST.flt==='seed'?`<option value="seed"${ST.flt==='seed'?' selected':''}>ابدأ بهذه (${SEED.size})</option>`:''}</select>
      ${ST.v?`<label class="w-chk"><input type="checkbox" id="sp-ls"${ST.listen?' checked':''}> استمع ثم حدّد: الأسماء والأرقام تُسنَد للسطر الحالي</label><label class="w-chk"><input type="checkbox" id="sp-au"${ST.auto?' checked':''}> شغّل السطر التالي تلقائياً</label>`:''}
      <label class="w-chk"><input type="checkbox" id="sp-adv"${ST.adv?' checked':''}> انتقل للسطر التالي بعد التحديد (وضع الشريط)</label>
      <span class="muted">${e?esc(ctx.title(e).replace(/^الحلقة\s*\d+\s*[—-]\s*/,'')):''}</span></div>
    <p class="sp-pg" id="sp-pg" role="status"></p>
    <div class="sp-dock" id="sp-dock">${ST.v?'<div class="sp-vwrap"><div id="sp-vslot" class="sp-vslot"></div><p class="sp-vh muted" id="sp-vh">R إعادة السطر · J/K السابق والتالي · مسافة تشغيل/إيقاف</p></div>':''}<div class="sp-side"><div class="sp-now" id="sp-now" role="group" aria-label="من على الشاشة عند السطر الحالي" hidden></div><div class="sp-cast" id="sp-cast" role="group" aria-label="من المتحدث؟ اختر اسماً">${CAST.map(chipHtml).join('')}${Object.keys(SPECIAL).map((id,k)=>chipHtml(id,CAST.length+k)).join('')}</div></div></div>
    <div class="nr-find sp-find"><input type="search" id="sp-q" placeholder="أضف شخصية أخرى إلى الشريط…" aria-label="أضف شخصية إلى شريط المتحدثين" autocomplete="off"><div class="nr-res" id="sp-res"></div></div>
    <p class="sp-vm" role="status">${vmsg} <button class="btn" type="button" id="sp-rv">أعِد حساب الاقتراحات الصوتية</button></p>
    <p class="sp-vm">تريد رفع الدقة بأقل عدد من الأسطر؟ <a href="#/voices">صفحة بصمات الأصوات</a> تختار لك الأسطر التي يحتار فيها المحرك في كل حلقة.</p>
    ${perHtml()}${calibHtml()}
    <p class="cr-act">${nVs?`<button class="btn" type="button" id="sp-accv">${VS&&VS.ai?'قبول كل «أظنه»':'قبول الاقتراحات الصوتية'} (${nVs})</button>`:''}${nSug?`<button class="btn" type="button" id="sp-acc">قبول الاقتراحات الآلية (${nSug})</button>`:''}<button class="btn" type="button" id="sp-clr">امسح تحديدات هذه الحلقة</button>
      <span class="muted">${ST.armed?'المحدَّد الآن: <b>'+esc(name(ST.armed))+'</b>':'اختر متحدثاً من الشريط أعلاه (مفاتيح 1–9)'}</span></p>
    <ol class="sp-list" id="sp-list">${view.map(([r,i])=>rowHtml(r,i)).join('')||'<li class="muted">لا شيء هنا.</li>'}</ol>
    <h2>ملف المتحدثين</h2>
    <p class="muted">صدّر ثم ضع الملف باسم <code dir="ltr">speakers.json</code> في <code dir="ltr">content/ANIME</code>: يقرؤه الموقع لكل الفريق (وما تحدّده محلياً يتقدّم عليه). يظهر المتحدث فوق الترجمة وفي نص الحلقة ويمكن البحث بحسب المتحدث في صفحة الحوار.</p>
    <p class="cr-tools"><button class="btn" id="sp-exp" type="button">تصدير المتحدثين (${Object.keys(merged()).length})</button>
      <label class="btn" for="sp-imp">استيراد ملف زميل<input id="sp-imp" type="file" accept="application/json,.json" hidden></label><span class="muted" id="sp-msg" role="status"></span></p>
  </section>`);
  { const slot=D.getElementById('sp-vslot'); if(slot&&ST.v) slot.appendChild(ST.box); }
  drawProg(); drawNow(); wire();
  if(ST.v&&!ST.v.dataset.init){ ST.v.dataset.init='1'; if(ROWS[ST.cur]) cueTo(ST.cur,false); }
}
function refreshRow(li){
  const i=+li.dataset.i, r=ROWS[i]; const t=document.createElement('div'); t.innerHTML=rowHtml(r,i); li.className=t.firstChild.className; li.querySelector('.sp-who').innerHTML=t.firstChild.querySelector('.sp-who').innerHTML; drawProg();
}
/* حفظ متحدث لسطر، مع ضبط علامة الراوي */
function put(r,id){ const w=W(), prev=g(r);
  setSp(r.n,r.t,id||'',r.h);
  if(r.dash) return;
  const kd=w.kindOf(r.n,r.t,r.x);
  if(id==='#n'){ if(kd!=='n') w.kindSet(r.n,r.t,r.x,'n'); }
  else if(id&&kd==='n') w.kindSet(r.n,r.t,r.x,'');          // فكرة/كلام شخصية لا راوٍ
  else if(!id&&prev==='#n'&&kd==='n') w.kindSet(r.n,r.t,r.x,w.nextKind(r.n,r.t,r.x));
}
function assign(li,id){ const i=+li.dataset.i, r=ROWS[i];
  put(r,id); refreshRow(li); }
function advance(li){ if(!ST.adv) return; let n=li.nextElementSibling; while(n&&n.classList.contains('done')) n=n.nextElementSibling; if(n){ seeRow(n); n.querySelector('.sp-x').focus({preventScroll:true}); } }
function wire(){
  const R=D.querySelector('.spk'); if(!R) return; const E=X().E;
  const msg=t=>{ const m=R.querySelector('#sp-msg'); if(m) m.textContent=t; };
  R.querySelector('#sp-ep').addEventListener('change',ev=>{ ST.ep=+ev.target.value; ST.last=-1; ST.cur=-1; Promise.all([loadVoice(ST.ep),loadEnds(ST.ep),loadV2(ST.ep)]).then(ensureBank).then(draw); window.scrollTo(0,0); try{ history.replaceState(null,'','#/speakers/'+ST.ep); }catch(_){ } });
  R.querySelector('#sp-f').addEventListener('change',ev=>{ ST.flt=ev.target.value; draw(); });
  R.querySelector('#sp-adv').addEventListener('change',ev=>{ ST.adv=ev.target.checked; });
  { const a=R.querySelector('#sp-ls'); if(a) a.addEventListener('change',ev=>{ ST.listen=ev.target.checked; const y=scrollY; draw(); scrollTo(0,y); }); const b=R.querySelector('#sp-au'); if(b) b.addEventListener('change',ev=>{ ST.auto=ev.target.checked; }); }
  R.querySelector('.sp-side').addEventListener('click',ev=>{ const b=ev.target.closest('.sp-c'); if(!b) return; if(ST.listen&&ST.v){ assignCur(b.dataset.id); return; } ST.armed=ST.armed===b.dataset.id?'':b.dataset.id; const y=scrollY; draw(); scrollTo(0,y); });
  R.querySelector('#sp-q').addEventListener('keydown',ev=>ev.stopPropagation());
  R.querySelector('#sp-q').addEventListener('input',ev=>{ const k=X().norm(ev.target.value); const box=R.querySelector('#sp-res'); if(!k||k.length<2){ box.innerHTML=''; return; }
    const rs=Object.values(E).filter(e=>e&&e.ty==='character'&&e.ar&&e.ar.n&&X().norm(e.ar.n+' '+e.id).includes(k)).sort((a,b)=>(b.ni||0)-(a.ni||0)).slice(0,8);
    box.innerHTML=rs.length?rs.map(e=>`<button type="button" class="nr-ent" data-a="addc" data-id="${esc(e.id)}"><span class="who-th">${X().thumb(e,'who-img')}</span><span class="nr-en"><b>${esc(X().title(e))}</b><small class="muted">${esc(e.id)}</small></span></button>`).join(''):'<p class="muted">لا نتائج.</p>'; });
  R.querySelector('#sp-res').addEventListener('click',ev=>{ const b=ev.target.closest('[data-a="addc"]'); if(!b) return; ST.extra=[b.dataset.id,...ST.extra.filter(x=>x!==b.dataset.id)].slice(0,8); const ex=getEx(); try{ LS.setItem(EXKEY,JSON.stringify([b.dataset.id,...ex.filter(x=>x!==b.dataset.id)].slice(0,12))); }catch(_){ } ST.armed=b.dataset.id; draw(); });
  R.querySelector('#sp-list').addEventListener('click',ev=>{
    const li=ev.target.closest('.sp-r'); if(!li) return; const i=+li.dataset.i, r=ROWS[i];
    const a=ev.target.closest('[data-a]'); if(!a) return;
    if(a.dataset.a==='clr'){ assign(li,''); return; }
    if(a.dataset.a==='acc'){ assign(li,SUG[sk(r)]||(VS&&VS.sug&&VS.sug[sk(r)])||(aiOf(r.n,sk(r))||{}).id); advance(li); return; }
    if(a.dataset.a==='pick'){ assign(li,a.dataset.id); advance(li); return; }
    if(a.dataset.a==='play'){ setCur(i,true,true); return; }
    if(a.dataset.a==='set'&&ST.listen&&ST.v){ setCur(i,true,true); return; }
    if(a.dataset.a==='set'){ if(!ST.armed){ msg('اختر متحدثاً من الشريط أعلاه أولاً.'); return; }
      if(ev.shiftKey&&ST.last>=0){ const [lo,hi]=[Math.min(ST.last,i),Math.max(ST.last,i)]; R.querySelectorAll('.sp-r').forEach(x=>{ const j=+x.dataset.i; if(j>=lo&&j<=hi) assign(x,ST.armed); }); ST.last=i; return; }
      const cur=g(r); assign(li,cur===ST.armed?'':ST.armed); ST.last=i; if(cur!==ST.armed) advance(li); }
  });
  R.querySelector('#sp-rv').addEventListener('click',async()=>{ const y=scrollY; await ensureBank(); draw(); scrollTo(0,y); });
  R.querySelector('#sp-accv')&&R.querySelector('#sp-accv').addEventListener('click',()=>{ const sg=Object.assign({},VS&&VS.sug||{}); let c=0; ROWS.forEach((r,i)=>{ const s=sg[sk(r)]; if(s&&!g(r)&&!SUG[sk(r)]){ const li=R.querySelector('.sp-r[data-i="'+i+'"]'); if(li){ assign(li,s); c++; } } }); msg('قُبل '+c+' اقتراحاً صوتياً. اضغط «أعِد حساب» لتحديث الاقتراحات.'); });
  R.querySelector('#sp-acc')&&R.querySelector('#sp-acc').addEventListener('click',()=>{ let c=0; ROWS.forEach(r=>{ const s=SUG[sk(r)]; if(s&&!g(r)){ const li=R.querySelector('.sp-r[data-i="'+ROWS.indexOf(r)+'"]'); if(li){ assign(li,s); c++; } } }); msg('قُبل '+c+' اقتراحاً.'); });
  R.querySelector('#sp-clr').addEventListener('click',()=>{ if(!ROWS.some(r=>g(r))) return; if(!confirm('تمسح كل تحديدات الحلقة '+ST.ep+' على هذا المتصفح؟')) return; ROWS.forEach(r=>{ if(g(r)) setSp(r.n,r.t,'',r.h); }); const y=scrollY; draw(); scrollTo(0,y); });
  R.querySelector('#sp-exp').addEventListener('click',()=>{ exportFile(); msg('نُزّل الملف.'); });
  R.querySelector('#sp-imp').addEventListener('change',async ev=>{ const f=ev.target.files&&ev.target.files[0]; if(!f) return;
    try{ const j=JSON.parse(await f.text()); if(!j||typeof j.episodes!=='object') throw 0; const l=local(); let c=0;
      Object.keys(j.episodes).forEach(n=>Object.keys(j.episodes[n]||{}).forEach(t=>{ const id=j.episodes[n][t]; if(id&&(SPECIAL[id]||E[id])&&/^\d+(\.\d+)?b?$/.test(t)){ l[n+'|'+(+t.replace('b','')).toFixed(1)+(t.slice(-1)==='b'?'b':'')]=id; c++; } }));
      putLocal(l); draw(); const m=D.querySelector('#sp-msg'); if(m) m.textContent='دُمج '+c+' سطراً.'; }catch(_){ msg('الملف ليس ملف متحدثين صالحاً.'); } });
}
function onKey(ev){ if(!D.querySelector('.spk')){ D.removeEventListener('keydown',onKey); return; }
  if(ev.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return; if(ev.ctrlKey||ev.metaKey||ev.altKey) return;
  if(ST.v&&ev.target&&ev.target.tagName!=='VIDEO'){ const k=ev.key.toLowerCase();
    if(k==='r'||k==='ق'){ cueTo(ST.cur,true); ev.preventDefault(); return; }
    if(k==='k'||k==='ل'){ if(ST.cur+1<ROWS.length) setCur(ST.cur+1,true); ev.preventDefault(); return; }
    if(k==='j'||k==='ت'){ if(ST.cur>0) setCur(ST.cur-1,true); ev.preventDefault(); return; }
    if(ev.key===' '&&!/^(BUTTON|A)$/.test(ev.target.tagName)){ ST.stop=0; if(ST.v.paused) ST.v.play().catch(()=>{}); else ST.v.pause(); ev.preventDefault(); return; } }
  if(/^[1-9]$/.test(ev.key)&&ST.listen&&ST.v){ const all=[...CAST,...Object.keys(SPECIAL)]; const id=all[+ev.key-1]; if(id){ assignCur(id); ev.preventDefault(); } return; }
  if(/^[1-9]$/.test(ev.key)){ const all=[...CAST,...Object.keys(SPECIAL)]; const id=all[+ev.key-1]; if(id){ ST.armed=ST.armed===id?'':id; const y=scrollY; draw(); scrollTo(0,y); ev.preventDefault(); } } }
async function view(a){
  const w=W(), ctx=X(); await w.load(); await load();
  const man=w.man(), nums=Object.keys(man.episodes).filter(n=>man.episodes[n].vtt).map(Number).sort((x,y)=>x-y);
  if(!nums.length){ ctx.page('<section class="watch spk"><h1>تحديد المتحدثين</h1><div class="w-empty"><h2>لا توجد ترجمة مفهرسة بعد</h2><p>شغّل <code dir="ltr">python scripts/extract_subs.py</code> من جذر المشروع.</p></div></section>'); return; }
  ctx.page('<section class="watch spk"><h1>تحديد المتحدثين</h1><p class="muted">يُفهرس الحوار…</p></section>');
  ST.idx=await DL().build(); MT=await DL().matcher(); ST.extra=[]; await loadCalib(); if(window.HXH_SEEN) await HXH_SEEN.load();
  const cs=counts(); const want=parseInt(a,10);
  ST.ep=nums.includes(want)?want:(ST.ep&&nums.includes(ST.ep)?ST.ep:(nums.find(n=>!cs[n])||nums[0]));
  document.addEventListener('keydown',onKey); await Promise.all([loadVoice(ST.ep),loadEnds(ST.ep),loadV2(ST.ep)]); await ensureBank(); ST.cur=-1; draw();
}
window.EXTRA=window.EXTRA||{}; window.EXTRA.speakers=view;
})();
