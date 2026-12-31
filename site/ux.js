/* ux.js — طبقة تجربة المستخدم العابرة للموقع (بلا اعتماديات). يُحمَّل بعد lore.js.
   تعتمد على: الحدث hxh:render، window.HXH_CTX، window.HXH_UI، وعلى DOM الصفحات (لا تعدّل app.js).
   الميزات: المفضلة وآخر ما قرأت (#/favs)، درع الحرق، اختصارات لوحة المفاتيح، إشعارات toast،
   نسخ/مشاركة الرابط، استعادة موضع التمرير، شريط «تابع القراءة»، شريط الاتصال.
   التخزين: localStorage داخل try/catch دائماً مع نسخة احتياطية في الذاكرة. المفاتيح بالبادئة hxh_. */
(function(){'use strict';
const D=document, W=window;
const $=(s,r=D)=>r.querySelector(s), $$=(s,r=D)=>[...r.querySelectorAll(s)];
const X=()=>W.HXH_CTX||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* أي عطل في ميزة لا يجوز أن يكسر الصفحة */
const safe=(fn,tag)=>{ if(typeof fn!=='function') return; try{ return fn(); }catch(err){ try{ console.warn('[ux]',tag||'',err); }catch(_){} } };

/* ───────── أيقونات (مضمّنة لأن ملف sprite ليس ضمن ملفاتي) ───────── */
const P={
  star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  shield:'<path d="M12 3l7 3v5.500c0 4.200-2.900 7.600-7 9.500-4.100-1.900-7-5.300-7-9.500V6z"/><path d="M9 12l2.200 2.200L15.200 10"/>',
  share:'<path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  down:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  up:'<path d="M12 15V3M7 8l5-5 5 5M5 21h14"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  kb:'<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  eye:'<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  link:'<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1 1"/><path d="M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1-1"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  arrow:'<path d="M19 12H5M11 6l-6 6 6 6"/>'
};
const ic=(n,cls='i')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n]||''}</svg>`;

/* ───────── التخزين ───────── */
const cache={}; let storeOK=true;
function sget(k,def){
  if(k in cache) return cache[k];
  let v=def;
  try{ const raw=localStorage.getItem('hxh_'+k); if(raw!=null) v=JSON.parse(raw); }catch(_){ storeOK=false; }
  cache[k]=v; return v;
}
function sset(k,v){
  cache[k]=v;
  try{ localStorage.setItem('hxh_'+k,JSON.stringify(v)); return true; }catch(_){ storeOK=false; return false; }
}
const MAXR=30, MAXF=500;
const listGet=k=>{ const v=sget(k,[]); return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'):[]; };
const favs=()=>listGet('favs'), recents=()=>listGet('recent');
const known=l=>{ const E=X().E||{}; return l.filter(x=>E[x.id]); };
const isFav=id=>favs().some(x=>x.id===id);
function setFav(id,on){ let l=favs().filter(x=>x.id!==id); if(on) l.unshift({id,t:Date.now()}); sset('favs',l.slice(0,MAXF)); }
function addRecent(id){ const l=recents().filter(x=>x.id!==id); l.unshift({id,t:Date.now()}); sset('recent',l.slice(0,MAXR)); }
const keysOn=()=>sget('keys',true)!==false;

/* ───────── أدوات عامة ───────── */
function routeInfo(){
  /* المسار قد يحمل معاملات (#/characters?nen=Emission&s=…): نفصلها قبل التقسيم */
  const path=location.hash.replace(/^#\/?/,'').split('?')[0];
  const p=path.split('/').map(s=>{ try{ return decodeURIComponent(s); }catch(_){ return s; } });
  return {r:p[0]||'',a:p[1],b:p[2]};
}
const curEntity=()=>{ const ri=routeInfo(), E=X().E||{}; return ri.r==='e'&&ri.a&&E[ri.a]?E[ri.a]:null; };
const ttl=e=>{ const c=X(); return c.title?c.title(e):e.id; };
const tyAr=e=>(X().TYPE_AR||{})[e.ty]||'';
function ago(t){
  const s=Math.max(0,(Date.now()-t)/1000);
  if(s<45) return 'الآن';
  const U=[[60,60,'minute'],[3600,24,'hour'],[86400,7,'day'],[604800,4.345,'week'],[2629800,12,'month'],[31557600,1e9,'year']];
  let unit='minute',val=s/60;
  for(const [sec,lim,u] of U){ unit=u; val=s/sec; if(val<lim) break; }
  val=Math.max(1,Math.floor(val));
  try{ return new Intl.RelativeTimeFormat('ar-u-nu-latn',{numeric:'auto'}).format(-val,unit); }catch(_){ return 'قبل قليل'; }
}
function el(tag,cls,html){ const n=D.createElement(tag); if(cls) n.className=cls; if(html!=null) n.innerHTML=html; return n; }
function focusables(root){
  return $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])',root).filter(n=>n.offsetParent!==null||n===D.activeElement);
}
function typing(t){
  if(!t||!t.tagName) return false;
  const n=t.tagName;
  return n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||t.isContentEditable||/^(textbox|combobox|searchbox|slider|spinbutton)$/.test(t.getAttribute&&t.getAttribute('role')||'');
}

/* ───────── إشعارات toast (aria-live) ───────── */
let toastBox=null;
function ensureToasts(){
  if(toastBox&&D.body.contains(toastBox)) return toastBox;
  toastBox=el('div','ux-toasts'); toastBox.setAttribute('role','status'); toastBox.setAttribute('aria-live','polite'); toastBox.setAttribute('aria-atomic','false');
  D.body.appendChild(toastBox); return toastBox;
}
function toast(msg,o){
  o=o||{}; const box=ensureToasts();
  /* لا نكرّر الرسالة نفسها */
  $$('.ux-toast',box).forEach(n=>{ if(n.dataset.m===msg) n.remove(); });
  while(box.children.length>=3) box.firstChild.remove();
  const t=el('div','ux-toast'); t.dataset.m=msg;
  t.append(el('span',null,esc(msg)));
  if(o.action){
    const b=el('button','ux-link',esc(o.action)); b.type='button';
    b.addEventListener('click',()=>{ t.remove(); safe(o.onAction,'toast-action'); });
    t.append(b);
  }
  box.appendChild(t);
  let timer=setTimeout(()=>t.remove(),o.ms||(o.action?6500:3600));
  const hold=()=>clearTimeout(timer), rel=()=>{ timer=setTimeout(()=>t.remove(),2200); };
  t.addEventListener('mouseenter',hold); t.addEventListener('mouseleave',rel); t.addEventListener('focusin',hold); t.addEventListener('focusout',rel);
  return t;
}

/* ───────── الحوارات (focus trap + Escape + إعادة التركيز) ───────── */
let modal=null;
function openModal(o){
  closeModal(true);
  const last=D.activeElement;
  const ov=el('div','ux-ov');
  const dlg=el('div','ux-dlg');
  dlg.setAttribute('role','dialog'); dlg.setAttribute('aria-modal','true'); dlg.setAttribute('aria-labelledby','ux-dt'); dlg.tabIndex=-1;
  dlg.innerHTML=`<div class="ux-dh"><h2 id="ux-dt">${esc(o.title)}</h2><button type="button" class="ux-close" aria-label="إغلاق">${ic('close')}</button></div><div class="ux-db"></div>`;
  const body=$('.ux-db',dlg); if(typeof o.body==='string') body.innerHTML=o.body; else if(o.body) body.append(o.body);
  ov.append(dlg); D.body.append(ov);
  /* عزل بقية الصفحة عن لوحة المفاتيح وقارئات الشاشة */
  const inerted=[...D.body.children].filter(c=>c!==ov&&c!==toastBox&&c.tagName!=='SCRIPT'&&!c.inert);
  inerted.forEach(c=>{ c.inert=true; });
  const prevOv=D.body.style.overflow; D.body.style.overflow='hidden';
  modal={ov,dlg,last,inerted,prevOv,onClose:o.onClose};
  $('.ux-close',dlg).addEventListener('click',()=>closeModal());
  ov.addEventListener('mousedown',e=>{ if(e.target===ov) closeModal(); });
  const f=(o.focus&&$(o.focus,dlg))||focusables(body)[0]||dlg;
  f.focus({preventScroll:true});
  return modal;
}
function closeModal(silent){
  if(!modal) return; const m=modal; modal=null;
  m.inerted.forEach(c=>{ c.inert=false; });
  D.body.style.overflow=m.prevOv||'';
  m.ov.remove();
  if(!silent&&m.last&&m.last.focus&&D.body.contains(m.last)) m.last.focus({preventScroll:true});
  if(!silent) safe(m.onClose,'modal-close');
}
function confirmDlg(o){
  return new Promise(res=>{
    let done=false; const fin=v=>{ if(done) return; done=true; res(v); };
    const body=el('div',null,`<p>${esc(o.text)}</p><div class="ux-df"><button type="button" class="ux-btn ${o.danger?'danger':'primary'}" data-ok>${esc(o.ok||'تأكيد')}</button><button type="button" class="ux-btn" data-no>إلغاء</button></div>`);
    openModal({title:o.title,body,focus:'[data-no]',onClose:()=>fin(false)});
    $('[data-ok]',body).addEventListener('click',()=>{ fin(true); closeModal(true); });
    $('[data-no]',body).addEventListener('click',()=>closeModal());
  });
}
let lastFocusEl=null;
function restoreFocus(){ if(lastFocusEl&&D.body.contains(lastFocusEl)) lastFocusEl.focus({preventScroll:true}); }

/* ───────── نسخ الرابط والمشاركة ───────── */
function cleanUrl(){
  const base=location.href.split('#')[0].replace(/([?&])noimg\b&?/,'$1').replace(/[?&]$/,'');
  return base+location.hash;
}
async function copyLink(){
  const url=cleanUrl(); let ok=false;
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(url); ok=true; } }catch(_){}
  if(!ok){
    try{
      const ta=el('textarea'); ta.value=url; ta.setAttribute('readonly',''); ta.setAttribute('aria-hidden','true');
      ta.style.cssText='position:fixed;top:0;inset-inline-start:0;opacity:0;pointer-events:none';
      D.body.append(ta); ta.select(); ta.setSelectionRange(0,url.length); ok=D.execCommand('copy'); ta.remove();
    }catch(_){}
  }
  toast(ok?'نُسخ الرابط':'تعذّر النسخ تلقائياً — انسخ الرابط من شريط العنوان');
}
async function shareLink(){
  const e=curEntity(); const data={title:e?ttl(e):D.title,url:cleanUrl()};
  try{ await navigator.share(data); }catch(err){ if(err&&err.name!=='AbortError') toast('تعذّرت المشاركة — جرّب «نسخ الرابط»'); }
}

/* ═════════ المفضلة وآخر ما قرأت ═════════ */
function enhanceEntity(){
  const e=curEntity(); if(!e) return;
  addRecent(e.id);
  if($('#app .ux-acts')) return;
  const h1=$('#app .ehead h1')||$('#app .entity h1')||$('#app h1'); if(!h1) return;
  const saved=isFav(e.id), canShare=typeof navigator.share==='function';
  const row=el('div','ux-acts');
  row.setAttribute('role','group'); row.setAttribute('aria-label','إجراءات هذا السجل');
  row.innerHTML=`<button type="button" class="ux-btn ux-save" data-ux="save" data-id="${esc(e.id)}" aria-label="حفظ هذا السجل" aria-pressed="${saved}">${ic('star')}<span>${saved?'محفوظ':'حفظ'}</span></button>`+
    `<button type="button" class="ux-btn" data-ux="copy">${ic('link')}<span>نسخ الرابط</span></button>`+
    (canShare?`<button type="button" class="ux-btn" data-ux="share">${ic('share')}<span>مشاركة</span></button>`:'');
  const head=h1.closest('.ehead');
  if(head) head.append(row);
  else{ let anchor=h1; const nx=h1.nextElementSibling; if(nx&&nx.matches('.kicker,p.muted')) anchor=nx; anchor.after(row); }
}
function paintSave(){
  const e=curEntity(); if(!e) return;
  $$('#app .ux-save').forEach(b=>{ const on=isFav(e.id); b.setAttribute('aria-pressed',on); const s=$('span',b); if(s) s.textContent=on?'محفوظ':'حفظ'; });
}
function toggleSave(){
  const e=curEntity();
  if(!e){ toast('افتح سجلاً (شخصية، مكان، فصل…) ثم احفظه'); return; }
  const on=!isFav(e.id); setFav(e.id,on); paintSave();
  const name='«'+ttl(e)+'»';
  if(on) toast('تم حفظ '+name,{action:'عرض المحفوظات',onAction:()=>{ location.hash='#/favs'; }});
  else toast('أُزيل '+name+' من المحفوظات',{action:'تراجع',onAction:()=>{ setFav(e.id,true); paintSave(); toast('أُعيد الحفظ'); }});
  if(!storeOK) toast('تنبيه: التخزين في متصفحك غير متاح، فلن تبقى القائمة بعد إغلاق الصفحة',{ms:6000});
}

/* بطاقة السجل لصفحة المفضلة (بنية a.card نفسها في style.css) */
function hue(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h%360; }
const imgsOn=()=>{ let off=false; try{ off=localStorage.getItem('hxh_noimg')==='1'; }catch(_){} return !/[?&]noimg\b/.test(location.search)&&!off; };
function avatar(e){
  const c=X(), h=hue(e.id), t=(e.ar&&e.ar.n)||e.id, ch=[...String(t).replace(/[^\p{L}\p{N}]/gu,'')][0]||'?';
  const nen=e.nen&&c.NEN_COLOR&&c.NEN_COLOR[e.nen];
  const c1=nen||`hsl(${h} 45% 38%)`, c2=`hsl(${(h+40)%360} 40% 22%)`;
  let im=null; if(imgsOn()&&c.pickImg) im=c.pickImg(e);
  let img='';
  if(im&&c.imgThumb){ const th=c.imgThumb(im), rm=c.remoteThumb?c.remoteThumb(im):th; img=`<img src="${esc(th)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="window.imgOnErr&&imgOnErr(this)"${th!==rm?` data-r="${esc(rm)}"`:''}>`; }
  return `<div class="avatar${img?' has-img':''}" style="--c1:${c1};--c2:${c2}" aria-hidden="true">${esc(ch)}<small>${esc(tyAr(e))}</small>${img}</div>`;
}
function cardHTML(e,extra){
  const c=X(), nen=e.nen&&c.NEN_COLOR&&c.NEN_COLOR[e.nen];
  return `<a class="card" href="${c.href(e.id)}"${nen?` style="--c:${nen}"`:''}>${avatar(e)}<span class="nm">${esc(ttl(e))}</span>${e.ar?`<span class="en" dir="ltr">${esc(e.id)}</span>`:''}<span class="tags"><span class="tag">${esc(tyAr(e))}</span>${c.nenTag?c.nenTag(e):''}</span>${extra||''}</a>`;
}

