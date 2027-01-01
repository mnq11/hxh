/* مرجع هنتر × هنتر — طبقة الواجهة: القوائم، لوحة البحث، الوضع الفاتح/الداكن، دائرة النن واختبار الماء، تفاصيل التفاعل */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const X=()=>window.HXH_CTX||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic=(n,cls='i')=>`<svg class="${cls}" aria-hidden="true"><use href="#${n}"/></svg>`;

/* ───────── الأنواع الستة: الدائرة كما في القصة ─────────
   الإطلاق نقيض التجسيد، والتحويل نقيض التحكّم، والتعزيز نقيض التخصّص (الفصلان 83 و108: المجسِّد يتقن التحويل 80% والتعزيز والتحكم 60% والإطلاق 40%). التخصّص استثناء لا تنطبق عليه النسب. */
const RING=['Enhancement','Transmutation','Conjuration','Specialization','Manipulation','Emission'];
const VAR={Enhancement:'--enh',Transmutation:'--tra',Emission:'--emi',Manipulation:'--man',Specialization:'--spe',Conjuration:'--con'};
const AR={Enhancement:'التعزيز',Transmutation:'التحويل',Emission:'الإطلاق',Manipulation:'التحكّم',Specialization:'التخصّص',Conjuration:'التجسيد'};
const WATER={Enhancement:'يتغيّر حجم الماء',Transmutation:'يتغيّر طعم الماء',Emission:'يتغيّر لون الماء',Manipulation:'تتحرّك ورقة الشجر على السطح',Specialization:'يظهر تغيّر مختلف تماماً عن الأنواع الخمسة',Conjuration:'تظهر شوائب في الماء'};
function pct(a,b){ if(a===b) return 100; if(a==='Specialization'||b==='Specialization') return null; const d=Math.abs(RING.indexOf(a)-RING.indexOf(b)); return [100,80,60,40][Math.min(d,6-d)]; }

