/* مشاهدة حلقات الأنمي (2011) — يقرأ ../content/ANIME/manifest.json الذي ينتجه scripts/organize_anime.py
   لا يجلب شيئاً من الإنترنت: الملفات على جهازك فقط. المسارات: #/watch (القائمة) و #/watch/<رقم الحلقة>. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, LS=window.localStorage;
const BASE='../content/ANIME/';
const get=(k,d)=>{ try{ const v=LS.getItem(k); return v==null?d:JSON.parse(v); }catch(_){ return d; } };
const set=(k,v)=>{ try{ LS.setItem(k,JSON.stringify(v)); }catch(_){} };
let MAN=null, cur=null, lastSave=0;
const S=Object.assign({rate:1,cue:100,auto:true,subs:true,en:false,narl:true},get('hxh_wt',{}));
const saveS=()=>set('hxh_wt',S);
const esc=s=>X().esc(String(s==null?'':s));
const url=p=>BASE+p.split('/').map(encodeURIComponent).join('/');
const epE=n=>X().E['Episode '+n+' (2011)']||null;
const fmt=s=>{ s=Math.max(0,Math.round(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0'); };

const norm=s=>String(s==null?'':s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[^\u0621-\u063A\u0641-\u064A0-9a-zA-Z\s]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const CLS={'ا':'[اأإآٱ]','ي':'[يىئ]','ه':'[هة]','و':'[وؤ]'};
const termRx=terms=>{ const ts=terms.filter(Boolean); if(!ts.length) return null;
  const one=t=>[...t].map(ch=>(CLS[ch]||ch.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))).join('[\u064B-\u0652\u0670\u0640]*');
  try{ return new RegExp(ts.sort((a,b)=>b.length-a.length).map(one).join('|'),'g'); }catch(_){ return null; } };
const hl=(text,rx)=>{ if(!rx) return esc(text); let out='',last=0; for(const m of text.matchAll(rx)){ if(!m[0]) continue; out+=esc(text.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>'; last=m.index+m[0].length; } return out+esc(text.slice(last)); };

/* الصوت الخارجي: الترجمة العربية تضع بين علامتي تنصيص كاملتين كل ما يُقال من خارج المشهد، وهو خليط من كلام الراوي
   (المقدمة، العناوين، الملخصات، شرح القدرات، «الحلقة القادمة») ومن أفكار الشخصيات وتعليقاتها. العلامة وحدها لا تفرّق بينهما،
   لذا يُسمّى المرشّح «صوت خارجي» (v)، ويصير «الراوي» (n) تلقائياً حين تكون العبارة «الحلقة القادمة…»، أو حين يحدّده الفريق يدوياً.
   التصحيحات تُحفظ في hxh_nar_fix بمفتاح «رقم الحلقة|الثانية» وقيمة n أو v أو 0 (حوار عادي). */
const NQ=/["“”«»]/g, NQL='["“”«»]', NP='[\\s.!?؟،:…]*';
const NS=new RegExp('^'+NP+NQL), NE=new RegExp(NQL+NP+'$');
function isNarr(x){ const L=String(x||'').split('\n').map(z=>z.trim()).filter(Boolean); if(!L.length) return false;
  if(L.some(l=>/^-(\s|$)/.test(l)||/(^|\s)-$/.test(l))) return false;
  const q=(String(x).match(NQ)||[]).length; if(q<2||q%2) return false;
  if(L.length===1) return NS.test(L[0])&&NE.test(L[0]);
  const edge=l=>NS.test(l)||NE.test(l); return edge(L[0])&&edge(L[L.length-1]); }
const nkey=(n,t)=>n+'|'+(Math.round(t*10)/10);
const nfix=()=>get('hxh_nar_fix',{});
const kindAuto=x=>isNarr(x)?(/الحلقة\s+(القادمة|المقبلة|التالية)/.test(x)?'n':'v'):'';
const kindOf=(n,t,x)=>{ const f=nfix(), k=nkey(n,t); if(!(k in f)) return kindAuto(x); const v=f[k]; return v===1||v==='n'?'n':(v==='v'?'v':''); };
const kindSet=(n,t,x,v)=>{ const f=nfix(), k=nkey(n,t); if(kindAuto(x)===v) delete f[k]; else f[k]=v||0; set('hxh_nar_fix',f); };
const narrOf=(n,t,x)=>kindOf(n,t,x)==='n';
const nextKind=(n,t,x)=>kindOf(n,t,x)==='n'?(isNarr(x)?'v':''):'n';
async function load(){
  if(MAN) return MAN;
  try{ const r=await fetch(BASE+'manifest.json',{cache:'no-cache'}); MAN=r.ok?await r.json():{episodes:{}}; }catch(_){ MAN={episodes:{}}; }
  if(!MAN.episodes) MAN.episodes={};
  return MAN;
}
const has=n=>!!(MAN&&MAN.episodes&&MAN.episodes[n]&&(MAN.episodes[n].mp4||MAN.episodes[n].h264));
const done=()=>get('hxh_w_done',{});
const pos=n=>get('hxh_w_p_'+n,0);

/* ───── القائمة ───── */
async function list(){
  const ctx=X(); await load();
  const nums=Object.keys(MAN.episodes).map(Number).filter(has).sort((a,b)=>a-b);
  const dn=done(); const last=get('hxh_w_last',0);
  if(!nums.length){
    ctx.page(`<section class="watch"><h1>مشاهدة الحلقات</h1><div class="w-empty"><h2>لا توجد حلقات مجهّزة بعد</h2>
      <p>ضع ملفات الحلقات في <code dir="ltr">content/ANIME/</code> ثم شغّل من جذر المشروع:</p>
      <pre dir="ltr">python scripts/organize_anime.py</pre>
      <p>ثم أعد تحميل الصفحة.</p></div></section>`); return;
  }
  const cards=nums.map(n=>{ const e=epE(n); const m=MAN.episodes[n]; const p=pos(n); const pc=m.duration?Math.min(100,Math.round(p/m.duration*100)):0;
    const t=e?ctx.title(e):('الحلقة '+n); const ar=e&&e.ar&&e.ar.r?e.ar.r.split('·').slice(1,2).join('').trim():'';
    return `<a class="w-card${dn[n]?' seen':''}" href="#/watch/${n}">
      <span class="w-th">${e?ctx.thumb(e,'w-img'):''}<b class="w-n">${n}</b>${dn[n]?'<i class="w-ok" title="تمت المشاهدة">✓</i>':''}${pc>2&&!dn[n]?`<span class="w-bar"><span style="width:${pc}%"></span></span>`:''}</span>
      <span class="w-t">${esc(t.replace(/^الحلقة\s*\d+\s*[—-]\s*/,''))}</span>
      <span class="w-m">${esc(ar)}${m.duration?' · '+fmt(m.duration):''}</span></a>`; }).join('');
  ctx.page(`<section class="watch"><h1>مشاهدة الحلقات <small class="muted">${nums.length} حلقة</small></h1>
    <div class="w-top"><a class="btn" href="#/dialogue">ابحث في الحوار</a>${last&&has(last)?`<a class="btn primary" href="#/watch/${last}">تابع من الحلقة ${last}</a>`:`<a class="btn primary" href="#/watch/${nums[0]}">ابدأ من الحلقة ${nums[0]}</a>`}
      ${MAN.missing&&MAN.missing.length?`<span class="muted">غير متوفرة: ${MAN.missing.join('، ')}</span>`:''}</div>
    <div class="w-grid">${cards}</div></section>`);
}


