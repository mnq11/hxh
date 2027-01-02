/* هوية بصرية لكل شخصية في صفحة السجل: لون وهالة حسب نوع النن والصورة، أرقام قابلة للنقر،
   ورحلة تفاعلية عبر الأركات. يُستدعى من entity() في app.js بعد رسم الصفحة. */
(function(){
'use strict';
const LAST = [43,63,119,185,318,339,9999];
const ARCS = [['Hunter Exam arc','الامتحان'],['Heavens Arena arc','حلبة السماء'],['Yorknew City arc','يورك نيو'],['Greed Island arc','جزيرة الطمع'],['Chimera Ant arc','نمل الكيميرا'],['13th Hunter Chairman Election arc','الانتخاب'],['Succession Contest arc','الخلافة']];
const NEN_VAR = {Enhancement:'--enh',Transmutation:'--tra',Emission:'--emi',Manipulation:'--man',Conjuration:'--con',Specialization:'--spe'};
const COLORS = {};

/* اللون الغالب المشبع في صورة الشخصية (الصور المحلية من الأصل نفسه، فيقرأها canvas) */
function portraitHue(img){
  try{
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(img, 0, 0, 32, 32);
    const d = g.getImageData(0,0,32,32).data, bins = new Array(24).fill(0);
    for(let i=0;i<d.length;i+=4){
      const r=d[i]/255, gr=d[i+1]/255, b=d[i+2]/255, mx=Math.max(r,gr,b), mn=Math.min(r,gr,b), s=mx-mn;
      if(d[i+3]<200 || s<.18 || mx<.22) continue;
      let h = mx===r?((gr-b)/s)%6 : mx===gr?(b-r)/s+2 : (r-gr)/s+4; h=(h*60+360)%360;
      const skin = h>=10 && h<=40 && s<.5 && mx>.6;
      bins[Math.floor(h/15)] += skin ? s*.15 : s*s;
    }
    const best = bins.indexOf(Math.max(...bins));
    return bins[best] ? best*15+7 : null;
  }catch(e){ return null; }   // صورة من أصل آخر: يبقى اللون الاحتياطي
}
const hueOf = s => { let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h%360; };

function paint(root, e){
  const nen = NEN_VAR[e.nen];
  const set = h => { root.style.setProperty('--cc2', `hsl(${h} 68% 56%)`); if(!nen) root.style.setProperty('--cc', `hsl(${h} 68% 56%)`); };
  if(nen){ root.style.setProperty('--cc', `var(${nen})`); root.dataset.nen = e.nen; }
  set(COLORS[e.id] ?? hueOf(e.id));
  const img = root.querySelector('.imgslot.live .pic>img'); if(!img) return;
  const read = () => { const h = portraitHue(img); if(h!==null){ COLORS[e.id]=h; set(h); }
    const hero = root.querySelector('.cp-back'); if(hero) hero.style.backgroundImage = `url("${img.currentSrc||img.src}")`; };
  img.addEventListener('load', read);
  if(img.complete && img.naturalWidth) read();
}

/* ميل خفيف للصورة مع المؤشر */
function tilt(root){
  const box = root.querySelector('.imgslot'); if(!box || matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return;
  box.addEventListener('pointermove', ev=>{ const r=box.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width-.5, y=(ev.clientY-r.top)/r.height-.5;
    box.style.transform = `perspective(900px) rotateY(${(x*6).toFixed(2)}deg) rotateX(${(-y*6).toFixed(2)}deg)`; });
  box.addEventListener('pointerleave', ()=>{ box.style.transform=''; });
}

function jump(id){
  const el = document.getElementById(id); if(!el) return;
  el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth', block:'start'});
}

function journey(root, e){
  const X = window.HXH_CTX, TL = window.HXH_TIMELINE, box = root.querySelector('.cp-journey');
  if(!box || !box.isConnected || !TL) return;
  const max = TL.level();
  const chs = (TL.appearances(X)[e.id]||[]).filter(c=>(c.number||0)<=LAST[max]);
  const arcs = ARCS.slice(0, max+1).map(([key,ar],i)=>({key, ar,
    list: chs.filter(c=>c.number>=1 && c.number<=LAST[i] && c.number>(i?LAST[i-1]:0))}));
  const top = Math.max(1, ...arcs.map(a=>a.list.length));
  const stat = root.querySelector('[data-stat=chapters] b'); if(stat) stat.textContent = chs.length;
  const first = chs.find(c=>c.number>=1), fs = root.querySelector('[data-stat=first] b'); if(fs) fs.textContent = first ? 'ف'+first.number : '—';
  if(!arcs.some(a=>a.list.length)){ box.remove(); return; }
  box.innerHTML = `<div class="cp-jh"><h2>رحلته عبر الأركات</h2><span class="muted">العدد من ملخصات الفصول، وقد لا يشمل كل ظهور. اختر أركاً لعرض فصوله.</span></div>
    <div class="cp-bars">${arcs.map((a,i)=>`<button type="button" class="cp-bar" data-i="${i}" aria-pressed="false"${a.list.length?'':' disabled'} style="--h:${Math.round(a.list.length/top*100)}%"><b>${a.list.length}</b><i aria-hidden="true"><s></s></i><span>${a.ar}</span></button>`).join('')}</div>
    <div class="cp-pick" aria-live="polite" hidden></div>`;
  const pick = box.querySelector('.cp-pick'), bars = [...box.querySelectorAll('.cp-bar')];
  const open = i => {
    const a = arcs[i];
    bars.forEach((b,j)=>b.setAttribute('aria-pressed', j===i));
    pick.hidden = false;
    pick.innerHTML = `<p><b>${a.ar}</b> · ${a.list.length} فصلاً <a href="#/arc/${X.enc(a.key)}">صفحة الأرك ←</a></p>
      <div class="cp-chs">${a.list.map(c=>`<a class="chip" href="#/read/${c.number}" title="${X.esc(String(c.ar&&c.ar.n||'').split('—').slice(1).join('—').trim())}">ف${c.number}</a>`).join('')}</div>`;
  };
  bars.forEach((b,i)=>b.addEventListener('click',()=>{ if(b.getAttribute('aria-pressed')==='true'){ b.setAttribute('aria-pressed','false'); pick.hidden=true; } else open(i); }));
}

window.HXH_CHARPAGE = function(e){
  const root = document.querySelector('#app .entity'), head = root && root.querySelector('.ehead');
  if(!head || root.classList.contains('cp')) return;
  root.classList.add('cp');
  const count = id => { const c = root.querySelector(`#${id} h2 .cnt`); return c ? c.textContent : null; };
  const stats = [
    ['first','أول ظهور','…','cp-j'], ['chapters','فصول الظهور','…','cp-j'],
    count('rel') && ['rel','العلاقات',count('rel'),'rel'],
    count('kin') && ['kin','الأقارب',count('kin'),'kin'],
  ].filter(Boolean);
  head.insertAdjacentHTML('beforeend', `<div class="cp-back" aria-hidden="true"></div><div class="cp-aura" aria-hidden="true"></div>
    <div class="cp-stats">${stats.map(([k,l,v,to])=>`<button type="button" data-stat="${k}" data-to="${to}"><b>${v}</b><span>${l}</span></button>`).join('')}</div>`);
  head.insertAdjacentHTML('afterend', '<section class="cp-journey" id="cp-j"><i class="sk sk-box"></i></section>');
  head.querySelectorAll('.cp-stats button').forEach(b=>b.addEventListener('click',()=>jump(b.dataset.to)));
  paint(root, e); tilt(root);
  if(window.HXH_CHARSECTIONS) window.HXH_CHARSECTIONS(root, e);
  if(window.HXH_RELHUB) window.HXH_RELHUB(root, e);
  // حساب الظهور يمر على كل الفصول مرة واحدة، فيؤجَّل حتى تظهر الصفحة
  setTimeout(()=>journey(root, e), 60);
};
})();
