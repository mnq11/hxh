/* مرجع هنتر × هنتر — تطبيق صفحة واحدة بلا اعتماديات */
(function () {
'use strict';
const $app = document.getElementById('app');
let E = {}, EDGES = [], C = {}, OUT = {}, INC = {}, LIST = [];

const TYPE_AR = {character:'شخصية',group:'منظمة',location:'مكان',item:'غرض',fauna:'كائن',card:'بطاقة',chapter:'فصل',episode:'حلقة (2011)',volume:'مجلد',arc:'أرك',page:'صفحة'};
const TYPE_ROUTE = {character:'characters',group:'groups',location:'places',item:'items',fauna:'fauna',card:'cards'};
const NEN_AR = {Enhancement:'التعزيز',Transmutation:'التحويل',Emission:'الإطلاق',Manipulation:'التحكّم',Conjuration:'التجسيد',Specialization:'التخصّص',Unknown:'غير معروف',None:'لا يوجد'};
const NEN_COLOR = {Enhancement:'var(--enh)',Transmutation:'var(--tra)',Emission:'var(--emi)',Manipulation:'var(--man)',Conjuration:'var(--con)',Specialization:'var(--spe)',Unknown:'var(--muted)',None:'var(--muted)'};
const ARC_COL = ['var(--enh)','var(--emi)','var(--tra)','var(--con)','var(--man)','var(--spe)','var(--accent)'];
const ARC_ORDER = ['Hunter Exam arc','Heavens Arena arc','Yorknew City arc','Greed Island arc','Chimera Ant arc','13th Hunter Chairman Election arc','Succession Contest arc'];
const FIELD_AR = {name:'الاسم','kana':'كتابة كانا','rōmaji':'الرومانجي',romaji:'الرومانجي',kanji:'كانجي','manga debut':'ظهور المانغا','anime debut':'ظهور الأنمي',gender:'الجنس',age:'العمر',height:'الطول',weight:'الوزن',birthday:'الميلاد',eyes:'العينان',hair:'الشعر',blood:'فصيلة الدم',status:'الحالة',race:'العِرق',affiliation:'الانتماء','previous affiliation':'انتماء سابق',occupation:'المهنة','previous occupation':'مهنة سابقة',abilities:'القدرات','natural abilities':'قدرات طبيعية',relatives:'الأقارب','also known as':'يُعرف أيضاً بـ',type:'نوع النن',classification:'التصنيف',leader:'القائد',members:'الأعضاء','base of operations':'المقر',affiliations:'ارتباطات','located in':'يقع في','controlled by':'تحت سيطرة',inhabitants:'السكان',capital:'العاصمة',fauna:'الحيوانات',flora:'النباتات',resources:'الموارد','owned by':'يملكه','used by':'يستخدمه','created by':'صانعه',ability:'القدرة',price:'السعر','primary ability':'القدرة الأساسية',chapter:'رقم الفصل',arc:'الأرك','volume number':'المجلد','volume name':'اسم المجلد',anime:'ما يقابله في الأنمي',episode:'رقم الحلقة',adapted:'الفصول المقتبسة','episode title':'عنوان الحلقة','story romaji title':'العنوان بالرومانجي','story kana title':'العنوان بالكانا',number:'الرقم',rank:'الرتبة',transform:'التحويل','volume title':'عنوان المجلد','volume romaji title':'العنوان بالرومانجي','volume kanji title':'العنوان بالكانجي','previous volume':'المجلد السابق','next volume':'المجلد التالي',alias:'اسم بديل'};
const FIELD_ORDER = ['name','also known as','kana','rōmaji','romaji','kanji','gender','age','birthday','height','weight','blood','eyes','hair','race','status','type','affiliation','previous affiliation','occupation','previous occupation','abilities','natural abilities','classification','leader','members','base of operations','affiliations','located in','controlled by','inhabitants','capital','fauna','flora','resources','owned by','used by','created by','ability','price','primary ability','manga debut','anime debut','game debut','novel debut','japanese voice','english voice'];
const REL_AR = {member_of:'ينتمي إلى',former_member_of:'كان ينتمي إلى',category_member_of:'مصنّف ضمن',occupation:'الدور',former_occupation:'دور سابق',in_arc:'ضمن الأرك',located_in:'يقع في',inhabited_by:'يسكنه',owned_by:'مملوك لـ',controlled_by:'تحت سيطرة',has_fauna:'كائناته',based_in:'مقره',used_by:'يستخدمه',has_member:'الأعضاء',led_by:'بقيادة',affiliated_with:'مرتبط بـ',contains:'يحوي',capital:'عاصمته',created_by:'صانعه',prev:'السابق',next:'التالي'};
const REL_INV_AR = {capital:'عاصمة لـ',contains:'يقع داخل',created_by:'صنعه',member_of:'الأعضاء الحاليون',former_member_of:'أعضاء سابقون',category_member_of:'الأعضاء (بالتصنيف)',located_in:'أماكن داخله',inhabited_by:'يسكن في',owned_by:'يملكه',controlled_by:'يسيطر عليه',used_by:'يستخدمه',has_member:'ينتمي إلى',led_by:'يقود',affiliated_with:'مرتبط به',in_arc:'فصول وحلقات الأرك',has_fauna:'موطن لـ',based_in:'مقر لـ',occupation:'شاغلو الدور',former_occupation:'شاغلون سابقون',relative:'أقارب'};
const KIN_AR = {'father':'الأب','mother':'الأم','son':'ابن','daughter':'ابنة','brother':'أخ','sister':'أخت','older brother':'أخ أكبر','younger brother':'أخ أصغر','older sister':'أخت كبرى','younger sister':'أخت صغرى','half-brother':'أخ غير شقيق','half-sister':'أخت غير شقيقة','grandfather':'الجد','grandmother':'الجدة','grandson':'حفيد','granddaughter':'حفيدة','husband':'زوج','wife':'زوجة','uncle':'عم/خال','aunt':'عمة/خالة','cousin':'ابن/ابنة عم','nephew':'ابن أخ/أخت','niece':'ابنة أخ/أخت','twin sister':'توأم','twin brother':'توأم','progenitress':'الأم المولِّدة (الملكة)','half-uncle':'عم غير شقيق','half-niece':'ابنة أخ غير شقيقة','half-nephew':'ابن أخ غير شقيق','great-great grandfather':'جد الجد','great-grandfather':'جد الأب','great-grandmother':'جدة الأب','foster son':'ابن بالتبني','unknown relation':'قرابة غير معروفة','status unknown':'الحالة غير معروفة','deceased':'متوفّى'};
const STATUS_AR = {Alive:'حيّ',Deceased:'متوفّى',Active:'نشط',Inactive:'غير نشط',Defunct:'منحلّ',Unknown:'غير معروف',Destroyed:'مدمَّر'};
const GENDER_AR = {Male:'ذكر',Female:'أنثى'};

/* ---------- utilities ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc = s => encodeURIComponent(s);
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/(^|\s)((?:وال|بال|لل|ال|و|ب|ل|ف|ك)?)اقواس/g,'$1$2اركات').replace(/(^|\s)((?:وال|بال|لل|ال|و|ب|ل|ف|ك)?)قوس(?![\u0600-\u06FF])/g,'$1$2ارك').replace(/\s+/g,' ').trim();
const nameAr = e => e.ar ? e.ar.n : null;
const title = e => {
  if(e.ar) return e.ar.n;
  if(e.ty==='chapter' && e.f.name) return e.number!=null?`الفصل ${e.number}: ${e.f.name.t}`:e.f.name.t;
  if(e.ty==='episode' && e.f['episode title']) return e.number!=null?`الحلقة ${e.number}: ${e.f['episode title'].t}`:e.f['episode title'].t;
  return e.id;
};
const href = id => '#/e/' + enc(id);
const link = (id, label) => E[id] ? `<a href="${href(id)}">${esc(label || title(E[id]))}</a>` : esc(label || id);
function hue(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360}
const IMG_BASE='https://static.wikia.nocookie.net/hunterxhunter/images/';
const HXH_IMAGES = !/[?&]noimg\b/.test(location.search) && localStorage_ok('hxh_noimg')!=='1';
function localStorage_ok(k){ try{ return localStorage.getItem(k); }catch(_){ return null; } }
/* Local copies (hxh/assets/images, made by hxh-reference/scripts/download_images.py) are preferred; the wiki CDN link is the fallback. */
const LOCAL='../../assets/images/'; let MF={};
const keyOf=t=>t.split('/revision')[0];
function locImg(t,kind){ const m=MF[keyOf(t)]; if(!m) return null; if(kind==='t'&&(m[1]&1)) return LOCAL+'t/'+m[0]; if(kind==='o'&&(m[1]&2)) return LOCAL+'o/'+m[0]; return null; }
function imgThumb(i){ return locImg(i.t,'t')||locImg(i.t,'o')||remoteThumb(i); }
function remoteThumb(i){ return IMG_BASE + i.t; }
function imgFull(i){ return locImg(i.t,'o')||IMG_BASE + i.t.replace('/scale-to-width-down/360',''); }
function imgFilePage(i){ const fn=(i.t.split('/')[2]||''); return 'https://hunterxhunter.fandom.com/wiki/File:' + fn; }
function pickImg(e){ const L=e.im; if(!L||!L.length) return null; return L.find(i=>i.l==='2011')||L[0]; }
const LABEL_AR={'2011':'أنمي 2011','Manga':'مانغا','Cover':'الغلاف'};
function imgOnErr(el){ if(el.dataset.r && el.src!==el.dataset.r){ const r=el.dataset.r; el.dataset.r=''; el.src=r; return; } const w=el.parentNode; if(!w) return; el.remove(); w.classList.remove('has-img'); }
window.imgOnErr = imgOnErr;
function avatar(e, big){
  const ph = avatarPh(e), im = HXH_IMAGES && pickImg(e);
  if(!im) return ph;
  return ph.replace('<div class="avatar"', '<div class="avatar has-img"').replace('</div>', `<img src="${esc(imgThumb(im))}" alt="${esc(e.id)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgOnErr(this)"${imgThumb(im)!==remoteThumb(im)?` data-r="${esc(remoteThumb(im))}"`:''}></div>`);
}

/* صورة مصغّرة جاهزة للاستعمال في أي قائمة: محلية أولاً ثم من الويكي، وتختفي إن فشلت */
function thumb(e, cls, pick){
  const im = HXH_IMAGES && (pick?pick(e):pickImg(e)); if(!im) return '';
  const l=imgThumb(im), r=remoteThumb(im);
  return `<span class="th ${cls||''} has-img" aria-hidden="true"><img src="${esc(l)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgOnErr(this)"${l!==r?` data-r="${esc(r)}"`:''}></span>`;
}
function avatarPh(e, big){
  const h = hue(e.id), t = nameAr(e) || e.id; const ch = [...t.replace(/[^\p{L}\p{N}]/gu,'')][0] || '?';
  const nen = e.nen && NEN_COLOR[e.nen];
  const c1 = nen ? nen : `hsl(${h} 45% 38%)`, c2 = `hsl(${(h+40)%360} 40% 22%)`;
  return `<div class="avatar" style="--c1:${c1};--c2:${c2}" aria-hidden="true">${esc(ch)}<small>${esc(TYPE_AR[e.ty]||'')}</small></div>`;
}
function nenTag(e){ return e.nen ? `<span class="tag nen${e.nen==='Unknown'||e.nen==='None'?' unk':''}" style="background:${NEN_COLOR[e.nen]||'var(--muted)'}">${NEN_AR[e.nen]||esc(e.nen)}</span>` : ''; }
function statusTag(e){
  const s = (e.st||'').toLowerCase(); if(!s) return '';
  if (s.startsWith('deceased')) return '<span class="tag dead">متوفّى</span>';
  if (s.startsWith('alive')) return '<span class="tag alive">حيّ</span>';
  return `<span class="tag">${esc(STATUS_AR[e.st]||e.st)}</span>`;
}
function card(e){
  return `<a class="card" href="${href(e.id)}"${e.nen&&NEN_COLOR[e.nen]?` style="--c:${NEN_COLOR[e.nen]}"`:''}>${avatar(e)}<span class="nm">${esc(title(e))}</span>${nameAr(e)?`<span class="en" dir="ltr">${esc(e.id)}</span>`:''}<span class="tags">${nenTag(e)}${e.ty==='character'?statusTag(e):''}</span></a>`;
}
function importance(e){ return (e.ar?10000:0) + (e.ni||0); }
/* ---------- hash/query: مسارات من نوع #/characters?nen=Emission&p=2 ---------- */
const SITE='مرجع هنتر × هنتر';
const ic = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
const setTitle = t => { document.title = t ? `${t} — ${SITE}` : SITE; };
function parseHash(h){
  const raw = (h==null?location.hash:h).replace(/^#\/?/, ''), qi = raw.indexOf('?');
  const path = qi<0?raw:raw.slice(0,qi), qs = qi<0?'':raw.slice(qi+1);
  const dec = s => { try{ return decodeURIComponent(s.replace(/\+/g,' ')); }catch(_){ return s; } };
  const q = {}; qs.split('&').forEach(kv=>{ if(!kv) return; const i=kv.indexOf('='); q[dec(i<0?kv:kv.slice(0,i))] = i<0?'':dec(kv.slice(i+1)); });
  return {parts: path.split('/').map(p=>{ try{ return decodeURIComponent(p); }catch(_){ return p; } }), path:'#/'+path, q};
}
function buildHash(base, q){
  const ks = Object.keys(q||{}).filter(k=>q[k]!==''&&q[k]!=null);
  return base + (ks.length?'?'+ks.map(k=>enc(k)+'='+enc(q[k])).join('&'):'');
}
/* يحدّث الرابط دون إعادة رسم الصفحة: push لخطوة تُرجَع إليها، replace لما يُكتب أثناء الكتابة */
function setHash(base, q, push){
  const h = buildHash(base, q); if(h===location.hash) return;
  try{ history[push?'pushState':'replaceState'](history.state, '', h); }catch(_){ location.hash = h; }
}

/* ---------- الصفحة والتمرير والمراسي ---------- */
let skTimer=0, SPY=null, CHAPNAV=null, LISTCTL=null;
function jumpAnchor(){
  const s = parseHash().q.s; if(!s) return false;
  const el = document.getElementById(s); if(!el) return false;
  if(el.tagName==='DETAILS') el.open = true;
  el.scrollIntoView({block:'start', behavior:'instant'}); return true;
}
function page(html){
  clearTimeout(skTimer); if(SPY){ SPY.disconnect(); SPY=null; } CHAPNAV=null; LISTCTL=null;
  $app.removeAttribute('aria-busy'); $app.innerHTML = html;
  if(!jumpAnchor()) window.scrollTo({top:0,left:0,behavior:'instant'});
  if(window.HXH_UI) window.HXH_UI.onRender();
}
/* هيكل تحميل عظمي على هيئة الصفحة المطلوبة */
function skeleton(kind){
  const L = n => Array.from({length:n},(_,i)=>`<i class="sk sk-l" style="width:${[96,88,92,70,84,60][i%6]}%"></i>`).join('');
  const hex = `<svg class="sk-hex" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14l39.8 23v46L60 106 20.200 83V37z" fill="none" stroke="var(--edge)" stroke-width="3"/>${['enh','tra','emi','man','spe','con'].map((c,i)=>{ const a=-Math.PI/2+i*Math.PI/3; return `<circle class="sk-dot" style="--d:${i*.16}s" cx="${(60+46*Math.cos(a)).toFixed(1)}" cy="${(60+46*Math.sin(a)).toFixed(1)}" r="7" fill="var(--${c})"/>`; }).join('')}</svg>`;
  let body;
  if(kind==='home') body = `<div class="sk-splash"><div class="sk-col"><i class="sk sk-h" style="width:80%"></i><i class="sk sk-h" style="width:55%"></i>${L(3)}<div class="sk-row"><i class="sk sk-b"></i><i class="sk sk-b"></i></div></div><div class="sk-hexbox">${hex}</div></div><div class="sk-bento"><i class="sk sk-p"></i><i class="sk sk-p"></i><i class="sk sk-p"></i></div>`;
  else if(kind==='list') body = `<i class="sk sk-h" style="width:34%"></i><div class="sk-row"><i class="sk sk-in"></i><i class="sk sk-in"></i><i class="sk sk-in"></i></div><div class="sk-grid">${Array.from({length:12},()=>`<div class="sk-card"><i class="sk sk-av"></i><i class="sk sk-l" style="width:80%"></i><i class="sk sk-l" style="width:50%"></i></div>`).join('')}</div>`;
  else if(kind==='entity') body = `<div class="sk-ent"><div class="sk-side"><i class="sk sk-av"></i><div class="sk-hexbox">${hex}</div></div><div class="sk-col"><i class="sk sk-h" style="width:60%"></i><i class="sk sk-l" style="width:30%"></i><div class="sk-row"><i class="sk sk-b"></i><i class="sk sk-b"></i><i class="sk sk-b"></i></div><i class="sk sk-box"></i>${L(4)}</div></div>`;
  else body = `<i class="sk sk-h" style="width:45%"></i>${L(4)}<div class="sk-grid">${Array.from({length:6},()=>`<i class="sk sk-box"></i>`).join('')}</div>`;
  return `<div class="skel" role="status" aria-live="polite"><span class="sr">جارٍ التحميل…</span>${body}</div>`;
}
const skelKind = () => { const r = parseHash().parts[0]||''; return r===''?'home':(TYPE_ROUTE_REV[r]||r==='media')?'list':r==='e'?'entity':'x'; };
function skSoon(){ clearTimeout(skTimer); skTimer = setTimeout(()=>{ $app.setAttribute('aria-busy','true'); $app.innerHTML = skeleton(skelKind()); }, 170); }
function failBox(title, msg, retry){
  $app.removeAttribute('aria-busy');
  $app.innerHTML = `<div class="failbox" role="alert"><svg class="fm" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8l20.800 12v24L32 56 11.200 44V20z" fill="none" stroke="var(--tra)" stroke-width="4" stroke-linejoin="round" stroke-dasharray="6 5"/><path d="M32 22v15M32 44v2" stroke="var(--tra)" stroke-width="5" stroke-linecap="round"/></svg><h2>${esc(title)}</h2><p>${esc(msg)}</p><div class="failact"><button type="button" class="btn primary" id="retry">أعد المحاولة</button><a class="btn" href="#/">الصفحة الرئيسية</a></div></div>`;
  const b = document.getElementById('retry'); if(b){ b.addEventListener('click', retry); b.focus({preventScroll:true}); }
}
let toastEl, toastT;
function toast(msg){ if(!toastEl) return; toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(()=>toastEl.classList.remove('on'), 2400); }

/* ---------- رقاقات قابلة للطيّ ---------- */
let foldSeq=0;
const chipA = (i,x) => `<a class="chip"${x?' data-x hidden':''} href="${href(i)}">${esc(title(E[i]))}</a>`;
function chips(ids, max){
  ids = ids.filter(i=>E[i]);
  if(!max || ids.length<=max) return `<div class="chips">${ids.map(i=>chipA(i)).join('')}</div>`;
  const fid = 'fold'+(++foldSeq), n = ids.length-max;
  return `<div class="chips" id="${fid}">${ids.slice(0,max).map(i=>chipA(i)).join('')}${ids.slice(max).map(i=>chipA(i,1)).join('')}<button type="button" class="chip foldbtn" aria-expanded="false" aria-controls="${fid}" data-n="${n}">عرض الكل (+${n})</button></div>`;
}
function toggleFold(btn){
  const box = btn.closest('.chips'), open = btn.getAttribute('aria-expanded')!=='true';
  box.querySelectorAll('[data-x]').forEach(a=>{ a.hidden = !open; });
  btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'عرض أقل' : `عرض الكل (+${btn.dataset.n})`;
}

/* ---------- ترقيم صفحات مختصر: السابق / 1 … 4 5 6 … 12 / التالي ---------- */
function renderPager(el, p, pages, go){
  if(!el) return; if(pages<=1){ el.innerHTML=''; el.onclick=null; return; }
  const set = new Set([1,pages,p-1,p,p+1]); if(p<=3){ set.add(2);set.add(3);set.add(4); } if(p>=pages-2){ set.add(pages-1);set.add(pages-2);set.add(pages-3); }
  const nums = [...set].filter(n=>n>=1&&n<=pages).sort((a,b)=>a-b); let last=0, h='';
  nums.forEach(n=>{ if(last&&n-last>1) h+='<span class="gap" aria-hidden="true">…</span>'; h+=`<button type="button" data-p="${n}" class="num${n===p?' on':''}" aria-label="الصفحة ${n}"${n===p?' aria-current="page"':''}>${n}</button>`; last=n; });
  el.setAttribute('role','navigation'); el.setAttribute('aria-label','ترقيم الصفحات');
  el.innerHTML = `<button type="button" class="step" data-p="${p-1}"${p<=1?' disabled':''}>→ السابق</button>${h}<button type="button" class="step" data-p="${p+1}"${p>=pages?' disabled':''}>التالي ←</button>`;
  el.onclick = ev => { const b = ev.target.closest('button[data-p]'); if(!b||b.disabled) return; const kb = ev.detail===0; go(+b.dataset.p, kb);
    const cur = el.querySelector('[aria-current]'); if(cur) cur.focus({preventScroll:true}); };
}

function ar_ok(t){ t=String(t).trim(); return C.arcs&&C.arcs[t]?t:null; }
/* ---------- data loading ---------- */
let booted=false;
let EPO=null;   // أحكام مراجعة الفريق بالمشاهدة: {رقم الحلقة:{المعرّف:'yes'|'no'|'unsure'}} (data/ep_chars_overrides.json)
let EPW=null;   // الشخصيات المرتبطة في ملخص كل حلقة في الويكي: {رقم الحلقة:{المعرّف:عدد مرات الربط}} (data/ep_chars_wiki.json)
let CATS=null;   // تصنيفات الشخصيات المنسّقة بالعربية (data/cats_ar.json)
async function fetchJSON(u){
  const ctl = new AbortController(), t = setTimeout(()=>ctl.abort(), 25000);
  try{ const r = await fetch(u,{signal:ctl.signal}); if(!r.ok) throw new Error(u+' ('+r.status+')'); return await r.json(); }
  finally{ clearTimeout(t); }
}
async function boot(){
  initUi();
  $app.setAttribute('aria-busy','true'); $app.innerHTML = skeleton(skelKind());
  try{
    const [e,ed,c] = await Promise.all(['data/entities.json','data/edges.json','data/content.json'].map(fetchJSON));
    E=e; EDGES=ed; C=c;
    try{ const r=await fetch(LOCAL+'manifest.json'); if(r.ok) MF=await r.json(); }catch(_){ MF={}; }
    try{ TR=await fetchJSON('data/tr.json'); }catch(_){ TR={}; }
    try{ CATS=await fetchJSON('data/cats_ar.json'); }catch(_){ CATS=null; }
    try{ EPW=await fetchJSON('data/ep_chars_wiki.json'); }catch(_){ EPW=null; }
    try{ EPO=await fetchJSON('data/ep_chars_overrides.json'); }catch(_){ EPO=null; }
  }catch(err){
    const off = navigator.onLine===false, fs = location.protocol==='file:';
    failBox('تعذّر تحميل بيانات المرجع', fs ? 'يبدو أن الصفحة مفتوحة من ملف مباشرة؛ شغّل المرجع عبر خادم محلي ثم أعد المحاولة.' : off ? 'لا يوجد اتصال بالشبكة الآن. تحقّق من الاتصال ثم أعد المحاولة.' : (err&&err.name==='AbortError'?'انتهت مهلة تحميل الملفات من الخادم. أعد المحاولة بعد لحظات.':'لم تصل ملفات البيانات من الخادم. أعد المحاولة بعد لحظات.'), ()=>{ $app.setAttribute('aria-busy','true'); $app.innerHTML=skeleton(skelKind()); boot(); });
    return;
  }
  if(booted) return; booted=true;
  /* حقول مشتقة من بيانات الويكي: رقم الفصل/الحلقة والأرك والمجلد */
  for(const x of Object.values(E)){
    if(x.ty!=='chapter'&&x.ty!=='episode'&&x.ty!=='volume') continue;
    const n=parseInt((x.f[x.ty==='chapter'?'chapter':x.ty==='episode'?'episode':'volume number']||{}).t,10);
    if(!isNaN(n)) x.number=n;
    const ar=(x.f.arc||{}).t; if(ar&&ar_ok(ar)) x.arc=ar_ok(ar);
    const v=parseInt((x.f['volume number']||{}).t,10); if(!isNaN(v)&&x.ty==='chapter') x.volume=v;
  }
  for(const [a,b,r] of EDGES){ (OUT[a]=OUT[a]||[]).push([b,r]); (INC[b]=INC[b]||[]).push([a,r]); }
  LIST = Object.values(E).map(e=>({e, k: norm([e.id, nameAr(e)||'', e.f['also known as']?.t||'', (e.ty==='chapter'||e.ty==='episode'||e.ty==='volume')?origTitle(e):''].join(' '))}));
  buildSeq();
  window.addEventListener('hashchange', route); route();
}
/* تسلسل الفصول والحلقات والمجلدات للتنقل بالسابق/التالي */
const SEQ = {chapter:[], episode:[], volume:[]}, SEQI = {}, ADAPTED_BY = {};
function buildSeq(){
  for(const t of Object.keys(SEQ)) SEQ[t] = Object.values(E).filter(e=>e.ty===t&&e.number!=null).sort((a,b)=>a.number-b.number||a.id.localeCompare(b.id));
  for(const t of Object.keys(SEQ)) SEQ[t].forEach((e,i)=>{ SEQI[e.id]=i; });
  for(const e of Object.values(E)) if(e.ty==='episode'&&Array.isArray(e.adapted)) e.adapted.forEach(n=>{ const c='Chapter '+n; if(E[c]) (ADAPTED_BY[c]=ADAPTED_BY[c]||[]).push(e.id); });
}
const seqNb = e => { const L=SEQ[e.ty], i=SEQI[e.id]; return L&&i!=null ? {prev:L[i-1]||null, next:L[i+1]||null} : {prev:null,next:null}; };

/* ---------- واجهة عامة تُهيَّأ مرة واحدة: إعلان، شريط سفلي، معالجات مفوَّضة ---------- */
let uiDone=false;
function initUi(){
  if(uiDone) return; uiDone=true;
  toastEl = document.createElement('div'); toastEl.className='hx-toast'; toastEl.setAttribute('role','status'); toastEl.setAttribute('aria-live','polite'); document.body.appendChild(toastEl);
  /* الشريط السفلي للجوال */
  const svg = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const use = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
  const nav = document.createElement('nav'); nav.id='bnav'; nav.className='bnav'; nav.setAttribute('aria-label','تنقل سريع');
  nav.innerHTML = [
    ['a','#/','home','الرئيسية',svg('<path d="M3.500 11.500L12 4l8.500 7.500M5.500 10v10h4.500v-5.500h4V20h4.500V10"/>')],
    ['a','#/characters','chars','الشخصيات',use('i-people')],
    ['a','#/nen','nen','النن',use('i-nen')],
    ['button','','search','بحث',use('i-search')],
    ['button','','menu','القائمة',use('i-menu')]
  ].map(([t,h,k,l,i])=> t==='a' ? `<a href="${h}" data-k="${k}">${i}<span>${l}</span></a>` : `<button type="button" data-k="${k}">${i}<span>${l}</span></button>`).join('');
  document.body.appendChild(nav);
  nav.addEventListener('click',ev=>{ const b=ev.target.closest('button[data-k]'); if(!b) return; const t=document.getElementById(b.dataset.k==='search'?'searchbtn':'menubtn'); if(t) t.click(); });
  const mark = () => { const H=parseHash(), r=H.parts[0]||''; const E_=E[H.parts[1]];
    const k = r===''?'home' : (r==='characters'||(r==='e'&&E_&&E_.ty==='character'))?'chars' : ['nen','nen-type','nen-guide','abilities','vows'].includes(r)?'nen' : null;
    nav.querySelectorAll('a').forEach(a=>{ if(a.dataset.k===k) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); }); };
  document.addEventListener('hxh:render', mark); window.addEventListener('hashchange', mark); mark();

  /* معالجات مفوَّضة على المحتوى */
  $app.addEventListener('click', ev=>{
    const fb = ev.target.closest('.foldbtn'); if(fb){ toggleFold(fb); return; }
    const an = ev.target.closest('a.anch'); if(an){ ev.preventDefault(); shareAnchor(an.dataset.s); return; }
    const tc = ev.target.closest('.tocbar a[data-s]'); if(tc){ ev.preventDefault(); goSection(tc.dataset.s); return; }
    const tr = ev.target.closest('tr[data-href]'); if(tr && !ev.target.closest('a,button')){ location.hash = tr.dataset.href; }
  });
  /* تنقّل بالسهمين بين الفصول: يسار = التالي، يمين = السابق (اتجاه القراءة RTL) */
  document.addEventListener('keydown', ev=>{
    if(!CHAPNAV || ev.defaultPrevented || ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey) return;
    if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight') return;
    const t=ev.target; if(t&&(/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)||t.isContentEditable)) return;
    if(document.querySelector('.pal.open,.drawer.open')) return;
    const to = ev.key==='ArrowLeft' ? CHAPNAV.next : CHAPNAV.prev; if(to) location.hash = href(to.id);
  });
  /* الطباعة: افتح كل شيء مطوي ثم أعده */
  let printed=[];
  window.addEventListener('beforeprint',()=>{ printed=[]; document.querySelectorAll('details:not([open])').forEach(d=>{ d.open=true; printed.push(d); }); document.querySelectorAll('.foldbtn[aria-expanded=false]').forEach(b=>{ toggleFold(b); printed.push(b); }); });
  window.addEventListener('afterprint',()=>{ printed.forEach(x=>{ if(x.tagName==='DETAILS') x.open=false; else toggleFold(x); }); printed=[]; });
}
function shareAnchor(sid){
  const H=parseHash(), q=Object.assign({},H.q,{s:sid}); const h=buildHash(H.path,q);
  try{ history.replaceState(history.state,'',h); }catch(_){}
  const el=document.getElementById(sid); if(el){ if(el.tagName==='DETAILS') el.open=true; el.scrollIntoView({block:'start',behavior:'smooth'}); }
  const url = location.href;
  const done = ok => toast(ok?'نُسخ رابط هذا القسم':'رابط هذا القسم في شريط العنوان');
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(()=>done(true),()=>done(false)); else done(false);
}
function goSection(sid){
  const H=parseHash(), q=Object.assign({},H.q,{s:sid});
  try{ history.replaceState(history.state,'',buildHash(H.path,q)); }catch(_){}
  const el=document.getElementById(sid); if(!el) return; if(el.tagName==='DETAILS') el.open=true;
  el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  setActiveToc(sid);
}
function setActiveToc(sid){
  const bar=document.querySelector('.tocbar'); if(!bar) return; let on=null;
  bar.querySelectorAll('a[data-s]').forEach(a=>{ const m=a.dataset.s===sid; if(m){ a.setAttribute('aria-current','true'); on=a; } else a.removeAttribute('aria-current'); });
  const sc=bar.querySelector('ul');
  if(on && sc.scrollWidth>sc.clientWidth+2){ /* تمرير الشريط وحده أفقياً دون تحريك الصفحة */
    const s=sc.getBoundingClientRect(), r=on.getBoundingClientRect(); sc.scrollBy({left:(r.left+r.width/2)-(s.left+s.width/2), behavior:'instant'}); }
}
/* تظليل القسم الحالي أثناء التمرير */
function spyToc(){
  if(SPY){ SPY.disconnect(); SPY=null; }
  const secs=[...$app.querySelectorAll('.esec[id]')]; if(!secs.length||!('IntersectionObserver' in window)) return;
  const vis=new Set();
  SPY = new IntersectionObserver(es=>{
    es.forEach(en=>{ if(en.isIntersecting) vis.add(en.target); else vis.delete(en.target); });
    const tops = secs.map(s=>[s,s.getBoundingClientRect().top]); let cur = null; tops.forEach(([s,t])=>{ if(t<=190) cur=s; }); if(!cur) cur = secs.find(s=>vis.has(s)) || secs[0]; if(cur) setActiveToc(cur.id);
  },{rootMargin:'-120px 0px -62% 0px', threshold:0});
  secs.forEach(s=>SPY.observe(s));
  setActiveToc((secs[0]||{}).id);
}

/* ---------- router ---------- */
const NOT_FOUND = () => { setTitle('الصفحة غير موجودة'); page('<div class="failbox"><h2>الصفحة غير موجودة</h2><p>الرابط لا يطابق أي صفحة في المرجع.</p><div class="failact"><a class="btn primary" href="#/">الصفحة الرئيسية</a><a class="btn" href="#/characters">تصفّح الشخصيات</a><a class="btn" href="#/watch">شاهد حلقات الأنمي</a></div></div>'); };
function route(){
  const H = parseHash(), [r, a, b] = H.parts;
  /* قائمة معروضة بنفس المسار: حدّث حالتها في مكانها (زر الرجوع) بدل إعادة الرسم */
  if(LISTCTL && LISTCTL.base===H.path && $app.contains(LISTCTL.root)){ LISTCTL.fromHash(H.q); return; }
  setTitle('');
  const retry = () => route();
  try{
    if(!r) return home();
    { const X=window.EXTRA||{}; if(X[r]){ skSoon(); Promise.resolve(X[r](a,b)).catch(err=>{ console.error(err); failBox('تعذّر عرض الصفحة', err&&err.message||'خطأ غير متوقع', retry); }); return; } }
    if(r==='story') return story();
    if(r==='arc') return arcView(a);
    if(r==='e') return entity(a);
    if(TYPE_ROUTE_REV[r]) return listView(TYPE_ROUTE_REV[r]);
    if(r==='nen') return nenView();
    if(r==='world') return worldView();
    if(r==='media') return mediaView(a);
    if(r==='graph') return graphView(a);
    if(r==='more') return moreView();
    if(r==='search') return searchView(a||'');
    NOT_FOUND();
  }catch(err){ console.error(err); failBox('حدث خطأ أثناء عرض الصفحة', err&&err.message||'خطأ غير متوقع', retry); }
}
const TYPE_ROUTE_REV = {characters:'character',groups:'group',places:'location',items:'item',fauna:'fauna',cards:'card'};

/* ---------- home ---------- */
function count(t){ return Object.values(E).filter(e=>e.ty===t).length; }

/* صف أفقي قابل للتمرير من الصور مع الاسم، يُستعمل في الرئيسية والإحصاءات */
function railItems(list, ty){
  return list.map(e=>`<a class="tile" href="${href(e.id)}"${e.nen&&NEN_COLOR[e.nen]?` style="--c:${NEN_COLOR[e.nen]}"`:''}>${thumb(e,'tl'+(ty==='episode'?' ep':''))}<span class="tn">${esc(title(e))}</span></a>`).join('');
}
function rail(label, more, ty, n, list){
  list = list || Object.values(E).filter(e=>e.ty===ty&&e.im&&e.im.length).sort((a,b)=>importance(b)-importance(a)||a.id.localeCompare(b.id)).slice(0,n);
  if(!list.length) return '';
  return `<section class="railwrap" aria-label="${esc(label)}"><div class="railhead"><h2>${esc(label)}</h2><a class="chip" href="${more}">عرض الكل</a></div><div class="rail" tabindex="0" role="group" aria-label="${esc(label)}">${railItems(list,ty)}</div></section>`;
}
function mediaRail(label, more, ty){
  const xs = Object.values(E).filter(e=>e.ty===ty&&e.im&&e.im.length&&e.number!=null).sort((a,b)=>a.number-b.number);
  const step = Math.max(1, Math.floor(xs.length/12)); const pick = xs.filter((_,i)=>i%step===0).slice(0,12);
  return rail(label, more, ty, 0, pick);
}
function home(){
  const feat = Object.values(E).filter(e=>e.ty==='character'&&e.ar).sort((a,b)=>importance(b)-importance(a)).slice(0,10);
  const reg = [['character','شخصية'],['group','منظمة'],['chapter','فصل'],['episode','حلقة 2011']];
  const ic = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
  const faces = ids => `<span class="faces" aria-hidden="true">${ids.map(i=>E[i]?thumb(E[i],'fc'):'').join('')}</span>`;
  const panel = (cls,h,ico,col,t,d,fs) => `<a class="panel ${cls}" href="${h}" style="--c:${col}"><span class="ic">${ic(ico)}</span><h3>${t}</h3><p>${d}</p>${fs?faces(fs):''}</a>`;
  page(`
  <section class="splash" aria-labelledby="h1">
    <div class="splash-txt">
      <h1 id="h1">عالم الصيادين: شخصياته وقوته وخريطة علاقاته</h1>
      <p class="lead">مرجع عربي لقصة هنتر × هنتر كما في المانغا وأنمي 2011: ملف لكل شخصية، وسبعة أركات، ونظام النن بقواعده وأثمانه.</p>
      <div class="splash-cta"><a class="btn primary" href="#/story">ابدأ من القصة</a><a class="btn" href="#/characters">تصفّح الشخصيات</a></div>
      <div class="register">${reg.map(([t,l])=>`<div><b data-count="${count(t)}">${count(t)}</b><span>${l}</span></div>`).join('')}</div>
    </div>
    <div class="hexhero" id="hexhost"></div>
  </section>
  <section class="bento" aria-label="أقسام المرجع">
    ${panel('p-a','#/story','i-story','var(--enh)','القصة والأركات','من امتحان الصيادين إلى وراثة العرش: الخط الزمني وملخص كل أرك ومحطّاته.',["Gon Freecss", "Killua Zoldyck", "Kurapika", "Leorio Paradinight"])}
    ${panel('p-b','#/nen','i-nen','var(--man)','نظام النن','الدائرة الستة، واختبار الماء، والتقنيات والقواعد التي تحكم كل قتال في القصة.',["Wing", "Biscuit Krueger", "Kite", "Isaac Netero"])}
    ${panel('p-c','#/graph/Gon%20Freecss','i-graph','var(--emi)','شبكة العلاقات','خريطة تفاعلية للقرابة والانتماء حول أي شخصية.',["Chrollo Lucilfer", "Hisoka Morow", "Meruem"])}
    ${panel('p-d','#/abilities','i-ability','var(--tra)','كتالوج القدرات','كل قدرة موثّقة ونوعها وصاحبها.',["Illumi Zoldyck", "Feitan Portor", "Shalnark"])}
    ${panel('p-e','#/vows','i-vow','var(--con)','الشروط والقيود','ما تدفعه القدرة مقابل قوتها.',["Kurapika", "Phinks Magcub"])}
  </section>
  <h2>الأركات السبعة</h2>
  ${arcStrip()}
  <h2>أبرز الشخصيات</h2>
  <div class="grid">${feat.map(card).join('')}</div>
  ${rail('الأماكن','#/places','location',10)}
  ${rail('المنظمات والجماعات','#/groups','group',10)}
  ${rail('الأغراض','#/items','item',10)}
  ${rail('الكائنات','#/fauna','fauna',10)}
  ${mediaRail('فصول من المانغا','#/media/chapters','chapter')}
  ${mediaRail('حلقات أنمي 2011','#/media/episode','episode')}
  ${mediaRail('أغلفة المجلدات','#/media/volume','volume')}

  <div class="note">الموقع يحوي حرقاً كاملاً لأحداث المانغا حتى الفصل 420. الصور مأخوذة من Hunterpedia ومحفوظة الحقوق لـ Yoshihiro Togashi / Shueisha؛ كل سجل يوجّه إلى صفحته الأصلية في الويكي.</div>`);
  if(window.HXH_UI) window.HXH_UI.hexHero(document.getElementById('hexhost'),{base:'Enhancement',auto:true});
}
function arcRange(a){
  const ch = Object.values(E).filter(e=>e.ty==='chapter'&&e.arc===a&&e.number!=null).map(e=>e.number);
  const ep = Object.values(E).filter(e=>e.ty==='episode'&&e.arc===a&&e.number!=null).map(e=>e.number);
  return {ch: ch.length?[Math.min(...ch),Math.max(...ch)]:null, ep: ep.length?[Math.min(...ep),Math.max(...ep)]:null, nch: ch.length, nep: ep.length};
}
function arcStrip(){
  return `<nav class="arcstrip" aria-label="الأركات">${ARC_ORDER.map((a,i)=>{ const d=C.arcs[a], r=arcRange(a);
    return `<a class="arcp" href="#/arc/${enc(a)}" style="--c:${ARC_COL[i]}">${E[a]?thumb(E[a],'arcbg'):''}<span class="n">${d.n}</span><b>${esc(d.ar)}</b><span class="en">${esc(d.en)}</span><span class="tg">${esc(d.tagline)}</span><span class="rg">${r.ch?`<span class="pill">فصول ${r.ch[0]}–${r.ch[1]}</span>`:''}${r.ep?`<span class="pill">حلقات ${r.ep[0]}–${r.ep[1]}</span>`:''}</span></a>`; }).join('')}</nav>`;
}

/* ---------- story ---------- */
function story(){
  setTitle('القصة والأركات');
  page(`<div class="crumbs">القصة</div><h1>${esc(C.overview.title)}</h1>
  <p class="lead">${esc(C.overview.text)}</p>
  <div class="box"><h3>ركائز القصة</h3><ul>${C.overview.pillars.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>
  <h2>الأركات</h2>${arcStrip()}
  <h2>الخط الزمني للقصة</h2>
  <div class="timeline">${C.timeline.map(t=>`<div class="ev"><b>${esc(t.era)}</b>${t.chapters?` <span class="pill">الفصول ${t.chapters[0]}–${t.chapters[1]}</span>`:''}<p>${esc(t.text)}</p>${t.arc?`<a href="#/arc/${enc(t.arc)}">تفاصيل الأرك</a>`:''}</div>`).join('')}</div>`);
}

/* ---------- arc ---------- */
function arcView(a){
  const d = C.arcs[a]; if(!d) return page('<div class="note">أرك غير معروف.</div>');
  const r = arcRange(a);
  const e = E[a];
  const people = Object.values(E).filter(x=>x.ty==='character'&&(x.arcs||[]).includes(a)).sort((x,y)=>importance(y)-importance(x));
  const groups = Object.values(E).filter(x=>x.ty==='group'&&(INC[x.id]||[]).some(([f,rl])=>E[f]&&E[f].ty==='character'&&(E[f].arcs||[]).includes(a)));
  const idx = ARC_ORDER.indexOf(a);
  const am=ty=>{ const xs=Object.values(E).filter(x=>x.ty===ty&&x.arc===a&&x.im&&x.im.length&&x.number!=null).sort((p,q)=>p.number-q.number); const st=Math.max(1,Math.floor(xs.length/12)); return xs.filter((_,i)=>i%st===0).slice(0,12); };
  setTitle(d.ar);
  page(`<div class="crumbs"><a href="#/story">القصة</a> › ${esc(d.ar)}</div>
  <div class="arc-head${e&&pickImg(e)?' hasbg':''}" style="--c:${ARC_COL[idx]}">${e?thumb(e,'arcbg'):''}<span class="kicker">الأرك ${d.n} من 7</span><h1>${esc(d.ar)} <small class="muted" dir="ltr">${esc(d.en)}</small></h1>
  <p class="lead">${esc(d.tagline)}</p></div>
  <div class="tags">${r.ch?`<span class="pill">الفصول ${r.ch[0]}–${r.ch[1]} (${r.nch})</span>`:''}${r.ep?`<span class="pill">حلقات 2011: ${r.ep[0]}–${r.ep[1]}</span>`:''}${r.ep||r.nch?`<a class="chip" href="#/media/arc:${enc(a)}">عرض الفصول والحلقات</a>`:''}${e?`<a class="chip" href="${esc(e.u)}" target="_blank" rel="noopener">صفحة الويكي</a>`:''}</div>
  <h2>الملخص</h2><div class="box"><p>${esc(d.summary)}</p></div>
  ${rail('وجوه الأرك','#/characters','character',0,people.filter(x=>x.im&&x.im.length).slice(0,16))}
  ${rail('فصول الأرك','#/media/chapters?arc='+enc(a),'chapter',0,am('chapter'))}
  ${rail('حلقات الأرك','#/media/episode?arc='+enc(a),'episode',0,am('episode'))}
  <div class="two"><div><h2>نقاط التحوّل</h2><ul class="clean">${d.turning_points.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
  <div><h2>المحاور</h2><ul class="clean">${d.themes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div></div>
  <h2>محطّات الأرك</h2><ol>${d.stages.map(([en,ar])=>`<li>${esc(ar)} <span class="muted" dir="ltr">— ${esc(en)}</span></li>`).join('')}</ol>
  <h2>الشخصيات المرتبطة (${people.length})</h2>
  <div class="note">القائمة مبنية على وجود قسم أو تصنيف للأرك في صفحة الشخصية، وقد تشمل ظهوراً عابراً.</div>
  <div class="grid">${people.slice(0,36).map(card).join('')}</div>
  ${people.length>36?`<h3>باقي الشخصيات</h3>${chips(people.slice(36).map(p=>p.id))}`:''}
  ${groups.length?`<h2>المنظمات المشاركة</h2>${chips(groups.sort((x,y)=>importance(y)-importance(x)).map(g=>g.id),30)}`:''}
  <p style="display:flex;justify-content:space-between;margin-top:30px">${idx>0?`<a href="#/arc/${enc(ARC_ORDER[idx-1])}">→ ${esc(C.arcs[ARC_ORDER[idx-1]].ar)}</a>`:'<span></span>'}${idx<6?`<a href="#/arc/${enc(ARC_ORDER[idx+1])}">${esc(C.arcs[ARC_ORDER[idx+1]].ar)} ←</a>`:''}</p>`);
}

/* ---------- list views ---------- */
const SORTS = {imp:'الأهمية', ar:'أبجدي عربي', en:'أبجدي إنجليزي'};
const STATUS_LBL = {alive:'حيّ', dead:'متوفّى'};
function listView(type, opts){
  opts = opts||{};
  const label = {character:'الشخصيات',group:'المنظمات والمجموعات',location:'الأماكن',item:'الأغراض',fauna:'الكائنات',card:'بطاقات جزيرة الطمع'}[type]||'القائمة';
  const types = Array.isArray(type)?type:[type];
  const base = opts.base || parseHash().path;
  const all = Object.values(E).filter(e=>types.includes(e.ty)).sort((a,b)=>importance(b)-importance(a)||a.id.localeCompare(b.id));
  const keyOf = new Map(all.map(e=>[e, norm(e.id+' '+(nameAr(e)||'')+' '+(e.f['also known as']?.t||''))]));
  const catCount = {};
  all.forEach(e=>e.c.forEach(c=>catCount[c]=(catCount[c]||0)+1));
  const cats = Object.entries(catCount).filter(([c,n])=>n>=4).sort((a,b)=>b[1]-a[1]).slice(0,60);
  const isChar = type==='character';
  const FAC = isChar&&CATS&&CATS.groups ? CATS.groups : null, FACI = {};
  if(FAC) FAC.forEach(g=>g.items.forEach(it=>{ FACI[it.id]={g:g.id,it}; }));
  const DEF = {q:'',nen:'',status:'',arc:'',cat:'',sort:'imp',view:'grid',p:1};
  const readState = q => {
    const s = Object.assign({}, DEF);
    s.q = (q.q||'').slice(0,80);
    if(isChar){ if(NEN_AR[q.nen]) s.nen=q.nen; if(STATUS_LBL[q.status]) s.status=q.status; if(ARC_ORDER.includes(q.arc)) s.arc=q.arc; }
    if(FAC){ s.cat=(q.cat||'').split(',').filter(x=>FACI[x]).join(','); } else if(q.cat && catCount[q.cat]) s.cat=q.cat;
    if(SORTS[q.sort]) s.sort=q.sort;
    if(q.view==='list') s.view='list';
    s.p = Math.max(1, parseInt(q.p,10)||1);
    return s;
  };
  const st = readState(parseHash().q);
  const toQuery = () => { const o={}; for(const k of Object.keys(DEF)) if(st[k]!==DEF[k]) o[k]=String(st[k]); return o; };
  const per = () => st.view==='list' ? 60 : 48;
  const opt = (v,l,cur) => `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  setTitle(label);
  page(`<div class="listview"><div class="crumbs"><a href="#/">الرئيسية</a> › ${label}</div><h1>${label} <small class="muted" id="h1cnt">(${all.length})</small></h1>
  <div class="filters lv-bar" id="ltop" role="search" aria-label="تصفية ${label}">
    <input id="f_q" type="search" placeholder="فلترة بالاسم…" aria-label="فلترة بالاسم" value="${esc(st.q)}" autocomplete="off">
    ${isChar?`
    <select id="f_nen" aria-label="نوع النن"><option value="">كل أنواع النن</option>${Object.keys(NEN_AR).map(k=>opt(k,NEN_AR[k],st.nen)).join('')}</select>
    <select id="f_status" aria-label="الحالة"><option value="">كل الحالات</option>${Object.entries(STATUS_LBL).map(([k,l])=>opt(k,l,st.status)).join('')}</select>
    <select id="f_arc" aria-label="الأرك"><option value="">كل الأركات</option>${ARC_ORDER.map(a=>opt(a,C.arcs[a].ar,st.arc)).join('')}</select>`:''}
    ${FAC?`<button type="button" class="btn catbtn" id="f_catb" aria-expanded="false" aria-controls="catpanel">التصنيفات <span id="catn"></span> ▾</button>`:`<select id="f_cat" aria-label="التصنيف"><option value="">كل التصنيفات</option>${cats.map(([c,n])=>opt(c,`${c} (${n})`,st.cat)).join('')}</select>`}
    <span class="lv-sep" aria-hidden="true"></span>
    <label class="lv-sort"><span class="muted">الفرز</span> <select id="f_sort" aria-label="الفرز">${Object.entries(SORTS).map(([k,l])=>opt(k,l,st.sort)).join('')}</select></label>
    <div class="lv-view" role="group" aria-label="طريقة العرض"><button type="button" data-v="grid" aria-pressed="${st.view==='grid'}" aria-label="شبكة">${gridIc}<span>شبكة</span></button><button type="button" data-v="list" aria-pressed="${st.view==='list'}" aria-label="قائمة مدمجة">${listIc}<span>قائمة</span></button></div>
  </div>
  ${FAC?`<div class="catpanel" id="catpanel" hidden role="group" aria-label="التصنيفات: اختر واحداً أو أكثر. الاختيارات داخل المجموعة الواحدة بمعنى «أو»، وبين المجموعات بمعنى «و».">${FAC.map(g=>`<fieldset class="cg"><legend>${esc(g.ar)}</legend><div class="chips">${g.items.map(it=>`<button type="button" class="chip cchip" data-cat="${esc(it.id)}" aria-pressed="false">${esc(it.ar)}<em>${it.n}</em></button>`).join('')}</div></fieldset>`).join('')}<p class="muted catnote">تُختار عدة تصنيفات معاً؛ داخل المجموعة الواحدة تعني «أو»، وبين المجموعات تعني «و». الأرقام عدد الشخصيات في كل تصنيف قبل تطبيق بقية الفلاتر.</p></div>`:''}
  <div class="lv-active" id="lact"></div>
  <p class="muted lv-count" id="cnt" role="status" aria-live="polite"></p>
  <div id="lst"></div><div class="pager" id="pg"></div></div>`);
  const root = $app.querySelector('.listview'), $ = id => document.getElementById(id);
  const match = (e, s) => {
    const q = norm(s.q);
    if(q && !keyOf.get(e).includes(q)) return false;
    if(s.nen && e.nen!==s.nen) return false;
    if(s.status==='dead' && !((e.st||'').toLowerCase().startsWith('deceased')||e.c.includes('Deceased characters'))) return false;
    if(s.status==='alive' && !((e.st||'').toLowerCase().startsWith('alive'))) return false;
    if(s.arc && !(e.arcs||[]).includes(s.arc)) return false;
    if(s.cat){
      if(FAC){ const by={}; s.cat.split(',').forEach(id=>{ const f=FACI[id]; if(!f) return; (by[f.g]=by[f.g]||[]).push(f.it); });
        for(const g of Object.keys(by)) if(!by[g].some(it=>it.cats.some(c=>e.c.includes(c)))) return false; }
      else if(!e.c.includes(s.cat)) return false;
    }
    return true;
  };
  const cmpAr = (a,b)=>{ const na=nameAr(a), nb=nameAr(b); if(na&&nb) return na.localeCompare(nb,'ar')||a.id.localeCompare(b.id); if(na) return -1; if(nb) return 1; return a.id.localeCompare(b.id,'en',{sensitivity:'base'}); };
  const cmpEn = (a,b)=>a.id.localeCompare(b.id,'en',{sensitivity:'base'});
  const without = k => { if(k.startsWith('cat:')) return Object.assign({},st,{cat:st.cat.split(',').filter(x=>x!==k.slice(4)).join(',')}); return Object.assign({},st,{[k]:''}); };
  const chipDefs = () => {
    const d=[]; if(st.q) d.push(['q',`بحث: «${st.q}»`]); if(st.nen) d.push(['nen',`النن: ${NEN_AR[st.nen]}`]); if(st.status) d.push(['status',`الحالة: ${STATUS_LBL[st.status]}`]);
    if(st.arc) d.push(['arc',`الأرك: ${C.arcs[st.arc].ar}`]); if(st.cat){ if(FAC) st.cat.split(',').forEach(id=>d.push(['cat:'+id,`التصنيف: ${FACI[id].it.ar}`])); else d.push(['cat',`التصنيف: ${st.cat}`]); } return d;
  };
  function syncCats(){ if(!FAC) return; const on=new Set(st.cat?st.cat.split(','):[]); root.querySelectorAll('.cchip').forEach(b=>{ const x=on.has(b.dataset.cat); b.classList.toggle('on',x); b.setAttribute('aria-pressed',x); }); const n=$('catn'); if(n) n.textContent=on.size?'('+on.size+')':''; }
  function syncControls(){
    $('f_q').value = st.q; ['nen','status','arc'].forEach(k=>{ const el=$('f_'+k); if(el) el.value=st[k]; }); if($('f_cat')) $('f_cat').value=st.cat; $('f_sort').value=st.sort; syncCats();
    root.querySelectorAll('.lv-view button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.v===st.view));
  }
  function apply(){
    const rows = all.filter(e=>match(e,st));
    if(st.sort==='ar') rows.sort(cmpAr); else if(st.sort==='en') rows.sort(cmpEn);
    const n = per(), pages = Math.max(1,Math.ceil(rows.length/n)); if(st.p>pages) st.p=pages;
    syncCats(); const defs = chipDefs();
    $('lact').innerHTML = defs.length ? `<span class="muted">الفلاتر:</span> ${defs.map(([k,l])=>`<button type="button" class="chip rm" data-clear="${k}" aria-label="إزالة الفلتر ${esc(l)}">${esc(l)} <span aria-hidden="true">×</span></button>`).join('')}${defs.length>1?'<button type="button" class="chip clr" data-clear="all">مسح الكل</button>':''}` : '';
    { const h=document.getElementById('h1cnt'); if(h) h.textContent = defs.length?`(${rows.length} من ${all.length})`:`(${all.length})`; }
    $('cnt').textContent = `${rows.length} نتيجة${pages>1?` · الصفحة ${st.p} من ${pages}`:''}${defs.length?` من أصل ${all.length}`:''}`;
    const sl = rows.slice((st.p-1)*n, st.p*n);
    const lst = $('lst');
    if(!rows.length){
      const sug = defs.map(([k,l])=>{ const c = all.filter(e=>match(e,without(k))).length; return c?`<button type="button" class="chip" data-clear="${k}">إزالة ${esc(l)} ← ${c} نتيجة</button>`:''; }).join('');
      lst.className=''; lst.innerHTML = `<div class="empty"><b>لا نتائج تطابق هذه الفلاتر</b><p>${defs.length>1?'اجتمعت عدة فلاتر فضاقت النتيجة. جرّب إزالة أحدها:':'جرّب كلمة أقصر، أو تأكد من الإملاء.'}</p>${sug?`<div class="chips">${sug}</div>`:''}<div class="empty-act">${defs.length?'<button type="button" class="btn" data-clear="all">مسح كل الفلاتر</button>':''}${st.q?`<a class="btn" href="#/search/${enc(st.q)}">ابحث عن «${esc(st.q)}» في كل المرجع</a>`:''}</div></div>`;
    }else if(st.view==='list'){ lst.className='lv-rows'; lst.innerHTML = sl.map(rowItem).join(''); }
    else{ lst.className='grid'; lst.innerHTML = sl.map(card).join(''); }
    renderPager($('pg'), st.p, pages, (p,kb)=>{ st.p=p; commit(true); if(!kb) $('ltop').scrollIntoView({block:'start',behavior:'instant'}); });
    setTitle(label+(defs.length?' (مرشَّحة)':'')+(st.p>1?` — صفحة ${st.p}`:''));
  }
  function commit(push){ apply(); setHash(base, toQuery(), push); }
  let qT=0;
  $('f_q').addEventListener('input',()=>{ clearTimeout(qT); qT=setTimeout(()=>{ st.q=$('f_q').value.trim(); st.p=1; commit(false); },220); });
  $('f_q').addEventListener('keydown',ev=>{ if(ev.key==='Enter'){ clearTimeout(qT); st.q=$('f_q').value.trim(); st.p=1; commit(false); } });
  if(FAC){ const b=$('f_catb'), pn=$('catpanel'); b.addEventListener('click',()=>{ const o=pn.hidden; pn.hidden=!o; b.setAttribute('aria-expanded',o); });
    pn.addEventListener('click',ev=>{ const c=ev.target.closest('.cchip'); if(!c) return; const on=new Set(st.cat?st.cat.split(','):[]); const id=c.dataset.cat; if(on.has(id)) on.delete(id); else on.add(id); st.cat=[...on].join(','); st.p=1; commit(true); });
    pn.addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ pn.hidden=true; b.setAttribute('aria-expanded','false'); b.focus(); } }); }
  [['f_nen','nen'],['f_status','status'],['f_arc','arc'],['f_cat','cat'],['f_sort','sort']].forEach(([id,k])=>{ const el=$(id); if(el) el.addEventListener('change',()=>{ st[k]=el.value; st.p=1; commit(true); }); });
  root.querySelector('.lv-view').addEventListener('click',ev=>{ const b=ev.target.closest('button[data-v]'); if(!b||b.dataset.v===st.view) return; st.view=b.dataset.v; st.p=1; syncControls(); commit(true); });
  root.addEventListener('click',ev=>{
    const c = ev.target.closest('[data-clear]'); if(!c) return;
    const k=c.dataset.clear; if(k==='all'){ ['q','nen','status','arc','cat'].forEach(x=>st[x]=''); } else if(k.startsWith('cat:')){ st.cat=st.cat.split(',').filter(x=>x!==k.slice(4)).join(','); } else st[k]='';
    st.p=1; syncControls(); commit(true);
    const f = k!=='all'&&$('f_'+k) ? $('f_'+k) : (k.startsWith('cat:')&&$('f_catb')?$('f_catb'):$('f_q')); if(f) f.focus({preventScroll:true});
  });
  LISTCTL = { base: base, root: root, fromHash(q){ Object.assign(st, readState(q)); syncControls(); apply(); } };
  apply();
}
const gridIc = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.500" height="6.500" rx="1.200"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.200"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.200"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.200"/></svg>';
const listIc = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>';
function rowItem(e){
  const c = e.nen&&NEN_COLOR[e.nen] ? NEN_COLOR[e.nen] : 'var(--line)';
  return `<a class="lrow" href="${href(e.id)}" style="--c:${c}"><span class="ldot" aria-hidden="true">${esc([...(nameAr(e)||e.id).replace(/[^\p{L}\p{N}]/gu,'')][0]||'?')}</span><span class="lnm">${esc(title(e))}</span>${nameAr(e)?`<span class="len" dir="ltr">${esc(e.id)}</span>`:''}<span class="tags">${nenTag(e)}${e.ty==='character'?statusTag(e):''}</span></a>`;
}

/* ---------- entity ---------- */
/* ---------- ترجمة قيم الحقول (data/tr.json + أسماء السجلات المعتمدة) ---------- */
let TR = {};
function splitSegs(t){
  const out=[]; let cur='', d=0; t=String(t||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/?small>/gi,'');
  for(let i=0;i<t.length;i++){ const c=t[i];
    if(c==='(') d++; else if(c===')') d=Math.max(0,d-1);
    if(d===0 && (c===';'||c==='\n'||(c==='*'&&(i===0||/\s/.test(t[i-1]))))){ out.push(cur); cur=''; continue; }
    cur+=c; }
  out.push(cur); return out.map(x=>x.replace(/^\s*\*\s*/,'').trim()).filter(Boolean);
}
const DEBUT_W = {'mentioned indirectly':'ذُكرت بشكل غير مباشر','indirectly mentioned':'ذُكرت بشكل غير مباشر','mentioned':'ذُكر فقط','debut':'الظهور الأول','photo':'في صورة','voice only':'بالصوت فقط','voice':'بالصوت','appearance':'ظهور','name':'ذُكر الاسم','named':'ذُكر الاسم','sketch':'رسم تخطيطي','shadowed':'كظلّ','image':'صورة','silhouette':'ظلّ','silhouettes':'ظلال','flashback':'استرجاع','cameo':'ظهور عابر','cover':'الغلاف','as a child':'في طفولته','actual appearance':'الهيئة الفعلية','true appearance':'الهيئة الحقيقية','cloaked':'مقنّع','revealed':'كُشف','before birth':'قبل الولادة','official':'رسمي','concept':'مفهوم','undistinguishable':'غير واضح','partially shown':'ظهر جزئياً','disguised':'متنكّر','as item':'كغرض','shown':'ظهر','unnamed':'دون اسم','paw':'مخلب','term':'مصطلح','shown on map':'على الخريطة','all together':'مجتمعين','closed box with hair':'صندوق مغلق فيه شعر','early brief appearance':'ظهور مبكر وجيز','actual debut':'الظهور الفعلي','manga':'المانغا','group\'s debut':'ظهور المجموعة','revealed as convicts':'كُشفوا كمحكومين','visualization':'تصوّر','board and pieces':'لوح وقطع','article four':'المادة الرابعة','fully revealed':'كُشف بالكامل','living dead dolls':'دمى الموتى الأحياء','actual':'الفعلي','copy':'نسخة','original version':'النسخة الأصلية','early appearance':'ظهور مبكر','term & concept':'مصطلح ومفهوم','shown on map/photo':'على الخريطة/في صورة','hair image':'صورة شعر','hair':'شعر','paper tissue image':'صورة منديل ورقي','hunter association hq':'مقر رابطة الصيادين','photograph':'صورة فوتوغرافية','portrait':'صورة شخصية',"leol's rental pod":'كبسولة تأجير ليول','mentioned in the description of eliminate [g.i. card]':'ذُكر في وصف بطاقة الإقصاء','early':'مبكراً','1999':'1999','2011':'2011'};
const DEBUT_T = {"Kurapika's Memories: Part One":'ذكريات كورابيكا: الجزء الأول',"Kurapika's Memories: Part Two":'ذكريات كورابيكا: الجزء الثاني',"Hisoka's Past":'ماضي هيسوكا','Hunter × Hunter: Phantom Rouge':'فيلم فانتوم روج','Phantom Rouge':'فيلم فانتوم روج','Hunter × Hunter Pilot OVA':'الحلقة التجريبية (OVA)','Pilot OVA':'الحلقة التجريبية (OVA)','[Article Four]':'[المادة الرابعة]'};
function arNameCI(n){ n=n.trim(); if(E[n]&&E[n].ar) return E[n].ar.n; const l=n.toLowerCase(); for(const k in E){ if(k.toLowerCase()===l&&E[k].ar) return E[k].ar.n; } return n; }
function trDebutQ(x){
  x=x.trim().replace(/[)\]]+$/,''); const k=x.toLowerCase(); if(DEBUT_W[k]) return DEBUT_W[k];
  let m;
  if((m=x.match(/^(?:mentioned indirectly|indirectly mentioned) by (.+)$/i))) return 'ذُكرت بشكل غير مباشر على لسان '+arNameCI(m[1]);
  if((m=x.match(/^used by (.+)$/i))) return 'استخدمه '+arNameCI(m[1]);
  if((m=x.match(/^hinted by (.+)$/i))) return 'لمّح إليه '+arNameCI(m[1]);
  return TR['(Q) '+x]||x;
}
function trDebut(s){
  s=s.replace(/<br\s*\/?\s*>/gi,' ; ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  for(const t of Object.keys(DEBUT_T).sort((a,b)=>b.length-a.length)) if(s.indexOf(t)>=0) s=s.split(t).join(DEBUT_T[t]);
  s=s.replace(/Chapter (\d+)/g,'الفصل $1').replace(/Episode (\d+)/g,'الحلقة $1').replace(/Volume (\d+)/g,'المجلد $1');
  return s.replace(/\(([^()]*)\)?/g,(m,q)=>'('+q.split(/\s*;\s*/).map(trDebutQ).join('؛ ')+')').replace(/\)\)+/g,')');
}
const NOTR = new Set(['rōmaji','romaji','kana','kanji','story romaji title','story kana title','volume romaji title','volume kanji title','volume number','chapter','episode','number','adapted','blood']);
const ENKEEP = new Set(['name','abilities','also known as','primary ability','natural abilities','episode title','volume title','alias','volume name']);
const QUAL_W = {Debut:'الظهور',Current:'الحالي',Manga:'المانغا',Former:'سابقاً',Deceased:'متوفّى'};
function trQual(q){ q=q.trim(); return TR['(Q) '+q]||TR[q]||q.replace(/\b(Debut|Current|Manga|Former|Deceased)\b/g,m=>QUAL_W[m]); }
function trSeg(p){
  const s=String(p||'').replace(/[\u200e\u200f]/g,'').trim(); if(!s) return s;
  if(TR[s]) return TR[s];
  if(s.indexOf(';')>0 && /\(/.test(s)){ const m0=s.match(/^([^(]*)\((.*)\)?$/); if(m0){ const pieces=s.split(/\s*;\s*/).map(x=>x.trim()); return pieces.map(x=>TR[x]||(/[A-Za-z]{2,}/.test(x)?trQual(x.replace(/[()]/g,'')):x)).join('؛ '); } }
  let m;
  if((m=s.match(/^Chapter (\d+)$/))) return 'الفصل '+m[1];
  if((m=s.match(/^Episode (\d+) \((.+)\)$/))) return `الحلقة ${m[1]} (${m[2].replace(/;/g,'؛')})`;
  if((m=s.match(/^Volume (\d+)$/))) return 'المجلد '+m[1];
  const quals=[...s.matchAll(/\(([^()]*)\)/g)].map(x=>x[1]);
  const base=s.replace(/\s*\([^()]*\)/g,'').replace(/\s+/g,' ').trim();
  const ent=E[base], arBase=ent&&ent.ar?ent.ar.n:TR[base];
  if(arBase) return arBase+quals.map(q=>` (${trQual(q)})`).join('');
  return s;
}
const unitsAr = t => t.replace(/\bkg\b/g,'كغ').replace(/\bcm\b/g,'سم').replace(/\blbs?\b/g,'رطل').replace(/\bft\b/g,'قدم');
const ENT_LINK = new Set(['affiliation','previous affiliation','occupation','previous occupation','leader','members','affiliations','located in','controlled by','inhabitants','capital','fauna','owned by','used by','created by','base of operations','relatives','classification','race']);
function renderFieldValue(k, f, e){
  let t = String(f.t||''); const used = new Set();
  let links = (f.l||[]).filter(i=>E[i]);
  let html;
  if(NOTR.has(k)){
    html = `<span${hasAr(t)?'':' class="ltr"'} dir="auto">${esc(t).replace(/\s;\s/g,'<br>')}</span>`;
  } else if(k==='height'||k==='weight'){
    html = `<span dir="auto">${esc(unitsAr(t))}</span>`;
  } else {
    const keepEn = ENKEEP.has(k) && !(k==='name'&&e&&e.ar);
    const segs = splitSegs(t);
    const one = seg=>{
      if(k==='name'&&e&&e.ar&&e.ar.n) return `<span dir="auto">${esc(e.ar.n)}</span> <bdi class="fen" dir="ltr">${esc(seg)}</bdi>`;
      let a = k==='gender'?GENDER_AR[seg]:k==='status'?STATUS_AR[seg]:k==='type'&&NEN_AR[seg]?`${NEN_AR[seg]} (${seg})`:null;
      if(!a) a = (k==='manga debut'||k==='anime debut') ? trDebut(seg) : trSeg(seg);
      if(k==='type'||k==='gender'||k==='status') return esc(a);
      const en = keepEn && a!==seg && /[A-Za-z]{2,}/.test(seg);
      const bs = seg.replace(/\s*\([^()]*\)?/g,'').trim(), tgt = E[bs];
      if(tgt && tgt.ar && !(k==='name') && ENT_LINK.has(k)){ used.add(bs); const qs=seg.slice(bs.length); return `<a href="${href(bs)}">${esc(tgt.ar.n)}</a>${qs.trim()?` <span dir="auto">${esc(a.slice(tgt.ar.n.length))}</span>`:''}`; }
      return `<span dir="auto">${esc(a)}</span>`+(en?` <bdi class="fen" dir="ltr">${esc(seg)}</bdi>`:'');
    };
    html = segs.map(one).join(k==='birthday'?' ':'<br>');
  }
  links = links.filter(i=>!used.has(i));
  return html + (links.length && ['affiliation','previous affiliation','occupation','previous occupation','leader','members','affiliations','located in','controlled by','inhabitants','capital','fauna','owned by','used by','created by','base of operations','anime','adapted'].includes(k) ? `<div class="chips" style="margin-top:6px">${links.slice(0,14).map(i=>`<a class="chip" href="${href(i)}">${esc(title(E[i]))}</a>`).join('')}</div>`:'');
}
const catAr = c => (C.arcs&&C.arcs[c]&&C.arcs[c].ar)||c;
const hasAr = s => /[\u0600-\u06FF]/.test(s||'');
const anchorHref = sid => buildHash(parseHash().path, {s:sid});
function esec(id, label, html, n){
  return `<section class="esec" id="${id}" aria-labelledby="${id}-t"><h2 id="${id}-t"><span>${esc(label)}</span>${n!=null?`<small class="cnt">${n}</small>`:''}<a class="anch" href="${anchorHref(id)}" data-s="${id}" aria-label="رابط مباشر إلى قسم ${esc(label)}">#</a></h2>${html}</section>`;
}
function tocHtml(items, label){
  if(items.length<2) return '';
  return `<nav class="tocbar" aria-label="${esc(label||'أقسام الصفحة')}"><ul>${items.map(s=>`<li><a href="${anchorHref(s.id)}" data-s="${s.id}">${esc(s.label)}${s.n!=null?`<small>${s.n}</small>`:''}</a></li>`).join('')}</ul></nav>`;
}
function plainChips(arr, max){
  arr = arr.filter(Boolean); if(!arr.length) return '';
  if(!max || arr.length<=max) return `<div class="chips">${arr.map(h=>`<span class="chip" dir="auto">${esc(h)}</span>`).join('')}</div>`;
  const fid='fold'+(++foldSeq), n=arr.length-max;
  return `<div class="chips" id="${fid}">${arr.slice(0,max).map(h=>`<span class="chip" dir="auto">${esc(h)}</span>`).join('')}${arr.slice(max).map(h=>`<span class="chip" data-x hidden dir="auto">${esc(h)}</span>`).join('')}<button type="button" class="chip foldbtn" aria-expanded="false" aria-controls="${fid}" data-n="${n}">عرض الكل (+${n})</button></div>`;
}

/* شخصيات ذات صلة: منظمات مشتركة (موزونة بحجم المنظمة) + أركات ونوع نن مشترك */
let MEMB=null;
const MEMB_W = {member_of:3, former_member_of:2, category_member_of:1.4};
function membIndex(){
  if(MEMB) return MEMB; MEMB={};
  for(const [a,b,r] of EDGES) if(MEMB_W[r] && E[a] && E[a].ty==='character' && E[b] && E[b].ty==='group') (MEMB[b]=MEMB[b]||[]).push([a,r]);
  return MEMB;
}
function relatedOf(e){
  const mi = membIndex(), explicit = neighbors(e.id); explicit.set(e.id,1);
  const out = [];
  if(e.ty==='character'){
    const sc = new Map(), why = new Map();
    (OUT[e.id]||[]).forEach(([g,r])=>{ if(!MEMB_W[r]||!E[g]||E[g].ty!=='group') return; const list=mi[g]||[]; const damp=3/Math.log2(2+list.length);
      list.forEach(([o,r2])=>{ if(o===e.id||explicit.has(o)) return; sc.set(o,(sc.get(o)||0)+Math.min(MEMB_W[r],MEMB_W[r2])*damp); (why.get(o)||why.set(o,[]).get(o)).push(g); }); });
    const known = x => x.nen && !['Unknown','None'].includes(x.nen);
    const myArcs = e.arcs||[];
    for(const o of Object.values(E)){ if(o.ty!=='character'||o.id===e.id||explicit.has(o.id)) continue;
      const sa = myArcs.filter(a=>(o.arcs||[]).includes(a)), sn = known(e)&&o.nen===e.nen;
      let s = sc.get(o.id)||0; if(!s && !(sn && sa.length>=2)) continue;
      s += sa.length*0.45 + (sn?0.8:0) + Math.log10(1+(o.ni||0))*0.15 + (o.ar?0.3:0);
      sc.set(o.id,s); }
    const top = [...sc.entries()].filter(([o,s])=>E[o]&&s>=2.2).sort((a,b)=>b[1]-a[1]).slice(0,12);
    top.forEach(([o])=>{ const x=E[o], r=[]; const gs=(why.get(o)||[]).slice(0,2).map(g=>title(E[g])); if(gs.length) r.push('منظمة مشتركة: '+gs.join('، '));
      if(known(e)&&x.nen===e.nen) r.push('نوع النن نفسه: '+NEN_AR[x.nen]); const sa=myArcs.filter(a=>(x.arcs||[]).includes(a)); if(sa.length) r.push(sa.length===1?'أرك مشترك: '+C.arcs[sa[0]].ar:sa.length+' أركات مشتركة');
      out.push([x, r]); });
  }else if(e.ty==='group'){
    const mine = new Set((mi[e.id]||[]).map(x=>x[0])); const cnt=new Map();
    mine.forEach(m=>(OUT[m]||[]).forEach(([g,r])=>{ if(g!==e.id&&MEMB_W[r]&&E[g]&&E[g].ty==='group'&&!explicit.has(g)) cnt.set(g,(cnt.get(g)||0)+1); }));
    [...cnt.entries()].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([g,n])=>out.push([E[g], [`أعضاء مشتركون: ${n}`]]));
  }
  return out;
}
const relGrid = list => `<ul class="relgrid">${list.map(([x,why])=>`<li><a href="${href(x.id)}"${x.nen&&NEN_COLOR[x.nen]?` style="--c:${NEN_COLOR[x.nen]}"`:''}><b>${esc(title(x))}</b>${nameAr(x)?`<span class="en" dir="ltr">${esc(x.id)}</span>`:''}${why.map(w=>`<small>${esc(w)}</small>`).join('')}</a></li>`).join('')}</ul>`;