/* ───── الفصل ↔ الحلقة: من حقل «adapted» في بيانات كل حلقة ───── */
function chaptersOf(n){ const e=epE(n); const a=e&&Array.isArray(e.adapted)?e.adapted:[]; const E=X().E; return a.filter(c=>E['Chapter '+c]); }
function episodesOf(c){ const E=X().E, out=[]; Object.keys(MAN?MAN.episodes:{}).forEach(k=>{ const n=+k; if(!has(n)) return; const e=epE(n); if(e&&Array.isArray(e.adapted)&&e.adapted.includes(c)) out.push(n); }); return out.sort((a,b)=>a-b); }
let CM=null;
async function chapterMap(){ if(CM) return CM; try{ const r=await fetch(url('chapter_map.json'),{cache:'no-cache'}); CM=r.ok?((await r.json()).episodes||{}):{}; }catch(_){ CM={}; } return CM; }
/* بداية الفصل داخل الحلقة بالثواني (تقديرية)؛ 0 = غير معروفة أو غير موثوقة، فيُفتح الفيديو من أوله */
/* تصحيحات الفريق المحلية (صفحة «مراجعة حدود الفصول») تتقدّم على التقدير الآلي */
function fixOf(k,c){ try{ const f=JSON.parse(LS.getItem('hxh_cm_fix')||'{}'); const o=f[k]&&f[k][c]; return o&&o.t>=1?o:null; }catch(_){ return null; } }
function sceneOf(k,c){ const f=fixOf(k,c); if(f) return f.t; const o=CM&&CM[k]&&CM[k][c]; return o&&o.conf!=='low'&&o.t>=15?o.t:0; }
const wlink=(k,t)=>'#/watch/'+k+(t?'/'+Math.floor(t):'');
async function readHas(c){ try{ return window.HXH_READ?await window.HXH_READ.has(c):false; }catch(_){ return false; } }
async function srcRowHtml(n){
  const cs=chaptersOf(n); if(!cs.length) return ''; const E=X().E, ctx=X();
  await chapterMap(); const ok=await Promise.all(cs.map(readHas));
  return `<div class="w-src" role="group" aria-label="الفصول المقتبسة"><span class="muted">اقرأ الأصل في المانغا:</span>${cs.map((c,i)=>{ const t=sceneOf(n,c); return `<span class="w-pair"><a class="btn${ok[i]?' primary':''}" href="#/read/${c}" title="${esc(ctx.title(E['Chapter '+c]))}${ok[i]?'':' — صفحاته غير متوفرة بعد'}">📖 الفصل ${c}</a>${t?`<a class="btn" href="${wlink(n,t)}" title="تقدير آلي لبداية الفصل ${c} في هذه الحلقة">▶ ≈${fmt(t)}</a>`:''}</span>`; }).join('')}</div>`;
}
/* ───── المشغّل ───── */
const HELP='<p class="w-help muted">Space تشغيل/إيقاف · ← → ‎±5 ثوانٍ · J / L ±10 · F ملء الشاشة · M كتم · C إظهار الترجمة · E الإنجليزية · A لغة الصوت · + / − حجم الترجمة · B الخلفية · G / H تأخير أو تقديم الترجمة · N / P التالية والسابقة · [ ] الفصل السابق أو التالي · &lt; &gt; السرعة</p>';

/* ───── طبقة الترجمة: يرسمها الموقع نفسه لا المتصفح، فتتحكم بالخط والخلفية والموضع والتوقيت ───── */
const FONTS={
  plex:{l:'عصري',f:"'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif",w:[500,700]},
  naskh:{l:'نسخ كلاسيكي',f:"'Noto Naskh Arabic','Traditional Arabic',serif",w:[400,600]},
  lalezar:{l:'عناوين عريضة',f:"'Lalezar','IBM Plex Sans Arabic',sans-serif",w:[400,400]},
  sys:{l:'خط النظام',f:"Tahoma,'Segoe UI',Arial,sans-serif",w:[400,700]}
};
const COLORS=[['#ffffff','أبيض'],['#ffe14d','أصفر'],['#7fe3ff','سماوي'],['#b6f58a','أخضر فاتح'],['#ffb3c7','وردي']];
const PRESETS={
  cinema:{l:'سينمائي',v:{font:'plex',size:100,color:'#ffffff',outline:2,shadow:true,bg:false,bgop:55,bold:false,pos:10}},
  yellow:{l:'أصفر واضح',v:{font:'plex',size:105,color:'#ffe14d',outline:3,shadow:true,bg:false,bgop:55,bold:true,pos:10}},
  soft:{l:'ناعم',v:{font:'naskh',size:115,color:'#ffffff',outline:0,shadow:true,bg:false,bgop:55,bold:false,pos:10}},
  box:{l:'بخلفية',v:{font:'plex',size:100,color:'#ffffff',outline:0,shadow:false,bg:true,bgop:60,bold:false,pos:10}}
};
const ST=Object.assign({},PRESETS.cinema.v,get('hxh_wst',{}));
const saveST=()=>set('hxh_wst',ST);
const shadowCss=()=>{ const a=[], w=ST.outline*0.022;
  if(w>0) for(let d=0;d<360;d+=30){ const r=d*Math.PI/180; a.push((Math.cos(r)*w).toFixed(3)+'em '+(Math.sin(r)*w).toFixed(3)+'em 0 rgba(0,0,0,.92)'); }
  if(ST.shadow) a.push('0 .06em .22em rgba(0,0,0,.75)');
  return a.length?a.join(','):'none'; };
