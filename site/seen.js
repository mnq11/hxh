/* من يظهر على الشاشة ومتى: من بصمات الأشخاص التي سمّاها الفريق (data/ep_seen.json، يكتبه scripts/build_seen.py).
   • صفحة الحلقة: خط زمني لكل شخصية، والضغط عليه يفتح الفيديو عند أقرب ظهور.
   • صفحة الشخصية: شريط الحلقات التي ظهرت فيها، بارتفاع عدد اللقطات. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, W=()=>window.HXH_WATCH; const esc=s=>X().esc(String(s));
let J=null, LP=null, BY=null; const TOP=10;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const cnt=(n,a,b,c,d)=>n===1?a:n===2?b:(n%100>=3&&n%100<=10)?n.toLocaleString('en')+' '+c:n.toLocaleString('en')+' '+d, shots=n=>cnt(n,'لقطة واحدة','لقطتان','لقطات','لقطة');
function load(){ return LP||(LP=fetch('data/ep_seen.json').then(r=>r.ok?r.json():null).catch(()=>null).then(j=>J=j)); }
/* [{id,n,s:[[بداية،نهاية]…]}] مرتبة بعدد اللقطات */
function of(n){ const e=J&&J.episodes[n]; if(!e) return []; return Object.keys(e[1]).map(k=>{ const v=e[1][k], s=[]; for(let i=1;i<v.length;i+=2) s.push([v[i],v[i+1]]); return {id:J.ids[k],n:v[0],s}; }).filter(o=>X().E[o.id]).sort((a,b)=>b.n-a.n); }
function byChar(){ if(BY) return BY; BY={}; Object.keys(J.episodes).forEach(n=>of(n).forEach(o=>(BY[o.id]=BY[o.id]||[]).push({ep:+n,n:o.n,t:o.s[0][0]}))); return BY; }
async function video(n){ try{ const w=W(); await w.load(); const m=w.man(); return !!(m&&m.episodes&&m.episodes[n]&&(m.episodes[n].mp4||m.episodes[n].mkv)); }catch(_){ return false; } }

function epHtml(n,vid,all){ const L=of(n); if(!L.length) return ''; const d=J.episodes[n][0], show=all?L:L.slice(0,TOP), st=d/4;
  return `<section class="seen" id="seen" aria-labelledby="seen-t"><h2 id="seen-t"><span>من يظهر على الشاشة</span><small class="cnt">${L.length}</small></h2>
    <p class="muted relnote">من لقطات الحلقة التي سمّاها الفريق، بلا ملخص الحلقة السابقة ولا مقدمة القادمة. ${vid?'اضغط على خط أي شخصية لينتقل الفيديو إلى أقرب ظهور لها.':''} قد تغيب لقطات ظهر فيها أصحابها من بعيد أو في الظل.</p>
    <ol class="sn-l">${show.map(o=>{ const t=esc(X().title(X().E[o.id])), bar=o.s.map(([a,b])=>`<i style="left:${(100*a/d).toFixed(2)}%;width:${Math.max(.35,100*(b-a)/d).toFixed(2)}%"></i>`).join(''), tip=`${t}: ${shots(o.n)}، أول ظهور عند ${fmt(o.s[0][0])}`;
      return `<li class="sn-r"><a class="sn-n" href="${X().href(o.id)}"><span class="who-th">${X().thumb(X().E[o.id],'who-img')}</span><span>${t}</span></a>${vid?`<button type="button" class="sn-b" data-id="${esc(o.id)}" aria-label="${tip}. انتقل إليه في الفيديو" title="${tip}">${bar}</button>`:`<span class="sn-b" role="img" aria-label="${tip}" title="${tip}">${bar}</span>`}<span class="sn-c">${shots(o.n)}</span></li>`; }).join('')}</ol>
    <p class="sn-x" dir="ltr" aria-hidden="true">${[0,1,2,3,4].map(i=>`<span>${fmt(st*i)}</span>`).join('')}</p>
    ${L.length>TOP?`<p><button type="button" class="btn" data-sn="all" aria-expanded="${!!all}">${all?'الأكثر ظهوراً فقط':`كل الشخصيات (${L.length})`}</button></p>`:''}</section>`; }
