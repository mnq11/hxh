/* فحص الترجمتين — نتائج scripts/verify_subs.py (verify_report.json):
   ١) التوقيت مقابل الكلام الفعلي في الصوت، ٢) اتساق النص بين العربية والإنجليزية، ٣) جودة صياغة العربية. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH;
const esc=s=>X().esc(String(s));
let REP=null, ST={sort:'lag',open:0,shown:30};
const f1=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2);
const med=a=>{ const b=a.filter(x=>isFinite(x)).sort((x,y)=>x-y); return b.length?b[b.length>>1]:0; };
const pc=(a,b)=>b?Math.round(100*a/b)+'٪':'—';
function stats(){
  const E=REP.episodes, ks=Object.keys(E).map(Number).sort((a,b)=>a-b);
  const g=(side,key)=>ks.map(k=>E[k][side]&&E[k][side][key]);
  const S={ks, n:ks.length};
  S.ar={lag:med(g('ar','lag').map(Math.abs)), drift:med(g('ar','drift')), p90:med(g('ar','onsetP90')), onset:med(g('ar','onsetMed')), over05:ks.filter(k=>E[k].ar&&Math.abs(E[k].ar.lag)>0.5).length, over1:ks.filter(k=>E[k].ar&&Math.abs(E[k].ar.lag)>1).length, drift05:ks.filter(k=>E[k].ar&&E[k].ar.drift>0.5).length, drift1:ks.filter(k=>E[k].ar&&E[k].ar.drift>1).length};
  S.en={lag:med(g('en','lag').map(Math.abs)), drift:med(g('en','drift')), p90:med(g('en','onsetP90')), onset:med(g('en','onsetMed')), over05:ks.filter(k=>E[k].en&&Math.abs(E[k].en.lag)>0.5).length, over1:ks.filter(k=>E[k].en&&Math.abs(E[k].en.lag)>1).length, drift05:ks.filter(k=>E[k].en&&E[k].en.drift>0.5).length, drift1:ks.filter(k=>E[k].en&&E[k].en.drift>1).length};
  S.arP90Better=ks.filter(k=>E[k].ar&&E[k].en&&E[k].ar.onsetP90<E[k].en.onsetP90-0.05).length; S.enP90Better=ks.filter(k=>E[k].ar&&E[k].en&&E[k].en.onsetP90<E[k].ar.onsetP90-0.05).length;
  const T=ks.map(k=>E[k].text).filter(Boolean); const sum=key=>T.reduce((a,t)=>a+(t[key]||0),0);
  S.t={groups:sum('groups'), flags:sum('flags'), noAr:sum('noAr'), noEn:sum('arOnly'), by:{}};
  ['digits','question','length','name'].forEach(k=>{ S.t.by[k]=T.reduce((a,t)=>a+((t.byKind||{})[k]||0),0); });
  const F=ks.map(k=>E[k].form.counts); const fs=key=>F.reduce((a,f)=>a+f[key],0);
  S.f={cues:fs('cues'), lines:fs('lines'), lead:fs('leadPunct'), unb:fs('unbalanced'), cps:fs('cps'), overlap:fs('overlap')};
  return S;
}
const rowScore={
  lag:k=>-Math.abs(REP.episodes[k].ar.lag),
  drift:k=>-REP.episodes[k].ar.drift,
  flags:k=>REP.episodes[k].text?-REP.episodes[k].text.flags/Math.max(1,REP.episodes[k].text.groups):0,
  lead:k=>-REP.episodes[k].form.counts.leadPunct/Math.max(1,REP.episodes[k].form.counts.lines),
  ep:k=>+k,
};
function tr(k){
  const e=REP.episodes[k], a=e.ar, n=e.en, t=e.text, f=e.form.counts;
  const bad=(c,x)=>c?` class="${x}"`:'';
  return `<tr data-k="${k}"><td><a href="#/watch/${k}">${k}</a></td>
    <td${bad(Math.abs(a.lag)>0.5,'vf-bad')} dir="ltr">${f1(a.lag)}</td><td${bad(a.drift>0.5,'vf-bad')} dir="ltr">${a.drift.toFixed(2)}</td><td dir="ltr">${a.onsetP90.toFixed(2)}</td>
    <td dir="ltr">${n?f1(n.lag):'—'}</td><td dir="ltr">${n?n.onsetP90.toFixed(2):'—'}</td>
    <td${bad(t&&t.flags/Math.max(1,t.groups)>0.14,'vf-bad')}>${t?t.flags:'—'}</td><td>${t?t.noAr+'/'+t.arOnly:'—'}</td><td>${pc(f.leadPunct,f.lines)}</td>
    <td><button type="button" class="btn vf-o" data-k="${k}" aria-expanded="false">تفاصيل</button></td></tr>`;
}
const WHY={'no-ar':'إنجليزي بلا مقابل عربي','no-en':'عربي بلا مقابل إنجليزي',digits:'أرقام مختلفة',question:'علامة استفهام مختلفة',length:'فرق طول كبير'};
const why=w=>w.startsWith('name:')?'الاسم «'+w.slice(5)+'» غائب':(WHY[w]||w);
function detail(k){
  const e=REP.episodes[k], a=e.ar, n=e.en, t=e.text, f=e.form;
  const L=(t?t.top:[]).slice(0,12).map(x=>`<li><a class="vf-t" href="#/watch/${k}/${Math.max(0,Math.floor(x.t-1))}" dir="ltr">${W().fmt(x.t)}</a> <small class="muted">${x.why.map(why).map(esc).join(' · ')}</small>
      <div class="vf-p"><span dir="rtl">${esc(x.ar||'—')}</span><span dir="ltr">${esc(x.en||'—')}</span></div></li>`).join('');
  const P=(f.examples.leadPunct||[]).slice(0,5).map(x=>`<li><a class="vf-t" href="#/watch/${k}/${Math.max(0,Math.floor(x[0]-1))}" dir="ltr">${W().fmt(x[0])}</a> <span dir="rtl">${esc(x[1])}</span></li>`).join('');
  return `<tr class="vf-d"><td colspan="10"><div class="vf-box">
    <p class="muted">العربية: تغطية الكلام ${Math.round(a.coverage*100)}٪ · إزاحة الثلاثيات (ث): <span dir="ltr">${a.lagThirds.map(f1).join(' / ')}</span> · وسيط خطأ البداية <span dir="ltr">${f1(a.onsetMed)}</span> ث${n?` — الإنجليزية: إزاحة <span dir="ltr">${f1(n.lag)}</span>، انجراف ${n.drift.toFixed(2)}`:''}</p>
    ${L?`<h3>مقاطع تستحق نظرة <small class="muted">(مرشّحات لا أخطاء مؤكدة)</small></h3><ul class="vf-l">${L}</ul>`:'<p class="muted">لا مقاطع مشبوهة في النص.</p>'}
    ${P?`<h3>علامات ترقيم في بداية السطر</h3><ul class="vf-l">${P}</ul>`:''}</div></td></tr>`;
}
function draw(){
  const S=stats(), ctx=X(), ks=S.ks.slice().sort((x,y)=>rowScore[ST.sort](y)-rowScore[ST.sort](x)||x-y); if(ST.sort==='ep') ks.sort((x,y)=>x-y);
  const shown=ks.slice(0,ST.shown);
  ctx.page(`<section class="watch vf">
    <h1>فحص الترجمة والتوقيت</h1>
    <p class="lead">قياس فعلي على صوت الحلقات الـ${S.n}: متى يبدأ الكلام ومتى تظهر الترجمة، وهل النص العربي والإنجليزي يقولان الشيء نفسه، وهل صياغة العربية سليمة شكلياً.</p>
    <div class="vf-grid">
      <article class="cr-card"><h2>١ — التوقيت مقابل الصوت</h2>
        <table class="vf-s"><thead><tr><th></th><th>العربية</th><th>الإنجليزية</th></tr></thead><tbody>
          <tr><th>وسيط الإزاحة المطلقة</th><td dir="ltr">${S.ar.lag.toFixed(2)} ث</td><td dir="ltr">${S.en.lag.toFixed(2)} ث</td></tr>
          <tr><th>حلقات إزاحتها > 0.5 ث</th><td>${S.ar.over05}</td><td>${S.en.over05}</td></tr>
          <tr><th>حلقات إزاحتها > 1 ث</th><td>${S.ar.over1}</td><td>${S.en.over1}</td></tr>
          <tr><th>حلقات انجرافها > 0.5 ث</th><td>${S.ar.drift05}</td><td>${S.en.drift05}</td></tr>
          <tr><th>خطأ بداية السطر (الشريحة 90٪)</th><td dir="ltr">${S.ar.p90.toFixed(2)} ث</td><td dir="ltr">${S.en.p90.toFixed(2)} ث</td></tr></tbody></table>
        <p class="muted">الإنجليزية تأخذ توقيتها من العربية، فلا يمكن أن تكون أدق منها: بداية الأسطر العربية أدق في ${S.arP90Better} حلقة مقابل ${S.enP90Better} للإنجليزية، لأن الإنجليزية تُقسَّم وتُدمج.</p></article>
      <article class="cr-card"><h2>٢ — اتساق النص</h2>
        <p><b>${S.t.groups.toLocaleString('en')}</b> مقطعاً متقابلاً؛ مرشّحات المراجعة <b>${S.t.flags.toLocaleString('en')}</b> (${pc(S.t.flags,S.t.groups)}).</p>
        <ul class="vf-u"><li>إنجليزي بلا مقابل عربي: <b>${S.t.noAr}</b></li><li>عربي بلا مقابل إنجليزي: <b>${S.t.noEn}</b></li><li>اختلاف علامة الاستفهام: ${S.t.by.question}</li><li>فرق طول كبير: ${S.t.by.length}</li><li>اسم من القاموس غائب في الإنجليزية: ${S.t.by.name}</li><li>أرقام مختلفة: ${S.t.by.digits}</li></ul>
        <p class="muted">فحص آلي للمطابقة لا للمعنى؛ المرشّحات تحتاج عيناً بشرية.</p></article>
      <article class="cr-card"><h2>٣ — صياغة العربية</h2>
        <ul class="vf-u"><li>أسطر علامة الترقيم في بدايتها (خلل اتجاه RTL): <b>${S.f.lead.toLocaleString('en')}</b> من ${S.f.lines.toLocaleString('en')} (${pc(S.f.lead,S.f.lines)})</li>
          <li>مقاطع أقواسها غير متزنة (أسماء مقلوبة): <b>${S.f.unb.toLocaleString('en')}</b> (${pc(S.f.unb,S.f.cues)})</li><li>سرعة قراءة تتجاوز 22 حرفاً/ث: ${S.f.cps}</li><li>تداخل في التوقيت: ${S.f.overlap}</li></ul>
        <p class="muted">هذا الخلل في الملف نفسه، ويجعل العربية تبدو أقل دقة من الإنجليزية رغم سلامة التوقيت.</p></article></div>
    <div class="cr-bar"><label>رتّب الحلقات حسب <select id="vf-s"><option value="lag"${ST.sort==='lag'?' selected':''}>أكبر إزاحة</option><option value="drift"${ST.sort==='drift'?' selected':''}>أكبر انجراف</option><option value="flags"${ST.sort==='flags'?' selected':''}>أكثر مرشّحات النص</option><option value="lead"${ST.sort==='lead'?' selected':''}>أكثر خللاً ترقيمياً</option><option value="ep"${ST.sort==='ep'?' selected':''}>رقم الحلقة</option></select></label></div>
    <div class="vf-wrap"><table class="vf-tb"><thead><tr><th>حلقة</th><th title="موجب: تُؤخَّر الترجمة">إزاحة ع</th><th>انجراف ع</th><th>خطأ البداية ع</th><th>إزاحة إ</th><th>خطأ البداية إ</th><th>مرشّحات النص</th><th>إ/ع بلا مقابل</th><th>ترقيم مقلوب</th><th></th></tr></thead>
      <tbody id="vf-b">${shown.map(tr).join('')}</tbody></table></div>
    ${ST.shown<ks.length?`<p><button class="btn" type="button" id="vf-m">عرض المزيد (${ks.length-ST.shown})</button></p>`:''}
    <h2>كيف قيس هذا؟</h2>
    <p class="muted">من صوت كل حلقة استُخرج «نشاط الكلام» (طاقة + انتظام طبقة الصوت)، وقورن بنوافذ السطور بارتباط متقاطع ±3 ث. الإزاحة السالبة الصغيرة (≈ −0.2 ث) طبيعية لأن السطر يبقى ظاهراً بعد انتهاء الكلام. الموسيقى والغناء قد تُعدّ كلاماً، فالإزاحة والانجراف أوثق من «نسبة التغطية» (≈40٪). لم أُعدّل أي ملف ترجمة.</p>
  </section>`);
  wire();
}
function wire(){
  const R=D.querySelector('.vf'); if(!R) return;
  R.querySelector('#vf-s').addEventListener('change',ev=>{ ST.sort=ev.target.value; ST.shown=30; draw(); });
  const m=R.querySelector('#vf-m'); if(m) m.addEventListener('click',()=>{ ST.shown+=40; const y=scrollY; draw(); scrollTo(0,y); });
  R.querySelector('#vf-b').addEventListener('click',ev=>{ const b=ev.target.closest('.vf-o'); if(!b) return; const tb=b.closest('tr'), nx=tb.nextElementSibling;
    if(nx&&nx.classList.contains('vf-d')){ nx.remove(); b.setAttribute('aria-expanded','false'); return; }
    tb.insertAdjacentHTML('afterend',detail(+b.dataset.k)); b.setAttribute('aria-expanded','true'); });
}
async function view(){
  const ctx=X(), w=W(); await w.load();
  ctx.page('<section class="watch vf"><h1>فحص الترجمة والتوقيت</h1><p class="muted">يُحمَّل التقرير…</p></section>');
  try{ const r=await fetch(w.url('verify_report.json'),{cache:'no-cache'}); if(!r.ok) throw 0; REP=await r.json(); }catch(_){ REP=null; }
  if(!REP||!REP.episodes||!Object.keys(REP.episodes).length){ ctx.page('<section class="watch vf"><h1>فحص الترجمة والتوقيت</h1><div class="w-empty"><h2>لا يوجد تقرير بعد</h2><p>شغّل <code dir="ltr">python3 -I scripts/verify_subs.py</code> من جذر المشروع (نحو 12 دقيقة)، ثم أعد فتح الصفحة.</p></div></section>'); return; }
  draw();
}
window.EXTRA=window.EXTRA||{}; window.EXTRA.verify=view;
})();