function applyStyle(){
  const st=D.getElementById('wst'); if(!st) return; const F=FONTS[ST.font]||FONTS.plex;
  const sp=(k,v)=>st.style.setProperty(k,v);
  sp('--wf',F.f); sp('--ww',F.w[ST.bold?1:0]); sp('--ws',ST.size/100); sp('--wc',ST.color); sp('--wp',ST.pos+'%');
  sp('--wo',shadowCss()); sp('--wbg',ST.bg?'rgba(8,8,12,'+(ST.bgop/100)+')':'transparent');
  st.classList.toggle('w-hasbg',!!ST.bg);
}
const offKey=n=>'hxh_w_off_'+n;
const eoKey=n=>'hxh_en_off_'+n;   // إزاحة الإنجليزية الكلية بالثواني (تشمل ما طُبِّق في الملف: manifest.enOff)
const fmtOff=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(1)+' ث';
function panelHtml(hasSubs){
  if(!hasSubs) return '';
  return `<div class="w-pop" id="wpop" hidden role="dialog" aria-label="تنسيق الترجمة">
      <div class="w-pop-h"><b>تنسيق الترجمة</b><button type="button" class="w-x" id="wpx" aria-label="إغلاق">✕</button></div>
      <div class="w-prevbox" aria-hidden="true"><span class="w-cue" dir="rtl"><span class="t">هكذا ستظهر الترجمة فوق المشهد</span></span></div>
      <div class="w-fld"><span class="w-lb">أنماط جاهزة</span><div class="w-chips" id="wpre">${Object.keys(PRESETS).map(k=>`<button type="button" class="rd-btn" data-p="${k}">${PRESETS[k].l}</button>`).join('')}</div></div>
      <div class="w-fld"><span class="w-lb">الخط</span><div class="w-seg" id="wfont" role="group" aria-label="الخط">${Object.keys(FONTS).map(k=>`<button type="button" data-f="${k}" style="font-family:${FONTS[k].f}">${FONTS[k].l}</button>`).join('')}</div></div>
      <div class="w-fld"><label class="w-lb" for="wsize">الحجم <output id="wsizeo"></output></label><input type="range" id="wsize" min="60" max="220" step="5"></div>
      <div class="w-fld"><span class="w-lb">اللون</span><div class="w-sw" id="wcol" role="group" aria-label="لون الترجمة">${COLORS.map(([c,l])=>`<button type="button" data-c="${c}" style="--c:${c}" aria-label="${l}" title="${l}"></button>`).join('')}</div></div>
      <div class="w-fld"><label class="w-lb" for="wout">حدّ الحروف <output id="wouto"></output></label><input type="range" id="wout" min="0" max="5" step="1"></div>
      <div class="w-fld w-row"><label class="w-chk"><input type="checkbox" id="wshadow"> ظلّ ناعم</label><label class="w-chk"><input type="checkbox" id="wbold"> خط عريض</label></div>
      <div class="w-fld w-row"><label class="w-chk"><input type="checkbox" id="wnl"> تسمية المتحدث («الراوي» أو «صوت خارجي») فوق كلامه</label></div>
      <div class="w-fld w-row"><label class="w-chk"><input type="checkbox" id="wbg"> خلفية خلف النص</label></div>
      <div class="w-fld" id="wbgf"><label class="w-lb" for="wbgop">كثافة الخلفية <output id="wbgopo"></output></label><input type="range" id="wbgop" min="15" max="95" step="5"></div>
      <div class="w-fld"><label class="w-lb" for="wpos">ارتفاع الترجمة <output id="wposo"></output></label><input type="range" id="wpos" min="3" max="45" step="1"></div>
      <div class="w-fld"><span class="w-lb">مزامنة التوقيت <output id="woffo"></output></span>
        <div class="w-sync" id="wsync"><button type="button" class="rd-btn" data-d="-0.5">−0.5</button><button type="button" class="rd-btn" data-d="-0.1">−0.1</button><button type="button" class="rd-btn" data-d="0">صفر</button><button type="button" class="rd-btn" data-d="0.1">+0.1</button><button type="button" class="rd-btn" data-d="0.5">+0.5</button></div>
        <p class="w-note">الموجب يؤخّر الترجمة والسالب يقدّمها. يُحفظ لكل حلقة.</p></div>
      <div class="w-fld" id="weof" hidden><span class="w-lb">توقيت الإنجليزية وحدها <output id="weoo"></output></span>
        <div class="w-sync" id="weo"><button type="button" class="rd-btn" data-d="-0.5">−0.5</button><button type="button" class="rd-btn" data-d="-0.1">−0.1</button><button type="button" class="rd-btn" data-d="0">صفر</button><button type="button" class="rd-btn" data-d="0.1">+0.1</button><button type="button" class="rd-btn" data-d="0.5">+0.5</button></div>
        <p class="w-note">يُضاف إلى مزامنة الترجمة العامة أعلاه. تُجمَع القيم من صفحة «مراجعة توقيت الإنجليزية».</p></div>
      <div class="w-fld"><button type="button" class="rd-btn" id="wreset">إعادة الضبط الافتراضي</button></div>
    </div>`;
}
const canHevc=()=>{ try{ return !!D.createElement('video').canPlayType('video/mp4; codecs="hvc1.2.4.L120.B0"'); }catch(_){ return false; } };
const pick=m=>(m.h264&&!canHevc())||(!m.mp4)?m.h264:m.mp4;
const altOf=(m,src)=>src===m.mp4&&m.h264?m.h264:(src===m.h264&&m.mp4?m.mp4:null);
function trHtml(){
  return `<aside class="w-tr" id="wtr" aria-label="نص الحلقة">
    <div class="w-tr-h"><b>نص الحلقة</b><span class="w-tr-n muted" id="wtrn"></span>
      <button class="rd-btn" id="wtrf" type="button" aria-pressed="true" title="يتبع السطر الحالي أثناء التشغيل">تتبّع</button></div>
    <input class="w-tr-q" id="wtrq" type="search" placeholder="ابحث في هذه الحلقة…" aria-label="بحث في نص الحلقة" autocomplete="off">
    <ol class="w-tr-l" id="wtrl"></ol>
  </aside>`;
}
const LN={jpn:'الياباني',ja:'الياباني',eng:'الإنجليزي',en:'الإنجليزي',ara:'العربي',ar:'العربي',fre:'الفرنسي',fra:'الفرنسي',spa:'الإسباني',por:'البرتغالي',ger:'الألماني',deu:'الألماني',ita:'الإيطالي',kor:'الكوري',zho:'الصيني',chi:'الصيني',rus:'الروسي',tur:'التركي',und:'غير محددة'};
const lname=l=>{ const b=String(l).replace(/\d+$/,''), d=String(l).match(/\d+$/); return (LN[b]||('«'+l+'»'))+(d?' '+d[0]:''); };
const audioHtml=m=>{ const o=(m.audio&&m.audio[0])||'', dubs=Object.keys(m.dub||{});
  return `<label class="w-l">لغة الصوت <select id="wal"${dubs.length?'':' disabled'} title="${dubs.length?'A لتبديل لغة الصوت':'لا توجد لغة صوت أخرى لهذه الحلقة'}"><option value="">${o?lname(o)+' (الأصلي)':'الأصلي'}</option>${dubs.map(l=>`<option value="${esc(l)}">${esc(lname(l))}</option>`).join('')}</select></label>${dubs.length?'':'<span class="w-ah muted">لا توجد لغة أخرى</span>'}
      <span class="w-ao" id="wao" hidden role="group" aria-label="مزامنة الصوت البديل"><span>تأخير الصوت <output id="waoo"></output></span><span class="w-sync">${[['-0.5','−0.5'],['-0.1','−0.1'],['0','صفر'],['0.1','+0.1'],['0.5','+0.5']].map(([d,t])=>`<button type="button" class="rd-btn" data-d="${d}">${t}</button>`).join('')}</span></span>`; };
/* ترجمة إنجليزية بتوقيت تقديري: subs_en/E###.en.vtt — معرّف كل مقطع «e12h» (آخر حرف: ثقة h مرتفعة، m متوسطة، l منخفضة) */
function parseEn(txt){ const out=[]; const tm=x=>{ const p=x.split(':').map(parseFloat); return p.reduce((a,b)=>a*60+b,0); };
  String(txt).replace(/\r/g,'').split(/\n\s*\n/).forEach(b=>{ const L=b.split('\n').filter(l=>l.trim()); const i=L.findIndex(l=>l.includes('-->')); if(i<0) return;
    const [a,e]=L[i].split('-->').map(x=>tm(x.trim().split(/\s/)[0])); const id=i>0?L[i-1].trim():''; const tx=L.slice(i+1).join('\n').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
    if(tx&&isFinite(a)&&isFinite(e)) out.push({s:a,e:e,tx:tx,c:/[hml]$/.test(id)?id.slice(-1):'m'}); });
  return out.sort((x,y)=>x.s-y.s); }
function playerHtml(n,m,o){
  const src=o.src||pick(m);
  return `<div class="w-stage" id="wst">
      <div class="w-vid">
        <video id="wv" controls controlslist="nofullscreen" disablepictureinpicture preload="metadata" playsinline src="${esc(url(src))}">
          ${m.vtt?`<track kind="subtitles" srclang="ar" label="العربية" src="${esc(url(m.vtt))}">`:''}
        </video>
        <div class="w-cv" aria-hidden="true"><div class="w-subs" id="wsubs"></div></div>
        <button class="w-fsb" id="wfsb" type="button" aria-label="ملء الشاشة" title="ملء الشاشة (F)">⛶</button>
        ${m.vtt?'<button class="w-aa" id="waa" type="button" aria-label="تنسيق الترجمة" aria-haspopup="dialog" aria-expanded="false">Aa</button><div class="w-toast" id="wtoast" role="status" aria-live="polite"></div>':''}
        <div class="w-err" id="werr" hidden></div>
      </div>
      ${panelHtml(!!m.vtt)}
    </div>
    <div class="w-chs" id="wchs" hidden></div>
    <div class="w-bar2" role="toolbar" aria-label="أدوات المشاهدة">
      ${o.prev?`<a class="rd-btn" href="${o.go(o.prev)}">← الحلقة ${o.prev}</a>`:''}${o.next?`<a class="rd-btn" href="${o.go(o.next)}">الحلقة ${o.next} →</a>`:''}
      <span class="rd-gap"></span>
      <label class="w-l">السرعة <select id="wrate">${[0.75,1,1.25,1.5,2].map(r=>`<option value="${r}"${r===S.rate?' selected':''}>${r}×</option>`).join('')}</select></label>
      ${audioHtml(m)}
      ${m.vtt?`<button class="rd-btn" id="wsub" type="button" aria-pressed="${S.subs}" title="C">الترجمة العربية</button>
      ${m.enVtt?`<button class="rd-btn" id="wen" type="button" aria-pressed="${S.en}" title="E — ترجمة إنجليزية بتوقيت تقديري (مطابَقة بالترجمة العربية)">الإنجليزية ≈</button>`:''}
      <button class="rd-btn" id="wsty" type="button" aria-haspopup="dialog" title="تنسيق الخط واللون والخلفية والتوقيت">تنسيق الترجمة</button>`:''}
      <button class="rd-btn" id="wauto" type="button" aria-pressed="${S.auto}" title="الانتقال للحلقة التالية عند النهاية">تشغيل تلقائي للتالية</button>
      <button class="rd-btn" id="wfs" type="button" title="F">ملء الشاشة</button>
      ${o.full?`<a class="rd-btn" href="#/watch/${n}">صفحة المشاهدة الكاملة</a>`:''}
    </div>`;
}