let favQuery='';
function favGridHTML(){
  const E=X().E||{}, q=(X().norm?X().norm(favQuery):favQuery.toLowerCase());
  let l=known(favs());
  if(q) l=l.filter(x=>{ const e=E[x.id]; return (X().norm?X().norm:s=>s.toLowerCase())((e.ar?e.ar.n+' ':'')+e.id).includes(q); });
  if(!l.length) return favs().length?`<div class="ux-empty"><p>لا يوجد محفوظ يطابق «${esc(favQuery)}».</p></div>`:'';
  return `<div class="grid">${l.map(x=>{ const e=E[x.id]; return `<div class="ux-fc">${cardHTML(e,`<span class="ux-when">حُفظ ${esc(ago(x.t))}</span>`)}<button type="button" class="ux-x" data-ux="unsave" data-id="${esc(e.id)}" aria-label="إزالة «${esc(ttl(e))}» من المحفوظات">${ic('close')}</button></div>`; }).join('')}</div>`;
}
function suggestionsHTML(){
  const c=X(), E=c.E||{};
  const ids=Object.values(E).filter(e=>e.ty==='character'&&e.ar).sort((a,b)=>c.importance(b)-c.importance(a)).slice(0,6);
  return `<div class="chips">${ids.map(e=>`<a class="chip" href="${c.href(e.id)}">${esc(ttl(e))}</a>`).join('')}</div>`;
}
async function favsPage(){
  const c=X(), E=c.E||{};
  D.title='المحفوظات — مرجع هنتر × هنتر';
  const F=known(favs()), R=known(recents());
  const last=R[0];
  let h=`<div class="crumbs"><a href="#/">الرئيسية</a> › المحفوظات</div><h1>المحفوظات</h1>
  <p class="lead">ما حفظته وما قرأته مؤخراً. القائمة محفوظة في متصفحك وحده ولا تُرسل إلى أي مكان.</p>`;
  if(!storeOK) h+=`<div class="note" role="alert">التخزين المحلي غير متاح في هذا المتصفح (وضع التصفح الخاص غالباً)، لذلك ستبقى القائمة حتى تغلق الصفحة فقط. يمكنك تصديرها إلى ملف.</div>`;
  h+=`<div class="ux-bar" role="toolbar" aria-label="أدوات القائمة">
    <button type="button" class="ux-btn" data-ux="export">${ic('down')}<span>تصدير القائمة</span></button>
    <button type="button" class="ux-btn" data-ux="import">${ic('up')}<span>استيراد من ملف</span></button>
    <input type="file" class="sr" data-ux="file" accept=".json,application/json" tabindex="-1" aria-label="اختر ملف قائمة بصيغة JSON">
    <span class="grow"></span>
    <button type="button" class="ux-btn" data-ux="clear">${ic('trash')}<span>مسح…</span></button>
  </div>`;
  if(!F.length&&!R.length){
    h+=`<h2>ابدأ من هنا</h2><div class="ux-empty"><h3>لا شيء هنا بعد</h3>
      <p>كل سجل تفتحه يُضاف إلى «آخر ما فتحت» تلقائياً. وللاحتفاظ بسجل: افتحه واضغط «حفظ» بجوار العنوان (أو اضغط <kbd>b</kbd> على لوحة المفاتيح).</p>
      <p>جرّب أحد هذه السجلات:</p>${suggestionsHTML()}
      <p style="margin-top:16px"><a class="ux-btn primary" href="#/characters">تصفّح الشخصيات</a> <a class="ux-btn" href="#/story">اقرأ القصة</a> <a class="ux-btn" href="#/nen">نظام النن</a></p>
      <p class="ux-fine">عندك قائمة محفوظة من قبل؟ استوردها من الزر أعلاه.</p></div>`;
  }else{
    if(last){
      const le=E[last.id];
      h+=`<h2>تابع من حيث توقفت</h2><div class="ux-hero">${avatar(le)}<div><h3>${esc(ttl(le))}</h3><p>${esc(tyAr(le))} · فُتح ${esc(ago(last.t))}</p></div><a class="ux-btn primary" href="${c.href(last.id)}">${ic('arrow')}<span>تابع القراءة</span></a></div>`;
    }
    h+=`<h2>المحفوظات${F.length?` (${F.length})`:''}</h2>`;
    if(F.length){
      h+=`<div class="ux-find"><label for="ux-fq" class="sr">ابحث في المحفوظات</label><input id="ux-fq" type="search" placeholder="ابحث في المحفوظات…" autocomplete="off" value="${esc(favQuery)}"></div><div id="ux-fgrid">${favGridHTML()}</div>`;
    }else{
      h+=`<div class="ux-empty"><h3>لم تحفظ شيئاً بعد</h3><p>افتح أي سجل واضغط «حفظ» بجوار عنوانه، أو اضغط <kbd>b</kbd>. ستظهر المحفوظات هنا لتعود إليها بسرعة.</p>${suggestionsHTML()}</div>`;
    }
    h+=`<h2>آخر ما فتحت${R.length?` (${R.length})`:''}</h2>`;
    h+=R.length?`<div class="grid">${R.map(x=>cardHTML(E[x.id],`<span class="ux-when">${esc(ago(x.t))}</span>`)).join('')}</div>`:`<div class="ux-empty"><p>لم تفتح أي سجل بعد.</p></div>`;
  }
  c.page(h);
}
function drawFavGrid(){ const g=$('#ux-fgrid'); if(g) g.innerHTML=favGridHTML(); }
function refreshFavsPage(){ if(routeInfo().r!=='favs') return; const y=W.scrollY; favsPage(); W.scrollTo({top:y,left:0,behavior:'instant'}); }