/* ───────── التنقل ───────── */
const NAV=[
 {id:'story',t:'القصة',ic:'i-story',m:['story','arc','media','gallery','watch','read','dialogue','narrator','progress'],items:[
   ['#/story','i-story','القصة والخط الزمني','السرد من البداية إلى الفصل 420'],
   ['#/arc/Hunter%20Exam%20arc','i-arc','الأركات السبعة','من امتحان الصيادين إلى وراثة العرش'],
   ['#/media','i-media','الفصول والحلقات','كل فصل وحلقة وملخصها'],
   ['#/watch','i-media','مشاهدة الحلقات','أنمي 2011 بترجمة عربية'],
   ['#/dialogue','i-search','البحث في الحوار','جملة أو كلمة ← الحلقة والدقيقة'],
   ['#/narrator','i-story','الراوي','كلامه في الحلقات، ويمكن تصحيحه'],
   ['#/read/1','i-story','قراءة الفصول','قارئ المانغا من ملفاتك'],
   ['#/progress','i-stats','تقدّمنا','ما شاهدناه وقرأناه والفجوات'],
   ['#/gallery','i-gallery','معرض الصور','أغلفة وصور من المانغا والأنمي']]},
 {id:'world',t:'العالم',ic:'i-place',m:['characters','groups','places','items','fauna','cards','lore','e'],items:[
   ['#/characters','i-people','الشخصيات','560 شخصية بملفات عربية'],
   ['#/groups','i-group','المنظمات','الرابطة وفرقة العناكب والعائلات'],
   ['#/places','i-place','خريطة العالم','120 مكاناً، من القارة المظلمة إلى يورك نيو'],
   ['#/items','i-item','الأغراض','أدوات وكنوز في القصة'],
   ['#/fauna','i-fauna','الكائنات','وحوش وحيوانات العالم'],
   ['#/cards','i-card','بطاقات جزيرة الطمع','المئة بطاقة وقدراتها'],
   ['#/lore','i-lore','ملفات العالم','ملفات موضوعية مترابطة']]},
 {id:'nen',t:'النن',ic:'i-nen',m:['nen','nen-type','nen-guide','abilities','vows'],items:[
   ['#/nen','i-nen','نظام النن','الدائرة واختبار الماء والمبادئ'],
   ['#/nen-type','i-types','الأنواع الستة','صفحة لكل نوع وعلاقاته'],
   ['#/nen-guide','i-guide','موسوعة النن','53 مدخلاً من الأورا إلى العهود'],
   ['#/abilities','i-ability','كتالوج القدرات','249 قدرة بأنواعها'],
   ['#/vows','i-vow','الشروط والقيود','ثمن القوة وعهودها']]},
 {id:'tools',t:'أدوات',ic:'i-graph',m:['graph','stats','more','search','compare','quiz','favs','chapter-review','speakers','voices','persons','verify'],items:[
   ['#/graph','i-graph','شبكة العلاقات','خريطة تفاعلية للقرابة والانتماء'],
   ['#/stats','i-stats','إحصاءات القصة','أرقام محسوبة من السجلات'],
   ['#/chapter-review','i-guide','مراجعة حدود الفصول','صحّح وقت بداية الفصل داخل الحلقة'],
   ['#/speakers','i-people','تحديد المتحدثين','من قال كل سطر في الحوار'],
   ['#/voices','i-people','بصمات الأصوات','استمع وحدّد: حلقات مختارة ترفع دقة كل صوت'],
   ['#/persons','i-people','بصمات الشخصيات','من ظهر في كل لقطة، بالشكل والملابس'],
   ['#/verify','i-guide','فحص الترجمة والتوقيت','قياس توقيت العربية والإنجليزية واتساق النص'],
   ['#/compare','i-people','مقارنة شخصيتين','قدرات وعلاقات وأقصر طريق بينهما'],
   ['#/quiz','i-water','اختبار الماء','اكتشف نوع نن‏ك'],
   ['#/favs','i-card','المحفوظات','ما حفظته وما قرأته مؤخراً'],
   ['#/more','i-more','المزيد','مجلدات ومصطلحات وأحداث']]}
];
function buildNav(){
  const nav=$('#nav'); if(!nav) return;
  nav.innerHTML=NAV.map(g=>`<div class="navg" data-g="${g.id}"><button type="button" aria-expanded="false" aria-haspopup="true" aria-controls="m-${g.id}">${esc(g.t)}${ic('i-chev','i chev')}</button>
    <div class="menu" id="m-${g.id}">${g.items.map(([h,i,t,d])=>`<a href="${h}"><span class="ic">${ic(i)}</span><b>${esc(t)}</b><span>${esc(d)}</span></a>`).join('')}</div></div>`).join('');
  const close=()=>$$('.navg').forEach(n=>{ $('button',n).setAttribute('aria-expanded','false'); $('.menu',n).classList.remove('open'); });
  nav.addEventListener('click',e=>{ const b=e.target.closest('.navg>button'); if(!b) return; const g=b.parentNode, open=b.getAttribute('aria-expanded')==='true'; close(); if(!open){ b.setAttribute('aria-expanded','true'); $('.menu',g).classList.add('open'); } });
  nav.addEventListener('mouseover',e=>{ if(!matchMedia('(hover:hover)').matches) return; const g=e.target.closest('.navg'); if(g){ close(); $('button',g).setAttribute('aria-expanded','true'); $('.menu',g).classList.add('open'); } });
  $('.top').addEventListener('mouseleave',close);
  document.addEventListener('click',e=>{ if(!e.target.closest('.navg')) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  nav.addEventListener('click',e=>{ if(e.target.closest('.menu a')) close(); });
  buildDrawer();
}
function buildDrawer(){
  const d=$('#drawer'); if(!d) return;
  d.innerHTML=`<div class="dh"><b style="font:400 24px var(--f-display)">القائمة</b><button class="tool" type="button" id="dclose" aria-label="إغلاق">${ic('i-close')}</button></div>`+
   NAV.map(g=>`<h3>${esc(g.t)}</h3>${g.items.map(([h,i,t])=>`<a href="${h}">${ic(i)}<span>${esc(t)}</span></a>`).join('')}`).join('');
  const mb=$('#menubtn'); const set=o=>{ d.classList.toggle('open',o); mb.setAttribute('aria-expanded',o); document.body.style.overflow=o?'hidden':''; $$('header.top>.wrap,main,footer').forEach(x=>{ if(x.contains(mb)&&x.tagName!=='MAIN'&&x.tagName!=='FOOTER') return; x.inert=o; }); if(o) $('#dclose').focus(); else mb.focus(); };
  mb.addEventListener('click',()=>set(true)); $('#dclose').addEventListener('click',()=>set(false));
  d.addEventListener('click',e=>{ if(e.target.closest('a')) set(false); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&d.classList.contains('open')) set(false); });
}
function markNav(){
  const seg=(location.hash.replace(/^#\/?/,'').split(/[/?]/)[0])||'';
  $$('.navg').forEach(n=>{ const g=NAV.find(x=>x.id===n.dataset.g); const on=g&&g.m.includes(seg); $('button',n).classList.toggle('on',!!on); });
}

/* ───────── الوضع الفاتح والداكن ───────── */
function theme(){
  const b=$('#themebtn'); const root=document.documentElement;
  const paint=()=>{ const t=root.getAttribute('data-theme'); b.innerHTML=ic(t==='light'?'i-moon':'i-sun'); b.title=t==='light'?'الوضع الداكن':'الوضع الفاتح'; const m=$('meta[name=theme-color]'); if(m) m.content=t==='light'?'#e8ebf1':'#12101a'; };
  b.addEventListener('click',()=>{ const n=root.getAttribute('data-theme')==='light'?'dark':'light'; root.setAttribute('data-theme',n); try{localStorage.setItem('hxh_theme',n)}catch(_){} paint(); });
  paint();
}

/* ───────── لوحة البحث (Ctrl+K) ───────── */
function palette(){
  const pal=$('#pal'), inp=$('#palin'), list=$('#pallist'); let items=[], sel=0, last=null;
  const st=document.createElement('div'); st.className='sr'; st.setAttribute('role','status'); pal.querySelector('.pal-box').appendChild(st);
  const bg=()=>$$('header.top,main,footer,#bnav,#totop');
  const open=()=>{ last=document.activeElement; pal.classList.add('open'); document.body.style.overflow='hidden'; bg().forEach(x=>x.inert=true); inp.value=''; draw(); inp.focus(); };
  const close=()=>{ pal.classList.remove('open'); document.body.style.overflow=''; bg().forEach(x=>x.inert=false); if(last&&last.focus) last.focus(); };
  const go=h=>{ close(); location.hash=h; };
  function draw(){
    const q=inp.value.trim(), ctx=X(); let html='';
    if(!q){
      items=NAV.flatMap(g=>g.items.map(([h,i,t,d])=>({h,t,d,i,g:g.t})));
      let cur=''; html=items.map((it,k)=>{ const hd=it.g!==cur?`<h4>${esc(it.g)}</h4>`:''; cur=it.g; return hd+`<a class="pal-item" role="option" data-k="${k}" href="${it.h}"><span class="ic" style="color:var(--accent)">${ic(it.i)}</span><b>${esc(it.t)}</b><span class="ty">${esc(it.d)}</span></a>`; }).join('');
    }else{
      const hits=ctx.searchHits?ctx.searchHits(q,14):[];
      items=hits.map(e=>({h:ctx.href(e.id),e}));
      html=items.map((it,k)=>{ const e=it.e, col=e.nen&&ctx.NEN_COLOR?ctx.NEN_COLOR[e.nen]:null; const ar=ctx.title(e);
        return `<a class="pal-item" role="option" data-k="${k}" href="${it.h}"><i class="dot" style="${col?`background:${col}`:''}"></i><b>${esc(ar)}</b>${e.ar?`<small>${esc(e.id)}</small>`:''}<span class="ty">${esc((ctx.TYPE_AR||{})[e.ty]||'')}</span></a>`; }).join('')||`<div class="pal-empty">لا نتائج لـ «${esc(q)}». جرّب اسماً آخر أو بالإنجليزية.</div>`;
    }
    list.innerHTML=html; sel=0; mark();
  }
  function mark(){ $$('.pal-item',list).forEach((a,k)=>{ a.id='pi'+k; a.setAttribute('aria-selected',k===sel); if(k===sel){ a.scrollIntoView({block:'nearest'}); inp.setAttribute('aria-activedescendant',a.id); } }); if(!items.length) inp.removeAttribute('aria-activedescendant'); st.textContent=inp.value.trim()?(items.length?items.length+' نتيجة':'لا نتائج'):''; }
  inp.addEventListener('input',draw);
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){ e.preventDefault(); sel=Math.min(items.length-1,sel+1); mark(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sel=Math.max(0,sel-1); mark(); }
    else if(e.key==='Enter'){ e.preventDefault(); const it=items[sel]; if(it) go(it.h); else if(inp.value.trim()) go('#/search/'+encodeURIComponent(inp.value.trim())); }
  });
  list.addEventListener('click',e=>{ const a=e.target.closest('.pal-item'); if(a){ e.preventDefault(); go(a.getAttribute('href')); } });
  list.addEventListener('mousemove',e=>{ const a=e.target.closest('.pal-item'); if(a&&+a.dataset.k!==sel){ sel=+a.dataset.k; mark(); } });
  pal.addEventListener('mousedown',e=>{ if(e.target===pal) close(); });
  $('#searchbtn').addEventListener('click',open);
  document.addEventListener('keydown',e=>{
    const t=e.target, typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){ e.preventDefault(); pal.classList.contains('open')?close():open(); }
    else if(e.key==='/'&&!typing&&!pal.classList.contains('open')){ e.preventDefault(); open(); }
    else if(e.key==='Escape'&&pal.classList.contains('open')) close();
  });
}