async function view(a,b){
  if(a==null||a==='') return list();
  const n=parseInt(a,10); const ctx=X(); await load(); try{ if(window.HXH_SPK) await window.HXH_SPK.load(); }catch(_){ } const t0=b!=null&&b!==''&&isFinite(parseFloat(b))?Math.max(0,parseFloat(b)):-1;
  const m=MAN.episodes[n]; const e=epE(n); const ttl=e?ctx.title(e):('الحلقة '+n);
  const prev=has(n-1)?n-1:0, next=has(n+1)?n+1:0;
  if(!m||!has(n)){
    ctx.page(`<section class="watch"><div class="crumbs"><a href="#/watch">الحلقات</a></div><h1>${esc(ttl)}</h1>
      <div class="w-empty"><h2>هذه الحلقة غير متوفرة محلياً</h2><p>لم أجد ملفها في <code dir="ltr">content/ANIME</code>.</p>
      ${e?`<p><a class="btn" href="#/e/${ctx.enc(e.id)}">صفحة الحلقة</a></p>`:''}</div></section>`); return;
  }
  cur={n,m,href:k=>'#/watch/'+k}; set('hxh_w_last',n);
  const src=pick(m);
  const sum=e&&e.ar&&e.ar.t?e.ar.t.split('\n').map(l=>`<p>${esc(l)}</p>`).join(''):'';
  const arcLine=e&&e.ar&&e.ar.r?esc(e.ar.r):'';
  ctx.page(`<section class="watch w-view">
    <div class="crumbs"><a href="#/watch">الحلقات</a> › ${esc(ttl)}</div>
    <div class="w-layout${m.vtt?' two':''}"><div class="w-main">${playerHtml(n,m,{prev,next,src,go:k=>'#/watch/'+k})}</div>${m.vtt?trHtml():''}</div>
    <div class="w-info"><h1>${esc(ttl)}</h1>${arcLine?`<p class="muted">${arcLine}</p>`:''}
      <p class="w-meta muted" dir="ltr">${esc(m.res||'')} ${m.video?'· '+esc(m.video.toUpperCase()):''} ${m.duration?'· '+fmt(m.duration):''}</p>
      ${m.audioInfo&&m.audioInfo.length?`<p class="w-meta muted">الصوت: ${m.audioInfo.map(a=>esc(lname(a.lang))+(a.codec?' · '+esc(String(a.codec).toUpperCase())+(a.ch?' '+(a.ch===1?'أحادي':a.ch===2?'ستيريو':a.ch+' قنوات'):''):'')).join(' ، ')}${Object.keys(m.dub||{}).length?' · أصوات بديلة: '+Object.keys(m.dub).map(l=>esc(lname(l))).join('، '):''}</p>`:''}
      ${e?`<p><a class="btn" href="#/e/${ctx.enc(e.id)}">صفحة الحلقة والشخصيات</a></p>`:''}
      <div id="wsrc"></div>
      ${sum?`<details class="w-sum"><summary>ملخّص الأحداث</summary>${sum}</details>`:''}
      ${HELP}</div>
  </section>`);
  wire(n,m,{prev,next,src,alt:altOf(m,src),href:k=>'#/watch/'+k,t0});
  srcRowHtml(n).then(h=>{ const h0=D.getElementById('wsrc'); if(h0&&cur&&cur.n===n) h0.innerHTML=h; });
}