function entity(id){
  if(E[id]&&E[id].ty==='arc'&&C.arcs&&C.arcs[id]){ location.replace('#/arc/'+enc(id)); return; }
  const e = E[id];
  if(!e){ setTitle('السجل غير موجود'); const h = searchHits(id,1)[0]; return page(`<div class="failbox"><h2>السجل غير موجود</h2><p>لا يوجد سجل بهذا الاسم${h?`. هل تقصد <a href="${href(h.id)}">${esc(title(h))}</a>؟`:'.'}</p><div class="failact"><a class="btn primary" href="#/search/${enc(id)}">بحث عن «${esc(id)}»</a><a class="btn" href="#/">الصفحة الرئيسية</a></div></div>`); }
  if(e.ty==='chapter'||e.ty==='episode'||e.ty==='volume') return mediaEntity(e);
  setTitle(title(e));
  const keys = Object.keys(e.f).filter(k=>!['relatives','name'].includes(k)); const ord = k=>{const i=FIELD_ORDER.indexOf(k);return i<0?999:i};
  keys.sort((a,b)=>ord(a)-ord(b));
  const rows = keys.map(k=>`<tr><th>${esc(FIELD_AR[k]||k)}</th><td>${renderFieldValue(k,e.f[k],e)}</td></tr>`).join('');
  const out = (OUT[id]||[]), inc = (INC[id]||[]);
  const kin = out.filter(([,r])=>r.startsWith('relative')).concat(inc.filter(([,r])=>r.startsWith('relative')).map(([a,r])=>[a,r+'~']));
  const kinMap = new Map();
  kin.forEach(([t,r])=>{ if(!kinMap.has(t)) kinMap.set(t, r.replace(/~$/,'')); });
  const kinRows = [...kinMap.entries()].filter(([t])=>E[t]).map(([t,r])=>{ const raw = (r.split(':')[1]||''), l = raw.toLowerCase().replace(/["“”]/g,'').replace(/\s*\(.*$/,''); const lab = KIN_AR[l] || l.split('/').map(x=>KIN_AR[x.trim()]).find(Boolean) || esc(raw.replace(/["“”]/g,'')||'قريب'); return `<tr><th>${lab}</th><td>${link(t)}</td></tr>`; }).join('');
  const groupBy = (arr, filt)=>{ const m={}; arr.filter(([,r])=>filt(r)).forEach(([t,r])=>{ if(E[t]) (m[r]=m[r]||[]).push(t); }); return m; };
  const outG = groupBy(out, r=>!r.startsWith('relative')&&!['prev','next'].includes(r));
  const incG = groupBy(inc, r=>!r.startsWith('relative')&&!['prev','next'].includes(r));
  const section = (obj, dict) => Object.entries(obj).map(([r,ids])=>`<h3>${esc(dict[r]||r)} <small class="cnt">${ids.length}</small></h3>${chips(ids.sort((a,b)=>importance(E[b])-importance(E[a])),14)}`).join('');
  const relTotal = Object.values(outG).concat(Object.values(incG)).reduce((n,l)=>n+l.length,0);
  const wikiGal = e.u + '/Image_Gallery';
  const ar = e.ar, isChar = e.ty==='character';
  const hasGraph = out.length+inc.length>0;

  const arcsChips = (e.arcs&&e.arcs.length)?`<div class="metarow"><span class="muted">الأركات</span>${e.arcs.slice().sort((a,b)=>ARC_ORDER.indexOf(a)-ARC_ORDER.indexOf(b)).map(a=>`<a class="chip" href="#/arc/${enc(a)}">${esc(C.arcs[a].ar)}</a>`).join('')}</div>`:'';
  const arcOne = e.arc?`<div class="metarow"><span class="muted">الأرك</span><a class="chip" href="#/arc/${enc(e.arc)}">${esc(C.arcs[e.arc]?.ar||e.arc)}</a></div>`:'';
  const summary = (ar?`<div class="box read${ar.auto?' auto':''}"><p style="white-space:pre-line">${esc(ar.t)}</p>${ar.auto?`<span class="muted" style="font-size:12px">ملخّص مبنيّ على ملخّصات الفصول المكتوبة وبيانات الويكي المنظَّمة.</span>`:''}</div>`:(e.as?`<div class="box read auto"><p>${esc(e.as)}</p><span class="muted" style="font-size:12px">ملخّص منظَّم مُولَّد آلياً من بيانات صفحة الويكي (حقائق فقط)، وليس نصاً سردياً مكتوباً.</span></div>`:'<div class="note">لا يوجد ملخص عربي لهذا السجل بعد؛ البيانات المنظمة أدناه مستخرجة من الويكي وللتفاصيل السردية الكاملة راجع الصفحة الأصلية.</div>')) + arcsChips + arcOne;

  const relHtml = (hasGraph?`<p class="rel-act"><a class="chip" href="#/graph/${enc(id)}">${ic('i-graph')} عرض شبكة علاقات ${esc(title(e))}</a></p>`:'') + section(outG,REL_AR) + section(incG,REL_INV_AR);
  const related = relatedOf(e);
  const archBody = `${e.h&&e.h.length?`<h3>أقسام الصفحة الأصلية</h3>${plainChips(e.h,14)}`:''}${e.c.length?`<h3>التصنيفات في الويكي</h3>${plainChips(e.c.map(catAr),14)}`:''}<p class="srcline"><a href="${esc(e.u)}" target="_blank" rel="noopener">صفحة الويكي الأصلية ↗</a>${e.ni?` · <a href="${esc(wikiGal)}" target="_blank" rel="noopener">معرض الصور (${e.ni}) ↗</a>`:''}</p>`;

  const S = {
    summary: {id:'summary',label:'الملخص',html:summary},
    nen: isChar?{id:'nen',label:'ملف النن',html:'<div id="nenprof" class="nenslot"><i class="sk sk-box"></i></div>'}:null,
    data: rows?{id:'data',label:'بيانات السجل',n:keys.length,html:`<table class="kv">${rows}</table>`}:null,
    kin: kinRows?{id:'kin',label:'الأقارب',n:kinMap.size,html:`<table class="kv">${kinRows}</table>`}:null,
    rel: relTotal?{id:'rel',label:'العلاقات',n:relTotal,html:relHtml}:null,
    related: related.length?{id:'related',label:isChar?'شخصيات ذات صلة':'منظمات ذات صلة',n:related.length,html:`<p class="muted relnote">${isChar?'اقتراحات مبنية على منظمات وأركات ونوع نن مشترك، وليست علاقات منصوصاً عليها.':'منظمات يشترك معها هذا الكيان في أعضاء.'}</p>`+relGrid(related)}:null
  };
  const order = isChar ? ['summary','nen','data','kin','rel','related'] : e.ty==='group'||e.ty==='location' ? ['summary','rel','data','related'] : ['summary','data','rel','related'];
  const secs = order.map(k=>S[k]).filter(Boolean);
  const toc = secs.concat([{id:'archive',label:'تفاصيل الأرشفة'}]);
  const aside = `<aside>${withStamp(imgBox(e, wikiGal), e)}<div class="tags" style="margin-top:12px"><span class="tag">${esc(TYPE_AR[e.ty]||'صفحة')}</span>${nenTag(e)}${isChar?statusTag(e):''}</div></aside>`;
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › ${TYPE_ROUTE[e.ty]?`<a href="#/${TYPE_ROUTE[e.ty]}">${TYPE_AR[e.ty]}</a>`:esc(TYPE_AR[e.ty]||'صفحة')} › ${esc(title(e))}</div>
  <div class="entity">${aside}
    <div class="emain">
      <header class="ehead"><h1>${esc(title(e))}</h1>${ar?`<p class="kicker">${esc(ar.r)} <span class="muted" dir="ltr">· ${esc(e.id)}</span></p>`:`<p class="muted" dir="ltr">${esc(e.id)}</p>`}</header>
      ${tocHtml(toc)}
      ${secs.map(s=>esec(s.id,s.label,s.html,s.n)).join('')}
      <details class="esec arch" id="archive"><summary><span>تفاصيل الأرشفة</span><small>أقسام الصفحة الأصلية والتصنيفات والمصدر</small></summary><div class="archbody">${archBody}</div></details>
      <p class="muted srcfoot">المصدر: <a href="${esc(e.u)}" target="_blank" rel="noopener">Hunterpedia — ${esc(e.id)}</a> (CC BY-SA)</p>
    </div>
  </div>`);
  spyToc();
  if(isChar && window.HXH_NENPROF){
    const y0 = window.scrollY;
    window.HXH_NENPROF(e).then(h=>{ const n=document.getElementById('nenprof'); if(!n||!n.isConnected||$app.querySelector('h1')?.textContent!==title(e)) return;
      if(!h){ const sec=document.getElementById('nen'); if(sec) sec.remove(); document.querySelectorAll('.tocbar a[data-s=nen]').forEach(a=>a.parentNode.remove()); spyToc(); return; }
      n.className=''; n.innerHTML = h.replace(/^\s*<h2>[^<]*<\/h2>/,'');
      if(parseHash().q.s && Math.abs(window.scrollY-y0)<4) jumpAnchor(); }).catch(()=>{ const sec=document.getElementById('nen'); if(sec) sec.remove(); document.querySelectorAll('.tocbar a[data-s=nen]').forEach(a=>a.parentNode.remove()); });
  }
}


/* ---------- الفصول والحلقات والمجلدات: عنوان عربي، تنقل، شخصيات ---------- */
const TTL_RE = /^([^:：\n]{2,50}):\s+([\s\S]*)$/;
function chapParts(e){
  const t = (e.ar&&e.ar.t)||''; const m = e.ty==='chapter' && t.match(TTL_RE);
  return m && hasAr(m[1]) ? {ttl:m[1].trim(), body:m[2].trim()} : {ttl:'', body:t};
}
const arTitleOf = e => chapParts(e).ttl;
const origTitle = e => (e.ty==='chapter'?e.f.name?.t:e.ty==='episode'?e.f['episode title']?.t:e.f['volume title']?.t)||'';
function epBlocks(e){
  const intro=[], blocks=[];
  ((e.ar&&e.ar.t)||'').split('\n').forEach(l=>{ const m=l.match(/^ف(\d+):\s*(.*)$/); if(m) blocks.push({n:+m[1],t:m[2]}); else if(!blocks.length) intro.push(l); else blocks[blocks.length-1].t+=' '+l; });
  blocks.forEach(b=>{ const m=b.t.match(/^([^:：]{2,40}):\s+([\s\S]*)$/); if(m&&hasAr(m[1])){ b.ttl=m[1]; b.t=m[2]; } });
  return {intro:intro.join(' ').trim(), blocks};
}
/* استخراج الشخصيات: الظهور الأول من حقول السجل + أسماء وردت في الملخص العربي */
let NAMEKEY=null, DEBUT=null;
const NOT_NAMES = new Set('دون ليست بين اول رجل جندي ملك ملكه مقدم مدير مديره لاعب نادل خادم مذيعه اصحاب بديل حبيبه راقصه وكيل موظفه هاكر مستخدم مترجما مطهره كبيره امير مرشد ماما كيس شيخ صايد رابيد لايت ستيك سوب سبوت بات'.split(' '));
const words = s => norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function nameIndex(){
  if(NAMEKEY) return NAMEKEY; NAMEKEY={}; DEBUT={}; const first={};
  for(const c of Object.values(E)){ if(c.ty!=='character') continue;
    ['manga debut','anime debut'].forEach(k=>((c.f[k]||{}).l||[]).forEach(t=>{ if(E[t]) (DEBUT[t]=DEBUT[t]||[]).push(c.id); }));
    if(!c.ar) continue; const w=words(c.ar.n)[0]; if(w) (first[w]=first[w]||[]).push(c.id); }
  for(const [k,v] of Object.entries(first)) if(k.length>=3 && v.length===1 && !/^ال/.test(k) && !NOT_NAMES.has(k)) NAMEKEY[k]=v[0];
  return NAMEKEY;
}
function charactersIn(e){
  const K = nameIndex(), found = new Map(), debut = new Set();
  const addDebut = id => (DEBUT[id]||[]).forEach(c=>{ debut.add(c); if(!found.has(c)) found.set(c,0); });
  addDebut(e.id); if(e.ty==='episode') (e.adapted||[]).forEach(n=>addDebut('Chapter '+n));
  words((e.ar&&e.ar.t)||'').forEach(t=>{ const c = [t].concat(t.length>3&&/^[وبلفك]/.test(t)?[t.slice(1)]:[]).map(x=>K[x]).find(Boolean); if(c) found.set(c,(found.get(c)||0)+1); });
  if(e.ty==='episode'&&EPW&&EPW[e.number]) Object.entries(EPW[e.number]).forEach(([id,n])=>{ if(n>=2&&E[id]) found.set(id,(found.get(id)||0)+n); });   // ربط الشخصية مرتين فأكثر في ملخص الحلقة بالويكي = ظهور فعلي غالباً (مرة واحدة غالباً ذكر عابر)
  if(e.ty==='episode'&&EPO&&EPO[e.number]) Object.entries(EPO[e.number]).forEach(([id,v])=>{ if(v==='no'){ found.delete(id); debut.delete(id); } else if(v==='yes'&&E[id]&&!found.has(id)) found.set(id,1); });   // حكم الفريق بالمشاهدة: «لا» تُحذف، «نعم» تُثبَّت
  const ids = [...found.keys()].sort((a,b)=>(found.get(b)-found.get(a))||importance(E[b])-importance(E[a]));
  return {ids, debut:[...debut].sort((a,b)=>importance(E[b])-importance(E[a]))};
}
function chnav(e, where){
  const {prev,next} = seqNb(e), kind = e.ty==='chapter'?'الفصل':e.ty==='episode'?'الحلقة':'المجلد', plural = e.ty==='chapter'?'الفصول':e.ty==='episode'?'الحلقات':'المجلدات';
  const sub = x => x ? trSeg(origTitle(x))||origTitle(x) : '';
  const side = (x,dir) => x ? `<a class="chn ${dir} hasth" href="${href(x.id)}" rel="${dir}">${thumb(x,'chth'+(x.ty==='episode'?' ep':''))}<span class="chtx"><span class="chd">${dir==='prev'?'→ السابق':'التالي ←'}</span><b>${kind} ${x.number}</b><small dir="auto">${esc(sub(x))}</small></span></a>` : `<span class="chn off ${dir}"><span class="chd">${dir==='prev'?'→ السابق':'التالي ←'}</span><b>—</b><small>${dir==='prev'?'هذا أول '+kind:'هذا آخر '+kind}</small></span>`;
  const tab = e.ty==='chapter'?'chapters':e.ty==='episode'?'episode':'volume';
  const idx = buildHash('#/media/'+tab, e.arc&&e.ty!=='volume'?{arc:e.arc}:{});
  return `<nav class="chnav" aria-label="التنقل بين ${plural} (${where})">${side(prev,'prev')}<a class="chn idx" href="${idx}">${ic('i-media')}<span>فهرس ${plural}</span></a>${side(next,'next')}</nav>`;
}
function mediaEntity(e){
  const isCh=e.ty==='chapter', isEp=e.ty==='episode', isVol=e.ty==='volume', ar=e.ar||{t:''};
  const kind = isCh?'الفصل':isEp?'الحلقة':'المجلد';
  const parts = isCh?chapParts(e):{ttl:'',body:ar.t};
  const orig = origTitle(e), otr0 = orig?trSeg(orig):'', otr = otr0&&otr0!==orig?otr0:'';
  const topTtl = otr||parts.ttl;
  const h1 = e.number!=null ? `<span class="num">${kind} ${e.number}</span>${topTtl?` <span class="ttl">${esc(topTtl)}</span>`:''}` : esc(title(e));
  setTitle(`${e.number!=null?kind+' '+e.number:title(e)}${topTtl?' · '+topTtl:orig?' · '+orig:''}`);
  let read='';
  if(isEp){ const b = epBlocks(e);
    read = `${b.intro?`<p class="eintro">${esc(b.intro)}</p>`:''}${b.blocks.map(x=>`<section class="sumblock"><h3><a href="${href('Chapter '+x.n)}">الفصل ${x.n}</a>${x.ttl?` <span class="ttl">${esc(x.ttl)}</span>`:''}</h3><p>${esc(x.t)}</p></section>`).join('')}`;
  }else read = parts.body ? `<p>${otr&&parts.ttl?`<strong>${esc(parts.ttl)}:</strong> `:''}${esc(parts.body)}</p>` : '';
  const metaPills = [];
  if(e.arc) metaPills.push(`<a class="chip" href="#/arc/${enc(e.arc)}">${esc(C.arcs[e.arc]?.ar||e.arc)}</a>`);
  if(isCh && e.volume!=null && E['Volume '+e.volume]) metaPills.push(`<a class="chip" href="${href('Volume '+e.volume)}">المجلد ${e.volume}</a>`);
  if(isCh) (ADAPTED_BY[e.id]||[]).forEach(i=>metaPills.push(`<a class="chip" href="${href(i)}">حلقة ${E[i].number} (2011)</a>`));
  if(isEp) (e.adapted||[]).forEach(n=>{ if(E['Chapter '+n]) metaPills.push(`<a class="chip" href="${href('Chapter '+n)}">الفصل ${n}</a>`); });
  let body = '';
  if(isVol){
    const chs = SEQ.chapter.filter(c=>c.volume===e.number);
    body = `<div class="box read"><p>${esc(ar.t)}</p></div>${chs.length?`<h2 id="vchs">فصول هذا المجلد <small class="cnt">${chs.length}</small></h2><ul class="vgrid">${chs.map(c=>`<li><a href="${href(c.id)}"><b>${c.number}</b><span dir="auto">${esc(trSeg(origTitle(c))||arTitleOf(c)||origTitle(c))}</span></a></li>`).join('')}</ul>`:''}`;
  }else{
    const ch = charactersIn(e);
    body = `<div class="box read chap-read${ar.auto?' auto':''}">${read}${ar.auto?`<span class="muted" style="font-size:12px;display:block;margin-top:8px">ملخّص مبنيّ على ملخّصات الفصول المكتوبة وبيانات الويكي المنظَّمة.</span>`:''}</div>
    ${ch.ids.length?`<section class="chars" aria-labelledby="chars-t"><h2 id="chars-t"><span>الشخصيات في ${isCh?'هذا الفصل':'هذه الحلقة'}</span><small class="cnt">${ch.ids.length}</small></h2>${ch.debut.length?`<p class="muted relnote">ظهرت لأول مرة هنا: ${ch.debut.slice(0,8).map(i=>link(i)).join('، ')}${ch.debut.length>8?` و${ch.debut.length-8} آخرين`:''}.</p>`:''}${chips(ch.ids,14)}<p class="muted relnote">القائمة مستخرجة من الملخص العربي وحقول الظهور الأول${e.ty==='episode'&&EPW?' ومن الشخصيات المرتبطة في ملخص الحلقة بالويكي':''}، فقد لا تشمل كل من ورد ذكره.</p></section>`:''}`;
  }
  const L = HXH_IMAGES && e.im && e.im.length;
  const wikiGal = e.u + '/Image_Gallery';
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/media/${isCh?'chapters':isEp?'episode':'volume'}">${isCh?'الفصول':isEp?'حلقات 2011':'المجلدات'}</a> › ${esc(e.number!=null?kind+' '+e.number:title(e))}</div>
  <div class="entity media${L?'':' solo'}">${L?`<aside>${imgBox(e, wikiGal)}</aside>`:''}
  <div class="emain">
    <header class="ehead"><p class="kicker">${esc(ar.r||TYPE_AR[e.ty])}</p><h1 class="chh1">${h1}</h1>${orig?`<p class="orig" dir="ltr">${esc(orig)}</p>`:''}</header>
    ${chnav(e,'أعلى الصفحة')}
    ${metaPills.length?`<div class="metarow">${metaPills.join('')}</div>`:''}
    ${body}
    ${chnav(e,'أسفل الصفحة')}
    <p class="muted keyhint" aria-hidden="true">تنقّل بين ${isCh?'الفصول':isEp?'الحلقات':'المجلدات'} بسهمي لوحة المفاتيح <kbd>→</kbd> السابق و<kbd>←</kbd> التالي.</p>
    <details class="esec arch" id="archive"><summary><span>تفاصيل الأرشفة</span><small>التصنيفات والمصدر</small></summary><div class="archbody">${e.c.length?`<h3>التصنيفات في الويكي</h3>${plainChips(e.c.map(catAr),14)}`:''}<p class="srcline"><a href="${esc(e.u)}" target="_blank" rel="noopener">صفحة الويكي الأصلية ↗</a>${e.ni?` · <a href="${esc(wikiGal)}" target="_blank" rel="noopener">معرض الصور (${e.ni}) ↗</a>`:''}</p></div></details>
    <p class="muted srcfoot">المصدر: <a href="${esc(e.u)}" target="_blank" rel="noopener">Hunterpedia — ${esc(e.id)}</a> (CC BY-SA)</p>
  </div></div>`);
  CHAPNAV = seqNb(e);
}