/* ───────── شريط القراءة وزر الصعود ───────── */
function scrollFx(){
  const bar=$('#prog'), up=$('#totop'); let tick=false;
  const f=()=>{ tick=false; const h=document.documentElement; const max=h.scrollHeight-innerHeight; bar.style.transform=`scaleX(${max>0?Math.min(1,scrollY/max):0})`; up.classList.toggle('on',scrollY>700); };
  addEventListener('scroll',()=>{ if(!tick){ tick=true; requestAnimationFrame(f); } },{passive:true}); addEventListener('resize',f);
  up.addEventListener('click',()=>scrollTo({top:0,behavior:reduced?'auto':'smooth'})); f();
}

/* ───────── ميل البطاقات عند التأشير ───────── */
function tilt(){
  if(reduced||!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  let el=null, raf=0;
  document.addEventListener('pointermove',e=>{
    const c=e.target.closest&&e.target.closest('a.card'); if(el&&el!==c){ el.style.setProperty('--rx','0deg'); el.style.setProperty('--ry','0deg'); }
    el=c; if(!c) return; if(raf) return;
    raf=requestAnimationFrame(()=>{ raf=0; const r=c.getBoundingClientRect(), px=(e.clientX-r.left)/r.width, py=(e.clientY-r.top)/r.height;
      c.style.setProperty('--ry',((px-.5)*-7).toFixed(2)+'deg'); c.style.setProperty('--rx',((py-.5)*7).toFixed(2)+'deg'); c.style.setProperty('--mx',(px*100)+'%'); c.style.setProperty('--my',(py*100)+'%'); });
  },{passive:true});
  document.addEventListener('pointerleave',()=>{ if(el){ el.style.setProperty('--rx','0deg'); el.style.setProperty('--ry','0deg'); } },true);
}

/* ───────── عدّادات ───────── */
function countUp(root){
  $$('[data-count]',root).forEach(el=>{ const to=+el.dataset.count; if(reduced){ el.textContent=to; return; } const t0=performance.now(), d=1100+Math.min(900,to*1.2);
    const f=t=>{ const k=Math.min(1,(t-t0)/d), v=1-Math.pow(1-k,3); el.textContent=Math.round(to*v); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}

/* ───────── دائرة النن وكأس اختبار الماء ───────── */
let uid=0;
function hexHero(host,opts){
  opts=opts||{}; const ctx=X(), NT=(ctx.C&&ctx.C.nen_types)||{}; const id='hx'+(++uid);
  let base=opts.base||'Enhancement', cur=base, auto=opts.auto!==false&&!reduced, paused=false, timer=null, idleT=null;
  const cx=260, cy=232, R=174, rv=42;
  const P=RING.map((t,i)=>{ const a=-Math.PI/2+i*Math.PI/3; return {t,x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)}; });
  const poly=P.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const glass='M-42,-62 L-34,58 Q-33,66 -25,66 L25,66 Q33,66 34,58 L42,-62';
  let wave='M-90,0'; for(let k=0;k<9;k++) wave+=` q10,-6 20,0 t20,0`; wave+=' V90 H-90 Z';
  const bub=Array.from({length:7},(_,k)=>`<circle class="bub" cx="${-22+k*7.5}" cy="${40-(k%3)*14}" r="${2+(k%3)}" style="animation-delay:${(k*.37).toFixed(2)}s"/>`).join('');
  const dust=Array.from({length:9},(_,k)=>`<path class="dust" d="M0,-4 L4,0 L0,4 L-4,0Z" transform="translate(${-26+((k*37)%52)} ${8+((k*23)%46)}) rotate(${k*29})" style="animation-delay:${(k*.5).toFixed(2)}s"/>`).join('');
  host.innerHTML=`<svg class="hx" viewBox="0 0 520 470" role="group" aria-label="دائرة أنواع النن الستة. مرّر أو اضغط على نوع لرؤية اختبار الماء الخاص به.">
    <defs><clipPath id="${id}c"><path d="${glass} Z"/></clipPath>
      <linearGradient id="${id}p" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="var(--enh)"/><stop offset=".25" stop-color="var(--tra)"/><stop offset=".5" stop-color="var(--emi)"/><stop offset=".75" stop-color="var(--man)"/><stop offset="1" stop-color="var(--con)"/></linearGradient>
      <radialGradient id="${id}g"><stop offset="0" stop-color="var(--c)" stop-opacity=".55"/><stop offset="1" stop-color="var(--c)" stop-opacity="0"/></radialGradient></defs>
    <circle class="aura" cx="${cx}" cy="${cy}" r="205" fill="url(#${id}g)" opacity=".9"/>
    <polygon points="${poly}" fill="none" stroke="var(--edge)" stroke-width="2.5" stroke-linejoin="round"/>
    ${P.map(p=>`<line class="spoke" data-t="${p.t}" x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(${VAR[p.t]})"/>`).join('')}
    ${P.map((p,i)=>`<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="3 6"/>`).join('')}
    <g transform="translate(${cx} ${cy}) scale(1.12)" class="glassg">
      <g clip-path="url(#${id}c)"><g class="lvl"><path class="water" d="${wave}"/>
        <g class="prism"><rect x="-60" y="-4" width="120" height="100" fill="url(#${id}p)" opacity="0"/></g>
        <g class="bubs" opacity="0">${bub}</g><g class="dusts" opacity="0">${dust}</g>
        <g class="leaf"><path d="M-12,2 C-8,-8 6,-10 15,-2 C8,7 -5,8 -12,2Z" fill="var(--con)" stroke="#12101a" stroke-width="1.2"/><path d="M-12,2 L12,-2" stroke="#12101a" stroke-width="1" opacity=".55"/></g></g></g>
      <path d="${glass}" fill="rgba(255,255,255,.05)" stroke="var(--txt)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      <ellipse cx="0" cy="-62" rx="42" ry="7" fill="none" stroke="var(--txt)" stroke-width="3"/>
      <path d="M-30,-40 L-26,34" stroke="rgba(255,255,255,.4)" stroke-width="3.5" stroke-linecap="round"/>
    </g>
    ${P.map(p=>`<g class="v" data-t="${p.t}" tabindex="0" role="link" aria-label="${AR[p.t]} — افتح الصفحة" style="--c:var(${VAR[p.t]})" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
      <circle class="ring" r="${rv+7}" fill="none" stroke="var(--accent)" stroke-width="3" opacity="0"/>
      <circle class="b" r="${rv}" fill="var(${VAR[p.t]})" stroke="var(--edge)" stroke-width="2.5"/>
      <svg x="-11" y="-30" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--on-nen)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><use href="#n-${p.t}"/></svg>
      <text y="14" text-anchor="middle" fill="var(--on-nen)" font-weight="700" font-size="14" font-family="var(--f-ui)">${AR[p.t]}</text>
      <text class="pc" y="30" text-anchor="middle" fill="var(--on-nen)" opacity="0"></text></g>`).join('')}
  </svg><div class="hexcap" aria-live="off"></div>`;
  const svg=$('svg',host), cap=$('.hexcap',host), lvl=$('.lvl',svg), water=$('.water',svg), leaf=$('.leaf',svg), prism=$('.prism rect',svg), bubs=$('.bubs',svg), dusts=$('.dusts',svg);
  const css=document.createElement('style'); css.textContent=`#${host.id||id}-s{}`;
  // أنماط الحركة داخل الرسم
  svg.insertAdjacentHTML('afterbegin',`<style>
    .lvl{transition:transform .8s cubic-bezier(.2,.7,.2,1)}
    .water{fill:rgba(150,196,230,.38);transition:fill .7s;animation:wv 3.2s linear infinite}
    @keyframes wv{to{transform:translateX(-40px)}}
    .bub{fill:rgba(255,255,255,.6);animation:rise 2.6s ease-in infinite}
    @keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(-52px);opacity:0}}
    .dust{fill:var(--con);stroke:var(--txt);stroke-width:.8;animation:dr 5s ease-in-out infinite alternate}
    @keyframes dr{to{transform:translate(8px,-6px) rotate(40deg)}}
    .bubs,.dusts{transition:opacity .6s}.prism rect{transition:opacity .6s}
    .prism{animation:hue 5s linear infinite}@keyframes hue{to{filter:hue-rotate(360deg)}}
    .aura{transition:opacity .4s}
    @media (prefers-reduced-motion:reduce){.water,.bub,.dust,.prism{animation:none}}
    .still .water,.still .bub,.still .dust,.still .prism{animation-play-state:paused}
  </style>`);
  let raf=0, lx=0, lr=0;
  function loop(t){ raf=requestAnimationFrame(loop); if(!document.body.contains(svg)){ cancelAnimationFrame(raf); clearInterval(timer); return; }
    const s=t/1000, man=cur==='Manipulation'; const tx=man?Math.cos(s*1.15)*22:Math.sin(s*.6)*4, tr=man?Math.sin(s*1.5)*24:Math.sin(s*.9)*5, ty=Math.sin(s*1.6)*(man?2.4:1.2);
    lx+=(tx-lx)*.08; lr+=(tr-lr)*.08; leaf.setAttribute('transform',`translate(${lx.toFixed(2)} ${(ty-1).toFixed(2)}) rotate(${lr.toFixed(1)})`); }
  if(!reduced) raf=requestAnimationFrame(loop); else leaf.setAttribute('transform','translate(0 -1)');
  function set(t,fromUser){
    cur=t; const col=`var(${VAR[t]})`, nt=NT[t]||{}, cn=ctx.E?Object.values(ctx.E).filter(e=>e.ty==='character'&&e.nen===t).length:0;
    host.style.setProperty('--c',col); svg.style.setProperty('--c',col);
    lvl.style.transform=`translateY(${t==='Enhancement'?-30:0}px)`;
    water.style.fill=t==='Emission'?'color-mix(in srgb,var(--emi) 80%,transparent)':t==='Specialization'?'rgba(150,196,230,.25)':'rgba(150,196,230,.38)';
    prism.setAttribute('opacity',t==='Specialization'?.85:0); bubs.setAttribute('opacity',t==='Transmutation'?1:0); dusts.setAttribute('opacity',t==='Conjuration'?1:0);
    $$('.v',svg).forEach(v=>{ const on=v.dataset.t===t; v.classList.toggle('on',on); v.setAttribute('aria-current',on); const c=$('circle.b',v); c.setAttribute('r',on?rv+5:rv);
      const p=pct(t,v.dataset.t), pc=$('.pc',v); pc.textContent=on?'نوعه':(p==null?'استثناء':p+'%'); pc.setAttribute('opacity',on?0:1); pc.style.opacity=on?0:1; });
    $$('.spoke',svg).forEach(s=>s.style.opacity=(s.dataset.t===t)?0:0);
    cap.innerHTML=`<h3 style="--c:${col}"><i></i>${AR[t]} <span class="muted" dir="ltr" style="font:500 14px var(--f-ui)">${t}</span></h3>
      <p class="wr">اختبار الماء: ${WATER[t]}</p><p>${esc(nt.desc||'')}</p>
      <p><a href="#/nen-type/${t}">صفحة ${AR[t]}</a>${cn?` — ${cn} شخصية موثّقة`:''}${t!==base&&opts.base?` — <a href="#/nen-type/${base}">العودة إلى ${AR[base]}</a>`:''}</p>`;
    cap.setAttribute('aria-live',fromUser?'polite':'off');
    if(opts.onChange) opts.onChange(t,fromUser);
  }
  function stopAuto(){ clearInterval(timer); timer=null; }
  function startAuto(){ if(!auto||timer) return; timer=setInterval(()=>{ if(paused||document.hidden||!document.body.contains(svg)) return; set(RING[(RING.indexOf(cur)+1)%6]); },4200); }
  $$('.v',svg).forEach(v=>{
    const t=v.dataset.t;
    v.addEventListener('mouseenter',()=>{ paused=true; set(t,true); });
    v.addEventListener('focus',()=>{ paused=true; set(t,true); });
    v.addEventListener('click',()=>{ if(matchMedia('(hover:none)').matches&&cur!==t){ paused=true; set(t,true); return; } location.hash='#/nen-type/'+t; });
    v.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); location.hash='#/nen-type/'+t; } });
  });
  host.addEventListener('mouseleave',()=>{ clearTimeout(idleT); idleT=setTimeout(()=>{ paused=false; if(!auto) set(base); },2600); });
  host.addEventListener('mouseenter',()=>clearTimeout(idleT));
  if(opts.auto!==false&&!reduced){
    const pb=document.createElement('button'); pb.type='button'; pb.className='btn hxpause'; pb.textContent='أوقف الحركة'; pb.setAttribute('aria-pressed','false');
    pb.onclick=()=>{ auto=!auto; svg.classList.toggle('still',!auto); if(auto) startAuto(); else stopAuto(); pb.textContent=auto?'أوقف الحركة':'شغّل الحركة'; pb.setAttribute('aria-pressed',String(!auto)); };
    host.appendChild(pb);
  }
  set(base); startAuto();
  return {set};
}

/* ───────── ربط الصفحة ───────── */
let firstHome=true, rendered=0;
function onRender(){
  const m=$('#app'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
  markNav(); if($('#drawer')) $('#drawer').classList.remove('open'); document.body.style.overflow='';
  if(location.hash.replace(/^#\/?/,'').split('?')[0]===''&&firstHome){ firstHome=false; countUp(m); } else $$('[data-count]',m).forEach(el=>el.textContent=el.dataset.count);
  if(rendered++) m.focus({preventScroll:true});
  document.dispatchEvent(new CustomEvent('hxh:render',{detail:{route:location.hash.replace(/^#\/?/,'').split('?')[0]}}));
}
window.HXH_UI={RING,AR,VAR,WATER,pct,hexHero,onRender,countUp,ic,NAV};
function init(){ buildNav(); theme(); palette(); scrollFx(); tilt(); markNav(); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