function wire(n,m,o){
  const v=D.getElementById('wv'); if(!v) return; const err=D.getElementById('werr'), st=D.getElementById('wst');
  v.playbackRate=S.rate;
  const saved=pos(n); v.addEventListener('loadedmetadata',()=>{ if(o.t0>=0){ v.currentTime=(v.duration&&o.t0>=v.duration-2)?0:o.t0; v.play().catch(()=>{}); } else if(saved>5&&(!v.duration||saved<v.duration-20)) v.currentTime=saved; v.playbackRate=S.rate; });
  v.addEventListener('timeupdate',()=>{ const t=Date.now(); if(t-lastSave>4000&&v.currentTime>1){ lastSave=t; set('hxh_w_p_'+n,Math.floor(v.currentTime)); } });
  v.addEventListener('ended',()=>{ set('hxh_w_p_'+n,0); const d=done(); d[n]=1; set('hxh_w_done',d); if(S.auto&&o.next) location.hash=o.href(o.next); });
  let tried=false;
  v.addEventListener('error',()=>{
    if(!tried&&o.alt){ tried=true; v.src=url(o.alt); v.load(); return; }
    err.hidden=false;
    err.innerHTML=`<h2>لم يستطع المتصفح تشغيل هذه الحلقة</h2>
      <p>الملف بترميز HEVC (10-bit)، وبعض المتصفحات والأجهزة لا تدعمه. جرّب أحد الحلّين:</p>
      <p>١) افتح الأصل في مشغّل مثل VLC: <code dir="ltr">content/ANIME/${esc(m.mkv)}</code></p>
      <p>٢) أنشئ نسخة H.264 تعمل في كل المتصفحات (تُحفظ بجانب الأصل ولا تغيّرها):</p>
      <pre dir="ltr">python scripts/make_web_videos.py</pre>`;
  });
  const q=id=>D.getElementById(id);
  q('wrate').addEventListener('change',ev=>{ S.rate=+ev.target.value; v.playbackRate=S.rate; saveS(); });
  q('wauto').addEventListener('click',ev=>{ S.auto=!S.auto; saveS(); ev.currentTarget.setAttribute('aria-pressed',S.auto); });
  q('wfs').addEventListener('click',fs); q('wfsb').addEventListener('click',fs);
  v.addEventListener('dblclick',ev=>{ ev.preventDefault(); fs(); });
  /* زرّ ملء الشاشة الأصلي في المتصفح يُكبّر الفيديو وحده فتختفي الترجمة: نحوّله إلى ملء شاشة الإطار كاملاً */
  D.addEventListener('fullscreenchange',function h(){ if(!v.isConnected){ D.removeEventListener('fullscreenchange',h); return; }
    if(D.fullscreenElement===v){ D.exitFullscreen().then(()=>st.requestFullscreen&&st.requestFullscreen()).catch(()=>{}); } });
  v.addEventListener('webkitbeginfullscreen',()=>{ const t0=v.textTracks&&v.textTracks[0]; if(t0&&S.subs) t0.mode='showing'; });   // iOS: مشغّل النظام يعرض الترجمة بنفسه
  v.addEventListener('webkitendfullscreen',()=>{ const t0=v.textTracks&&v.textTracks[0]; if(t0) t0.mode='hidden'; });
  /* ── شريط الفصول: كل فصل مقتبس مقطع على خط الحلقة (الأوقات تقديرية من chapter_map.json) ── */
  (async()=>{
    const el=q('wchs'); if(!el) return; await chapterMap(); if(!el.isConnected) return;
    const cs=chaptersOf(n), segs=[]; cs.forEach((c,i)=>{ const t=i===0?0:sceneOf(n,c); if(i===0||t) segs.push({c,t}); });
    if(segs.length<2) return;
    const ctx=X(), E=ctx.E; const nameOf=c=>ctx.title(E['Chapter '+c]).replace(/^الفصل\s*\d+\s*[—-]\s*/,'');
    const dur=()=>v.duration||m.duration||0; let D0=0;
    const idxAt=t=>{ let i=0; segs.forEach((s,j)=>{ if(t>=s.t-0.5) i=j; }); return i; };
    const mark=()=>{ const D=dur(); if(!D||!el.firstChild) return; const t=v.currentTime||0, i=idxAt(t);
      el.querySelectorAll('.w-chseg').forEach((b,j)=>b.classList.toggle('on',j===i));
      const f=el.querySelector('.w-chfill'); if(f) f.style.width=Math.min(100,t/D*100)+'%';
      const nw=el.querySelector('.w-chnow'); const c=segs[i].c; if(nw&&nw.dataset.c!==String(c)){ nw.dataset.c=c; nw.innerHTML=`الآن (تقديرياً): <b>الفصل ${c}</b> — ${esc(nameOf(c))} <a href="#/read/${c}">📖 اقرأه</a>`; } };
    const build=()=>{ const D=dur(); if(!D||D===D0) return; D0=D; el.hidden=false;
      el.innerHTML=`<div class="w-chtrack" dir="ltr" role="group" aria-label="فصول المانغا داخل الحلقة">${segs.map((s,i)=>{ const a=s.t, b=i+1<segs.length?segs[i+1].t:D; return `<button type="button" class="w-chseg" style="flex:${Math.max(1,b-a).toFixed(0)}" data-i="${i}" title="الفصل ${s.c} — ${esc(nameOf(s.c))} · يبدأ تقريباً عند ${fmt(a)}"><span>ف ${s.c}</span></button>`; }).join('')}<span class="w-chfill" aria-hidden="true"></span></div><p class="w-chnow muted" aria-live="off"></p>`;
      mark(); };
    el.addEventListener('click',ev=>{ const b=ev.target.closest('.w-chseg'); if(!b) return; v.currentTime=segs[+b.dataset.i].t; v.play().catch(()=>{}); });
    ['loadedmetadata','durationchange'].forEach(e=>v.addEventListener(e,build)); ['timeupdate','seeked'].forEach(e=>v.addEventListener(e,mark)); build();
    if(cur&&cur.api) cur.api.chap=d=>{ const t=v.currentTime||0; let i=idxAt(t); if(d<0&&t-segs[i].t>4) i=i; else i+=d; i=Math.max(0,Math.min(segs.length-1,i)); v.currentTime=segs[i].t; cur.api.toast&&cur.api.toast('الفصل '+segs[i].c); };
  })();
  applyStyle();
  const api={toast(){}, subs(){}, size(){}, bg(){}, shift(){}, audio(){}, en(){}};
  /* ── لغة الصوت: الأصلي من الفيديو نفسه، والبدائل ملفات صوت جانبية (audio/E001.ara.m4a) تُشغَّل متزامنة معه ── */
  { const sel=q('wal'), dubs=m.dub||{}, langs=Object.keys(dubs);
    if(!sel||!langs.length) api.audio=()=>api.toast('لا توجد لغة صوت أخرى لهذه الحلقة');
    else {
      const ao=q('wao'), aoo=q('waoo'), okey=l=>'hxh_w_ao_'+n+'_'+l;
      let A=null, ac=null, gn=null, lang='', AOFF=0;
      const graph=()=>{ if(ac) return true; try{ const C=window.AudioContext||window.webkitAudioContext; ac=new C(); const src=ac.createMediaElementSource(v); gn=ac.createGain(); src.connect(gn); gn.connect(ac.destination); return true; }catch(_){ ac=null; return false; } };
      const sync=hard=>{ if(!A) return;
        if(!v.isConnected){ A.pause(); if(ac){ try{ ac.close(); }catch(_){} ac=null; } A=null; return; }
        const want=Math.max(0,v.currentTime+AOFF);
        if(hard||Math.abs(A.currentTime-want)>0.3){ try{ A.currentTime=want; }catch(_){} }
        A.playbackRate=v.playbackRate; A.volume=v.volume; A.muted=v.muted;
        if(v.paused||v.ended||v.seeking){ if(!A.paused) A.pause(); } else if(A.paused&&A.readyState>=2) A.play().catch(()=>{}); };
      ['play','playing','seeked'].forEach(e=>v.addEventListener(e,()=>sync(true)));
      ['pause','seeking','ratechange','volumechange','timeupdate','ended'].forEach(e=>v.addEventListener(e,()=>sync(false)));
      v.addEventListener('waiting',()=>{ if(A) A.pause(); });
      const setLang=(l,quiet)=>{
        if(l&&!dubs[l]) l='';
        if(l){
          if(!graph()){ sel.value=lang; api.toast('هذا المتصفح لا يسمح بتبديل لغة الصوت'); return; }
          if(!A){ A=new Audio(); A.preload='auto'; A.addEventListener('canplay',()=>sync(true));
            A.addEventListener('error',()=>{ if(lang) { const bad=lang; setLang('',true); api.toast('تعذّر تحميل ملف صوت '+lname(bad)); } }); }
          if(lang!==l) A.src=url(dubs[l]);
          AOFF=+get(okey(l),0)||0; gn.gain.value=0; if(ac.resume) ac.resume().catch(()=>{}); lang=l; sync(true);
        } else {
          if(A) A.pause(); if(gn) gn.gain.value=1; if(ac&&ac.resume) ac.resume().catch(()=>{}); lang='';
        }
        sel.value=lang; S.alang=lang; saveS(); if(ao){ ao.hidden=!lang; aoo.textContent=fmtOff(AOFF); }
        if(!quiet) api.toast('لغة الصوت: '+(lang?lname(lang):'الأصلي')); };
      sel.addEventListener('change',()=>setLang(sel.value));
      api.audio=()=>{ const all=['',...langs]; setLang(all[(all.indexOf(lang)+1)%all.length]); };
      if(ao) ao.addEventListener('click',ev=>{ const b=ev.target.closest('button[data-d]'); if(!b||!lang) return; const d=+b.dataset.d; AOFF=d===0?0:Math.round((AOFF+d)*10)/10; set(okey(lang),AOFF); aoo.textContent=fmtOff(AOFF); sync(true); api.toast('تأخير الصوت '+fmtOff(AOFF)); });
      // تفضيل سابق: يُطبَّق عند أول تشغيل (يكون بعد ضغطة المستخدم فلا يمنع المتصفح الصوت)
      if(S.alang&&dubs[S.alang]){ const pref=S.alang; const once=()=>{ v.removeEventListener('play',once); if(!lang) setLang(pref,true); }; v.addEventListener('play',once); sel.value=''; }
    } }
  const tr=m.vtt&&v.textTracks&&v.textTracks[0];
  if(tr){
    tr.mode='hidden';
    const ov=q('wsubs'), pop=q('wpop'), aa=q('waa'), sty=q('wsty'), sb=q('wsub'), tt=q('wtoast');
    const ltr=!!m.vttRaw;          // الملفات الأصلية كُتبت لعرضٍ أساسه من اليسار؛ هكذا تظهر الفواصل والاقتباسات في مكانها الصحيح
    let OFF=+get(offKey(n),0)||0, key=null, sample=false, raf=0, tmr=0, ctlT=0, trApi=null, EN=[], enP=null, enFail=false;
    const eo0=()=>+m.enOff||0; let EO=get(eoKey(n),null); EO=(EO==null||!isFinite(+EO))?null:+EO; const eoRel=()=>EO==null?0:EO-eo0();
    const enActive=t=>{ const x=t-OFF-eoRel(); let lo=0,hi=EN.length-1,i=-1; while(lo<=hi){ const mid=(lo+hi)>>1; if(EN[mid].s<=x){ i=mid; lo=mid+1; } else hi=mid-1; }
      const out=[]; for(let k=i;k>=0&&k>i-5;k--) if(EN[k].e>x) out.unshift(EN[k]); return out; };
    const ensureEn=()=>{ if(!m.enVtt||enP) return enP; enP=fetch(url(m.enVtt)).then(r=>{ if(!r.ok) throw 0; return r.text(); }).then(t=>{ EN=parseEn(t); key=null; paint(); if(trApi&&trApi.en) trApi.en(); }).catch(()=>{ enFail=true; enP=null; if(S.en){ S.en=false; saveS(); syncUi(); api.toast('تعذّر تحميل الترجمة الإنجليزية'); } }); return enP; };
    const active=t=>{ const c=tr.cues; if(!c||!c.length) return []; const x=t-OFF; let lo=0,hi=c.length-1,i=-1;
      while(lo<=hi){ const mid=(lo+hi)>>1; if(c[mid].startTime<=x){ i=mid; lo=mid+1; } else hi=mid-1; }
      const out=[]; for(let k=i;k>=0&&k>i-6;k--) if(c[k].endTime>x) out.unshift(c[k]); return out; };
    const cueEl=c=>{ const d=D.createElement('div'); const kd=kindOf(n,c.startTime,c.text); d.className='w-cue'+(kd?' nar':''); if(kd) d.dataset.sp=kd==='n'?'الراوي':'صوت خارجي'; { const S=window.HXH_SPK, sid=S&&S.get(n,c.startTime); if(sid&&sid!=='#n'){ d.classList.add('sp'); const sb=S.getB&&S.getB(n,c.startTime); d.dataset.sp=S.name(sid)+(sb&&sb!=='#n'?' / '+S.name(sb):''); } } d.dir=ltr?'ltr':'rtl'; const t=D.createElement('span'); t.className='t'; t.appendChild(c.getCueAsHTML()); if(!t.textContent.trim()) return null; d.appendChild(t); return d; };
    const paint=()=>{
      let a=S.subs?active(v.currentTime):[];
      const ea=S.en&&EN.length?enActive(v.currentTime):[];
      const k=a.map(c=>c.startTime+'-'+c.endTime).join('|')+(ea.length?'#'+ea.map(c=>c.s).join('|'):'')+(sample&&!a.length?'|S':'');
      if(k===key) return; key=k;
      if(trApi) trApi.mark(a);
      const els=a.map(cueEl).filter(Boolean);
      ea.forEach(c=>{ const d=D.createElement('div'); d.className='w-cue en'+(c.c==='l'?' lo':''); d.dir='ltr'; d.lang='en'; const t=D.createElement('span'); t.className='t'; t.textContent=c.tx; d.appendChild(t); els.push(d); });
      if(!els.length&&sample&&S.subs){ const d=D.createElement('div'); d.className='w-cue'; d.dir='rtl'; d.innerHTML='<span class="t">هكذا ستظهر الترجمة فوق المشهد</span>'; els.push(d); }
      ov.replaceChildren(...els);
    };
    const loop=()=>{ if(!v.isConnected){ raf=0; return; } paint(); raf=v.paused||v.ended?0:requestAnimationFrame(loop); };
    ['timeupdate','seeked','seeking','loadeddata','pause'].forEach(e=>v.addEventListener(e,paint));
    v.addEventListener('play',()=>{ st.classList.remove('is-paused'); if(!raf) raf=requestAnimationFrame(loop); });
    v.addEventListener('pause',()=>st.classList.add('is-paused'));
    st.classList.toggle('is-paused',v.paused);
    const te=v.querySelector('track'); if(te) te.addEventListener('load',paint); setTimeout(paint,300); setTimeout(paint,1500);
    // الترجمة ترتفع فوق أزرار المشغّل أثناء ظهورها
    const ctl=()=>{ st.classList.add('ctl'); clearTimeout(ctlT); ctlT=setTimeout(()=>st.classList.remove('ctl'),2800); };
    ['mousemove','touchstart','focusin','keydown'].forEach(e=>st.addEventListener(e,ctl,{passive:true})); st.addEventListener('mouseleave',()=>{ clearTimeout(ctlT); st.classList.remove('ctl'); });
    api.toast=msg=>{ tt.textContent=msg; tt.classList.add('on'); clearTimeout(tmr); tmr=setTimeout(()=>tt.classList.remove('on'),1300); };
    const syncUi=()=>{
      q('wsize').value=ST.size; q('wsizeo').textContent=ST.size+'%';
      q('wout').value=ST.outline; q('wouto').textContent=ST.outline?String(ST.outline):'بلا';
      q('wbgop').value=ST.bgop; q('wbgopo').textContent=ST.bgop+'%'; q('wbgf').classList.toggle('off',!ST.bg); q('wbgop').disabled=!ST.bg;
      q('wpos').value=ST.pos; q('wposo').textContent=ST.pos+'%';
      q('wnl').checked=S.narl!==false; ov.classList.toggle('w-nlab',S.narl!==false);
      q('wshadow').checked=!!ST.shadow; q('wbold').checked=!!ST.bold; q('wbg').checked=!!ST.bg;
      pop.querySelectorAll('#wfont button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===ST.font));
      pop.querySelectorAll('#wcol button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===ST.color));
      q('woffo').textContent=fmtOff(OFF);
      { const ef=q('weof'); if(ef){ ef.hidden=!m.enVtt; q('weoo').textContent=fmtOff(EO==null?eo0():EO); } }
      if(sb) sb.setAttribute('aria-pressed',S.subs);
      const eb=q('wen'); if(eb) eb.setAttribute('aria-pressed',S.en);
      const tw=q('wtr'); if(tw) tw.classList.toggle('en-on',!!S.en);
    };
    const upd=()=>{ applyStyle(); saveST(); syncUi(); };
    const open=(on)=>{ pop.hidden=!on; sample=on; key=null; paint(); [aa,sty].forEach(b=>b&&b.setAttribute('aria-expanded',on)); if(on){ syncUi(); const f=pop.querySelector('button:not(.w-x),input'); if(f&&!window.matchMedia('(pointer:coarse)').matches) pop.querySelector('.w-x').focus(); } };
    aa.addEventListener('click',()=>open(pop.hidden)); sty.addEventListener('click',()=>open(pop.hidden)); q('wpx').addEventListener('click',()=>{ open(false); aa.focus(); });
    st.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&!pop.hidden){ ev.stopPropagation(); open(false); aa.focus(); } });
    D.addEventListener('pointerdown',ev=>{ if(!pop.hidden&&!pop.contains(ev.target)&&ev.target!==aa&&ev.target!==sty) open(false); },true);
    q('wpre').addEventListener('click',ev=>{ const b=ev.target.closest('button[data-p]'); if(!b) return; Object.assign(ST,PRESETS[b.dataset.p].v); upd(); });
    q('wfont').addEventListener('click',ev=>{ const b=ev.target.closest('button[data-f]'); if(!b) return; ST.font=b.dataset.f; upd(); });
    q('wcol').addEventListener('click',ev=>{ const b=ev.target.closest('button[data-c]'); if(!b) return; ST.color=b.dataset.c; upd(); });
    q('wsize').addEventListener('input',ev=>{ ST.size=+ev.target.value; upd(); });
    q('wout').addEventListener('input',ev=>{ ST.outline=+ev.target.value; upd(); });
    q('wbgop').addEventListener('input',ev=>{ ST.bgop=+ev.target.value; upd(); });
    q('wpos').addEventListener('input',ev=>{ ST.pos=+ev.target.value; upd(); });
    q('wshadow').addEventListener('change',ev=>{ ST.shadow=ev.target.checked; upd(); });
    q('wbold').addEventListener('change',ev=>{ ST.bold=ev.target.checked; upd(); });
    q('wnl').addEventListener('change',ev=>{ S.narl=ev.target.checked; saveS(); syncUi(); });
    q('wbg').addEventListener('change',ev=>{ ST.bg=ev.target.checked; upd(); });
    q('wreset').addEventListener('click',()=>{ Object.assign(ST,PRESETS.cinema.v); upd(); api.toast('أُعيد الضبط الافتراضي'); });
    const shift=d=>{ OFF=d===0?0:Math.round((OFF+d)*10)/10; set(offKey(n),OFF); key=null; paint(); syncUi(); api.toast('توقيت الترجمة '+fmtOff(OFF)); };
    q('wsync').addEventListener('click',ev=>{ const b=ev.target.closest('button[data-d]'); if(b) shift(+b.dataset.d); });
    const eshift=d=>{ const base=EO==null?eo0():EO; EO=d===0?eo0():Math.round((base+d)*10)/10; if(EO===eo0()){ EO=null; try{ localStorage.removeItem(eoKey(n)); }catch(_){} } else set(eoKey(n),EO); key=null; paint(); if(trApi&&trApi.en) trApi.en(); syncUi(); api.toast('توقيت الإنجليزية '+fmtOff(EO==null?eo0():EO)); };
    { const ef=q('weof'); if(ef) ef.addEventListener('click',ev=>{ const b=ev.target.closest('button[data-d]'); if(b) eshift(+b.dataset.d); }); }
    sb.addEventListener('click',()=>api.subs());
    const enb=q('wen');
    api.en=()=>{ if(!m.enVtt){ api.toast('لا توجد ترجمة إنجليزية لهذه الحلقة'); return; } S.en=!S.en; saveS(); if(S.en) ensureEn(); key=null; paint(); syncUi(); api.toast(S.en?'الإنجليزية: ظاهرة (توقيت تقديري)':'الإنجليزية: مخفية'); };
    if(enb) enb.addEventListener('click',()=>api.en());
    if(S.en&&m.enVtt) ensureEn();
    api.subs=()=>{ S.subs=!S.subs; saveS(); key=null; paint(); syncUi(); api.toast(S.subs?'الترجمة: ظاهرة':'الترجمة: مخفية'); };
    api.size=d=>{ ST.size=Math.max(60,Math.min(220,ST.size+d)); upd(); api.toast('حجم الترجمة '+ST.size+'%'); };
    api.bg=()=>{ ST.bg=!ST.bg; upd(); api.toast(ST.bg?'خلفية الترجمة: مفعّلة':'خلفية الترجمة: بلا'); };
    api.shift=shift;

    /* ── نص الحلقة: كل سطر يقفز بالفيديو إلى لحظته، والسطر الحالي مُظلَّل ── */
    const lst=q('wtrl');
    if(lst){
      const qi=q('wtrq'), fb=q('wtrf'), cnt=q('wtrn'); let rows=[], built=false, follow=true, hold=0, rx=null; const byCue=new Map();
      const build=()=>{ const c=tr.cues; if(built||!c||!c.length) return; built=true;
        const frag=D.createDocumentFragment();
        for(let i=0;i<c.length;i++){ const f=c[i].getCueAsHTML(); const tx=(f.textContent||'').trim(); if(!tx) continue;
          const li=D.createElement('li'), b=D.createElement('button'); b.type='button'; b.className='w-line'; b.dataset.t=String(c[i].startTime);
          const ts=D.createElement('span'); ts.className='w-ts'; ts.textContent=fmt(c[i].startTime);
          const sp=D.createElement('span'); sp.className='w-raw'; sp.dir=ltr?'ltr':'rtl'; sp.textContent=tx;
          const bx=D.createElement('span'); bx.className='w-bx'; bx.appendChild(sp);
          b.append(ts,bx); li.appendChild(b); frag.appendChild(li);
          { const raw=c[i].text, t0=c[i].startTime; const nb=D.createElement('button'); nb.type='button'; nb.className='w-nb';
            const sync=()=>{ const kd=kindOf(n,t0,raw); li.classList.toggle('nar',kd==='n'); li.classList.toggle('vo',kd==='v'); nb.setAttribute('aria-pressed',kd==='n');
              nb.textContent=kd==='v'?'صوت خارجي':'الراوي';
              const nx=nextKind(n,t0,raw); const lab=nx==='n'?'تحديد هذا السطر كلاماً للراوي':(nx==='v'?'إلغاء كون هذا السطر للراوي (يبقى صوتاً خارجياً)':'إلغاء كون هذا السطر للراوي');
              nb.title=(kd==='v'?'صوت خارجي بين علامتي تنصيص (راوٍ أو أفكار شخصية) — ':'')+lab; nb.setAttribute('aria-label',lab); };
            sync(); nb.addEventListener('click',()=>{ kindSet(n,t0,raw,nextKind(n,t0,raw)); sync(); key=null; paint(); }); li.appendChild(nb);
            { const S=window.HXH_SPK, sid=S&&S.get(n,t0); if(sid){ const a=D.createElement('a'); a.className='w-sp'; a.href='#/speakers/'+n; { const sb=S.getB&&S.getB(n,t0); a.textContent=S.name(sid)+(sb?' / '+S.name(sb):''); } a.title='المتحدث — اضغط لتعديل المتحدثين'; li.classList.add('has-sp'); li.appendChild(a); } } }
          rows.push({li,sp,bx,tx,t:c[i].startTime,k:norm(tx.replace(/\n/g,' ')),en:[],ek:'',ee:null}); byCue.set(c[i],li); }
        lst.replaceChildren(frag); cnt.textContent=rows.length+' سطراً'; attachEn(); };
      /* كل سطر إنجليزي يُلحق بآخر سطر عربي يبدأ قبل منتصفه، فلا يضيع شيء مهما كان التوقيت */
      const attachEn=()=>{ if(!rows.length||!EN.length) return;
        rows.forEach(r=>{ r.en=[]; if(r.ee){ r.ee.remove(); r.ee=null; } });
        EN.forEach(c=>{ const mid=(c.s+c.e)/2+OFF+eoRel(); let lo=0,hi=rows.length-1,i=0; while(lo<=hi){ const x=(lo+hi)>>1; if(rows[x].t<=mid){ i=x; lo=x+1; } else hi=x-1; } rows[i].en.push(c); });
        rows.forEach(r=>{ if(!r.en.length){ r.ek=''; return; } const e=D.createElement('span'); e.className='w-en'; e.dir='ltr'; e.lang='en'; e.textContent=r.en.map(c=>c.tx.replace(/\n/g,' ')).join(' '); r.bx.appendChild(e); r.ee=e; r.ek=e.textContent.toLowerCase(); });
        if(qi&&qi.value) qi.dispatchEvent(new Event('input')); };
      ['load'].forEach(e=>{ const te=v.querySelector('track'); if(te) te.addEventListener(e,build); }); v.addEventListener('loadeddata',build); setTimeout(build,300); setTimeout(build,1500);
      lst.addEventListener('click',ev=>{ const b=ev.target.closest('.w-line'); if(!b) return; v.currentTime=Math.max(0,parseFloat(b.dataset.t)+OFF); v.play().catch(()=>{}); });
      ['wheel','touchmove','pointerdown'].forEach(e=>lst.addEventListener(e,()=>{ hold=Date.now()+6000; },{passive:true}));
      fb.addEventListener('click',()=>{ follow=!follow; fb.setAttribute('aria-pressed',follow); hold=0; });
      qi.addEventListener('focus',()=>{ if(m.enVtt) ensureEn(); },{once:true});
      qi.addEventListener('input',()=>{ const t=norm(qi.value).split(' ').filter(Boolean); rx=termRx(t); const rxi=rx?new RegExp(rx.source,'gi'):null; let shown=0;
        rows.forEach(r=>{ const hitAr=!t.length||t.every(x=>r.k.includes(x)); const hitEn=!!t.length&&!!r.ek&&t.every(x=>r.k.includes(x)||r.ek.includes(x)); const ok=hitAr||hitEn;
          r.li.hidden=!ok; r.li.classList.toggle('hit-en',hitEn&&!hitAr); if(ok) shown++; r.sp.innerHTML=t.length&&ok?hl(r.tx,rx):''; if(!(t.length&&ok)) r.sp.textContent=r.tx;
          if(r.ee){ const et=r.en.map(c=>c.tx.replace(/\n/g,' ')).join(' '); if(t.length&&ok) r.ee.innerHTML=hl(et,rxi); else r.ee.textContent=et; } });
        cnt.textContent=t.length?shown+' من '+rows.length:rows.length+' سطراً'; });
      qi.addEventListener('keydown',ev=>ev.stopPropagation());
      let prev=[];
      trApi={en:attachEn, mark(a){ prev.forEach(li=>li.classList.remove('on')); prev=a.map(c=>byCue.get(c)).filter(Boolean); prev.forEach(li=>li.classList.add('on'));
        if(follow&&Date.now()>hold&&prev[0]&&!prev[0].hidden){ const el=prev[0]; lst.scrollTo({top:el.offsetTop-lst.clientHeight/2+el.offsetHeight/2,behavior:'smooth'}); } }};
    }
    syncUi();
  }
  if(cur) cur.api=api;
}
function fs(){ const st=D.getElementById('wst'); if(!st) return; if(D.fullscreenElement) D.exitFullscreen(); else if(st.requestFullscreen) st.requestFullscreen(); else { const v=D.getElementById('wv'); if(v&&v.webkitEnterFullscreen) v.webkitEnterFullscreen(); } }