function withStamp(h, e){
  if(e.ty!=='character') return h; const s=(e.st||'').toLowerCase();
  const st = s.startsWith('deceased')||e.c.includes('Deceased characters') ? ['dead','متوفّى'] : s.startsWith('alive') ? ['alive','حيّ'] : null;
  return st ? h.replace(/^(<div class="imgslot[^>]*>)/, `$1<span class="stamp ${st[0]}">${st[1]}</span>`) : h;
}
/* ---------- entity image box (local copy when downloaded, otherwise wiki CDN link) ---------- */
function imgBox(e, wikiGal){
  const L = HXH_IMAGES ? (e.im||[]) : [];
  const links = `<p><a href="${esc(e.u)}" target="_blank" rel="noopener">صفحة الويكي الأصلية ↗</a></p>${e.ni?`<p><a href="${esc(wikiGal)}" target="_blank" rel="noopener">معرض الصور (${e.ni}) ↗</a></p>`:''}`;
  if(!L.length) return `<div class="imgslot">${avatarPh(e)}<p>${HXH_IMAGES?'لا صورة مرتبطة بهذا السجل':'عرض الصور معطّل'}</p>${links}</div>`;
  const tabs = L.length>1 ? `<div class="imgtabs" role="tablist">${L.map((i,k)=>`<button type="button" role="tab" class="${k===0?'on':''}" data-k="${k}">${esc(LABEL_AR[i.l]||i.l||('صورة '+(k+1)))}</button>`).join('')}</div>` : '';
  const first = L.find(i=>i.l==='2011') || L[0], k0 = L.indexOf(first);
  setTimeout(()=>{
    const box=document.querySelector('.imgslot.live'); if(!box) return;
    const show=k=>{ const i=L[k]; const im=box.querySelector('img'); box.classList.remove('failed'); im.dataset.r=''; im.src=imgThumb(i); if(im.src.indexOf(IMG_BASE)!==0) im.dataset.r=remoteThumb(i); im.alt=e.id;
      box.querySelector('.full').href=imgFull(i); box.querySelector('.fp').href=imgFilePage(i);
      box.querySelectorAll('.imgtabs button').forEach((b,j)=>b.classList.toggle('on',j===k)); };
    box.querySelectorAll('.imgtabs button').forEach(b=>b.addEventListener('click',()=>show(+b.dataset.k)));
    box.querySelector('img').addEventListener('error',ev=>{ const im=ev.target; if(im.dataset.r && im.src!==im.dataset.r){ const r=im.dataset.r; im.dataset.r=''; im.src=r; return; } box.classList.add('failed'); });
    show(k0);
  },0);
  return `<div class="imgslot live">${tabs}<div class="pic"><img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><div class="fail">${avatarPh(e)}<p>تعذّر تحميل الصورة من الويكي</p></div></div>
    <p class="cap">© يوشيهيرو توغاشي / شويشا — الصورة من Hunterpedia </p>
    <p><a class="full" target="_blank" rel="noopener" href="#">فتح الصورة الأصلية ↗</a> · <a class="fp" target="_blank" rel="noopener" href="#">صفحة الملف ↗</a></p>${links}</div>`;
}

/* ---------- Nen ---------- */
function nenView(){
  setTitle('نظام النن');
  const chars = Object.values(E).filter(e=>e.ty==='character');
  const by = {}; chars.forEach(e=>{ const k=e.nen||'—'; (by[k]=by[k]||[]).push(e); });
  const types = Object.keys(C.nen_types);
  page(`<div class="crumbs">نظام النن</div><h1>نظام النن</h1>
  <p class="lead">النن هو التحكم بالطاقة الحيوية (الأورا). كل مستخدم له نوع طبيعي يؤثر في قدرته الفريدة، وتُبنى القوة على قواعد ثابتة ومشروطة، وهذا ما يجعل المعارك في القصة معارك تخطيط ومعرفة قبل أن تكون معارك قوة.</p>
  <p><a class="chip" href="#/nen-guide">موسوعة النن الكاملة (53 مدخلاً)</a> <a class="chip" href="#/nen-type">صفحات الأنواع الستة</a> <a class="chip" href="#/vows">الشروط والقيود والأثمان</a> <a class="chip" href="#/abilities">كتالوج القدرات</a> <a class="chip" href="#/stats">إحصاءات الأنواع</a></p>
  <h2>الأنواع الستة</h2>
  <div class="two"><div><div class="hexhero" id="hexhost"></div><p class="note">نسب الإتقان: نوعك الأصلي 100%، والمجاوران له على الدائرة 80%، والبعيدان بخطوة 60%، والمقابل 40% (التعزيز يقابل التحكّم، والتحويل يقابل التخصّص، والإطلاق يقابل التجسيد). التخصّص استثناء: لا يُتعلَّم جزئياً فلا تنطبق عليه النسبة.</p></div>
  <div class="nencards">${types.map(k=>{const t=C.nen_types[k];return `<div class="card" style="--c:${t.color}"><b>${t.ar} <span class="muted" dir="ltr">${k}</span></b><span class="muted">${esc(t.jp)}</span><p>${esc(t.desc)}</p><span class="tag">اختبار الماء: ${esc(t.water)}</span><span class="muted">${(by[k]||[]).length} شخصية موثقة</span></div>`}).join('')}</div></div>
  <h2>المبادئ الأربعة</h2><div class="grid wide">${C.nen_basics.map(([en,ar,d])=>`<div class="card"><b>${esc(ar)} <span class="muted" dir="ltr">${esc(en)}</span></b><span>${esc(d)}</span></div>`).join('')}</div>
  <h2>التقنيات المتقدمة</h2><div class="grid wide">${C.nen_applied.map(([en,ar,d])=>`<div class="card"><b>${esc(ar)} <span class="muted" dir="ltr">${esc(en)}</span></b><span>${esc(d)}</span></div>`).join('')}</div>
  <h2>قواعد أساسية</h2><ul class="clean">${C.nen_rules.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
  <h2>المستخدمون حسب النوع</h2>
  ${types.concat(['Unknown','None']).filter(k=>(by[k]||[]).length).map(k=>`<h3 class="nen-h" style="--c:${NEN_COLOR[k]||'var(--muted)'}"><i></i>${NEN_AR[k]||k} (${(by[k]||[]).length})</h3>${chips((by[k]||[]).sort((a,b)=>importance(b)-importance(a)).map(e=>e.id),50)}`).join('')}
  <div class="note">أنواع النن مأخوذة من تصنيفات الويكي؛ بعض الشخصيات يُنسب نوعها خارج المانغا الرسمية أو يبقى غير معروف.</div>`);
  if(window.HXH_UI) window.HXH_UI.hexHero(document.getElementById('hexhost'),{base:'Enhancement',auto:true});
}

/* ---------- world ---------- */
function worldView(){
  setTitle('العالم والمؤسسات');
  const groups = Object.values(E).filter(e=>e.ty==='group'&&e.ar).sort((a,b)=>importance(b)-importance(a));
  page(`<div class="crumbs">العالم</div><h1>العالم والمؤسسات</h1>
  <div class="grid wide">${C.world.map(w=>`<div class="card"><b>${esc(w.ar)} <span class="muted" dir="ltr">${esc(w.en)}</span></b><span>${esc(w.text)}</span>${E[w.wiki]?`<a href="${href(w.wiki)}">السجل المفصّل ←</a>`:''}</div>`).join('')}</div>
  <h2>أبرز المنظمات</h2><div class="grid wide">${groups.map(g=>`<a class="card" href="${href(g.id)}"><b>${esc(g.ar.n)} <span class="muted" dir="ltr">${esc(g.id)}</span></b><span>${esc(g.ar.t)}</span></a>`).join('')}</div>
  <p><a class="chip" href="#/groups">كل المنظمات (${count('group')})</a></p>`);
}

/* ---------- media ---------- */
function mediaView(tab){
  tab = tab||'chapters'; let legacyArc = '';
  if(tab.startsWith('arc:')){ legacyArc = tab.slice(4); tab='chapters'; }
  if(!['chapters','episode','volume'].includes(tab)) tab='chapters';
  const base = '#/media/'+tab;
  if(legacyArc && ARC_ORDER.includes(legacyArc)) { try{ history.replaceState(history.state,'',buildHash(base,{arc:legacyArc})); }catch(_){} }
  const tabs=[['chapters','الفصول'],['episode','حلقات 2011'],['volume','المجلدات']];
  const typ = tab==='chapters'?'chapter':tab;
  const hasArc = typ!=='volume';
  const DEF = {arc:'',q:'',sort:'n',dir:'asc'};
  const readState = q => { const s=Object.assign({},DEF); const a=q.arc||legacyArc; if(hasArc&&ARC_ORDER.includes(a)) s.arc=a; s.q=(q.q||'').slice(0,80);
    if(['n','t','arc','vol'].includes(q.sort)) s.sort=q.sort; if(q.dir==='desc') s.dir='desc'; return s; };
  const st = readState(parseHash().q);
  const toQuery = () => { const o={}; for(const k of Object.keys(DEF)) if(st[k]!==DEF[k]) o[k]=st[k]; return o; };
  const src = Object.values(E).filter(e=>e.ty===typ);
  const rows0 = src.slice().sort((a,b)=>(a.number??1e9)-(b.number??1e9)||a.id.localeCompare(b.id,undefined,{numeric:true}));
  const volCount = {}; if(typ==='volume') SEQ.chapter.forEach(c=>{ if(c.volume!=null) volCount[c.volume]=(volCount[c.volume]||0)+1; });
  const keyOf = new Map(rows0.map(e=>[e, norm(e.id+' '+(e.f.name?.t||'')+' '+(e.f['episode title']?.t||'')+' '+(e.f['volume title']?.t||'')+' '+(typ==='chapter'?arTitleOf(e):''))]));
  const cols = typ==='chapter' ? [['n','#'],['t','العنوان'],['arc','الأرك'],['vol','المجلد']] : typ==='volume' ? [['n','المجلد'],['t','العنوان'],['vol','عدد الفصول']] : [['n','#'],['t','العنوان'],['arc','الأرك'],['ad','الفصول المقتبسة']];
  setTitle(tabs.find(t=>t[0]===tab)[1]);
  const th = ([k,l]) => ['n','t','arc','vol'].includes(k) ? `<th scope="col" data-k="${k}" class="c-${k}"><button type="button" class="thb" data-sort="${k}">${l}<span class="ar" aria-hidden="true"></span></button></th>` : `<th scope="col" class="c-${k} hide-s">${l}</th>`;
  page(`<div class="mediaview"><div class="crumbs"><a href="#/">الرئيسية</a> › الفصول والحلقات</div><h1>الفصول والحلقات والمجلدات</h1>
  <p class="muted"><a class="chip" href="#/watch">مشاهدة حلقات الأنمي</a> <a class="chip" href="#/read/1">قراءة الفصول</a></p>
  <div class="filters lv-bar" role="search">
  <div class="lv-tabs" role="group" aria-label="نوع المادة">${tabs.map(([k,l])=>`<a class="chip ${k===tab?'on':''}" href="#/media/${k}"${k===tab?' aria-current="page"':''}>${l}</a>`).join('')}</div>
  ${hasArc?`<select id="arcsel" aria-label="الأرك"><option value="">كل الأركات</option>${ARC_ORDER.map(a=>`<option value="${a}"${a===st.arc?' selected':''}>${esc(C.arcs[a].ar)}</option>`).join('')}</select>`:''}
  <input id="mq" type="search" placeholder="فلترة بالعنوان أو الرقم…" aria-label="فلترة بالعنوان أو الرقم" value="${esc(st.q)}" autocomplete="off">
  <button type="button" class="chip clr" id="mclr" hidden>مسح الفلاتر</button></div>
  <p class="muted lv-count" id="mc" role="status" aria-live="polite"></p>
  <div class="scroller mtbl"><table class="datatable"><caption class="sr">${tabs.find(t=>t[0]===tab)[1]}: انقر عنوان العمود للفرز</caption><thead><tr>${cols.map(th).join('')}</tr></thead><tbody id="mb"></tbody></table></div></div>`);
  const root=$app.querySelector('.mediaview'), $=id=>document.getElementById(id);
  const arcsel=$('arcsel'), mq=$('mq');
  const cmp = {
    n:(a,b)=>(a.number??1e9)-(b.number??1e9)||a.id.localeCompare(b.id,undefined,{numeric:true}),
    t:(a,b)=>typ==='chapter' ? ((arTitleOf(a)||'~').localeCompare(arTitleOf(b)||'~','ar')||cmp.n(a,b)) : origTitle(a).localeCompare(origTitle(b),'en',{sensitivity:'base'}),
    arc:(a,b)=>(ARC_ORDER.indexOf(a.arc)<0?9:ARC_ORDER.indexOf(a.arc))-(ARC_ORDER.indexOf(b.arc)<0?9:ARC_ORDER.indexOf(b.arc))||cmp.n(a,b),
    vol:(a,b)=>typ==='volume' ? ((volCount[a.number]||0)-(volCount[b.number]||0)||cmp.n(a,b)) : ((a.volume??1e9)-(b.volume??1e9)||cmp.n(a,b))
  };
  function draw(){
    const q = norm(st.q);
    const rs = rows0.filter(e=>(!st.arc||e.arc===st.arc) && (!q || keyOf.get(e).includes(q)));
    rs.sort(cmp[st.sort]); if(st.dir==='desc') rs.reverse();
    const act = !!(st.arc||st.q); $('mclr').hidden = !act;
    $('mc').textContent = `${rs.length} سجل${act?` من أصل ${rows0.length}`:''}`;
    root.querySelectorAll('th[data-k]').forEach(t=>{ const on=t.dataset.k===st.sort; t.setAttribute('aria-sort', on?(st.dir==='desc'?'descending':'ascending'):'none'); t.querySelector('.ar').textContent = on?(st.dir==='desc'?' ↓':' ↑'):''; });
    $('mb').innerHTML = rs.map(e=>{
      const arc = e.arc?`<a href="#/arc/${enc(e.arc)}">${esc(C.arcs[e.arc]?.ar||e.arc)}</a>`:'';
      const dh = href(e.id);
      if(typ==='chapter'){ const o=e.f.name?.t||e.id, t=trSeg(o)!==o?trSeg(o):arTitleOf(e); return `<tr data-href="${dh}"><td class="c-n">${e.number??''}</td><td class="c-t"><div class="mt">${thumb(e,'mth')}<div class="mtx"><a href="${dh}" dir="auto">${esc(t||o)}</a>${t?`<span class="orig" dir="ltr">${esc(o)}</span>`:''}</div></div></td><td class="c-arc">${arc}</td><td class="c-vol hide-s">${e.volume??''}</td></tr>`; }
      if(typ==='volume') return `<tr data-href="${dh}"><td class="c-n"><a href="${dh}">${esc(e.id)}</a></td><td class="c-t"><div class="mt">${thumb(e,'mth')}<div class="mtx" dir="auto">${esc(trSeg(e.f['volume title']?.t||''))}${e.f['volume title']?.t&&trSeg(e.f['volume title'].t)!==e.f['volume title'].t?`<span class="orig" dir="ltr">${esc(e.f['volume title'].t)}</span>`:''}</div></div></td><td class="c-vol">${volCount[e.number]||''}</td></tr>`;
      const ad=(e.adapted||[]); return `<tr data-href="${dh}"><td class="c-n">${e.number??''}</td><td class="c-t"><div class="mt">${thumb(e,'mth ep')}<div class="mtx"><a href="${dh}" dir="auto">${esc(trSeg(e.f['episode title']?.t||'')||e.id)}</a>${e.f['episode title']?.t&&trSeg(e.f['episode title'].t)!==e.f['episode title'].t?`<span class="orig" dir="ltr">${esc(e.f['episode title'].t)}</span>`:''}</div></div></td><td class="c-arc">${arc}</td><td class="c-ad hide-s">${ad.length?(ad.length>1?ad[0]+'–'+ad[ad.length-1]:ad[0]):''}</td></tr>`;
    }).join('') || `<tr><td colspan="${cols.length}" class="empty-cell">لا سجلات تطابق الفلاتر. <button type="button" class="chip clr" data-clr>مسح الفلاتر</button></td></tr>`;
    setTitle(tabs.find(t=>t[0]===tab)[1]+(act?' (مرشَّحة)':''));
  }
  const commit = push => { draw(); setHash(base, toQuery(), push); };
  const syncCtl = () => { if(arcsel) arcsel.value=st.arc; mq.value=st.q; };
  let qT=0;
  mq.addEventListener('input',()=>{ clearTimeout(qT); qT=setTimeout(()=>{ st.q=mq.value.trim(); commit(false); },200); });
  if(arcsel) arcsel.addEventListener('change',()=>{ st.arc=arcsel.value; commit(true); });
  const clear = () => { st.arc=''; st.q=''; syncCtl(); commit(true); };
  $('mclr').addEventListener('click',clear);
  root.addEventListener('click',ev=>{
    if(ev.target.closest('[data-clr]')){ clear(); return; }
    const b=ev.target.closest('.thb'); if(!b) return; const k=b.dataset.sort;
    if(st.sort===k) st.dir = st.dir==='asc'?'desc':'asc'; else { st.sort=k; st.dir='asc'; }
    commit(true); const nb = root.querySelector(`.thb[data-sort="${k}"]`); if(nb) nb.focus({preventScroll:true});
  });
  LISTCTL = { base: base, root: root, fromHash(q){ Object.assign(st, readState(q)); syncCtl(); draw(); } };
  draw();
}

/* ---------- more ---------- */
function moreView(){
  setTitle('مواد أخرى');
  const sets=[['volume','المجلدات'],['page','مصطلحات وبطاقات وأحداث داخل القصة']];
  page(`<div class="crumbs">المزيد</div><h1>مواد أخرى من القصة</h1>${sets.map(([t,l])=>{const xs=Object.values(E).filter(e=>e.ty===t).sort((a,b)=>importance(b)-importance(a)||a.id.localeCompare(b.id));return `<h2>${l} (${xs.length})</h2>${chips(xs.map(x=>x.id),120)}`}).join('')}
  <h2>أقسام التصفّح</h2><div class="chips"><a class="chip" href="#/items">الأغراض</a><a class="chip" href="#/fauna">الكائنات</a><a class="chip" href="#/cards">بطاقات جزيرة الطمع</a></div>`);
}

/* ---------- search ---------- */
function searchHits(q, n){
  const k = norm(q); if(!k) return [];
  const sc = [];
  for(const {e,k:key} of LIST){ const i = key.indexOf(k); if(i<0) continue; sc.push([i===0?0:(key.split(' ').some(w=>w.startsWith(k))?1:2), -importance(e), e]); }
  sc.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); return sc.slice(0,n).map(x=>x[2]);
}
function searchView(q){
  setTitle('نتائج: '+q);
  const hits = searchHits(q, 300); const by={};
  hits.forEach(e=>(by[e.ty]=by[e.ty]||[]).push(e));
  page(`<div class="crumbs">البحث</div><h1>نتائج: ${esc(q)}</h1><p class="muted">${hits.length} نتيجة</p>
  ${Object.entries(by).map(([t,xs])=>`<h2>${TYPE_AR[t]||t} (${xs.length})</h2><div class="grid">${xs.slice(0,48).map(card).join('')}</div>`).join('')||'<p>لا نتائج.</p>'}`);
}
/* ---------- graph ---------- */
const FAM = r => r.startsWith('relative');
const GT = new Set(['character','group','location','item','fauna']);
function neighbors(id){
  const res = new Map();
  (OUT[id]||[]).forEach(([t,r])=>{ if(['prev','next','in_arc','occupation','former_occupation'].includes(r)) return; if(E[t]&&GT.has(E[t].ty)) res.set(t, res.get(t)||r); });
  (INC[id]||[]).forEach(([t,r])=>{ if(['prev','next','in_arc','occupation','former_occupation'].includes(r)) return; if(E[t]&&GT.has(E[t].ty)) res.set(t, res.get(t)||r); });
  return res;
}
function graphView(id){
  id = id || 'Gon Freecss'; if(!E[id]) id='Gon Freecss';
  setTitle('شبكة العلاقات: '+title(E[id]));
  const quick = ['Gon Freecss','Killua Zoldyck','Kurapika','Chrollo Lucilfer','Meruem','Isaac Netero','Zoldyck Family','Phantom Troupe','Hunter Association','Zodiacs','Royal Guards','Kurta Clan'];
  page(`<div class="crumbs">شبكة العلاقات</div><h1>شبكة العلاقات</h1>
  <p class="muted">اختر شخصية أو منظمة. العقدة المركزية هي المحور، والخطوط: <b>قرابة</b> و<b>انتماء</b> و<b>روابط أخرى</b>. انقر عقدة لإعادة التمركز، وانقر مرتين لفتح صفحتها.</p>
  <div class="filters"><input id="gq" type="search" list="gl" placeholder="اسم شخصية أو منظمة…"><datalist id="gl">${Object.values(E).filter(e=>['character','group','location'].includes(e.ty)&&(OUT[e.id]||INC[e.id])).sort((a,b)=>importance(b)-importance(a)).slice(0,700).map(e=>`<option value="${esc(e.id)}">${esc(title(e))}</option>`).join('')}</datalist>
  <button class="chip" id="gb">اعرض</button> ${quick.filter(q=>E[q]).map(q=>`<a class="chip" href="#/graph/${enc(q)}">${esc(title(E[q]))}</a>`).join('')}</div>
  <div class="legend"><span>الصورة = صاحب العقدة · لون الإطار = نوع النن · المربع = منظمة أو مكان</span><span><i style="background:var(--con)"></i>قرابة</span><span><i style="background:var(--accent)"></i>انتماء</span><span><i style="background:var(--muted)"></i>أخرى</span></div>
  <div id="graphbox"><div class="gtip" id="gtip"></div><div class="gctl"><button class="tool" type="button" id="gzin" aria-label="تكبير">+</button><button class="tool" type="button" id="gzout" aria-label="تصغير">−</button><button class="tool" type="button" id="gzr" aria-label="إعادة الضبط">⟲</button></div></div><p class="muted" id="ginfo"></p>`);
  const go = ()=>{ const v=document.getElementById('gq').value.trim(); const hit = E[v]?v:(searchHits(v,1)[0]||{}).id; if(hit) location.hash='#/graph/'+enc(hit); };
  document.getElementById('gb').onclick=go; document.getElementById('gq').addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  drawGraph(id);
}
function drawGraph(center){
  const box = document.getElementById('graphbox'); const W = box.clientWidth||900, H = box.clientHeight||620;
  const tip = document.getElementById('gtip');
  const nb = neighbors(center); let ids = [...nb.keys()].sort((a,b)=>importance(E[b])-importance(E[a])).slice(0,64);
  const nodes = [center].concat(ids).map((i,k)=>({id:i,x:W/2+(k?Math.cos(k)*200:0),y:H/2+(k?Math.sin(k)*160:0),vx:0,vy:0,fx:k===0}));
  const set = new Set(nodes.map(n=>n.id)); const links=[]; const seen=new Set();
  for(const n of nodes){ for(const [t,r] of (OUT[n.id]||[])){ if(!set.has(t)||['prev','next','in_arc','occupation','former_occupation'].includes(r)) continue; const k=[n.id,t].sort().join('|')+(FAM(r)?'f':'o'); if(seen.has(k)) continue; seen.add(k); links.push({s:n.id,t,r}); } }
  const idx = Object.fromEntries(nodes.map((n,i)=>[n.id,n]));
  const col = r => FAM(r)?'var(--con)':(['member_of','former_member_of','category_member_of','has_member','led_by'].includes(r)?'var(--accent)':'var(--muted)');
  const NS='http://www.w3.org/2000/svg';
  box.querySelectorAll('svg').forEach(x=>x.remove());
  const svg=document.createElementNS(NS,'svg'); svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.setAttribute('role','img'); svg.setAttribute('aria-label','شبكة علاقات '+title(E[center])); box.insertBefore(svg, box.firstChild);
  let vb={x:0,y:0,w:W,h:H}; const setVB=()=>svg.setAttribute('viewBox',`${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`);
  const zoom=(f,cx,cy)=>{ const nw=Math.max(W/4,Math.min(W*1.6,vb.w*f)), k=nw/vb.w; const px=cx==null?vb.x+vb.w/2:cx, py=cy==null?vb.y+vb.h/2:cy; vb={x:px-(px-vb.x)*k,y:py-(py-vb.y)*k,w:nw,h:vb.h*k}; setVB(); };
  const toSvg=ev=>{ const r=svg.getBoundingClientRect(); return [vb.x+(ev.clientX-r.left)*vb.w/r.width, vb.y+(ev.clientY-r.top)*vb.h/r.height]; };
  svg.addEventListener('wheel',ev=>{ ev.preventDefault(); const [px,py]=toSvg(ev); zoom(ev.deltaY>0?1.12:.89,px,py); },{passive:false});
  let pan=null; svg.addEventListener('pointerdown',ev=>{ if(ev.target!==svg) return; pan={x:ev.clientX,y:ev.clientY,vx:vb.x,vy:vb.y}; svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove',ev=>{ if(!pan) return; const r=svg.getBoundingClientRect(); vb.x=pan.vx-(ev.clientX-pan.x)*vb.w/r.width; vb.y=pan.vy-(ev.clientY-pan.y)*vb.h/r.height; setVB(); });
  svg.addEventListener('pointerup',()=>{pan=null;});
  document.getElementById('gzin').onclick=()=>zoom(.8); document.getElementById('gzout').onclick=()=>zoom(1.25); document.getElementById('gzr').onclick=()=>{ vb={x:0,y:0,w:W,h:H}; setVB(); };
  const gl = document.createElementNS(NS,'g'); svg.appendChild(gl);
  const ls = links.map(l=>{const el=document.createElementNS(NS,'line'); el.setAttribute('class','glink'); el.setAttribute('stroke',col(l.r)); el.setAttribute('stroke-opacity','.75'); el.setAttribute('stroke-width',FAM(l.r)?2.4:1.6); gl.appendChild(el); return el;});
  const tcol = {character:'var(--muted)',group:'var(--accent)',location:'var(--card2)',item:'var(--line)'};
  const near = id => { const m=new Set([id]); links.forEach(l=>{ if(l.s===id) m.add(l.t); if(l.t===id) m.add(l.s); }); return m; };
  const ns = nodes.map((n,i)=>{ const e=E[n.id]; const g=document.createElementNS(NS,'g'); g.setAttribute('class','gnode'); g.setAttribute('tabindex','0'); g.setAttribute('role','link'); g.setAttribute('aria-label',title(e)); g.style.cursor='pointer';
    const fill=(e.nen&&NEN_COLOR[e.nen])||tcol[e.ty]||'var(--muted)'; g.style.color=fill;
    const rr=i===0?34:21, sq=e.ty==='group'||e.ty==='location'; let c;
    const inner=document.createElementNS(NS,'g'); inner.setAttribute('class','gi');
    const sz=rr*2, rx=sq?(e.ty==='group'?8:14):rr;
    c=document.createElementNS(NS,'rect'); c.setAttribute('x',-rr); c.setAttribute('y',-rr); c.setAttribute('width',sz); c.setAttribute('height',sz); c.setAttribute('rx',rx);
    c.setAttribute('fill',fill); c.setAttribute('stroke',fill); c.setAttribute('stroke-width',i===0?4:3);
    inner.appendChild(c);
    const im = HXH_IMAGES && pickImg(e);
    if(im){
      const cp=document.createElementNS(NS,'clipPath'); cp.setAttribute('id','gc'+i); const cr=document.createElementNS(NS,'rect'); cr.setAttribute('x',-rr+2); cr.setAttribute('y',-rr+2); cr.setAttribute('width',sz-4); cr.setAttribute('height',sz-4); cr.setAttribute('rx',Math.max(2,rx-2)); cp.appendChild(cr); inner.appendChild(cp);
      const pic=document.createElementNS(NS,'image'); pic.setAttribute('x',-rr+2); pic.setAttribute('y',-rr+2); pic.setAttribute('width',sz-4); pic.setAttribute('height',sz-4); pic.setAttribute('preserveAspectRatio','xMidYMin slice'); pic.setAttribute('clip-path',`url(#gc${i})`);
      const loc=imgThumb(im), rem=remoteThumb(im); let tried=false;
      pic.addEventListener('error',()=>{ if(!tried && loc!==rem){ tried=true; pic.setAttribute('href',rem); } else pic.remove(); });
      pic.setAttribute('href',loc); inner.appendChild(pic);
    } else {
      const ch=document.createElementNS(NS,'text'); ch.setAttribute('class','gl'); ch.setAttribute('text-anchor','middle'); ch.setAttribute('dy','.35em'); ch.style.fontSize=(i===0?22:14)+'px'; ch.textContent=[...(nameAr(e)||e.id).replace(/[^\p{L}\p{N}]/gu,'')][0]||'?'; inner.appendChild(ch);
    }
    const t=document.createElementNS(NS,'text'); t.textContent=title(e); t.setAttribute('y',rr+16); t.setAttribute('text-anchor','middle'); if(i===0) t.style.fontSize='15px';
    g.appendChild(inner); g.appendChild(t); svg.appendChild(g);
    const on=()=>{ const m=near(n.id); box.classList.add('dim'); ns.forEach((x,j)=>x.classList.toggle('hl',m.has(nodes[j].id))); links.forEach((l,j)=>ls[j].classList.toggle('hl',l.s===n.id||l.t===n.id));
      tip.innerHTML=`<b>${esc(title(e))}</b><br><span class="muted">${esc(TYPE_AR[e.ty]||'')}${e.nen?' · '+esc(NEN_AR[e.nen]||e.nen):''}${i?' — انقر لإعادة التمركز':''}</span>`; tip.classList.add('on'); };
    const off=()=>{ box.classList.remove('dim'); ns.forEach(x=>x.classList.remove('hl')); ls.forEach(x=>x.classList.remove('hl')); tip.classList.remove('on'); };
    g.addEventListener('pointerenter',on); g.addEventListener('pointerleave',off); g.addEventListener('focus',on); g.addEventListener('blur',off);
    let drag=false, moved=false;
    g.addEventListener('pointerdown',ev=>{drag=true;moved=false;g.setPointerCapture(ev.pointerId);n.fx=true;ev.stopPropagation();});
    g.addEventListener('pointermove',ev=>{ if(!drag) return; moved=true; const p=toSvg(ev); n.x=p[0]; n.y=p[1]; });
    g.addEventListener('pointerup',()=>{drag=false; if(i!==0) n.fx=false;});
    g.addEventListener('click',()=>{ if(!moved && i!==0) location.hash='#/graph/'+enc(n.id); });
    g.addEventListener('dblclick',()=>{ location.hash='#/e/'+enc(n.id); });
    g.addEventListener('keydown',ev=>{ if(ev.key==='Enter') location.hash=(i?'#/graph/':'#/e/')+enc(n.id); });
    return g; });
  document.getElementById('ginfo').textContent = `${nodes.length} عقدة · ${links.length} علاقة`+(nb.size>64?` (عُرض أبرز 64 من ${nb.size})`:'')+' · العجلة للتكبير، واسحب الخلفية للتحريك';
  let it=0;
  function tick(){
    const k=0.0025;
    for(let i=0;i<nodes.length;i++){ const a=nodes[i];
      for(let j=i+1;j<nodes.length;j++){ const b=nodes[j]; let dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy+0.01; const f=9000/d2; const d=Math.sqrt(d2); dx/=d;dy/=d; if(!a.fx){a.vx+=dx*f;a.vy+=dy*f;} if(!b.fx){b.vx-=dx*f;b.vy-=dy*f;} } }
    for(const l of links){ const a=idx[l.s],b=idx[l.t]; const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)+0.01; const f=(d-165)*0.02; const fx=dx/d*f,fy=dy/d*f; if(!a.fx){a.vx+=fx;a.vy+=fy;} if(!b.fx){b.vx-=fx;b.vy-=fy;} }
    for(const n of nodes){ if(n===nodes[0]){n.x=W/2;n.y=H/2;} if(!n.fx){ n.vx+=(W/2-n.x)*k; n.vy+=(H/2-n.y)*k; n.vx*=0.82; n.vy*=0.82; n.x=Math.max(30,Math.min(W-30,n.x+n.vx)); n.y=Math.max(30,Math.min(H-30,n.y+n.vy)); } }
    links.forEach((l,i)=>{ const a=idx[l.s],b=idx[l.t]; ls[i].setAttribute('x1',a.x);ls[i].setAttribute('y1',a.y);ls[i].setAttribute('x2',b.x);ls[i].setAttribute('y2',b.y); });
    ns.forEach((g,i)=>g.setAttribute('transform',`translate(${nodes[i].x},${nodes[i].y})`));
    if(++it<420 && document.body.contains(box)) requestAnimationFrame(tick);
  }
  tick();
}

window.HXH_CTX = { thumb, rail, mediaRail, railItems, trSeg, trQual, get TR(){return TR}, get E(){return E}, get C(){return C}, searchHits, TYPE_AR, NEN_AR, page, esc, enc, norm, href, title, chips, nenTag, importance, pickImg, imgThumb, remoteThumb, NEN_COLOR, ARC_ORDER,
  /* إضافات (لا حذف): روابط بمعاملات، إعلان، ترقيم، هيكل تحميل، أقسام قابلة للمشاركة */
  parseHash, buildHash, setHash, query:()=>parseHash().q, setTitle, toast, card, rowItem, renderPager, skeleton, failBox, esec, tocHtml, spyToc, plainChips, arTitleOf, charactersIn, relatedOf, ic, avatar, statusTag, SITE, epWiki:n=>(EPW&&EPW[n])||null, epVerdict:n=>(EPO&&EPO[n])||null };
boot();
})();