/* تصدير/استيراد/مسح */
function exportFavs(){
  const data={app:'hxh-reference',version:1,exported:new Date().toISOString(),favs:favs(),recent:recents()};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=el('a'); a.href=URL.createObjectURL(blob); a.download='hxh-favs-'+new Date().toISOString().slice(0,10)+'.json';
  D.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('جُهّز الملف للتنزيل ('+favs().length+' محفوظ)');
}
function parseList(v){
  if(!Array.isArray(v)) return [];
  return v.map(x=>typeof x==='string'?{id:x,t:Date.now()}:(x&&typeof x.id==='string'?{id:x.id,t:Number.isFinite(+x.t)?+x.t:Date.now()}:null)).filter(Boolean);
}
async function importFile(file){
  if(!file) return;
  if(file.size>1048576){ toast('الملف كبير جداً (الحد 1 ميغابايت)'); return; }
  let txt; try{ txt=await file.text(); }catch(_){ toast('تعذّرت قراءة الملف'); return; }
  let data; try{ data=JSON.parse(txt); }catch(_){ toast('الملف ليس بصيغة JSON صحيحة'); return; }
  const E=X().E||{};
  const inF=Array.isArray(data)?parseList(data):parseList(data&&data.favs), inR=Array.isArray(data)?[]:parseList(data&&data.recent);
  if(!inF.length&&!inR.length){ toast('لم أجد قائمة صالحة في هذا الملف'); return; }
  const merge=(cur,add,max)=>{ const m=new Map(); [...add,...cur].forEach(x=>{ if(E[x.id]&&(!m.has(x.id)||m.get(x.id).t<x.t)) m.set(x.id,{id:x.id,t:x.t}); }); return [...m.values()].sort((a,b)=>b.t-a.t).slice(0,max); };
  const before=favs().length+recents().length;
  sset('favs',merge(favs(),inF,MAXF)); sset('recent',merge(recents(),inR,MAXR));
  const after=favs().length+recents().length, skipped=inF.concat(inR).filter(x=>!E[x.id]).length;
  toast(`استُورد ${Math.max(0,after-before)} عنصراً جديداً${skipped?` (تخطّيت ${skipped} غير معروف)`:''}`);
  refreshFavsPage();
}
async function clearDlg(){
  const nF=known(favs()).length, nR=known(recents()).length;
  const body=el('div',null,`<p>اختر ما تريد مسحه. يمكنك تصدير القائمة أولاً إن أردت الاحتفاظ بنسخة.</p>
    <div class="ux-df" style="flex-direction:column;align-items:stretch">
      <button type="button" class="ux-btn danger" data-c="favs"${nF?'':' disabled'}>مسح المحفوظات (${nF})</button>
      <button type="button" class="ux-btn danger" data-c="recent"${nR?'':' disabled'}>مسح آخر ما فتحت (${nR})</button>
      <button type="button" class="ux-btn" data-c="">إلغاء</button></div>`);
  openModal({title:'مسح القائمة',body,focus:'[data-c=""]'});
  body.addEventListener('click',async ev=>{
    const b=ev.target.closest('[data-c]'); if(!b) return; const k=b.dataset.c;
    if(!k){ closeModal(); return; }
    closeModal(true);
    const name=k==='favs'?'المحفوظات':'سجل ما فتحته';
    const ok=await confirmDlg({title:'تأكيد المسح',text:`سيُمسح ${name} بالكامل من هذا المتصفح. هل أنت متأكد؟`,ok:'نعم، امسح',danger:true});
    if(!ok){ lastFocusEl=$('[data-ux=clear]'); restoreFocus(); return; }
    const old=listGet(k); sset(k,[]); refreshFavsPage();
    toast('مُسح '+name,{action:'تراجع',onAction:()=>{ sset(k,old); refreshFavsPage(); toast('أُعيدت القائمة'); }});
    const f=$('[data-ux=clear]'); if(f) f.focus({preventScroll:true});
  });
}