D.addEventListener('keydown',ev=>{
  const v=D.getElementById('wv'); if(!v||!cur) return;
  if(!/^#\/watch\/\d+/.test(location.hash)){ const r=v.getBoundingClientRect(); if(r.bottom<60||r.top>innerHeight-60) return; }
  const t=ev.target; if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if(ev.ctrlKey||ev.metaKey||ev.altKey) return;
  const A=cur.api||{}, k=ev.key; let used=true;
  if(k===' '||k==='k'||k==='K'){ if(t&&/^(BUTTON|A)$/.test(t.tagName)&&k===' ') return; v.paused?v.play():v.pause(); }
  else if(k==='ArrowRight') v.currentTime+=5; else if(k==='ArrowLeft') v.currentTime-=5;
  else if(k==='l'||k==='L') v.currentTime+=10; else if(k==='j'||k==='J') v.currentTime-=10;
  else if(k==='f'||k==='F') fs(); else if(k==='m'||k==='M') v.muted=!v.muted;
  else if(k==='c'||k==='C'){ if(A.subs) A.subs(); }
  else if(k==='e'||k==='E'){ if(A.en&&cur.m&&cur.m.enVtt) A.en(); else used=false; }
  else if(k==='a'||k==='A'){ if(A.audio) A.audio(); else used=false; }
  else if(k==='+'||k==='='){ if(A.size) A.size(5); } else if(k==='-'||k==='_'){ if(A.size) A.size(-5); }
  else if(k==='b'||k==='B'){ if(A.bg) A.bg(); }
  else if(k==='g'||k==='G'){ if(A.shift) A.shift(-0.1); } else if(k==='h'||k==='H'){ if(A.shift) A.shift(0.1); }
  else if(k==='['||k===']'){ if(A.chap) A.chap(k===']'?1:-1); else used=false; }
  else if(k==='n'||k==='N'){ if(has(cur.n+1)) location.hash=cur.href(cur.n+1); }
  else if(k==='p'||k==='P'){ if(has(cur.n-1)) location.hash=cur.href(cur.n-1); }
  else if(k==='>'||k==='<'){ const r=[0.75,1,1.25,1.5,2]; let i=r.indexOf(S.rate); i=Math.max(0,Math.min(r.length-1,i+(k==='>'?1:-1))); S.rate=r[i]; v.playbackRate=S.rate; saveS(); const s=D.getElementById('wrate'); if(s) s.value=String(S.rate); }
  else used=false;
  if(used){ ev.preventDefault(); ev.stopImmediatePropagation(); }
},true);
window.addEventListener('hashchange',()=>{ const v=D.getElementById('wv'); if(v){ try{ v.pause(); }catch(_){} } setTimeout(()=>{ if(!D.getElementById('wv')) cur=null; },0); });

/* مشغّل مدمج في صفحة الحلقة #/e/Episode N (2011) */
const epHref=k=>'#/e/'+X().enc('Episode '+k+' (2011)');
async function decorate(){
  const m=location.hash.match(/^#\/e\/Episode(?:%20|\s)(\d+)(?:%20|\s)\(2011\)$/); if(!m) return;
  await load(); const n=+m[1]; if(!has(n)) return;
  const host=D.querySelector('main .entity'); if(!host||D.getElementById('wst')) return;
  const mm=MAN.episodes[n], prev=has(n-1)?n-1:0, next=has(n+1)?n+1:0;
  const sec=D.createElement('section'); sec.className='watch w-embed'; sec.setAttribute('aria-label','مشاهدة الحلقة');
  sec.innerHTML=playerHtml(n,mm,{prev,next,go:epHref,full:true})+(mm.vtt?trHtml().replace('class="w-tr"','class="w-tr below"'):'');
  host.parentNode.insertBefore(sec,host);
  cur={n,m:mm,href:epHref}; set('hxh_w_last',n);
  wire(n,mm,{prev,next,src:pick(mm),alt:altOf(mm,pick(mm)),href:epHref});
  srcRowHtml(n).then(h=>{ if(h&&sec.isConnected&&!sec.querySelector('.w-src')) sec.insertAdjacentHTML('beforeend',h); });
}

/* صفحة الفصل: أزرار «شاهد في الأنمي» */
async function decorateChapter(){
  const m=location.hash.match(/^#\/e\/Chapter(?:%20|\s)(\d+)$/); if(!m) return;
  await load(); await chapterMap(); const c=+m[1]; const eps=episodesOf(c); if(!eps.length||D.querySelector('.ch-watch')) return;
  const host=D.querySelector('main .metarow')||D.querySelector('main .ehead'); if(!host) return;
  host.insertAdjacentHTML('afterend',`<div class="w-src ch-watch" role="group" aria-label="شاهد في الأنمي"><span class="muted">شاهد اقتباس هذا الفصل:</span>${eps.map(k=>{ const t=sceneOf(k,c); return `<a class="btn primary" href="${wlink(k,t)}"${t?' title="تقدير آلي لبداية الفصل في الحلقة"':''}>▶ الحلقة ${k}${t?' ≈'+fmt(t):''}</a>`; }).join('')}</div>`);
}
D.addEventListener('hxh:render',()=>{ decorate().catch(()=>{}); decorateChapter().catch(()=>{}); });
window.HXH_WATCH={load,has,url,man:()=>MAN,epE,norm,termRx,hl,fmt,esc,parseEn,isNarr,kindOf,kindSet,kindAuto,nextKind,narrOf,nfix,episodesOf,chaptersOf,chapterMap,sceneOf,cmap:()=>CM};
window.EXTRA=window.EXTRA||{}; window.EXTRA.watch=view;
})();
