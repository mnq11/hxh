/* discover.js — صفحات الاكتشاف: #/quiz (اختبار الماء) و #/compare (مقارنة شخصيتين).
   يُحمَّل بعد lore.js. بلا اعتماديات. البيانات من HXH_CTX وdata/edges.json وdata/lore.json (تحميل كسول). */
(function(){'use strict';
const X=()=>window.HXH_CTX, U=()=>window.HXH_UI;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOIMG=/[?&]noimg\b/.test(location.search)||(()=>{try{return localStorage.getItem('hxh_noimg')==='1'}catch(_){return false}})();
const ENH='Enhancement',TRA='Transmutation',EMI='Emission',MAN='Manipulation',CON='Conjuration',SPE='Specialization';
const RING=()=>U().RING, AR=()=>U().AR, VAR=()=>U().VAR;
const col=t=>`var(${VAR()[t]})`;
const ic=(n,c='i')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const nenIc=(t,sz)=>`<svg class="dz-ni" ${sz?`width="${sz}" height="${sz}" `:''}viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#n-${t}"/></svg>`;
function hue(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360}
const known=t=>RING().includes(t);
const plural=(n,one,two,few,many)=>n===1?one:n===2?two:(n>=3&&n<=10)?`${n} ${few}`:`${n} ${many}`;
const stepsTxt=n=>plural(n,'خطوة واحدة','خطوتان','خطوات','خطوة');

/* صورة/أفاتار: الصورة اختيارية (تُسقَط بهدوء إن لم تتوفر) */
function av(e,cls){
  const c=X(), nm=c.title(e), ch=([...nm.replace(/[^\p{L}\p{N}]/gu,'')][0])||'?';
  const h=hue(e.id), nc=e.nen&&known(e.nen)?col(e.nen):null;
  const c1=nc||`hsl(${h} 45% 38%)`, c2=`hsl(${(h+40)%360} 40% 22%)`;
  const im=!NOIMG&&c.pickImg(e);
  const th=im?c.imgThumb(im):'', rm=im?c.remoteThumb(im):'';
  return `<span class="dz-av${im?' has-img':''} ${cls||''}" style="--c1:${c1};--c2:${c2}" aria-hidden="true">${esc(ch)}${im?`<img src="${esc(th)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgOnErr(this)"${th!==rm?` data-r="${esc(rm)}"`:''}>`:''}</span>`;
}
const nenName=t=>known(t)?AR()[t]:'غير معروف';
function nenTag(e){ return known(e.nen)?`<span class="tag nen" style="background:${col(e.nen)}">${esc(AR()[e.nen])}</span>`:`<span class="tag">النوع غير معروف</span>`; }
function statusTag(e){
  const s=(e.st||'').toLowerCase(); if(!s) return '';
  if(s.startsWith('deceased')) return '<span class="tag dead">متوفّى</span>';
  if(s.startsWith('alive')) return '<span class="tag alive">حيّ</span>';
  return '<span class="tag">الحالة غير معروفة</span>';
}
const EXTRA_REG=o=>{ window.EXTRA=Object.assign(window.EXTRA||{},o); };

/* ═══════════════════════════ اختبار الماء ═══════════════════════════ */
/* لكل خيار: [النص، النوع الأساسي (3 نقاط)، النوع الثانوي (نقطة)] — السؤال الأخير فاصل التعادل ولكل خيار فيه نوع واحد. */
const Q=[
 {q:'تبدأ مسابقة عدو طويلة بلا شرح، وخلفك مئات المتسابقين. ماذا تفعل؟',o:[
  ['أركض بإيقاع ثابت لا أغيّره مهما حدث، فالمسافة تُقطع بالمداومة.',ENH,CON],
  ['أبدّل إيقاعي كل حين وأجرّب الممرات الجانبية لعلّي أجد طريقاً مختصراً.',TRA,SPE],
  ['أنطلق بأقصى سرعتي من البداية، ويزعجني كل من يبطئ أمامي.',EMI,ENH],
  ['أقدّر المسافة من إشارات المرافقين وأوزّع جهدي على مراحل.',MAN,CON]]},
 {q:'وصلك جهاز غريب بلا دليل استخدام. كيف تتعامل معه؟',o:[
  ['أفكّه وأرسم أجزاءه، وأصنع لنفسي نسخة مبسطة أفهمها.',CON,SPE],
  ['أضغط كل زر وأجرّب حتى أفهمه بالممارسة.',ENH,TRA],
  ['أضعه جانباً ثم أستعمله لاحقاً بطريقة لم يقصدها صانعه.',SPE,TRA],
  ['أبحث عن الترتيب المنطقي لخطواته وأدوّنه.',MAN,CON]]},
 {q:'اكتشفت أن صديقاً كذب عليك في أمر صغير. ما ردّك؟',o:[
  ['أواجهه في الحال وبانفعال، ثم أنسى الموضوع سريعاً.',EMI,ENH],
  ['أجمع المعطيات وأحاوره بهدوء حتى تتضح الصورة.',MAN,SPE],
  ['أمزح معه مزحة ماكرة أكشف بها كذبته دون مواجهة.',TRA,MAN],
  ['أصمت وأعيد تقدير علاقتنا بعيداً عنه.',SPE,CON]]},
 {q:'دخلتَ ممراً ضيقاً وإذا بهالة عدائية تملؤه من شخص لا تراه بعد. ما شعورك؟',o:[
  ['أثبت مكاني وأتقدم، فالتراجع لا يعنيني.',ENH,EMI],
  ['أتوتر وأتخيل كل ما قد يحدث، وأجهّز نفسي لكل احتمال.',CON,EMI],
  ['أردّ بتحدٍّ فوري يملأ الممر بدوري.',EMI,TRA],
  ['أبتسم وأتصرف كأن شيئاً لم يكن، وأراقب ردّ فعله.',TRA,SPE]]},
 {q:'تخطط لرحلة مع أصدقائك. ما دورك الطبيعي؟',o:[
  ['أعدّ الجدول وأوزّع المهام على الجميع.',MAN,ENH],
  ['أقترح وجهة غريبة لم تخطر لأحد.',SPE,TRA],
  ['أجهّز التفاصيل الصغيرة: القوائم والبدائل والحقائب.',CON,MAN],
  ['أحمّس الجميع وأرسل الدعوات وأملأ المجموعة حماساً.',EMI,TRA]]},
 {q:'أمامك شهر واحد لتتعلم مهارة جديدة. كيف تبدأ؟',o:[
  ['تمرين يومي متكرر بلا تعقيد حتى تثبت.',ENH,TRA],
  ['أحوّلها إلى لعبة وتحدٍّ مع نفسي كي لا أملّ.',TRA,EMI],
  ['أصنع أدواتي أولاً: بطاقات ومخططات وملاحظات منظمة.',CON,MAN],
  ['أتعلمها بطريقتي الخاصة ولو خالفت المنهج المعتاد.',SPE,ENH]]},
 {q:'اختلف فريقك على أي طريق يسلك. ماذا تفعل؟',o:[
  ['أقنعهم بالحجج وأقترح تسوية تناسب الجميع.',MAN,EMI],
  ['أرفع صوتي بما أراه حتى يُسمع رأيي.',EMI,ENH],
  ['أقول: سأسبقكم وأريكم بنفسي.',ENH,SPE],
  ['أطرح فكرة ثالثة غير متوقعة تحلّ الخلاف.',TRA,MAN]]},
 {q:'تخيّم وحدك في غابة غريبة وتسمع حفيفاً قريباً في الليل. ما ردّ فعلك؟',o:[
  ['أتخيل أسوأ احتمال وأقبض على أقرب أداة.',CON,EMI],
  ['أصغي إلى حدسي، فغالباً أعرف إن كان خطراً أم لا.',SPE,CON],
  ['أنهض لأتفقد مصدر الصوت مباشرة.',ENH,EMI],
  ['أراقب أولاً وأخمّن مصدره من نمطه وإيقاعه.',MAN,SPE]]},
 {q:'مدحك شخص أمام الآخرين. كيف تتصرف؟',o:[
  ['أعلّق بمزحة تقلب الموقف وتخفف الحرج.',TRA,CON],
  ['أشكره ببساطة وأعود إلى ما كنت أفعله.',ENH,SPE],
  ['أقول شكراً بحماس وأردّ له المديح مضاعفاً.',EMI,TRA],
  ['أبتسم ابتسامة غامضة ولا أعلّق بشيء.',SPE,MAN]]},
 {q:'وجدت في كتاب قديم خريطة لكنز مخبوء. ماذا تفعل؟',o:[
  ['أنطلق وحدي ولا أخبر أحداً بوجهتي.',SPE,ENH],
  ['أخبر أصدقائي فوراً وننطلق معاً بلا انتظار.',EMI,TRA],
  ['أتحقق من صحتها وأقارنها بخرائط أخرى قبل أي خطوة.',MAN,CON],
  ['أنسخها وأجهّز لوازم دقيقة لكل احتمال.',CON,TRA]]},
 {q:'تغيّرت خطتك فجأة وانقلب يومك. ماذا يحدث داخلك؟',o:[
  ['أتأقلم بسرعة وأحوّل الفوضى إلى فرصة طريفة.',TRA,EMI],
  ['أعيد ترتيب جدولي وأمسك بما تبقى من اليوم.',MAN,CON],
  ['أتضايق وأقلق قليلاً، ثم أعدّ خطة بديلة مفصلة.',CON,EMI],
  ['أكمل ما أستطيع بعزم ولا أضيّع وقتاً في التفكير.',ENH,SPE]]},
 {q:'السؤال الأخير، ثقْ بحدسك: لو كان لك أمنية واحدة ليوم عادي، فما هي؟',tie:true,o:[
  ['أن أصير أقوى بخطوة واحدة عن الأمس.',ENH],
  ['أن أفاجئ أحداً بأمر ظريف لم يتوقعه.',TRA],
  ['أن أقول ما في قلبي بلا تردد.',EMI],
  ['أن أرتّب كل ما حولي كما أريد.',MAN],
  ['أن أصنع شيئاً جديداً بيدي من العدم.',CON],
  ['أن أمضي يومي بطريقتي وحدي.',SPE]]}
].map(x=>({q:x.q,tie:!!x.tie,o:x.o.map(a=>({t:a[0],p:a[1],s:a[2]||null}))}));

/* وصف كل نوع بصياغتنا (ترفيهي) — الحقائق القصصية فقط ما ورد في القصة */
const TYPE_TXT={
 [ENH]:{name:'المعزِّز',line:'تفضّل الطريق المباشر وتتقدم بثبات. تحب أن ترى أثر جهدك في يدك قبل أن تراه على الورق، وبساطتك قوتك: لا تحتاج إلى حيل كثيرة ما دامت الأساسيات متقنة.',care:'قد ينفعك أن تلتفت أحياناً إلى التفاصيل الدقيقة التي لا تكفيها القوة وحدها.',fact:'في القصة يقوّي المعزِّز ما يملكه أصلاً: جسده أو سلاحه.'},
 [TRA]:{name:'المحوِّل',line:'تتقلب بين المزاج والخطة بسرعة وتحوّل أي موقف إلى لعبة. خفّتك سلاحك؛ فلا يعرف الناس ماذا ستفعل بعد لحظة، وربما لا تعرف أنت أيضاً.',care:'احذر أن يلتبس جِدّك بمزاحك على من يحتاجك في أمر جاد.',fact:'في القصة يجعل المحوِّل أوراه تحاكي خاصية مادة أخرى كالكهرباء.'},
 [EMI]:{name:'المطلِق',line:'صريح ومندفع: ما في صدرك يخرج سريعاً ويصل بعيداً. حماسك معدٍ، وغضبك سريع الاشتعال سريع الانطفاء، وتعمل أفضل حين توجّه طاقتك إلى هدف واضح.',care:'جرّب أن تتمهل لحظة قبل الإطلاق، فبعض الأشياء لا تعود إليك بعد أن تنطلق.',fact:'في القصة يفصل المطلِق أوراه عن جسده ويرسلها بعيداً.'},
 [MAN]:{name:'المتحكِّم',line:'تحب أن ترى الخيوط كلها: تضبط المتغيرات بصبر وتقنع بالمنطق قبل القوة. قوتك في الترتيب وطول النفس.',care:'كثرة الحساب قد تفوّت عليك لحظة تتطلب أن تترك الأمور تجري.',fact:'في القصة كثير من قدرات التحكّم قائم على شروط محددة: لمسة أو إبرة أو كلمة.'},
 [CON]:{name:'المجسِّد',line:'عقلك ورشة صغيرة: ترى الشيء قبل أن يوجد وتصقله بتفصيل دقيق. حساسيتك تلتقط ما يفوت غيرك، وقلقك يدفعك إلى الاستعداد.',care:'الصورة التي في رأسك تكتمل بالتجربة لا بالتخيّل وحده.',fact:'في القصة يحوّل المجسِّد الأورا إلى مادة لها وجود فيزيائي.'},
 [SPE]:{name:'المتخصِّص',line:'تسلك طريقك الخاص ولا تدخل في القوالب بسهولة. قد تبدو غامضاً وجذاباً معاً، وتفضل الحدس على الخريطة.',care:'حتى المختلف يحتاج إلى من يفهمه، فاترك لمن حولك بعض المفاتيح.',fact:'في القصة التخصّص استثناء في قاعدة النسب: لا يُتعلَّم جزئياً.'}
};

const QS={i:0,a:[],started:false};          // تقدّم الاختبار في الذاكرة فقط
const done=()=>QS.a.length>=Q.length&&QS.a.every(v=>v!=null);

function scoreOf(ans){
  const R=RING(), s={}, prim={}; R.forEach(t=>{s[t]=0;prim[t]=0;});
  ans.forEach((oi,qi)=>{ const o=Q[qi].o[oi]; if(!o) return; s[o.p]+=3; prim[o.p]++; if(o.s) s[o.s]+=1; });
  const last=Q[Q.length-1].o[ans[Q.length-1]]; const lastT=last?last.p:null;
  /* ترتيب: الدرجة، ثم عدد المرات التي كان فيها الخيار الأول، ثم إجابة السؤال الأخير، ثم ترتيب الدائرة */
  const order=[...R].sort((x,y)=>s[y]-s[x]||prim[y]-prim[x]||((y===lastT)-(x===lastT))||R.indexOf(x)-R.indexOf(y));
  let tie=null; const [a,b]=order;
  if(s[a]===s[b]) tie={a,b,how:prim[a]!==prim[b]?'prim':(lastT===a||lastT===b)?'last':'ring'};
  const total=R.reduce((n,t)=>n+s[t],0)||1;
  /* نسب تجمع إلى 100 بطريقة أكبر الباقي */
  const raw=R.map(t=>({t,v:s[t]/total*100})); raw.forEach(r=>{r.f=Math.floor(r.v);});
  let rest=100-raw.reduce((n,r)=>n+r.f,0); [...raw].sort((x,y)=>(y.v-y.f)-(x.v-x.f)).slice(0,rest).forEach(r=>r.f++);
  const share=Object.fromEntries(raw.map(r=>[r.t,r.f]));
  return {s,prim,order,tie,share,max:Math.max(...Object.values(s))||1};
}

function radarSvg(res,top){
  const R=RING(), cx=180, cy=168, r=104, pts=t=>{ const i=R.indexOf(t), a=-Math.PI/2+i*Math.PI/3; return [Math.cos(a),Math.sin(a)]; };
  const ring=k=>R.map(t=>{const [x,y]=pts(t);return `${(cx+x*r*k).toFixed(1)},${(cy+y*r*k).toFixed(1)}`}).join(' ');
  const val=R.map(t=>{const [x,y]=pts(t), f=.1+.9*(res.s[t]/res.max);return `${(cx+x*r*f).toFixed(1)},${(cy+y*r*f).toFixed(1)}`}).join(' ');
  const lab=R.map(t=>{const [x,y]=pts(t), lx=cx+x*(r+20), ly=cy+y*(r+20)+(y>.3?10:y<-.3?-2:4), an=Math.abs(x)<.2?'middle':x>0?'start':'end';
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${an}" class="${t===top?'on':''}">${esc(AR()[t])} \u200E${res.share[t]}%</text>`;}).join('');
  const dots=R.map(t=>{const [x,y]=pts(t), f=.1+.9*(res.s[t]/res.max);return `<circle cx="${(cx+x*r*f).toFixed(1)}" cy="${(cy+y*r*f).toFixed(1)}" r="${t===top?7:5}" fill="${col(t)}" stroke="var(--edge)" stroke-width="2"/>`}).join('');
  return `<svg class="qz-radar" viewBox="0 0 360 336" role="img" aria-label="مخطط ميولك الستة على دائرة النن: ${R.map(t=>`${AR()[t]} ${res.share[t]}%`).join('، ')}">
    <g fill="none" stroke="var(--line)" stroke-width="1.5">${[.34,.67,1].map(k=>`<polygon points="${ring(k)}"/>`).join('')}${R.map(t=>{const [x,y]=pts(t);return `<line x1="${cx}" y1="${cy}" x2="${(cx+x*r).toFixed(1)}" y2="${(cy+y*r).toFixed(1)}"/>`}).join('')}</g>
    <g class="qz-rd"><polygon points="${val}" fill="color-mix(in srgb,${col(top)} 32%,transparent)" stroke="${col(top)}" stroke-width="3.5" stroke-linejoin="round"/>${dots}</g>
    <g class="lab">${lab}</g></svg>`;
}

function quiz(){
  document.title='اختبار الماء — مرجع هنتر × هنتر';
  const c=X(), U_=U(), E=c.E;
  c.page(`<div class="crumbs"><a href="#/">الرئيسية</a> › أدوات › اختبار الماء</div>
  <h1>اختبار الماء <small>أيّ نوع نن أنت؟</small></h1>
  <p class="lead">اثنا عشر موقفاً قصيراً من عالم القصة ومن حياتك اليومية. اختر ما تفعله فعلاً لا ما تتمنى أن تفعله، ثم شاهد الماء في الكأس وهو يتغير لنوعك.</p>
  <p class="note" id="qz-note"><b>للتسلية فقط:</b> هذا اختبار ترفيهي مستوحى من ادعاء هيسوكا في القصة بأن لكل نوع طبعاً غالباً، وهو نفسه أقرّ بأن اختباره ليس أوثق من تخمين الطباع من الأبراج أو فصائل الدم. ليس اختباراً علمياً ولا نفسياً ولا يقيّم شخصيتك، والنن في القصة خيال.</p>
  <section id="qz" class="qz" aria-label="اختبار الماء"></section>`);
  const host=$('#qz'); if(!host) return;
  const R=()=>RING();

  function drawQ(focus){
    const i=QS.i, q=Q[i], n=Q.length, sel=QS.a[i];
    host.innerHTML=`<div class="qz-top"><div class="qz-prog" role="progressbar" aria-label="التقدم في الاختبار" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i}" aria-valuetext="السؤال ${i+1} من ${n}"><i style="width:${(i/n*100).toFixed(1)}%"></i></div><span class="qz-cnt" dir="ltr" aria-hidden="true">${i+1} / ${n}</span></div>
    <form class="qz-card" novalidate>
      <fieldset><legend id="qz-lg"><small>السؤال ${i+1} من ${n}${q.tie?' · فاصل التعادل':''}</small>${esc(q.q)}</legend>
      <div class="qz-opts">${q.o.map((o,k)=>`<label class="qz-opt"><input type="radio" name="q${i}" value="${k}"${sel===k?' checked':''}><span class="mk" aria-hidden="true"></span><span class="tx">${esc(o.t)}</span><kbd aria-hidden="true">${k+1}</kbd></label>`).join('')}</div></fieldset>
      <div class="qz-nav"><button type="button" class="btn" id="qz-prev"${i===0?' disabled':''}>${ic('i-arrow')}السابق</button>
        <button type="submit" class="btn primary" id="qz-next"${sel==null?' disabled':''}>${i===n-1?'اعرض نتيجتي':'التالي'}</button></div>
      <p class="qz-hint muted">بلوحة المفاتيح: الأسهم للتنقل بين الخيارات، والأرقام 1 إلى ${q.o.length} للاختيار، وEnter للمتابعة.</p>
    </form>`;
    const form=$('form',host);
    const go=()=>{ if(QS.a[i]==null) return; if(i<n-1){ QS.i=i+1; drawQ(true); } else { QS.i=n; drawR(true); } };
    const pick=k=>{ QS.a[i]=k; const r=$$('input',form)[k]; if(r) r.checked=true; $('#qz-next').disabled=false; };
    form.addEventListener('change',e=>{ if(e.target.name==='q'+i){ pick(+e.target.value); } });
    /* النقر/اللمس يتابع تلقائياً بعد لحظة؛ لوحة المفاتيح لا تتابع (حتى لا تُفاجأ أثناء التنقل بالأسهم) */
    let auto=0;
    form.addEventListener('click',e=>{ const l=e.target.closest('.qz-opt'); if(!l||e.target.tagName==='INPUT'||e.detail===0) return; clearTimeout(auto); auto=setTimeout(()=>{ if(host.contains(form)&&QS.a[i]!=null&&QS.i===i) go(); },reduced()?60:380); });
    form.addEventListener('submit',e=>{ e.preventDefault(); clearTimeout(auto); go(); });
    $('#qz-prev').addEventListener('click',()=>{ clearTimeout(auto); if(QS.i>0){ QS.i=i-1; drawQ(true); } });
    /* اختصار الأرقام: على مستوى الصفحة ما دام هذا السؤال معروضاً، ويتجاهل الحقول النصية والنوافذ المفتوحة */
    const onKey=e=>{
      if(!document.body.contains(form)){ document.removeEventListener('keydown',onKey); return; }
      if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented) return;
      const t=e.target; if(t&&(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&t.type!=='radio')||t.isContentEditable)) return;
      if(($('#pal')&&$('#pal').classList.contains('open'))||($('#drawer')&&$('#drawer').classList.contains('open'))) return;
      if(/^[1-9]$/.test(e.key)&&+e.key<=q.o.length){ e.preventDefault(); clearTimeout(auto); const r=$$('input',form)[+e.key-1]; r.checked=true; r.focus(); pick(+e.key-1); }
    };
    document.addEventListener('keydown',onKey);
    QS.started=true;
    if(focus){ const lg=$('#qz-lg',host); lg.setAttribute('tabindex','-1'); lg.focus({preventScroll:true}); host.scrollIntoView({block:'nearest',behavior:'auto'}); }
  }

  function drawR(focus){
    const res=scoreOf(QS.a), top=res.order[0], second=res.order[1], tt=TYPE_TXT[top], U2=U_;
    const chars=Object.values(E).filter(e=>e.ty==='character'&&e.nen===top).sort((a,b)=>c.importance(b)-c.importance(a)).slice(0,6);
    const pc=t=>{ const p=U2.pct(top,t); return p==null?'استثناء':p+'%'; };
    const near=R().filter(t=>t!==top).map(t=>`<li style="--c:${col(t)}"><i></i><b>${esc(AR()[t])}</b><span>${pc(t)}</span></li>`).join('');
    const p12=U2.pct(top,second);
    const pair=top===SPE||second===SPE?`ميلك الثاني هو ${AR()[second]}، والتخصّص خارج حساب نسب الدائرة، فالعلاقة بين النوعين لا تُقاس بالنسب.`
      :p12===80?`ميلك الثاني هو ${AR()[second]}، وهو مجاور لنوعك على الدائرة (80%): مزيج منسجم.`
      :p12===60?`ميلك الثاني هو ${AR()[second]}، وتفصله عن نوعك خطوة واحدة على الدائرة (60%).`
      :`ميلك الثاني هو ${AR()[second]}، وهو المقابل لنوعك على الدائرة (40%): مزيج غير مألوف، وتلك مفاجأة تستحق الانتباه.`;
    const tieTxt=res.tie?`تعادل ${AR()[res.tie.a]} و${AR()[res.tie.b]} في الدرجات، فحسمناه ${res.tie.how==='prim'?'بعدد المرات التي كان فيها خيارك الأول من هذا النوع':res.tie.how==='last'?'بإجابتك في السؤال الأخير':'بترتيب الدائرة (التعزيز أولاً ثم التحويل فالإطلاق فالتحكّم فالتخصّص فالتجسيد)'}.`:'';
    host.innerHTML=`<article class="qz-res" style="--c:${col(top)}" aria-labelledby="qz-rt">
      <div class="qz-hero"><div class="qz-badge">${nenIc(top,34)}</div>
        <div><p class="kick">نوعك الغالب</p><h2 id="qz-rt" tabindex="-1">${esc(AR()[top])} <small dir="ltr">${top}</small></h2>
        <p class="qz-sh"><b>${res.share[top]}%</b> من ميولك · ${esc(tt.name)}</p></div></div>
      <p class="lead qz-line">${esc(tt.line)}</p>
      <p class="qz-care"><b>تنبيه ودّي:</b> ${esc(tt.care)}</p>
      <p class="qz-fact muted">${esc(tt.fact)} اختبار الماء لهذا النوع: ${esc(U2.WATER[top])}.</p>
      ${tieTxt?`<p class="note">${esc(tieTxt)}</p>`:''}
    </article>
    <h2>ميولك الستة</h2>
    <div class="qz-two">
      <div class="box qz-box">${radarSvg(res,top)}</div>
      <div class="box qz-box"><ul class="qz-bars" aria-label="نسب الميول">${R().map(t=>`<li style="--c:${col(t)}"><span class="nm">${esc(AR()[t])}</span><span class="qb"><i style="width:${Math.max(3,Math.round(res.s[t]/res.max*100))}%"></i></span><b>${res.share[t]}%</b></li>`).join('')}</ul>
        <p class="muted qz-sm">هذه نسب ميل إجاباتك نحو كل طبع، لا قياس لقدرة فعلية. ${esc(pair)}</p></div>
    </div>
    <h2>اختبار الماء لنوعك</h2>
    <p class="muted">هكذا يتغير الماء في الكأس عند من يكون نوعه ${esc(AR()[top])}. مرّر فوق نوع آخر لترى ماءه ونسبة قربه من نوعك، واضغط عليه لفتح صفحته.</p>
    <div class="hexhero qz-hex" id="qz-hex"></div>
    <div class="box qz-near"><b>نوعك على دائرة النن</b> <span class="muted">(قاعدة القصة: نوعك الأصلي 100%، والمجاور 80%، وما بعده بخطوة 60%، والمقابل 40%؛ والتخصّص استثناء لا يُتعلَّم جزئياً)</span>
      <ul class="qz-nearl">${near}</ul></div>
    <h2>${chars.length?`شخصيات من نوعك (${esc(AR()[top])})`:'شخصيات من نوعك'}</h2>
    ${chars.length?`<div class="qz-chars">${chars.map(e=>`<a class="qz-ch" href="${c.href(e.id)}" style="--c:${col(top)}">${av(e)}<span class="nm">${esc(c.title(e))}</span><span class="en" dir="ltr">${esc(e.id)}</span></a>`).join('')}</div>`:'<p class="muted">لا شخصيات موثّقة من هذا النوع.</p>'}
    <p class="muted qz-sm">الأبرز بحسب حضورهم في القصة. <a href="#/nen-type/${top}">صفحة ${esc(AR()[top])}</a> · <a href="#/nen">نظام النن</a></p>
    <div class="qz-acts"><button type="button" class="btn primary" id="qz-copy">انسخ نتيجتي</button><button type="button" class="btn" id="qz-redo">أعد الاختبار</button><button type="button" class="btn" id="qz-back">${ic('i-arrow')}راجع إجابتي الأخيرة</button><a class="btn" href="#/compare">قارن بين شخصيتين</a><span class="qz-st" id="qz-st" role="status"></span></div>`;
    const hx=$('#qz-hex'); if(hx&&U2.hexHero) U2.hexHero(hx,{base:top,auto:false});
    $('#qz-redo').addEventListener('click',()=>{ QS.i=0; QS.a=[]; drawQ(true); });
    $('#qz-back').addEventListener('click',()=>{ QS.i=Q.length-1; drawQ(true); });
    $('#qz-copy').addEventListener('click',async()=>{
      const txt=`اختبار الماء — مرجع هنتر × هنتر\nنوعي الغالب: ${AR()[top]} (${res.share[top]}%)\nميولي: ${res.order.map(t=>`${AR()[t]} ${res.share[t]}%`).join(' · ')}\n(اختبار ترفيهي لا علمي)\n${location.origin==='null'?'':location.origin}${location.pathname}#/quiz`;
      const st=$('#qz-st'); let ok=false;
      try{ await navigator.clipboard.writeText(txt); ok=true; }catch(_){ try{ const t=document.createElement('textarea'); t.value=txt; t.setAttribute('readonly',''); t.style.cssText='position:fixed;opacity:0'; document.body.appendChild(t); t.select(); ok=document.execCommand('copy'); t.remove(); }catch(__){} }
      st.textContent=ok?'تم نسخ نتيجتك.':'تعذّر النسخ تلقائياً، حدّد النتيجة وانسخها يدوياً.'; setTimeout(()=>{ if(st.isConnected) st.textContent=''; },3500);
    });
    if(focus){ const h=$('#qz-rt'); h.focus({preventScroll:true}); host.scrollIntoView({block:'start',behavior:'auto'}); }
  }
  if(done()) drawR(false); else { if(QS.i>=Q.length) QS.i=Q.length-1; drawQ(false); if(QS.started&&QS.i>0){ const nt=$('#qz-note'); if(nt) nt.insertAdjacentHTML('afterend','<p class="muted qz-resume" role="status">تابعنا من حيث توقفت في هذه الجلسة.</p>'); } }
}

/* ═══════════════════════════ مقارنة شخصيتين ═══════════════════════════ */
const IGN=new Set(['prev','next','in_arc','occupation','former_occupation','category_member_of']);
const PATH_TY=new Set(['character','group','location','item','fauna']);
/* اسم العلاقة عند السير من الأول إلى الثاني: [للاتجاه الأصلي، للاتجاه المعكوس] */
const REL_LBL={member_of:['ينتمي إلى','يضم'],former_member_of:['كان ينتمي إلى','ضمّ سابقاً'],has_member:['يضم','ينتمي إلى'],led_by:['بقيادة','يقود'],affiliated_with:['مرتبط بـ','مرتبط بـ'],
  located_in:['يقع في','يحوي'],contains:['يحوي','يقع في'],inhabited_by:['يسكنه','يسكن في'],based_in:['مقرّه في','مقرّ لـ'],capital:['عاصمته','عاصمة لـ'],
  owned_by:['مملوك لـ','يملك'],used_by:['يستخدمه','يستخدم'],controlled_by:['تحت سيطرة','يسيطر على'],has_fauna:['موطن لـ','يعيش في'],created_by:['صانعه','صنع']};
const REL_W={relative:0,led_by:.8,has_member:1,member_of:1,former_member_of:1.3,affiliated_with:1.6,owned_by:2,used_by:2,created_by:2,controlled_by:2,based_in:2.2,located_in:2.4,inhabited_by:2.4,contains:2.4,capital:2.4,has_fauna:2.6};
const KIN={father:'الأب',mother:'الأم',son:'الابن',daughter:'الابنة',brother:'الأخ','older brother':'الأخ الأكبر','younger brother':'الأخ الأصغر','oldest brother':'الأخ الأكبر','youngest brother':'الأخ الأصغر',sister:'الأخت','older sister':'الأخت الكبرى','younger sister':'الأخت الصغرى','half-brother':'الأخ غير الشقيق','half-sister':'الأخت غير الشقيقة',grandfather:'الجد',grandmother:'الجدة',grandson:'الحفيد',granddaughter:'الحفيدة',husband:'الزوج',wife:'الزوجة',uncle:'العم أو الخال',aunt:'العمة أو الخالة',cousin:'ابن العم أو الخال',nephew:'ابن الأخ أو الأخت',niece:'ابنة الأخ أو الأخت','half-uncle':'العم غير الشقيق','half-niece':'ابنة الأخ غير الشقيقة','half-nephew':'ابن الأخ غير الشقيق','twin sister':'التوأم','twin brother':'التوأم','great-great grandfather':'جد الجد','great-grandson':'حفيد الحفيد'};
const kinOf=rel=>{ const k=(rel.split(':')[1]||'').toLowerCase().trim(); return KIN[k]||null; };
const relW=r=>r.startsWith('relative')?0:(REL_W[r]!=null?REL_W[r]:3);
const MONTH=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

/* تحميل كسول مخزَّن */
let _G=null,_L=null;
const jget=u=>fetch(u).then(r=>{ if(!r.ok) throw new Error(`${u} (${r.status})`); return r.json(); });
function loadG(){ return _G||(_G=jget('data/edges.json').then(buildG).catch(e=>{ _G=null; throw e; })); }
function loadL(){ return _L||(_L=jget('data/lore.json').catch(e=>{ _L=null; throw e; })); }
function buildG(edges){
  const E=X().E, adj=new Map(), out=new Map(), inc=new Map();
  const add=(m,a,b,v)=>{ let x=m.get(a); if(!x){x=new Map();m.set(a,x);} let y=x.get(b); if(!y){y=[];x.set(b,y);} y.push(v); };
  for(const [a,b,r] of edges){
    if(!E[a]||!E[b]) continue;
    (out.get(a)||out.set(a,[]).get(a)).push([b,r]); (inc.get(b)||inc.set(b,[]).get(b)).push([a,r]);
    if(IGN.has(r)||!PATH_TY.has(E[a].ty)||!PATH_TY.has(E[b].ty)||a===b) continue;
    add(adj,a,b,[r,true]); add(adj,b,a,[r,false]);
  }
  return {adj,out,inc,E};
}
/* أقصر طريق (BFS)؛ بين المسارات المتساوية الطول نفضّل أقواها دلالة: قرابة وانتماء، ونتجنّب العقد الضخمة والأماكن */
function shortestPath(G,a,b){
  const {adj,E}=G;
  /* علاقات الانتماء تُعتدّ بها فقط حين يكون طرف «المنظمة» منظمة فعلاً (بعض السجلات تربط أشخاصاً ببعضهم بهذه الصفة) */
  const GREL=new Set(['member_of','former_member_of','has_member','led_by']);
  const edgeW=(r,fwd,u,v)=>{ let w=relW(r); if(GREL.has(r)){ const g=((r==='member_of'||r==='former_member_of')===fwd)?v:u; if(E[g].ty!=='group') w+=3.5; } return w; }; if(!adj.has(a)||!adj.has(b)) return null;
  const dist=new Map([[a,0]]), cost=new Map([[a,0]]), cnt=new Map([[a,1]]), pred=new Map(), q=[a];
  const pen=id=>{ const t=E[id].ty; return (t==='character'?0:t==='group'?.7:1.6)+Math.log2(1+(adj.get(id)?adj.get(id).size:0))*.18; };
  for(let h=0;h<q.length;h++){ const u=q[h]; if(u===b) continue;
    for(const [v,es] of adj.get(u)){
      const w=Math.min(...es.map(x=>edgeW(x[0],x[1],u,v)))+(v===b?0:pen(v));
      if(!dist.has(v)){ dist.set(v,dist.get(u)+1); cost.set(v,cost.get(u)+w); cnt.set(v,cnt.get(u)); pred.set(v,u); q.push(v); }
      else if(dist.get(v)===dist.get(u)+1){ cnt.set(v,cnt.get(v)+cnt.get(u)); if(cost.get(u)+w<cost.get(v)){ cost.set(v,cost.get(u)+w); pred.set(v,u); } }
    } }
  if(!dist.has(b)) return null;
  const ids=[b]; while(ids[0]!==a) ids.unshift(pred.get(ids[0]));
  const hops=ids.slice(1).map((v,i)=>{ const u=ids[i], es=adj.get(u).get(v).slice().sort((x,y)=>edgeW(x[0],x[1],u,v)-edgeW(y[0],y[1],u,v)||(y[1]-x[1])); const [rel,fwd]=es[0];
    let lbl, sub='';
    if(rel.startsWith('relative')){ lbl='قرابة'; if(fwd){ sub=kinOf(rel)||''; } }
    else lbl=(REL_LBL[rel]||[rel,rel])[fwd?0:1];
    return {lbl,sub,rel}; });
  return {ids,hops,count:cnt.get(b)};
}
/* انتماءات وأقارب كل شخصية */
function groupsOf(G,id){
  const E=G.E, m=new Map(), put=(g,k)=>{ if(E[g]&&E[g].ty==='group'){ const o=m.get(g); if(!o||k<o) m.set(g,k); } };
  (G.out.get(id)||[]).forEach(([t,r])=>{ if(r==='member_of') put(t,0); else if(r==='former_member_of') put(t,2); else if(r==='category_member_of') put(t,1); });
  (G.inc.get(id)||[]).forEach(([t,r])=>{ if(r==='has_member') put(t,0); else if(r==='led_by') put(t,0); });
  return m;
}
function kinOfSet(G,id){
  const s=new Map(), E=G.E;
  (G.out.get(id)||[]).forEach(([t,r])=>{ if(r.startsWith('relative')&&E[t]&&E[t].ty==='character') s.set(t,r); });
  (G.inc.get(id)||[]).forEach(([t,r])=>{ if(r.startsWith('relative')&&E[t]&&E[t].ty==='character'&&!s.has(t)) s.set(t,null); });
  return s;
}

/* تنسيق قيم الجدول (نص عادي أو {h:html}) */
const seg=t=>String(t||'').split(/\s;\s/).map(x=>x.trim()).filter(Boolean);
const ltr=s=>({h:`<bdi dir="ltr">${esc(s)}</bdi>`});
function listOf(e,k,max){
  const f=e.f[k]; if(!f) return null; const c=X();
  const ls=(f.l||[]).filter(i=>c.E[i]); const names=ls.length?ls.map(i=>c.title(c.E[i])):seg(f.t);
  const uniq=[...new Set(names)]; if(!uniq.length) return null;
  const m=max||3, h=uniq.slice(0,m).map(n=>/[A-Za-z]/.test(n)?`<bdi dir="ltr">${esc(n)}</bdi>`:esc(n)).join('، ');
  return {h:h+(uniq.length>m?` و${uniq.length-m} غيرها`:'')};
}
const FMT={
 gender:e=>{ const t=(e.f.gender||{}).t; return ({Male:'ذكر',Female:'أنثى','Male and Female':'ذكر وأنثى',Unknown:'غير معروف'})[t]||null; },
 age:e=>{ const f=e.f.age; if(!f) return null; const s=seg(f.t)[0]||f.t, m=s.match(/^(\d+(?:\s*-\s*\d+)?\+?)/); if(m) return `${m[1]} سنة${/\(Debut\)/.test(s)?' عند الظهور':''}`; if(/^\d+s/.test(s)) return 'في '+s.replace(/s.*/,'')+'ات من العمر'; return ltr(s); },
 height:e=>{ const f=e.f.height; if(!f) return null; const m=f.t.match(/(~?)\s*(\d[\d.,]*)\s*cm/); return m?`${m[1]?'نحو ':''}${m[2]} سم`:ltr(seg(f.t)[0]); },
 weight:e=>{ const f=e.f.weight; if(!f) return null; const m=f.t.match(/(~?)\s*(\d[\d.,]*)\s*kg/); return m?`${m[1]?'نحو ':''}${m[2]} كغ`:ltr(seg(f.t)[0]); },
 birthday:e=>{ const f=e.f.birthday; if(!f) return null; const t=f.t; if(/^unknown/i.test(t)) return 'غير معروف'; const m=t.match(/^([A-Z][a-z]+)\s+(\d{1,2})/), y=t.match(/(\d{4})/); const mi=m?['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[1].toLowerCase()):-1; if(mi>=0) return `${m[2]} ${MONTH[mi]}${y?' '+y[1]:''}`; return ltr(t.replace(/\s*;\s*/g,' ')); },
 blood:e=>{ const t=(e.f.blood||{}).t; return !t?null:t==='Unknown'?'غير معروفة':ltr(t); },
 race:e=>{ const f=e.f.race; if(!f) return null; return ({'Chimera Ant':'نملة كيميرا',Monkey:'قرد'})[f.t]||ltr(f.t); },
 affiliation:e=>listOf(e,'affiliation'), previous:e=>listOf(e,'previous affiliation'), occupation:e=>listOf(e,'occupation',2),
 debutM:e=>{ const f=e.f['manga debut']; if(!f) return null; const m=f.t.match(/Chapter\s+(\d+)(?![^;]*\((?:Mentioned|Photo|Cameo|Flashback))/)||f.t.match(/Chapter\s+(\d+)/); return m?`الفصل ${m[1]}`:null; },
 debutA:e=>{ const f=e.f['anime debut']; if(!f) return null; const ms=[...f.t.matchAll(/Episode\s+(\d+)\s*\(2011\)/g)]; if(!ms.length) return null; const d=f.t.match(/Episode\s+(\d+)\s*\(2011\)\s*\(Debut\)/); return `الحلقة ${(d||ms[0])[1]}`; }
};

function cmpPage(a,b){
  document.title=(a&&b&&HXH_CTX.E[a]&&HXH_CTX.E[b])?'مقارنة: '+HXH_CTX.title(HXH_CTX.E[a])+' و'+HXH_CTX.title(HXH_CTX.E[b])+' — مرجع هنتر × هنتر':'مقارنة شخصيتين — مرجع هنتر × هنتر';
  const c=X(), E=c.E, my=++CMP.tok;
  const lookup=id=>{ id=(id||'').trim(); if(!id) return {id:''}; if(E[id]) return E[id].ty==='character'?{id,e:E[id]}:{id,bad:'notchar',e:E[id]};
    const k=c.norm(id), hit=Object.values(E).find(x=>x.ty==='character'&&(c.norm(x.id)===k||(x.ar&&c.norm(x.ar.n)===k))); return hit?{id:hit.id,e:hit}:{id,bad:'unknown'}; };
  const A=lookup(a), B=lookup(b);
  const same=A.e&&B.e&&!A.bad&&!B.bad&&A.id===B.id;
  const top=Object.values(E).filter(e=>e.ty==='character').sort((x,y)=>c.importance(y)-c.importance(x));
  CMP.top=top;
  const pairs=[['Gon Freecss','Killua Zoldyck'],['Kurapika','Chrollo Lucilfer'],['Meruem','Isaac Netero'],['Hisoka Morow','Illumi Zoldyck'],['Gon Freecss','Ging Freecss']].filter(([x,y])=>E[x]&&E[y]);
  c.page(`<div class="crumbs"><a href="#/">الرئيسية</a> › أدوات › مقارنة شخصيتين</div>
  <h1>قارن بين شخصيتين</h1>
  <p class="lead">اختر شخصيتين لترى بياناتهما جنباً إلى جنب، وتقارب نوعيهما على دائرة النن، وقدراتهما الموثّقة، وأقصر سلسلة علاقات تصل بينهما. يحفظ الرابط اختيارك فيسهل مشاركته.</p>
  <form class="cmp-form" id="cmp-form" novalidate>
    <div class="cmp-fields"><div class="cmp-f" id="cmp-fa"></div><span class="cmp-vs" aria-hidden="true">ضد</span><div class="cmp-f" id="cmp-fb"></div></div>
    <p class="muted cmp-help" id="cmp-help">اكتب جزءاً من الاسم بالعربية أو الإنجليزية، واختر بالأسهم وEnter أو بالنقر.</p>
    <div class="cmp-acts"><button type="button" class="btn" id="cmp-swap"${A.e&&B.e?'':' disabled'}>بدّل الجهتين</button><button type="button" class="btn" id="cmp-rand">شخصيتان عشوائيتان</button>
      ${A.e||B.e?`<a class="btn" id="cmp-graph" href="#/graph/${enc((A.e||B.e).id)}">${ic('i-graph')}افتح شبكة العلاقات</a>`:''}
      ${A.e&&B.e&&!same?`<button type="button" class="btn" id="cmp-link">انسخ رابط المقارنة</button>`:''}<span class="cmp-st" id="cmp-st" role="status"></span></div>
    <div class="cmp-sug"><span class="muted">جرّب:</span> ${pairs.map(([x,y])=>`<a class="chip" href="#/compare/${enc(x)}/${enc(y)}">${esc(c.title(E[x]))} و${esc(c.title(E[y]))}</a>`).join('')}</div>
  </form>
  <div id="cmp-res" class="cmp-res"></div>`);
  const nav=(x,y)=>{ CMP.focus=true; location.hash=`#/compare/${enc(x)}${y?'/'+enc(y):''}`; };
  const cur={a:A.e&&!A.bad?A.id:'',b:B.e&&!B.bad?B.id:''};
  const onPick=(side,id)=>{ cur[side]=id; if(cur.a&&cur.b) nav(cur.a,cur.b); else { const v=cur.a||cur.b; const g=$('#cmp-graph'); if(g) g.href='#/graph/'+enc(v); } };
  /* مسح أحد الحقلين: نُخفي النتائج القديمة ونحدّث الرابط دون إعادة رسم (حتى يبقى التركيز في الحقل) */
  const onClear=side=>{ if(!cur[side]) return; cur[side]=''; CMP.tok++; const r=$('#cmp-res'); if(r) r.innerHTML=`<div class="note" role="status">اختر ${side==='a'?'الشخصية الأولى':'الشخصية الثانية'} لمتابعة المقارنة.</div>`; const v=cur.a||cur.b; history.replaceState(null,'','#/compare'+(v?'/'+enc(v):'')); const sw=$('#cmp-swap'); if(sw) sw.disabled=true; const l=$('#cmp-link'); if(l) l.remove(); };
  combo($('#cmp-fa'),'a','الشخصية الأولى',cur.a,id=>onPick('a',id),()=>onClear('a'));
  combo($('#cmp-fb'),'b','الشخصية الثانية',cur.b,id=>onPick('b',id),()=>onClear('b'));
  $('#cmp-form').addEventListener('submit',e=>e.preventDefault());
  $('#cmp-swap').addEventListener('click',()=>{ if(cur.a&&cur.b) nav(cur.b,cur.a); });
  $('#cmp-rand').addEventListener('click',()=>{ const pool=CMP.top.slice(0,160); const x=pool[Math.floor(Math.random()*pool.length)]; let y; do{ y=pool[Math.floor(Math.random()*pool.length)]; }while(y===x); nav(x.id,y.id); });
  const lk=$('#cmp-link'); if(lk) lk.addEventListener('click',async()=>{ const st=$('#cmp-st'); let ok=false; try{ await navigator.clipboard.writeText(location.href); ok=true; }catch(_){ try{ const t=document.createElement('textarea'); t.value=location.href; t.style.cssText='position:fixed;opacity:0'; document.body.appendChild(t); t.select(); ok=document.execCommand('copy'); t.remove(); }catch(__){} } st.textContent=ok?'تم نسخ الرابط.':'تعذّر النسخ تلقائياً.'; setTimeout(()=>{ if(st.isConnected) st.textContent=''; },3000); });

  const res=$('#cmp-res'), say=h=>{ if(my===CMP.tok) res.innerHTML=h; };
  const fin=()=>{ if(CMP.focus){ CMP.focus=false; const h=$('#cmp-rh'); if(h){ h.setAttribute('tabindex','-1'); h.focus({preventScroll:true}); } } };
  /* حالات الخطأ والفراغ */
  const bads=[A,B].filter(x=>x.bad);
  if(bads.length){ const x=bads[0], hits=c.searchHits(x.id,4).filter(e=>e.ty==='character');
    say(`<div class="note" role="alert"><b>${x.bad==='notchar'?'هذا السجل ليس شخصية':'لم نجد شخصية بهذا المعرّف'}:</b> <bdi dir="ltr">${esc(x.id)}</bdi>. ${x.bad==='notchar'?'المقارنة هنا بين الشخصيات فقط؛ تجد المنظمات والأماكن في':'تأكد من الاسم أو ابحث عنه في الحقل أعلاه.'} ${x.bad==='notchar'?'<a href="#/groups">المنظمات</a> و<a href="#/places">الأماكن</a>.':''}</div>
      ${hits.length?`<p>هل تقصد: ${hits.map(e=>`<a class="chip" href="#/compare/${enc(e.id)}${B.e&&x===A?'/'+enc(B.id):''}">${esc(c.title(e))}</a>`).join(' ')}</p>`:''}`); return; }
  if(!A.e&&!B.e){ say(`<div class="cmp-empty box"><h2 id="cmp-rh" tabindex="-1">ابدأ باختيار شخصيتين</h2><ul><li>الاسم بالعربية أو بالإنجليزية يكفي، ولو جزءاً منه.</li><li>تجد في النتيجة: جدول مقارنة، وقرب نوعي النن، والقدرات الموثّقة، وما يجمعهما من أركات ومنظمات وأقارب.</li><li>«أقصر طريق» يبحث في شبكة العلاقات عن أقصر سلسلة قرابة وانتماء تصل بين الشخصيتين.</li></ul></div>`); return; }
  if(!A.e||!B.e){ const one=A.e||B.e; say(`<div class="cmp-one"><h2 id="cmp-rh" class="cmp-h" tabindex="-1">${A.e?'الشخصية الأولى':'الشخصية الثانية'}</h2>${headCard(one)}<p class="note">اختر ${A.e?'الشخصية الثانية':'الشخصية الأولى'} من الحقل أعلاه لبدء المقارنة.</p></div>`); return; }
  if(same){ say(`<div class="cmp-one"><h2 id="cmp-rh" class="cmp-h" tabindex="-1">اخترتَ الشخصية نفسها</h2>${headCard(A.e)}<p class="note" role="status">لا معنى لمقارنة الشخصية بنفسها. اختر شخصية مختلفة في إحدى الجهتين، أو جرّب «شخصيتان عشوائيتان».</p></div>`); return; }
  renderBoth(A.e,B.e,my,say,fin);
}
const CMP={tok:0,focus:false,top:[]};

function headCard(e,side){
  const c=X(), nc=known(e.nen)?col(e.nen):'var(--line)';
  return `<article class="cmp-head" style="--c:${nc}">${av(e)}<div class="in"><a class="nm" href="${c.href(e.id)}">${esc(c.title(e))}</a><span class="en" dir="ltr">${esc(e.id)}</span>${e.ar&&e.ar.r?`<span class="role">${esc(e.ar.r)}</span>`:''}<span class="tags">${nenTag(e)}${statusTag(e)}</span></div></article>`;
}

function renderBoth(A,B,my,say,fin){
  const c=X(), E=c.E, ta=A.nen, tb=B.nen, nA=c.title(A), nB=c.title(B);
  const arcsA=A.arcs||[], arcsB=B.arcs||[], sharedArcs=arcsA.filter(x=>arcsB.includes(x));
  const row=(label,fa,fb)=>{ const a=fa(A), b=fb?fb(B):fa(B); if(a==null&&b==null) return ''; const cell=v=>v==null?'<td class="none"><span aria-hidden="true">—</span><span class="sr">غير مذكور</span></td>':`<td>${typeof v==='object'?v.h:esc(v)}</td>`;
    const eq=a!=null&&b!=null&&JSON.stringify(a)===JSON.stringify(b);
    return `<tr${eq?' class="eq"':''}><th scope="row">${esc(label)}${eq?'<span class="eqm"> · متطابق</span>':''}</th>${cell(a)}${cell(b)}</tr>`; };
  const stat=e=>{ const s=(e.st||'').toLowerCase(); return s.startsWith('alive')?'حيّ':s.startsWith('deceased')?'متوفّى':s?'غير معروفة':null; };
  const rows=[
    row('نوع النن',e=>known(e.nen)?AR()[e.nen]:null),
    row('الحالة',stat), row('الجنس',FMT.gender), row('العمر',FMT.age), row('الطول',FMT.height), row('الوزن',FMT.weight), row('الميلاد',FMT.birthday), row('فصيلة الدم',FMT.blood), row('العِرق',FMT.race),
    row('الانتماء',FMT.affiliation), row('انتماء سابق',FMT.previous), row('المهنة',FMT.occupation),
    row('ظهور المانغا',FMT.debutM), row('ظهور الأنمي (2011)',FMT.debutA),
    row('الأركات التي ظهر فيها',e=>(e.arcs||[]).length?`${e.arcs.length} من 7`:null)
  ].join('');
  /* تقارب النوعين */
  const p=known(ta)&&known(tb)?U().pct(ta,tb):undefined;
  const dist=known(ta)&&known(tb)?Math.min(Math.abs(RING().indexOf(ta)-RING().indexOf(tb)),6-Math.abs(RING().indexOf(ta)-RING().indexOf(tb))):-1;
  let nearTxt;
  if(!known(ta)||!known(tb)) nearTxt=`نوع النن لـ${[!known(ta)?nA:'',!known(tb)?nB:''].filter(Boolean).join(' و')} غير مذكور في القصة، فلا يمكن حساب التقارب بينهما.`;
  else if(ta===tb) nearTxt=`كلاهما من نوع ${AR()[ta]}: تقارب كامل (100%).`;
  else if(p==null) nearTxt=`أحدهما من التخصّص وهو استثناء في قاعدة الدائرة: لا يُتعلَّم جزئياً، فلا تنطبق عليه نسب القرب.`;
  else nearTxt=`${AR()[ta]} و${AR()[tb]} ${dist===1?'متجاوران':dist===2?'تفصل بينهما خطوة واحدة':'متقابلان'} على الدائرة. تقول القصة إن من يتقن نوعاً يبلغ ${p}% من إتقانه حين يتعلم هذا النوع الآخر.`;
  const near=`<div class="cmp-near box">${ringSvg(A,B)}<div><p class="cmp-big"${p==null?'':` style="--c:${col(ta)}"`}>${ta===tb&&known(ta)?'100%':p==null?(known(ta)&&known(tb)?'استثناء':'—'):p+'%'}</p><p>${esc(nearTxt)}</p><p class="muted cmp-sm">القاعدة: نوعك 100%، والمجاور 80%، وما بعده بخطوة 60%، والمقابل 40%.</p></div></div>`;
  const arcName=a=>(c.C.arcs&&c.C.arcs[a]&&c.C.arcs[a].ar)||a;
  const arcHtml=sharedArcs.length?`<div class="chips">${sharedArcs.map(a=>`<a class="chip" href="#/arc/${enc(a)}">${esc(arcName(a))}</a>`).join('')}</div>`:'<p class="muted">لا أرك مشترك موثّق بينهما.</p>';
  say(`<h2 id="cmp-rh" tabindex="-1">الشخصيتان</h2>
  <section class="cmp-heads" aria-label="الشخصيتان">${headCard(A)}<span class="cmp-vs" aria-hidden="true">ضد</span>${headCard(B)}</section>
  <ul class="cmp-sum" id="cmp-sum" aria-label="ملخص المقارنة">
    <li><b>${ta===tb&&known(ta)?'100%':p==null?(known(ta)&&known(tb)?'استثناء':'—'):p+'%'}</b><span>تقارب النوعين</span></li><li><b>${sharedArcs.length}</b><span>أركات مشتركة</span></li>
    <li><b id="sum-g">…</b><span>منظمات مشتركة</span></li><li><b id="sum-p">…</b><span>أقصر طريق</span></li></ul>
  <h2>مقارنة سريعة</h2>
  <div class="cmp-tw"><table class="cmp-tbl"><caption class="sr">جدول مقارنة بين ${esc(nA)} و${esc(nB)}</caption><thead><tr><th scope="col"><span class="sr">الحقل</span></th><th scope="col">${esc(nA)}</th><th scope="col">${esc(nB)}</th></tr></thead><tbody>${rows||'<tr><td colspan="3" class="muted">لا حقول مشتركة موثّقة.</td></tr>'}</tbody></table></div>
  <p class="muted cmp-sm">الصفوف التي لا يوجد فيها أي قيمة لأي من الشخصيتين لا تظهر. «—» تعني أن الحقل غير مذكور في سجل الشخصية.</p>
  <h2>التقارب على دائرة النن</h2>${near}
  <h2>أقصر طريق بينهما</h2><div id="cmp-path" class="cmp-path" aria-live="polite"><p class="cmp-load"><span class="spin" aria-hidden="true"></span>جارٍ تحميل شبكة العلاقات…</p></div>
  <h2>ما يجمعهما</h2>
  <div class="cmp-share"><div><h3>الأركات المشتركة</h3>${arcHtml}</div><div id="cmp-groups"><h3>المنظمات المشتركة</h3><p class="cmp-load"><span class="spin" aria-hidden="true"></span>جارٍ التحميل…</p></div><div id="cmp-kin"><h3>الأقارب المشتركون</h3><p class="cmp-load"><span class="spin" aria-hidden="true"></span>جارٍ التحميل…</p></div></div>
  <h2>القدرات الموثّقة</h2><div id="cmp-ab" class="cmp-ab"><p class="cmp-load"><span class="spin" aria-hidden="true"></span>جارٍ تحميل القدرات…</p></div>`);
  fin();
  const live=()=>my===CMP.tok&&document.body.contains($('#cmp-res'));
  /* الشبكة: أقصر طريق، منظمات وأقارب */
  loadG().then(G=>{
    if(!live()) return;
    const ga=groupsOf(G,A.id), gb=groupsOf(G,B.id), sg=[...ga.keys()].filter(g=>gb.has(g)).sort((x,y)=>c.importance(E[y])-c.importance(E[x]));
    const ka=kinOfSet(G,A.id), kb=kinOfSet(G,B.id), sk=[...ka.keys()].filter(k=>kb.has(k)&&k!==A.id&&k!==B.id);
    const direct=ka.has(B.id)||kb.has(A.id)?(kinOf(ka.get(B.id)||'')||null):null, isKin=ka.has(B.id)||kb.has(A.id);
    $('#sum-g').textContent=sg.length;
    $('#cmp-groups').innerHTML=`<h3>المنظمات المشتركة</h3>${sg.length?`<div class="chips">${sg.slice(0,24).map(g=>`<a class="chip" href="${c.href(g)}">${esc(c.title(E[g]))}</a>`).join('')}${sg.length>24?`<span class="chip muted">+${sg.length-24}</span>`:''}</div>`:'<p class="muted">لا منظمة مشتركة موثّقة بينهما.</p>'}<p class="muted cmp-sm">${esc(nA)}: ${ga.size} منظمة · ${esc(nB)}: ${gb.size} منظمة</p>`;
    $('#cmp-kin').innerHTML=`<h3>الأقارب المشتركون</h3>${isKin?`<p class="cmp-direct">بينهما صلة قرابة موثّقة${direct?`: ${esc(nB)} هو ${esc(direct)} بالنسبة إلى ${esc(nA)}`:''}.</p>`:''}${sk.length?`<div class="chips">${sk.slice(0,24).map(k=>`<a class="chip" href="${c.href(k)}">${esc(c.title(E[k]))}</a>`).join('')}</div>`:`<p class="muted">لا أقارب مشتركون موثّقون${isKin?' سوى صلتهما المباشرة':''}.</p>`}`;
    const P=shortestPath(G,A.id,B.id), box=$('#cmp-path');
    if(!P){ $('#sum-p').textContent='لا طريق'; box.innerHTML=`<div class="note"><b>لا يوجد طريق بينهما</b> في العلاقات الموثّقة (قرابة، انتماء، قيادة، سكن، ملكية). لا يعني هذا أنهما لا يلتقيان في القصة، بل أن السجل لا يربطهما بسلسلة علاقات مباشرة.</div><div class="cmp-acts"><a class="btn" href="${c.href(A.id)}">ملف ${esc(nA)}</a><a class="btn" href="${c.href(B.id)}">ملف ${esc(nB)}</a><a class="btn" href="#/graph/${enc(A.id)}">${ic('i-graph')}شبكة ${esc(nA)}</a><a class="btn" href="#/graph/${enc(B.id)}">${ic('i-graph')}شبكة ${esc(nB)}</a></div>`; return; }
    const n=P.hops.length; $('#sum-p').textContent=n===1?'خطوة':n===2?'خطوتان':n+' خطوات';
    const node=(id,i)=>{ const e=E[id], last=i===P.ids.length-1, ends=i===0||last; return `<li class="pn${ends?' end':''}" style="--c:${known(e.nen)?col(e.nen):'var(--line)'}"><a href="${c.href(id)}">${av(e)}<span class="nm">${esc(c.title(e))}</span><span class="ty">${esc(ends?(i===0?'البداية':'النهاية'):(c.TYPE_AR[e.ty]||''))}</span></a></li>`; };
    const hop=h=>`<li class="ph" aria-hidden="false"><span class="lb">${esc(h.lbl)}${h.sub?`<small>${esc(h.sub)}</small>`:''}</span><i class="ar" aria-hidden="true"></i></li>`;
    box.innerHTML=`<p class="cmp-pl">بين ${esc(nA)} و${esc(nB)} <b>${esc(stepsTxt(n))}</b>${n>1?` (عبر ${plural(n-1,'وسيط واحد','وسيطين','وسطاء','وسيطاً')})`:' (علاقة مباشرة)'}.${P.count>1?` ويوجد ${plural(P.count-1,'مسار آخر','مساران آخران','مسارات أخرى','مساراً آخر')} بالطول نفسه؛ اخترنا الأقوى دلالة.`:''}</p>
      <ol class="path" aria-label="سلسلة العلاقات من ${esc(nA)} إلى ${esc(nB)}">${P.ids.map((id,i)=>node(id,i)+(i<P.hops.length?hop(P.hops[i]):'')).join('')}</ol>
      <p class="muted cmp-sm">العلاقة المكتوبة بين بطاقتين تُقرأ من السابقة إلى اللاحقة. وإن ذُكرت درجة القرابة فهي صلة الشخصية اللاحقة بالسابقة. لا تُحتسب الروابط العامة جداً (المهن والأركات والتصنيفات والسابق والتالي) لأنها تصل كل شيء بكل شيء.</p>
      <div class="cmp-acts"><a class="btn" href="#/graph/${enc(A.id)}">${ic('i-graph')}شبكة ${esc(nA)}</a><a class="btn" href="#/graph/${enc(B.id)}">${ic('i-graph')}شبكة ${esc(nB)}</a></div>`;
  }).catch(err=>{ if(!live()) return; ['#sum-g','#sum-p'].forEach(s=>{ const x=$(s); if(x) x.textContent='؟'; });
    const bad=`<div class="note" role="alert">تعذّر تحميل شبكة العلاقات: ${esc(err.message)} <button type="button" class="btn cmp-retry">أعد المحاولة</button></div>`;
    ['#cmp-path','#cmp-groups','#cmp-kin'].forEach(s=>{ const x=$(s); if(x) x.innerHTML=(s==='#cmp-path'?'':s==='#cmp-groups'?'<h3>المنظمات المشتركة</h3>':'<h3>الأقارب المشتركون</h3>')+bad; });
    $$('.cmp-retry').forEach(b=>b.addEventListener('click',()=>cmpPage(A.id,B.id))); });
  /* القدرات */
  loadL().then(L=>{
    if(!live()) return; const abs=id=>(L.abilities||[]).filter(a=>a.u===id);
    const col2=(e)=>{ const ab=abs(e.id); const item=a=>`<li class="ab"><b>${esc(a.ar||a.n)}</b>${a.ar?` <span class="en" dir="ltr">${esc(a.n)}</span>`:''}<span class="tags">${(a.ty||[]).map(t=>known(t)?`<span class="tag nen" style="background:${col(t)}">${esc(AR()[t])}</span>`:'').join('')}</span>${a.note?`<p>${esc(a.note.length>170?a.note.slice(0,170)+'…':a.note)}</p>`:''}</li>`;
      const first=ab.slice(0,5), rest=ab.slice(5);
      return `<div class="cmp-abc" style="--c:${known(e.nen)?col(e.nen):'var(--line)'}"><h3>${esc(c.title(e))} <span class="muted">(${ab.length})</span></h3>${ab.length?`<ul class="clean">${first.map(item).join('')}</ul>${rest.length?`<details><summary>عرض ${rest.length} قدرة أخرى</summary><ul class="clean">${rest.map(item).join('')}</ul></details>`:''}`:'<p class="muted">لا قدرات هاتسو موثّقة لهذه الشخصية في السجل.</p>'}</div>`; };
    $('#cmp-ab').innerHTML=col2(A)+col2(B);
  }).catch(err=>{ if(!live()) return; $('#cmp-ab').innerHTML=`<div class="note" role="alert">تعذّر تحميل القدرات: ${esc(err.message)}</div>`; });
}

/* دائرة صغيرة تُظهر موضع نوعي الشخصيتين */
function ringSvg(A,B){
  const R=RING(), c=X(), cx=150, cy=124, r=82, P=t=>{ const a=-Math.PI/2+R.indexOf(t)*Math.PI/3; return [cx+r*Math.cos(a),cy+r*Math.sin(a),Math.cos(a),Math.sin(a)]; };
  const ta=A.nen, tb=B.nen, same=ta===tb;
  const short=e=>{ const n=c.title(e); return n.split(' ')[0]; };
  const poly=R.map(t=>P(t).slice(0,2).map(v=>v.toFixed(1)).join(',')).join(' ');
  const line=known(ta)&&known(tb)&&!same?(()=>{ const a=P(ta), b=P(tb); return `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="var(--accent)" stroke-width="3.5" stroke-dasharray="2 7" stroke-linecap="round"/>`; })():'';
  const who0=t=>(t===ta?1:0)+(t===tb?1:0)>0;
  const nodes=R.map(t=>{ const [x,y,ux,uy]=P(t), on=(t===ta)||(t===tb), an=Math.abs(ux)<.2?'middle':ux>0?'start':'end', lx=x+ux*(on?30:24)+(an==='middle'?0:ux>0?4:-4), ly=y+uy*(on?34:28)+(uy>.3?12:uy<-.3?(who0(t)?-16:-3):4);
    const who=[t===ta?short(A):'',t===tb?short(B):''].filter(Boolean).join(' و');
    return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on?20:15}" fill="${col(t)}" stroke="${on?'var(--accent)':'var(--edge)'}" stroke-width="${on?4:2}"/>
      <svg x="${(x-9).toFixed(1)}" y="${(y-9).toFixed(1)}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--on-nen)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#n-${t}"/></svg>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${an}" class="${on?'on':''}">${esc(AR()[t])}${who?`<tspan x="${lx.toFixed(1)}" dy="15" class="who">${esc(who)}</tspan>`:''}</text></g>`; }).join('');
  const alt=`موضع ${c.title(A)} (${nenName(ta)}) و${c.title(B)} (${nenName(tb)}) على دائرة أنواع النن الستة`;
  return `<svg class="cmp-ring" viewBox="0 -14 300 264" role="img" aria-label="${esc(alt)}"><polygon points="${poly}" fill="none" stroke="var(--edge)" stroke-width="2.5" stroke-linejoin="round"/>${R.map(t=>{const p=P(t);return `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="3 6"/>`}).join('')}${line}${nodes}</svg>`;
}

/* ───── حقل اختيار ببحث (combobox حسب ARIA 1.2) ───── */
let cbN=0;
function combo(host,side,label,initial,onPick,onClear){
  const c=X(), E=c.E, id='cb'+(++cbN), lb=id+'l', ip=id+'i', ls=id+'s';
  host.innerHTML=`<label id="${lb}" for="${ip}">${esc(label)}</label>
   <div class="cb"><input id="${ip}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${ls}" aria-haspopup="listbox" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب اسم شخصية…" aria-describedby="cmp-help" enterkeyhint="search">
   <button type="button" class="cb-x" aria-label="مسح ${esc(label)}" hidden>${ic('i-close')}</button>
   <ul id="${ls}" role="listbox" aria-labelledby="${lb}" hidden></ul></div><span class="sr" role="status" aria-live="polite"></span>`;
  const inp=$('input',host), lst=$('ul',host), clr=$('.cb-x',host), st=$('.sr[role=status]',host);
  let items=[], act=-1, cho=initial||'';
  const show=id2=>{ const e=E[id2]; inp.value=e?c.title(e):''; clr.hidden=!inp.value; inp.classList.toggle('chosen',!!e); };
  show(cho);
  const query=q=>{ q=q.trim(); if(!q) return CMP.top.slice(0,8); return c.searchHits(q,120).filter(e=>e.ty==='character').slice(0,8); };
  function open(){ lst.hidden=false; inp.setAttribute('aria-expanded','true'); }
  function close(){ lst.hidden=true; inp.setAttribute('aria-expanded','false'); inp.removeAttribute('aria-activedescendant'); act=-1; $$('li[role=option]',lst).forEach(l=>l.setAttribute('aria-selected','false')); }
  function draw(){
    const q=inp.classList.contains('chosen')?'':inp.value; items=query(q);
    lst.innerHTML=items.map((e,i)=>`<li role="option" id="${ls}o${i}" aria-selected="false" data-i="${i}" style="--c:${known(e.nen)?col(e.nen):'var(--line)'}"><i class="dot" aria-hidden="true"></i><span class="nm">${esc(c.title(e))}</span><span class="en" dir="ltr">${esc(e.id)}</span>${known(e.nen)?`<span class="ty">${esc(AR()[e.nen])}</span>`:''}</li>`).join('')||`<li role="presentation" class="cb-empty">لا شخصية بهذا الاسم. جرّب كتابة أخرى أو الاسم بالإنجليزية.</li>`;
    act=-1; inp.removeAttribute('aria-activedescendant'); open();
    st.textContent=items.length?`${items.length} ${items.length===1?'نتيجة':'نتائج'}. استخدم السهمين للأعلى وللأسفل ثم Enter.`:'لا نتائج.';
  }
  function mark(){ $$('li[role=option]',lst).forEach((l,i)=>l.setAttribute('aria-selected',i===act)); if(act>=0){ inp.setAttribute('aria-activedescendant',`${ls}o${act}`); const l=$(`#${ls}o${act}`); if(l) l.scrollIntoView({block:'nearest'}); } else inp.removeAttribute('aria-activedescendant'); }
  function choose(i){ const e=items[i]; if(!e) return; cho=e.id; show(e.id); close(); onPick(e.id); }
  inp.addEventListener('input',()=>{ if(inp.classList.contains('chosen')){ inp.classList.remove('chosen'); cho=''; onClear(); } clr.hidden=!inp.value; draw(); });
  inp.addEventListener('focus',()=>{ if(inp.classList.contains('chosen')) inp.select(); else if(lst.hidden) draw(); });
  inp.addEventListener('click',()=>{ if(lst.hidden) draw(); });
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){ e.preventDefault(); if(lst.hidden) draw(); if(items.length){ act=(act+1)%items.length; mark(); } }
    else if(e.key==='ArrowUp'){ e.preventDefault(); if(lst.hidden) draw(); if(items.length){ act=act<=0?items.length-1:act-1; mark(); } }
    else if(e.key==='Enter'){ if(!lst.hidden&&items.length){ e.preventDefault(); choose(act>=0?act:0); } else e.preventDefault(); }
    else if(e.key==='Escape'){ if(!lst.hidden){ e.preventDefault(); e.stopPropagation(); close(); } }
    else if(e.key==='Tab') close();
  });
  inp.addEventListener('blur',()=>{ setTimeout(()=>{ if(!host.contains(document.activeElement)) { close(); if(!cho&&inp.value&&false) inp.value=''; } },120); });
  lst.addEventListener('mousedown',e=>{ e.preventDefault(); });
  lst.addEventListener('click',e=>{ const l=e.target.closest('li[role=option]'); if(l) choose(+l.dataset.i); });
  lst.addEventListener('mousemove',e=>{ const l=e.target.closest('li[role=option]'); if(l&&+l.dataset.i!==act){ act=+l.dataset.i; mark(); } });
  clr.addEventListener('click',()=>{ inp.value=''; inp.classList.remove('chosen'); cho=''; clr.hidden=true; onClear(); inp.focus(); draw(); });
}

EXTRA_REG({quiz:async()=>quiz(), compare:async(a,b)=>cmpPage(a,b)});
})();
