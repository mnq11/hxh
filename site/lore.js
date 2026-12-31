/* Story-lore views: Nen encyclopedia, world dossiers, ability catalog, statistics, gallery.  Registered on window.EXTRA (see route() in app.js). */
(function(){
let LORE=null;
const X=()=>window.HXH_CTX;
const page=h=>X().page(h), esc=v=>X().esc(v), enc=v=>X().enc(v), norm=v=>X().norm(v), href=v=>X().href(v), title=e=>X().title(e), chips=(a,b)=>X().chips(a,b), nenTag=e=>X().nenTag(e), importance=e=>X().importance(e), pickImg=e=>X().pickImg(e), imgThumb=i=>X().imgThumb(i), remoteThumb=i=>X().remoteThumb(i);
const NEN_COLOR=new Proxy({}, {get:(_,k)=>X().NEN_COLOR[k]});
const E=new Proxy({}, {get:(_,k)=>X().E[k], has:(_,k)=>k in X().E, ownKeys:()=>Reflect.ownKeys(X().E), getOwnPropertyDescriptor:(_,k)=>Reflect.getOwnPropertyDescriptor(X().E,k)});
const C={get arcs(){return X().C.arcs}}; const ARC_ORDER_=()=>X().ARC_ORDER;

async function load(){ if(!LORE){ const r=await fetch('data/lore.json'); if(!r.ok) throw new Error('lore.json'); LORE=await r.json(); } return LORE; }
const TY_ORDER=['Enhancement','Transmutation','Emission','Conjuration','Manipulation','Specialization'];
const tAr=t=>(LORE.types_ar[t]||t);
const tagT=t=>`<span class="tag nen" style="background:${NEN_COLOR[t]||'var(--muted)'}">${esc(tAr(t))}</span>`;
function table(t){ if(!t) return ''; return `<div class="scroller tbl"><table class="datatable"><thead><tr>${t.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function bars(obj, labelFn, colorFn){
  const ents=Object.entries(obj).sort((a,b)=>b[1]-a[1]), mx=Math.max(...ents.map(e=>e[1]),1);
  return `<div class="bars">${ents.map(([k,v])=>`<div class="barrow"><span class="bl">${esc(labelFn?labelFn(k):k)}</span><span class="bt"><i style="width:${(v/mx*100).toFixed(1)}%;background:${colorFn?colorFn(k):'var(--gold)'}"></i></span><b>${v}</b></div>`).join('')}</div>`;
}

/* ---- Nen encyclopedia ---- */
async function nenGuide(id){
  await load(); const N=LORE.nen;
  document.title='موسوعة النن — مرجع هنتر × هنتر';
  const H0=X().parseHash(), base0=H0.path;
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/nen">نظام النن</a> › موسوعة النن</div>
  <h1>موسوعة النن</h1><p class="lead">مدخلات مرتبة حسب الموضوع تشرح كل مفهوم في نظام النن كما يظهر في القصة، مع ربطها بنظام الأنواع الستة وبالقدرات الفعلية للشخصيات.</p>
  <div class="filters"><input id="nq" type="search" placeholder="ابحث في موسوعة النن…" aria-label="ابحث في موسوعة النن" value="${esc(H0.q.q||'')}" autocomplete="off"></div>
  <p class="muted" id="ncnt" role="status" aria-live="polite"></p>
  <div class="chips" style="margin-bottom:12px">${N.groups.map(g=>`<a class="chip" href="#/nen-guide" data-g="${g.id}">${esc(g.ar)}</a>`).join('')}</div>
  <div id="nlist"></div>
  <p class="note">الشروح مكتوبة بصياغة عربية مستقلة اعتماداً على أحداث المانغا ومقالات Hunterpedia. الأسماء الإنجليزية بجانب كل مدخل للرجوع إلى المصدر.</p>`);
  const draw=()=>{
    const q=norm(document.getElementById('nq').value);
    document.getElementById('nlist').innerHTML=N.groups.map(g=>{
      const xs=N.entries.filter(x=>x.group===g.id && (!q||norm(x.ar+' '+x.en+' '+x.text).includes(q)));
      if(!xs.length) return '';
      return `<h2 id="g-${g.id}">${esc(g.ar)}</h2><div class="grid wide">${xs.map(x=>`<div class="card" id="n-${x.id}"><b>${esc(x.ar)} <span class="muted" dir="ltr">${esc(x.en)}</span></b><span>${esc(x.text)}</span></div>`).join('')}</div>`;
    }).join('')||'<div class="note">لا نتائج. جرّب كلمة أقصر أو <a href="#/nen-guide">امسح البحث</a>.</div>';
    document.getElementById('ncnt').textContent=q?N.entries.filter(x=>norm(x.ar+' '+x.en+' '+x.text).includes(q)).length+' مدخل':'';
    if(id){ const el=document.getElementById('n-'+id); if(el){ el.scrollIntoView({block:'center'}); el.style.outline='3px solid var(--accent)'; } }
  };
  let nT=0; document.getElementById('nq').addEventListener('input',()=>{ clearTimeout(nT); nT=setTimeout(()=>{ id=null; draw(); X().setHash(base0,{q:document.getElementById('nq').value.trim()},false); },200); });
  document.querySelectorAll('.chips a[data-g]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault(); const el=document.getElementById('g-'+a.dataset.g); if(el) el.scrollIntoView({behavior:'smooth'});}));
  draw();
}

/* ---- world dossiers ---- */
async function loreIndex(){
  await load(); const W=LORE.world;
  document.title='ملفات العالم — مرجع هنتر × هنتر';
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › ملفات العالم</div><h1>ملفات العالم</h1>
  <p class="lead">ملفات موضوعية تجمع ما يخص كل محور في القصة: الصيادون ورابطتهم، القارة المظلمة، القوى والمنظمات، الأماكن والأحداث الكبرى.</p>
  ${W.cats.map(c=>`<h2>${esc(c.ar)}</h2><div class="grid wide">${W.items.filter(d=>d.cat===c.id).map(d=>`<a class="card" href="#/lore/${enc(d.id)}"><b>${esc(d.ar)}</b><span class="en" dir="ltr">${esc(d.en)}</span><span class="muted" style="font-size:13px">${esc(d.summary)}</span></a>`).join('')}</div>`).join('')}`);
}
async function loreView(id){
  if(!id) return loreIndex();
  await load(); const d=LORE.world.items.find(x=>x.id===id);
  if(!d) return page('<div class="note">الملف غير موجود.</div>');
  const cat=LORE.world.cats.find(c=>c.id===d.cat);
  document.title=d.ar+' — مرجع هنتر × هنتر';
  const idx=LORE.world.items.findIndex(x=>x.id===id), prev=LORE.world.items[idx-1], next=LORE.world.items[idx+1];
  const secs=[];
  if(d.facts&&d.facts.length) secs.push({id:'facts',label:'حقائق سريعة',html:`<table class="kv">${d.facts.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`});
  (d.sections||[]).forEach(([t,x],i)=>secs.push({id:'s'+i,label:t,html:`<p class="prose">${esc(x)}</p>`}));
  if(d.table) secs.push({id:'tbl',label:'الجدول',html:table(d.table)});
  if(d.table2) secs.push({id:'tbl2',label:'جدول إضافي',html:table(d.table2)});
  if(d.related&&d.related.length) secs.push({id:'rel',label:'سجلات مرتبطة',n:d.related.filter(i=>E[i]).length,html:chips(d.related,14)});
  const tocHtml=l=>l.length>=3?X().tocHtml(l,'أقسام الملف'):'';
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/lore">ملفات العالم</a> › ${esc(cat?cat.ar:'')} › ${esc(d.ar)}</div>
  <h1>${esc(d.ar)}</h1><p class="kicker" dir="ltr">${esc(d.en)}</p>
  <div class="box read"><p>${esc(d.summary)}</p></div>
  ${tocHtml(secs)}${secs.map(s=>X().esec(s.id,s.label,s.html)).join('')}
  ${d.wiki?`<p class="muted" style="margin-top:20px;font-size:13px">المصدر: <a href="${esc(E[d.wiki].u)}" target="_blank" rel="noopener">Hunterpedia — ${esc(d.wiki)}</a> (CC BY-SA)</p>`:''}
  <nav class="chnav" aria-label="التنقل بين الملفات">${prev?`<a class="chn prev" href="#/lore/${enc(prev.id)}" rel="prev"><span class="chd">→ السابق</span><b>${esc(prev.ar)}</b></a>`:'<span class="chn off prev"><span class="chd">→ السابق</span><b>—</b></span>'}<a class="chn idx" href="#/lore"><span>كل الملفات</span></a>${next?`<a class="chn next" href="#/lore/${enc(next.id)}" rel="next"><span class="chd">التالي ←</span><b>${esc(next.ar)}</b></a>`:'<span class="chn off next"><span class="chd">التالي ←</span><b>—</b></span>'}</nav>`);
  if(secs.length>=3) X().spyToc();
}

/* كتالوج القدرات في abilities.js */
const abUrl=a=>'#/abilities/'+enc(a.u)+'/'+enc(a.n);

/* ---- statistics ---- */
async function stats(){
  await load(); const S=LORE.stats;
  document.title='إحصاءات القصة — مرجع هنتر × هنتر';
  const nen={}; Object.entries(S.nen_types).forEach(([k,v])=>{ if(k!=='غير مذكور') nen[k]=(nen[k]||0)+v; });
  const known={}; TY_ORDER.forEach(t=>known[t]=nen[t]||0);
  const stAr={Alive:'حيّ',Deceased:'متوفّى',Unknown:'غير معروف'};
  const st={}; Object.entries(S.status).forEach(([k,v])=>{ const kk=k.startsWith('Deceased')?'Deceased':(stAr[k]?k:'Unknown'); st[kk]=(st[kk]||0)+v; });
  const arcs={}; ARC_ORDER_().forEach(a=>arcs[a]=S.arcs[a]||0);
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › إحصاءات القصة</div><h1>إحصاءات القصة</h1>
  <p class="lead">أرقام محسوبة من سجلات المرجع نفسها (المانغا وأنمي 2011 فقط): ${S.characters} شخصية، ${S.abilities} قدرة موثّقة لـ ${S.ability_users} شخصية.</p>
  <div class="stats">${[['characters','شخصية'],['groups','منظمة'],['locations','مكان'],['items','غرض'],['cards','بطاقة'],['fauna','كائن'],['chapters','فصل'],['episodes','حلقة 2011'],['abilities','قدرة']].map(([k,l])=>`<div class="stat"><b>${S[k]}</b><span>${l}</span></div>`).join('')}</div>
  ${X().rail('أكثر الشخصيات حضوراً','#/characters','character',14)}
  ${X().rail('الأركات','#/story','arc',0,ARC_ORDER_().map(a=>X().E[a]).filter(Boolean))}
  <h2>أنواع النن المعروفة للشخصيات</h2>${bars(known,tAr,k=>NEN_COLOR[k])}
  <p class="muted">${S.nen_types.Unknown||0} شخصية نوعها «غير معروف» و${S.nen_types['غير مذكور']||0} بلا بيانات نن.</p>
  <h2>أنواع النن في القدرات الموثّقة</h2>${bars(S.ability_types,tAr,k=>NEN_COLOR[k])}
  <h2>حالة الشخصيات</h2>${bars(st,k=>stAr[k]||k,k=>k==='Alive'?'var(--con)':k==='Deceased'?'var(--tra)':'var(--muted)')}
  <h2>الشخصيات حسب الأرك</h2>${bars(arcs,a=>C.arcs[a]?C.arcs[a].ar:a)}
  <div class="note">الأرقام تعدّ السجلات الموجودة في المرجع، وقد تتفاوت عن إحصاءات الويكي الحية؛ والشخصية التي تظهر في أكثر من أرك تُحسب في كل منها.</div>`);
}

/* ---- gallery (story art: volume covers, manga chapter art, 2011 anime stills) ---- */
function gallery(tab){
  tab=tab||'volume'; const ty={volume:'volume',chapter:'chapter',episode:'episode',location:'location'}[tab]||'volume';
  const tabs=[['volume','أغلفة المجلدات'],['chapter','صور الفصول'],['episode','لقطات حلقات 2011'],['location','الأماكن']];
  const rows=Object.values(X().E).filter(e=>e.ty===ty&&e.im&&e.im.length).sort((a,b)=>(a.number??1e9)-(b.number??1e9)||a.id.localeCompare(b.id,undefined,{numeric:true}));
  const PER=48; const H0=X().parseHash(); let pg=Math.max(0,(parseInt(H0.q.p,10)||1)-1);
  document.title='معرض الصور — مرجع هنتر × هنتر';
  page(`<div class="crumbs"><a href="#/">الرئيسية</a> › معرض الصور</div><h1>معرض الصور</h1>
  <p class="lead">صور من القصة نفسها مرتبطة بصفحاتها في Hunterpedia. الحقوق لـ Yoshihiro Togashi / Shueisha.</p>
  <div class="filters">${tabs.map(([k,l])=>`<a class="chip" href="#/gallery/${k}" style="${k===tab?'border-color:var(--accent);color:var(--accent)':''}">${l}</a>`).join('')}</div>
  <p class="muted">${rows.length} سجل مصوَّر</p><p class="sr" id="gstat" role="status" aria-live="polite"></p><div class="gal" id="gal"></div><div class="pager" id="gp"></div>`);
  const draw=()=>{
    const n=Math.max(1,Math.ceil(rows.length/PER)); if(pg>=n) pg=n-1;
    document.getElementById('gal').innerHTML=rows.slice(pg*PER,(pg+1)*PER).map(e=>{
      const im=/noimg/.test(location.search)?null:pickImg(e); if(!im) return `<a class="gi" href="${href(e.id)}"><span class="gp"></span><span class="gt" dir="auto">${esc(title(e))}</span></a>`;
      return `<a class="gi" href="${href(e.id)}"><span class="gp has-img"><img src="${esc(imgThumb(im))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgOnErr(this)"${imgThumb(im)!==remoteThumb(im)?` data-r="${esc(remoteThumb(im))}"`:''}></span><span class="gt" dir="auto">${esc(title(e))}</span></a>`;
    }).join('');
    document.getElementById('gstat').textContent=n>1?`الصفحة ${pg+1} من ${n}`:'';
    X().renderPager(document.getElementById('gp'),pg+1,n,(p,kb)=>{ pg=p-1; draw(); X().setHash(H0.path,{p:pg?String(pg+1):''},true); if(!kb) document.getElementById('gal').scrollIntoView({block:'start',behavior:'instant'}); });
  };
  draw();
}


/* الشروط والقيود في vows.js */

/* ---- Nen type pages ---- */
/* صفحات الأنواع في nen_types.js */
/* ---- per-character Nen profile (shown on character pages) ---- */
window.HXH_NENPROF=async function(e){
  await load(); const ab=LORE.abilities.filter(a=>a.u===e.id);
  const t=e.nen&&tAr(e.nen)!==e.nen?e.nen:null; if(!t&&!ab.length) return '';
  const NT=(X().C.nen_types||{})[t]||null;
  return `<h2>ملف النن</h2><div class="box nenprof">
    ${t?`<p><b>نوع النن:</b> <a href="#/nen">${tAr(t)}</a> <span class="muted" dir="ltr">${esc(t)}</span>${NT?` — <span class="muted">${esc(NT.desc)}</span>`:''}</p>`:'<p class="muted">نوع النن غير مذكور في القصة لهذه الشخصية.</p>'}
    ${ab.length?`<h3>القدرات الموثّقة (${ab.length})</h3>`+ab.map(a=>`<div class="abil"><b${a.note?' class="doc"':''}><a href="${abUrl(a)}">${esc(a.ar||a.n)}</a> <span class="muted" dir="ltr">${a.ar?esc(a.n):''}${a.r?' · '+esc(a.r):''}</span></b> ${a.ty.map(tagT).join(' ')}${a.s?' <span class="tag">مسروقة/مستعارة</span>':''}${a.f?' <span class="tag">سابقة</span>':''}${a.note?`<p>${esc(a.note)}</p>`:''}</div>`).join(''):'<p class="muted">لا قدرات هاتسو موثّقة لهذه الشخصية في السجل بعد.</p>'}
    <p class="muted" style="font-size:13px"><a href="#/abilities">كتالوج القدرات</a> · <a href="#/nen-guide">موسوعة النن</a> · <a href="#/vows">الشروط والقيود</a></p></div>`;
};

window.EXTRA={'nen-guide':nenGuide,lore:loreView,stats:stats,gallery:gallery};
window.addEventListener('load',()=>{ /* prefetch */ setTimeout(()=>{ load().catch(()=>{}); },1500); });
})();