/* ═════════ شريط «تابع القراءة» في الرئيسية ═════════ */
function homeResume(){
  const ri=routeInfo(); if(ri.r!=='') return;
  if($('#app .ux-resume')) return;
  const sp=$('#app .splash'); if(!sp) return;
  const E=X().E||{}, R=known(recents()).slice(0,3); if(!R.length) return;
  const c=X();
  const sec=el('section','ux-resume'); sec.setAttribute('aria-labelledby','ux-rs-h');
  sec.innerHTML=`<div><h2 id="ux-rs-h">تابع القراءة<span class="sub">آخر ما فتحته في هذا المتصفح</span></h2></div>
    <ul class="ux-rs-list">${R.map(x=>{ const e=E[x.id]; return `<li><a class="ux-rs-item" href="${c.href(e.id)}"><b>${esc(ttl(e))}</b><small>${esc(tyAr(e))} · ${esc(ago(x.t))}</small></a></li>`; }).join('')}</ul>
    <a class="ux-btn primary" href="#/favs">كل ما قرأته وحفظته</a>`;
  sp.after(sec);
}

/* ═════════ درع الحرق ═════════
   المنطق (موثّق):
   - المستخدم يختار «الأرك الذي وصل إليه» u (0..6 بترتيب ARC_ORDER)، أو -1 = لا إخفاء (الافتراضي).
   - لكل سجل نحسب مدى أركاته [min,max]:
       شخصية: من e.arcs (الأركات المذكورة في صفحتها). شخصية بلا arcs ← لا مدى ← لا تُخفى ولا تُوسَم.
       فصل/حلقة: e.arc المشتق (وإن كان خارج الأركات السبعة مثل «ذكريات كورابيكا» فلا مدى).
       مكان/غرض/منظمة/كائن: أرك أول ظهور في المانغا (حقل manga debut ← الفصل ← أركه). بطاقة جزيرة الطمع: أرك جزيرة الطمع.
   - صفحة السجل تُغطّى إن كان max > u: ملخصها قد يروي ما بعد أركك (مثل غون الذي يمتد لكل الأركات).
   - بطاقة في قائمة تُوسم «حرق محتمل» إن كان min > u: أول ظهور للسجل بعد أركك. الأسماء لا تُخفى أبداً.
   - صفحة أرك بعد أركك: يُغطّى الملخص ونقاط التحوّل والمحطات.
   - المستخدم يُظهر صفحة بعينها (في الجلسة الحالية فقط) بزر الكشف. */
