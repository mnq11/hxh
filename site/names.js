/* names.js — صورة صغيرة بجانب اسم كل شخصية (ومنظمة/مكان/غرض/كائن له صورة) في كل مكان.
   تعمل على كل رابط #/e/<id> يظهر في أي صفحة أو قائمة أو لوحة بحث، حاضراً أو يُضاف لاحقاً. */
(function(){
'use strict';
const X=()=>window.HXH_CTX;
const OK=new Set(['character','group','location','item','fauna','card','page','arc','chapter','episode','volume']);
const MENTION_TY=new Set(['character','group','location','item','fauna','card']);
const MEDIA=new Set(['chapter','episode','volume']);
const NOIMG=/[?&]noimg\b/.test(location.search)||(()=>{try{return localStorage.getItem('hxh_noimg')==='1'}catch(_){return false}})();
if(NOIMG) return;
const SKIP='.rd-bar,.anch,.card,.gi,.qz-ch,.cmp-head .nm,.tocbar,.crumbs,nav,.foldbtn,.bnav,.skip,.ehead .nm';
function idOf(a){
  const h=a.getAttribute('href')||''; const m=h.match(/^#\/e\/([^?]+)$/); if(!m) return null;
  try{ return decodeURIComponent(m[1]); }catch(_){ return m[1]; }
}
function hue(id){ let h=0; for(const ch of id) h=(h*31+ch.charCodeAt(0))%360; return h; }
function ph(e,cls){
  const t=(e.ar&&e.ar.n)||e.id; const ch=[...String(t).replace(/[^\p{L}\p{N}]/gu,'')][0]||'?';
  const sp=document.createElement('span'); sp.className=(cls||'nimg')+' ph'; sp.textContent=ch; sp.setAttribute('aria-hidden','true');
  sp.style.setProperty('--h',hue(e.id)); return sp;
}
function mk(e,cls){
  const c=X(), im=c.pickImg(e); if(!im) return ph(e,cls);
  const img=new Image(); img.className=cls||'nimg'; img.alt=''; img.decoding='async'; img.loading='lazy'; img.referrerPolicy='no-referrer'; img.setAttribute('aria-hidden','true');
  const loc=c.imgThumb(im), rem=c.remoteThumb(im); let tried=false;
  img.addEventListener('error',()=>{ if(!tried&&loc!==rem){ tried=true; img.src=rem; } else { img.classList.add('bad'); const p=ph(e,cls); if(img.parentNode) img.replaceWith(p); } });
  img.src=loc; return img;
}
function enhance(a){
  if(a.dataset.ni) return; a.dataset.ni='1';
  const c=X(); if(!c||!c.E) return;
  const id=idOf(a); const e=id&&c.E[id]; if(!e||!OK.has(e.ty)) return;
  if(MEDIA.has(e.ty)&&a.closest('.md-d,.md-s,.mt,.chn,.chnav,.datatable,.rail,.tile')) return;
  if(a.matches(SKIP)||a.closest('.gl-l,#gl-v,.ar-p,.ar-ic,.ar-ch,.ar-pp,.nx-lab,.nx-src,.nx-us,.card,.gi,.tocbar,.crumbs,.bnav,svg')) return;
  if(a.querySelector('img,.avatar')) return;
  const dot=a.querySelector('.ldot');
  if(dot){ const img=mk(e,'nimg fill'); if(img){ dot.classList.add('has-img'); dot.appendChild(img); } return; }
  const pd=a.querySelector('i.dot');
  if(pd){ const img=mk(e,'nimg pal'); if(img) pd.replaceWith(img); return; }
  if(!a.textContent.trim()) return;
  const img=mk(e,'nimg'+(MEDIA.has(e.ty)?' md':'')); if(img){ a.classList.add('has-nimg'); a.insertBefore(img,a.firstChild); }
}
function scan(root){
  (root.querySelectorAll?root:document).querySelectorAll('a[href^="#/e/"]:not([data-ni])').forEach(enhance);
}

/* ---------- ذكر الأسماء داخل النصوص الحرّة (ملخصات، فقرات، جداول، عناوين) ---------- */
const STOP=new Set('ريو باب ملك بين أمير بات ليست أول دودة كون لين ماس بيت سيد موت نمل عين سن مور أول وكيل لاعب رجل دون ملكة جندي كبيرة خادم بات ليست ماما صائد مدير مستخدم مرشد موظفة مقدم مذيعة نادل بديل دودة أصحاب مديرة مُطهّرة راقصة حبيبة مترجما بانانا كلاك ستيك كون سون نكل لوب فيك باري كيس غيل جيت بيتا ثيتا نيك بوتش رايس سبوت مايك يوري'.split(' '));
const KEEP3=new Set(['غون','ريو']);
let RX=null, MAP=null;
function buildIndex(){
  const c=X(), E=c.E; if(!E||!Object.keys(E).length) return false;
  const full=new Map(), first=new Map();
  const ok=e=>MENTION_TY.has(e.ty)&&e.ar&&e.ar.n;
  const firstCount=new Map(), fullCount=new Map();
  Object.values(E).forEach(e=>{ if(MENTION_TY.has(e.ty)&&e.ar&&e.ar.n){ const n=e.ar.n.trim(); fullCount.set(n,(fullCount.get(n)||0)+1); } });
  Object.values(E).forEach(e=>{ if(!MENTION_TY.has(e.ty)||!e.ar||!e.ar.n) return; const t=e.ar.n.trim().split(/\s+/)[0]; firstCount.set(t,(firstCount.get(t)||0)+1); });
  Object.values(E).forEach(e=>{
    if(!ok(e)) return;
    const n=e.ar.n.trim(); if(/[()]/.test(n)) return;
    if(fullCount.get(n)>1) return; /* اسم مشترك بين كيانين: لا نخمّن */
    const single=!/\s/.test(n), isC=e.ty==='character';
    if(single && (STOP.has(n)||n.length<3||n.startsWith('ال'))) return;
    if(!isC && single && (n.length<5||n.startsWith('ال'))) return;
    if(!isC && !single && n.split(/\s+/).length<2) return;
    if(full.has(n) && full.get(n)!==e.id && isC===false) return;
    full.set(n,e.id);
    const t=n.split(/\s+/)[0];
    if(isC && t!==n && firstCount.get(t)===1 && (t.length>=4||KEEP3.has(t)) && !STOP.has(t) && !t.startsWith('ال') && !full.has(t)) first.set(t,e.id);
  });
  MAP=new Map([...first,...full]);
  const names=[...MAP.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  if(!names.length){ MAP=null; return false; }
  RX=new RegExp('(^|[^\\u0600-\\u06FF\\u064B-\\u0652])([بلفك]{0,2})('+names.join('|')+')(?=(?:ها|هم|ه|ك|ي|نا)?(?![\\u0600-\\u06FF]))','g');
  return true;
}
const SKIPT='.k3-stages,.k3-stage,.k3-side,.k3-other,.k3-gallery,.k3-entry,.k3-links,.rh-map,.rh-head,.rh-events .muted,.rh-links,.rh-list,.vo,.mp,.mp-all,.gl-l,.gl-f,#gl-w,#gl-v,#md-l h2,.md-f,.md-ar,.md-i,.md-s,.md-vc,.md-d dl,.md-d h3,#md-a,#md-gi,.arc-head,.ar-tabs,.ar-io,.ar-ch,.ar-pp,.ar-pn,.st-g,.st-ar,.st-2,.st-pos,.st-w,.ng-lab,.ng-s,.nt-c,.nt-l,.nt-pn,.nx-us,.nx-doors,.w-raw,.who-c,.pg-an,.nr-ex,.cr-line,.mention,script,style,textarea,select,option,button,input,svg,#pal,header,footer,nav,.bnav,.hx-toast,.nimg,.en,.len,.fen,.orig,.cnt,.stamp,[hidden],.tocbar,.crumbs,.pal-item';
const seen=new WeakSet();
function curId(){ const m=location.hash.match(/^#\/e\/([^?]+)/); try{ return m?decodeURIComponent(m[1]):''; }catch(_){ return ''; } }
function mentionScan(root){
  if((!MAP||!RX) && !buildIndex()) return;
  const c=X(); const me=curId();
  const main=document.querySelector('main'); if(!main) return;
  const tw=document.createTreeWalker(main,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(seen.has(n)) return NodeFilter.FILTER_REJECT; const v=n.nodeValue; if(!v||v.length<3||!/[\u0600-\u06FF]/.test(v)) return NodeFilter.FILTER_REJECT;
    const p=n.parentElement; if(!p||p.closest(SKIPT)) return NodeFilter.FILTER_REJECT; const a=p.closest('a'); if(a&&(a.querySelector('img,.avatar,.nimg')||/^h[1-3]$/i.test(p.tagName))) return NodeFilter.FILTER_REJECT; if(p.closest('h1')) return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; }});
  const list=[]; let n; while((n=tw.nextNode())) list.push(n);
  list.forEach(tn=>{
    seen.add(tn); const v=tn.nodeValue; RX.lastIndex=0; let m, last=0, frag=null;
    while((m=RX.exec(v))){
      const id=MAP.get(m[3]); if(!id||id===me) continue;
      const e=c.E[id]; const img=mk(e,'nimg sm'); if(!img) continue;
      frag=frag||document.createDocumentFragment();
      const start=m.index+m[1].length; if(start>last) frag.appendChild(document.createTextNode(v.slice(last,start)));
      const inA=!!tn.parentElement.closest('a');
      const w=document.createElement(inA?'span':'a'); w.className='mention'; if(!inA){ w.href='#/e/'+encodeURIComponent(id); w.dataset.ni='1'; }
      w.appendChild(img); w.appendChild(document.createTextNode(m[2]+m[3]));
      frag.appendChild(w); last=start+m[2].length+m[3].length;
    }
    if(frag){ if(last<v.length) frag.appendChild(document.createTextNode(v.slice(last))); tn.parentNode.replaceChild(frag,tn); }
  });
}
let q=false;
function later(){ if(q) return; q=true; requestAnimationFrame(()=>{ q=false; scan(document); try{ mentionScan(); }catch(err){ console.error("mentionScan",err); } }); }
function start(){
  new MutationObserver(later).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('hxh:render',later); later();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();

/* ---------- بطاقة معاينة عند تمرير الفأرة (للفأرة فقط) ---------- */
(function(){
  if(!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  let card=null, timer=0, cur=null;
  const hide=()=>{ clearTimeout(timer); cur=null; if(card){ card.classList.remove('on'); } };
  function show(a){
    const c=X(); if(!c||!c.E) return;
    const m=(a.getAttribute('href')||'').match(/^#\/e\/([^?]+)$/); if(!m) return;
    let id; try{ id=decodeURIComponent(m[1]); }catch(_){ id=m[1]; }
    const e=c.E[id]; if(!e) return;
    const im=c.pickImg(e); const t=(e.ar&&e.ar.t)||'';
    if(!im&&!t) return;
    if(!card){ card=document.createElement('div'); card.className='hcard'; card.setAttribute('aria-hidden','true'); document.body.appendChild(card); }
    const esc=c.esc;
    card.innerHTML=(im?`<div class="hi"><img alt="" src="${esc(c.imgThumb(im))}" onerror="if(this.dataset.r){this.src=this.dataset.r;this.dataset.r=''}else{this.parentNode.remove()}" data-r="${esc(c.remoteThumb(im))}" referrerpolicy="no-referrer"></div>`:'')+`<div class="hb"><span class="ht">${esc(c.TYPE_AR[e.ty]||'')}</span><b>${esc(c.title(e))}</b>${t?`<p>${esc(t.slice(0,220))}</p>`:''}</div>`;
    const r=a.getBoundingClientRect(), w=300;
    let x=Math.min(Math.max(10,r.left+r.width/2-w/2),innerWidth-w-10);
    let y=r.bottom+8; card.style.left=x+'px'; card.style.top=y+'px';
    const h=card.offsetHeight; if(y+h>innerHeight-10) card.style.top=Math.max(10,r.top-h-8)+'px';
    requestAnimationFrame(()=>card&&card.classList.add('on'));
  }
  document.addEventListener('pointerover',ev=>{
    const a=ev.target.closest&&ev.target.closest('a[href^="#/e/"]'); if(!a||a===cur) return;
    if(a.closest('.hcard,nav,.tocbar,.crumbs,#pal,.bnav')) return;
    hide(); cur=a; timer=setTimeout(()=>show(a),380);
  });
  document.addEventListener('pointerout',ev=>{ const a=ev.target.closest&&ev.target.closest('a[href^="#/e/"]'); if(a&&a===cur&&!a.contains(ev.relatedTarget)) hide(); });
  window.addEventListener('hashchange',hide); window.addEventListener('scroll',hide,{passive:true}); document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') hide(); });
})();
})();