function wireEp(n,vid){ const s=D.getElementById('seen'); if(!s) return;
  s.addEventListener('click',ev=>{ const m=ev.target.closest('[data-sn]'); if(m){ const all=m.getAttribute('aria-expanded')!=='true', h=D.createElement('div'); h.innerHTML=epHtml(n,vid,all); s.replaceWith(h.firstChild); wireEp(n,vid); const b=D.querySelector('#seen [data-sn]'); if(b) b.focus({preventScroll:true}); return; }
    const b=ev.target.closest('button.sn-b'); if(!b) return; const o=of(n).find(z=>z.id===b.dataset.id), r=b.getBoundingClientRect(); let t=o.s[0][0];
    if(ev.detail){ const at=(ev.clientX-r.left)/r.width*J.episodes[n][0]; t=o.s.reduce((q,z)=>{ const k=at>=z[0]&&at<=z[1]?0:Math.min(Math.abs(at-z[0]),Math.abs(at-z[1])); return k<q.k?{k,t:k?z[0]:at}:q; },{k:1e9,t}).t; }   // لوحة المفاتيح تفتح أول ظهور
    const v=D.querySelector('main video'); if(!v){ location.hash='#/watch/'+n+'/'+Math.max(0,Math.floor(t)); return; }
    const go=()=>{ v.currentTime=Math.max(0,t); v.play().catch(()=>{}); }; if(v.readyState>=1) go(); else { v.addEventListener('loadedmetadata',go,{once:true}); if(v.preload==='none') v.load(); }
    (v.closest('.w-stage')||v).scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); }); }

function chHtml(id){ const L=byChar()[id]; if(!L) return ''; const M=Math.max(...L.map(o=>o.n)), at=new Map(L.map(o=>[o.ep,o])), tot=L.reduce((a,o)=>a+o.n,0), f=L[0], last=L[L.length-1], best=[...L].sort((a,b)=>b.n-a.n).slice(0,8).sort((a,b)=>a.ep-b.ep), ep=n=>X().href('Episode '+n+' (2011)');
  return `<section class="esec seen" id="seen" aria-labelledby="seen-t"><h2 id="seen-t"><span>على الشاشة في الأنمي</span><small class="cnt">${cnt(L.length,'حلقة واحدة','حلقتان','حلقات','حلقة')}</small></h2>
    <p class="muted relnote">${shots(tot)} سمّاها الفريق في أنمي 2011. ${L.length>1?`من <a data-ni="1" href="${ep(f.ep)}">الحلقة ${f.ep}</a> إلى <a data-ni="1" href="${ep(last.ep)}">الحلقة ${last.ep}</a>.`:`في <a data-ni="1" href="${ep(f.ep)}">الحلقة ${f.ep}</a>.`} الحلقتان 13 و26 غير متوفرتين للفحص.</p>
    <div class="sn-e" dir="ltr" title="اضغط على عمود لتفتح حلقته">${Array.from({length:148},(_,i)=>{ const o=at.get(i+1); return o?`<a href="${ep(i+1)}" tabindex="-1" title="الحلقة ${i+1}: ${shots(o.n)}"><i style="height:${Math.max(9,Math.round(100*Math.sqrt(o.n/M)))}%"></i></a>`:'<span></span>'; }).join('')}</div>
    <p class="sn-x" dir="ltr" aria-hidden="true"><span>1</span><span>37</span><span>74</span><span>111</span><span>148</span></p>
    ${L.length>1?`<p class="who-eps"><span class="muted">الأكثر ظهوراً فيها:</span> ${best.map(o=>`<a class="chip" data-ni="1" href="${ep(o.ep)}">الحلقة ${o.ep}: ${shots(o.n)}</a>`).join(' ')}</p>`:''}</section>`; }

async function render(){ const h=location.hash, mE=h.match(/^#\/e\/Episode(?:%20|\s)(\d+)(?:%20|\s)\(2011\)/), mC=!mE&&h.match(/^#\/e\/([^?]+)/); if(!mE&&!mC) return;
  await load(); if(!J||location.hash!==h) return;
  if(mE){ const n=+mE[1]; if(!J.episodes[n]) return; const vid=await video(n); if(location.hash!==h||D.getElementById('seen')) return; const host=D.querySelector('main section.chars')||D.querySelector('main .chap-read'); if(host){ host.insertAdjacentHTML('afterend',epHtml(n,vid)); wireEp(n,vid); } }
  else { let id; try{ id=decodeURIComponent(mC[1]); }catch(_){ id=mC[1]; } const e=X().E[id]; if(!e||e.ty!=='character'||D.getElementById('seen')) return; const host=D.getElementById('summary'); if(host) host.insertAdjacentHTML('afterend',chHtml(id)); } }
D.addEventListener('hxh:render',()=>{ render().catch(e=>console.warn('seen',e)); });
window.HXH_SEEN={load,of,ids:n=>of(n).map(o=>o.id)};
})();