const arcsOrder=()=>X().ARC_ORDER||[];
const shieldIdx=()=>{ const v=sget('shield',-1); return Number.isInteger(v)&&v>=0&&v<arcsOrder().length?v:-1; };
const infoCache=new Map();
function arcInfo(e){
  if(!e) return null;
  if(infoCache.has(e.id)) return infoCache.get(e.id);
  const A=arcsOrder(), E=X().E||{}; let idx=[];
  if(e.ty==='character') idx=(e.arcs||[]).map(a=>A.indexOf(a)).filter(i=>i>=0);
  else if(e.ty==='chapter'||e.ty==='episode'){ const i=A.indexOf(e.arc); if(i>=0) idx=[i]; }
  else if(e.ty==='card'){ const i=A.indexOf('Greed Island arc'); if(i>=0) idx=[i]; }
  else if(['location','item','group','fauna'].includes(e.ty)){
    const d=e.f&&e.f['manga debut'], s=d&&((d.l&&d.l[0])||d.t), m=s&&/^Chapter (\d+)/.exec(s);
    const ch=m&&E['Chapter '+m[1]]; const i=ch?A.indexOf(ch.arc):-1; if(i>=0) idx=[i];
  }
  const r=idx.length?{min:Math.min(...idx),max:Math.max(...idx)}:null;
  infoCache.set(e.id,r); return r;
}
const revealed=new Set();
/* تغطية في المكان: لا تُنقل العقد (الصفحة تملأ #nenprof لاحقاً وقد تحذف قسم النن كاملاً) */
function veilEl(t,key){
  if(!t||t.classList.contains('ux-veil-in')) return;
  t.classList.add('ux-veil-in'); t.dataset.veilKey=key||'';
  [...t.children].forEach(c=>{ c.inert=true; c.setAttribute('aria-hidden','true'); c.dataset.uxV='1'; });
  t.insertAdjacentHTML('beforeend',`<div class="ux-veil-cover"><button type="button" class="ux-btn primary" data-ux="reveal">${ic('eye')}<span>قد يحرق أحداثاً بعد أركك — اضغط للإظهار</span></button><small>يُظهر هذه الصفحة فقط</small></div>`);
  $('#app').classList.add('ux-veiled');
  $$('#app .stamp,#app .tag.dead,#app .tag.alive').forEach(n=>{ n.setAttribute('aria-hidden','true'); n.dataset.uxAh='1'; });
}
function unveilEl(t){
  const c=$(':scope > .ux-veil-cover',t); if(c) c.remove();
  [...t.children].forEach(k=>{ if(k.dataset.uxV){ k.inert=false; k.removeAttribute('aria-hidden'); delete k.dataset.uxV; } });
  t.classList.remove('ux-veil-in'); delete t.dataset.veilKey;
  if(!$('#app .ux-veil,#app .ux-veil-in')){ $('#app').classList.remove('ux-veiled'); $$('#app [data-ux-ah]').forEach(n=>{ n.removeAttribute('aria-hidden'); delete n.dataset.uxAh; }); }
}
const unveilAll=()=>{ $$('#app .ux-veil').forEach(unwrapVeil); $$('#app .ux-veil-in').forEach(unveilEl); };
function veilNodes(nodes,key){
  nodes=nodes.filter(Boolean); if(!nodes.length) return null;
  const v=el('div','ux-veil'); v.dataset.key=key||'';
  v.innerHTML=`<div class="ux-veil-body" inert aria-hidden="true"></div><div class="ux-veil-cover"><button type="button" class="ux-btn primary" data-ux="reveal">${ic('eye')}<span>قد يحرق أحداثاً بعد أركك — اضغط للإظهار</span></button><small>يُظهر هذه الصفحة فقط</small></div>`;
  nodes[0].before(v); const b=$('.ux-veil-body',v); nodes.forEach(n=>b.appendChild(n));
  $('#app').classList.add('ux-veiled');
  $$('#app .stamp,#app .tag.dead,#app .tag.alive').forEach(n=>{ n.setAttribute('aria-hidden','true'); n.dataset.uxAh='1'; });
  return v;
}
function unwrapVeil(v){
  const b=$('.ux-veil-body',v); if(!b) return null;
  const nodes=[...b.childNodes], first=nodes.find(n=>n.nodeType===1);
  const frag=D.createDocumentFragment(); nodes.forEach(n=>frag.appendChild(n)); v.replaceWith(frag);
  if(!$('#app .ux-veil,#app .ux-veil-in')){ $('#app').classList.remove('ux-veiled'); $$('#app [data-ux-ah]').forEach(n=>{ n.removeAttribute('aria-hidden'); delete n.dataset.uxAh; }); }
  return first;
}
function shieldPage(){
  const u=shieldIdx(); if(u<0) return;
  const ri=routeInfo(), E=X().E||{}, A=arcsOrder();
  if($('#app .ux-veil,#app .ux-veil-in')) return;
  if(ri.r==='e'&&E[ri.a]){
    const e=E[ri.a], info=arcInfo(e);
    if(!info||info.max<=u||revealed.has('e:'+e.id)) return;
    /* الملخص (سجل أو فصل/حلقة) وقسم ملف النن؛ أقسام البيانات والعلاقات تبقى ظاهرة */
    const key='e:'+e.id;
    $$('#app .emain .box.read').forEach(b=>veilEl(b,key));
    veilEl($('#app #nen'),key);
  }else if(ri.r==='arc'){
    const i=A.indexOf(ri.a); if(i<=u||revealed.has('arc:'+ri.a)) return;
    const kids=[...$('#app').children]; const hs=kids.filter(n=>n.tagName==='H2');
    const s=hs.find(n=>n.textContent.trim()==='الملخص'), t=hs.find(n=>/^الشخصيات المرتبطة/.test(n.textContent.trim()));
    let nodes;
    if(s&&t&&kids.indexOf(s)<kids.indexOf(t)) nodes=kids.slice(kids.indexOf(s),kids.indexOf(t));
    else nodes=[$('#app .box')];
    veilNodes(nodes,'arc:'+ri.a);
  }
}
function scanBadges(){
  const u=shieldIdx(); if(u<0) return; const E=X().E; if(!E) return;
  $$('#app a.card[href^="#/e/"]:not([data-ux-b]),#app a.lrow[href^="#/e/"]:not([data-ux-b])').forEach(a=>{
    a.setAttribute('data-ux-b','1');
    let id; try{ id=decodeURIComponent(a.getAttribute('href').slice(4)); }catch(_){ return; }
    const info=arcInfo(E[id]); if(!info||info.min<=u) return;
    let tags=$('.tags',a); if(!tags){ tags=el('span','tags'); a.append(tags); }
    tags.insertAdjacentHTML('beforeend','<span class="tag ux-spoil" title="أول ظهور لهذا السجل بعد الأرك الذي وصلت إليه">حرق محتمل</span>');
  });
}
function applyShield(){
  unveilAll();
  $$('#app .ux-spoil').forEach(n=>n.remove()); $$('#app [data-ux-b]').forEach(n=>n.removeAttribute('data-ux-b'));
  safe(shieldPage,'shieldPage'); safe(scanBadges,'badges'); if(window.HXH_STORY) window.HXH_STORY.shield(); updateShieldBtn();
}

function enBtn(){
  const tools=$('.tools'); if(!tools||$('#enbtn')) return;
  const b=el('button','tool'); b.type='button'; b.id='enbtn'; b.textContent='EN'; b.style.cssText='font:700 12px/1 var(--f-body,inherit);letter-spacing:.02em';
  const paint=()=>{ const off=D.documentElement.classList.contains('hx-noen'); b.setAttribute('aria-pressed',String(!off)); b.title=off?'إظهار العناوين الإنجليزية الأصلية':'إخفاء العناوين الإنجليزية الأصلية'; b.setAttribute('aria-label',b.title); b.style.opacity=off?'.55':'1'; };
  const mb=$('#menubtn',tools)||null; const sb=$('#shieldbtn',tools); (sb||mb)?(sb||mb).before(b):tools.append(b);
  b.addEventListener('click',()=>{ const r=D.documentElement.classList; r.toggle('hx-noen'); try{ localStorage.setItem('hxh_en', r.contains('hx-noen')?'0':'1'); }catch(_){} paint(); toast(r.contains('hx-noen')?'العناوين الإنجليزية مخفية':'العناوين الإنجليزية ظاهرة',{ms:1400}); });
  paint();
}
function shieldBtn(){
  const tools=$('.tools'); if(!tools||$('#shieldbtn')) return;
  const b=el('button','tool',ic('shield')); b.type='button'; b.id='shieldbtn'; b.setAttribute('aria-haspopup','dialog');
  const mb=$('#menubtn',tools); if(mb) mb.before(b); else tools.append(b);
  b.addEventListener('click',openShield);
  updateShieldBtn();
  enBtn();
}
function updateShieldBtn(){
  const b=$('#shieldbtn'); if(!b) return; const u=shieldIdx(), c=X();
  const name=u>=0&&c.C&&c.C.arcs&&c.C.arcs[arcsOrder()[u]]?c.C.arcs[arcsOrder()[u]].ar:'';
  b.classList.toggle('on',u>=0);
  const lbl=u>=0?`درع الحرق — مفعّل (وصلت إلى ${name})`:'درع الحرق — غير مفعّل';
  b.setAttribute('aria-label',lbl); b.title=lbl;
}
function openShield(){
  const c=X(), A=arcsOrder(), arcs=(c.C&&c.C.arcs)||{};
  if(!A.length){ toast('البيانات لم تُحمَّل بعد'); return; }
  const cur=shieldIdx();
  const opt=(v,n,t,s)=>`<label class="ux-opt"><input type="radio" name="ux-arc" value="${v}"${cur===v?' checked':''}><span class="n" aria-hidden="true">${n}</span><span><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</span></label>`;
  const body=el('div',null,`<p>الموقع يحوي <b>حرقاً كاملاً</b> لأحداث القصة. اختر الأرك الذي وصلتَ إليه، فنغطّي ملخصات السجلات التي تمتد إلى ما بعده ونضع شارة «حرق محتمل» على ما يظهر بعد أركك. تبقى الأسماء ظاهرة، ويمكنك إظهار أي صفحة بضغطة.</p>
    <fieldset class="ux-opts"><legend>وصلتُ إلى…</legend>${opt(-1,'∅','لا أخفي شيئاً','الوضع الافتراضي')}${A.map((a,i)=>opt(i,i+1,'وصلتُ إلى «'+(arcs[a]?arcs[a].ar:a)+'»',i===A.length-1?'لا يُخفى شيء تقريباً':'يُغطّى ما يتجاوز هذا الأرك')).join('')}</fieldset>
    <p class="ux-fine">الحساب تقريبي: يعتمد على الأركات المسجّلة في كل صفحة، وقد يفوته ذكر عابر لأحداث لاحقة.</p>
    <div class="ux-df"><button type="button" class="ux-btn primary" data-done>تم</button></div>`);
  openModal({title:'درع الحرق',body,focus:'input:checked'});
  body.addEventListener('change',ev=>{
    if(!ev.target.matches('input[name=ux-arc]')) return;
    const v=parseInt(ev.target.value,10); sset('shield',v); infoCache.clear(); applyShield();
    toast(v<0?'أُطفئ درع الحرق':'الدرع مفعّل: وصلتَ إلى «'+(arcs[A[v]]?arcs[A[v]].ar:'')+'»');
  });
  $('[data-done]',body).addEventListener('click',()=>closeModal());
}

/* ═════════ اختصارات لوحة المفاتيح ═════════ */
const GO={KeyH:['#/','الرئيسية'],KeyS:['#/story','القصة'],KeyC:['#/characters','الشخصيات'],KeyN:['#/nen','نظام النن'],KeyF:['#/favs','المحفوظات'],KeyM:['#/media','الفصول والحلقات'],KeyA:['#/abilities','كتالوج القدرات']};
function prevNext(){
  const ri=routeInfo(), E=X().E||{}, A=arcsOrder(), enc=encodeURIComponent;
  if(ri.r==='arc'){ const i=A.indexOf(ri.a); if(i<0) return null; return {prev:i>0?'#/arc/'+enc(A[i-1]):null,next:i<A.length-1?'#/arc/'+enc(A[i+1]):null}; }
  if(ri.r!=='e'||!E[ri.a]) return null;
  /* صفحات الفصول والحلقات والمجلدات فيها شريط .chnav بروابط rel=prev/next */
  const pa=$('#app .chnav a[rel=prev]'), na=$('#app .chnav a[rel=next]');
  if(pa||na) return {prev:pa?pa.getAttribute('href'):null,next:na?na.getAttribute('href'):null};
  const e=E[ri.a];
  if(['chapter','episode','volume'].includes(e.ty)&&typeof e.number==='number'){
    const by={}; for(const x of Object.values(E)) if(x.ty===e.ty&&typeof x.number==='number'&&!(x.number in by)) by[x.number]=x.id;
    const f=n=>by[n]?'#/e/'+enc(by[n]):null;
    return {prev:f(e.number-1),next:f(e.number+1)};
  }
  return null;
}
function go(h){ userNav=performance.now(); location.hash=h; }
function goPN(dir,loud){
  const pn=prevNext(); const h=pn&&pn[dir];
  if(h){ go(h); return true; }
  if(loud) toast(pn||routeInfo().r==='e'?(dir==='next'?'لا يوجد سجل تالٍ هنا':'لا يوجد سجل سابق هنا'):'التنقل بين السابق والتالي متاح في صفحات الفصول والحلقات والأركات');
  return false;
}
let gArmed=0;
function helpDlg(){
  const k=(...a)=>a.map(x=>`<kbd>${x}</kbd>`).join(' ');
  const row=(keys,t)=>`<dt>${keys}</dt><dd>${t}</dd>`;
  const body=el('div',null,`
    <h3 class="ux-kb-h">التنقل</h3><dl class="ux-kb">
      ${row(k('g')+' <span class="ux-then">ثم</span> '+k('h'),'الرئيسية')}
      ${row(k('g')+' <span class="ux-then">ثم</span> '+k('s')+' / '+k('c')+' / '+k('n'),'القصة / الشخصيات / نظام النن')}
      ${row(k('g')+' <span class="ux-then">ثم</span> '+k('f')+' / '+k('m')+' / '+k('a'),'المحفوظات / الفصول والحلقات / كتالوج القدرات')}
      ${row(k('/')+' '+k('Ctrl')+'+'+k('K'),'فتح البحث')}
      ${row(k('j')+' '+k('←'),'السجل أو الأرك التالي')}
      ${row(k('k')+' '+k('→'),'السجل أو الأرك السابق')}
    </dl>
    <h3 class="ux-kb-h">الصفحة الحالية</h3><dl class="ux-kb">
      ${row(k('b'),'حفظ السجل في المحفوظات أو إزالته')}
      ${row(k('l'),'نسخ رابط الصفحة')}
      ${row(k('d'),'فتح درع الحرق')}
      ${row(k('t'),'تبديل الوضع الفاتح والداكن')}
      ${row(k('?'),'هذه النافذة')}
      ${row(k('Esc'),'إغلاق أي نافذة')}
    </dl>
    <label class="ux-toggle"><input type="checkbox" data-keys${keysOn()?' checked':''}><span>تفعيل الاختصارات ذات الحرف الواحد (يبقى <kbd>?</kbd> و<kbd>/</kbd> و<kbd>Ctrl</kbd>+<kbd>K</kbd> يعملان دائماً)</span></label>
    <p class="ux-fine">لا تعمل الاختصارات أثناء الكتابة في حقل. تعمل حسب موضع المفتاح على لوحة المفاتيح، فلا يهم لو كانت اللغة عربية.</p>`);
  openModal({title:'اختصارات لوحة المفاتيح',body,focus:'[data-keys]'});
  $('[data-keys]',body).addEventListener('change',e=>{ sset('keys',e.target.checked); toast(e.target.checked?'فُعّلت الاختصارات':'عُطّلت الاختصارات ذات الحرف الواحد'); });
}
function onKey(e){
  /* حوار مفتوح: Escape وحبس التركيز، ولا يتسرّب شيء إلى باقي الصفحة */
  if(modal){
    if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeModal(); return; }
    if(e.key==='Tab'){
      const f=focusables(modal.dlg); if(!f.length){ e.preventDefault(); return; }
      const a=D.activeElement, first=f[0], last=f[f.length-1];
      if(!modal.dlg.contains(a)){ e.preventDefault(); first.focus(); }
      else if(e.shiftKey&&a===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey&&a===last){ e.preventDefault(); first.focus(); }
      return;
    }
    if(e.key==='/'||((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==='k')) e.stopPropagation();
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(typing(e.target)) return;
  const q=e.key==='?'||e.key==='؟'||(e.code==='Slash'&&e.shiftKey);
  if(q){ e.preventDefault(); helpDlg(); return; }
  if(!keysOn()) return;
  if(($('#pal')&&$('#pal').classList.contains('open'))||($('#drawer')&&$('#drawer').classList.contains('open'))) return;
  const code=e.code;
  if(gArmed){
    const fresh=performance.now()-gArmed<1600; gArmed=0;
    if(fresh&&GO[code]&&!e.shiftKey){ e.preventDefault(); go(GO[code][0]); return; }
  }
  if(e.shiftKey) return;
  switch(code){
    case 'KeyG': gArmed=performance.now(); toast('انتقال سريع — اضغط: h الرئيسية · s القصة · c الشخصيات · n النن · f المحفوظات',{ms:2400}); return;
    case 'KeyT': if(e.repeat) return; { const b=$('#themebtn'); if(b){ b.click(); setTimeout(()=>toast('الوضع الآن: '+(D.documentElement.getAttribute('data-theme')==='light'?'فاتح':'داكن'),{ms:1500}),30); } } return;
    case 'KeyB': if(e.repeat) return; toggleSave(); return;
    case 'KeyL': if(e.repeat) return; copyLink(); return;
    case 'KeyD': if(e.repeat) return; openShield(); return;
    case 'KeyJ': e.preventDefault(); goPN('next',true); return;
    case 'KeyK': e.preventDefault(); goPN('prev',true); return;
    /* نعالج الأسهم قبل app.js ونمنع الافتراضي فيتخطّاها مستمعه (فلا يتكرر الانتقال) */
    case 'ArrowLeft': if(goPN('next')) e.preventDefault(); return;
    case 'ArrowRight': if(goPN('prev')) e.preventDefault(); return;
  }
}

/* ═════════ استعادة موضع التمرير عند الرجوع ═════════ */
const pos=new Map(); let navType='', navId=0, restoredFor=-1, userNav=0, restoreT=0;
function hashOf(u){ try{ return new URL(u).hash||'#/'; }catch(_){ return '#/'; } }
const hk=h=>(h&&h!=='#')?h:'#/';
function cancelRestore(){ clearTimeout(restoreT); restoreT=0; }
function restoreTo(y){
  cancelRestore(); const t0=performance.now();
  const step=()=>{
    const max=Math.max(0,D.documentElement.scrollHeight-innerHeight);
    W.scrollTo({top:Math.min(y,max),left:0,behavior:'instant'});
    if(Math.abs(W.scrollY-y)<3||performance.now()-t0>1600){ restoreT=0; return; }
    restoreT=setTimeout(step,70);
  };
  step();
}
function maybeRestore(){
  if(navType!=='traverse'||restoredFor===navId) return;
  restoredFor=navId;
  const y=pos.get(hk(location.hash)); if(y>40) restoreTo(y);
}
let lastY=0;
function setupScroll(){
  /* لا نغيّر history.scrollRestoration: التحديثات في المكان (قوائم app.js) يعتمد فيها المتصفح على استعادته */
  W.addEventListener('scroll',()=>{ lastY=W.scrollY; },{passive:true});
  const stop=()=>cancelRestore();
  ['wheel','touchstart','pointerdown','keydown'].forEach(t=>W.addEventListener(t,t==='keydown'?ev=>{ if(!ev.ctrlKey&&!ev.metaKey) stop(); }:stop,{passive:true,capture:true}));
  if(W.navigation&&typeof W.navigation.addEventListener==='function'){
    W.navigation.addEventListener('navigate',ev=>{
      if(!ev.destination.sameDocument) return;
      pos.set(hk(location.hash),W.scrollY); navType=ev.navigationType; navId++;
    });
  }else{
    /* بديل: hashchange يصلنا قبل مسار app.js؛ والرجوع = تغيّر لم يسبقه نقر أو لمس على رابط أو اختصار منّا */
    ['pointerdown','keydown'].forEach(t=>D.addEventListener(t,ev=>{ if(t==='keydown'&&(ev.altKey||ev.key==='Escape')) return; userNav=performance.now(); },true));
    W.addEventListener('hashchange',ev=>{ pos.set(hk(hashOf(ev.oldURL)),lastY); navType=(performance.now()-userNav<900)?'push':'traverse'; navId++; });
  }
}

/* ═════════ شريط الاتصال ═════════ */
function setupOffline(){
  let bar=null;
  const paint=()=>{
    const off=navigator.onLine===false;
    D.body.classList.toggle('ux-off',off);
    if(off&&!bar){ bar=el('div','ux-offline','انقطع الاتصال بالإنترنت. الصور البعيدة لن تظهر، وبقية الصفحات المحمّلة تعمل كالمعتاد.'); bar.setAttribute('role','status'); D.body.append(bar); }
    else if(!off&&bar){ bar.remove(); bar=null; toast('عاد الاتصال بالإنترنت'); }
  };
  W.addEventListener('online',paint); W.addEventListener('offline',paint); paint();
}

/* ═════════ الربط ═════════ */
function onRender(){
  if(!X().E) return;
  cancelRestore();
  /* #app نفسه يبقى بين الصفحات، فنزيل أثر درع الصفحة السابقة */
  const app=$('#app'); if(app) app.classList.remove('ux-veiled');
  safe(enhanceEntity,'entity'); safe(shieldPage,'shield'); safe(homeResume,'home'); safe(scanBadges,'badges');
  safe(updateShieldBtn,'btn'); safe(maybeRestore,'scroll');
}
function onClick(ev){
  const b=ev.target.closest&&ev.target.closest('[data-ux]'); if(!b||!$('#app').contains(b)) return;
  const a=b.dataset.ux; lastFocusEl=b;
  safe(()=>{
    if(a==='save') toggleSave();
    else if(a==='copy') copyLink();
    else if(a==='share') shareLink();
    else if(a==='reveal'){
      const v=b.closest('.ux-veil,.ux-veil-in'); if(!v) return;
      const key=v.dataset.key||v.dataset.veilKey; revealed.add(key);
      let first=null;
      $$('#app .ux-veil,#app .ux-veil-in').forEach(n=>{ if((n.dataset.key||n.dataset.veilKey)!==key) return; const f=n.classList.contains('ux-veil-in')?(unveilEl(n),n):unwrapVeil(n); if(!first) first=f; });
      if(first){ first.setAttribute('tabindex','-1'); first.focus({preventScroll:true}); }
      toast('أُظهرت هذه الصفحة فقط');
    }
    else if(a==='unsave'){
      const id=b.dataset.id, E=X().E||{}; setFav(id,false); refreshFavsPage();
      toast('أُزيل «'+(E[id]?ttl(E[id]):id)+'»',{action:'تراجع',onAction:()=>{ setFav(id,true); refreshFavsPage(); }});
      const nx=$('#app .ux-x')||$('#app h1'); if(nx){ if(!nx.matches('button')) nx.tabIndex=-1; nx.focus({preventScroll:true}); }
    }
    else if(a==='export') exportFavs();
    else if(a==='import'){ const f=$('#app [data-ux=file]'); if(f){ f.value=''; f.click(); } }
    else if(a==='clear') clearDlg();
  },'click');
}
/* تسجيل مبكّر: قد يُطلق app.js أول مسار قبل DOMContentLoaded */
W.EXTRA=Object.assign(W.EXTRA||{},{favs:favsPage});
D.addEventListener('hxh:render',()=>safe(onRender,'render'));
function init(){
  const app=$('#app');
  W.addEventListener('keydown',ev=>safe(()=>onKey(ev),'key'),true);
  if(app){
    app.addEventListener('click',onClick);
    app.addEventListener('change',ev=>{ if(ev.target.matches&&ev.target.matches('[data-ux=file]')) safe(()=>importFile(ev.target.files&&ev.target.files[0]),'import'); });
    app.addEventListener('input',ev=>{ if(ev.target.id==='ux-fq'){ favQuery=ev.target.value; drawFavGrid(); } });
    /* الصفحات تُرسم لاحقاً (قوائم تُبنى بالتصفية): نراقب الإضافات لوسم البطاقات الجديدة */
    let raf=0;
    new MutationObserver(()=>{ if(raf||shieldIdx()<0) return; raf=requestAnimationFrame(()=>{ raf=0; safe(scanBadges,'badges'); }); }).observe(app,{childList:true,subtree:true});
  }
  W.addEventListener('storage',e=>{ if(e.key&&e.key.indexOf('hxh_')===0){ delete cache[e.key.slice(4)]; infoCache.clear(); safe(()=>{ paintSave(); applyShield(); refreshFavsPage(); },'storage'); } });
  safe(shieldBtn,'shieldBtn'); safe(setupScroll,'scroll'); safe(setupOffline,'offline'); ensureToasts();
  /* تلميح الاختصارات في التذييل (للوصول بغير لوحة المفاتيح أيضاً) */
  safe(()=>{ const f=$('footer .wrap > div'); if(f&&!$('.ux-kbhint',f)){ const p=el('p','ux-kbhint',`<button type="button" class="ux-link">${ic('kb')} اختصارات لوحة المفاتيح (؟)</button>`); $('button',p).addEventListener('click',e=>{ lastFocusEl=e.currentTarget; helpDlg(); }); f.append(p); } },'footer');
}
if(D.readyState==='loading') D.addEventListener('DOMContentLoaded',init); else init();
})();
