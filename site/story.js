/* القصة (#/story و#/story/المحطة): خريطة خيوط، كل خط شخصية، وتتلاصق الخطوط حين يجتمع أصحابها. لكل محطة مشهد مربوط بنصها.
   المحطات: story_data.js · الأركات: data/content.json · الرسم: ability_scenes.js · التحكم: NEN_UI.mount · درع الحرق: ux.js يستدعي HXH_STORY.shield */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, S=window.STORY, ST=S.st, W=S.who, IDS=Object.keys(W), COL=['--enh','--emi','--tra','--con','--man','--spe','--accent'];
const esc=s=>X().esc(String(s)), arc=a=>X().C.arcs[X().ARC_ORDER[a]], arcUrl=a=>'#/arc/'+X().enc(X().ARC_ORDER[a]), sname=a=>arc(a).ar.replace(/^أرك\s+/,''), reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const thumb=id=>{ const e=X().E[id], t=e?X().thumb(e,'who-img'):''; return `<span class="who-th">${t}</span>`; };
/* أين كل شخصية في كل محطة */
const G=ST.map(s=>s.g.split('/').map(g=>{ const i=g.indexOf(' '); return {m:[...g.slice(0,i)],l:g.slice(i+1)}; })); const has=(i,c)=>G[i].some(g=>g.m.includes(c));
let cur=0, who='', idea='', shield=-1, open=false, play=0, eps=null;
const readShield=()=>{ try{ const v=JSON.parse(localStorage.getItem('hxh_shield')); return Number.isInteger(v)&&v>=0&&v<7?v:-1; }catch(_){ return -1; } };
const veiled=i=>shield>=0&&!open&&ST[i].a>shield, on=i=>(!who||has(i,who))&&(!idea||ST[i].w[idea]), path=()=>ST.map((_,i)=>i).filter(on);
const num=(n,one,two,few,acc)=>n===1?one:n===2?two:n%100>=3&&n%100<=10?`${n} ${few}`:`${n} ${acc}`, stN=n=>num(n,'محطة واحدة','محطتان','محطات','محطة');
const range=(a,b,one,many)=>a===b?`${one} ${a}`:`${many} ${a}–${b}`;
/* حلقات 2011 التي تقتبس فصول المحطة */
function episodes(s){ if(!eps) eps=Object.values(X().E).filter(e=>e.ty==='episode'&&Array.isArray(e.adapted)&&e.adapted.length); /* أطول سلسلة متصلة؛ فالمشاهد المستعادة تقتبس فصولاً قديمة في حلقات بعيدة */
  const R=[]; eps.map(e=>[e.number,e.adapted.filter(n=>n>=s.c[0]&&n<=s.c[1]).length]).filter(q=>q[1]).sort((a,b)=>a[0]-b[0]).forEach(q=>{ const l=R[R.length-1]; if(l&&q[0]-l.b<=2){ l.b=q[0]; l.w+=q[1]; } else R.push({a:q[0],b:q[0],w:q[1]}); }); const r=R.sort((x,y)=>y.w-x.w||x.a-y.a)[0]; return r?[r.a,r.b]:null; }

/* ───── الخريطة ───── */
const H=300, TOP=34, home=c=>IDS.indexOf(c);
/* مواضع الخطوط عمودياً: كل مجموعة قرب موضعها الأصلي، وبين المجموعات مسافة أكبر مما داخلها */
const LANE=G.map(gs=>{ const L=gs.map(g=>{ const h=(g.m.length-1)*.62; return {g,h,y:g.m.reduce((s,m)=>s+home(m),0)/g.m.length-h/2}; }).sort((a,b)=>a.y-b.y);
  for(let i=1;i<L.length;i++) L[i].y=Math.max(L[i].y,L[i-1].y+L[i-1].h+1.15); let lim=8; for(let i=L.length-1;i>=0;i--){ L[i].y=Math.min(L[i].y,lim-L[i].h); lim=L[i].y-1.15; }
  const o={}; L.forEach(z=>z.g.m.slice().sort((a,b)=>home(a)-home(b)).forEach((m,j)=>o[m]=Math.max(0,z.y)+j*.62)); return o; });
let cw=22, MW=0; const px=i=>MW-(i+.5)*cw, py=(i,c)=>TOP+16+LANE[i][c]*((H-TOP-34)/8);
function mapSvg(){ const box=D.getElementById('st-map'), w=box.clientWidth; cw=Math.max(w<700?30:17,w/ST.length); MW=cw*ST.length; let o='';
  for(let a=0;a<7;a++){ const f=ST.findIndex(s=>s.a===a), n=ST.filter(s=>s.a===a).length, x=MW-(f+n)*cw; o+=`<g class="a" data-i="${f}"><rect x="${x}" y="0" width="${n*cw}" height="${H}" class="b${a%2}"/><rect x="${x+1}" y="0" width="${n*cw-2}" height="4" fill="var(${COL[a]})"/><text x="${x+n*cw/2}" y="21">${esc(n*cw<92&&a===5?'الانتخاب':n*cw<92&&a===1?'الحلبة':sname(a).replace('انتخاب الرئيس الثالث عشر','الانتخاب'))}</text></g>`; }
  o+=`<rect id="st-c" y="28" width="${cw}" height="${H-28}"/>`;
  IDS.forEach(c=>{ const at=ST.map((_,i)=>i).filter(i=>has(i,c)); let d='', f=''; at.forEach((i,k)=>{ const x=px(i),y=py(i,c); if(!k){ d+=`M${x} ${y}`; return; } const p=at[k-1], x0=px(p), y0=py(p,c), m=(x+x0)/2; const seg=`C${m} ${y0} ${m} ${y} ${x} ${y}`; if(i-p>1){ f+=`M${x0} ${y0}${seg}`; d+=`M${x} ${y}`; } else d+=seg; }); const z=at[at.length-1], dot=at.map((i,k)=>((k===0||i-at[k-1]>1)&&(k===at.length-1||at[k+1]-i>1))||k===0||k===at.length-1?`<circle cx="${px(i)}" cy="${py(i,c)}" r="3.4"/>`:'').join(''); o+=`<g class="t" data-c="${c}" style="--c:${W[c][2]}"><path class="g" d="${f}"/><path d="${d}"/>${dot}${(c==='m'||c==='n')?`<circle cx="${px(z)}" cy="${py(z,c)}" r="6" class="e"/>`:''}</g>`; });
  o+=`<g id="st-k"></g><g id="st-v"></g><g id="st-f"></g>`; ST.forEach((s,i)=>o+=`<rect class="h" data-i="${i}" x="${MW-(i+1)*cw}" y="28" width="${cw}" height="${H-28}"><title>${esc(veiled(i)?'محطة مخفية':s.t)}</title></rect>`);
  box.innerHTML=`<svg width="${MW}" height="${H}" viewBox="0 0 ${MW} ${H}" aria-hidden="true">${o}</svg>`; paint(true); }
const FC={}; function faceIn(c){ if(FC[c]!==undefined) return; FC[c]=null; window.HXH_FACE(W[c][0],im=>{ FC[c]=im; if(D.getElementById('st-f')) faces(); }); }
function faces(){ const f=D.getElementById('st-f'); if(!f) return; if(veiled(cur)){ f.innerHTML=''; return; } const R=cw<20?10.5:12; f.innerHTML=G[cur].flatMap(g=>g.m).map(c=>{ const im=FC[c], x=px(cur), y=py(cur,c); faceIn(c); let p=''; if(im){ const iw=im.naturalWidth, ih=im.naturalHeight, b=im.crop||(ih<iw*1.25?[.5,.48,.74]:[.5,.36,.74]), q=Math.min(b[2]*iw,ih), sx=Math.max(0,Math.min(iw-q,b[0]*iw-q/2)), sy=Math.max(0,Math.min(ih-q,b[1]*ih-q/2)); p=`<clipPath id="stc${c}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath><g clip-path="url(#stc${c})"><svg x="${x-R}" y="${y-R}" width="${R*2}" height="${R*2}" viewBox="${sx} ${sy} ${q} ${q}"><image href="${esc(im.src)}" width="${iw}" height="${ih}"/></svg></g>`; } return `<circle cx="${x}" cy="${y}" r="${R}" fill="#1d1a29"/>${p}<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${W[c][2]}" stroke-width="2.4"/><text x="${x+(cur<3?-1:1)*(R+5)}" y="${y+4}" class="nm ${cur<3?'l':''}">${esc(W[c][1].split(' ')[0])}</text>`; }).join(''); }
function paint(jump){ const box=D.getElementById('st-map'); if(!box||!box.firstChild) return; const svg=box.firstChild; svg.querySelector('#st-c').setAttribute('x',MW-(cur+1)*cw); svg.classList.toggle('f',!!who); svg.querySelectorAll('.t').forEach(t=>t.classList.toggle('on',t.dataset.c===who)); svg.querySelector('#st-k').innerHTML=who||idea?path().map(i=>`<rect x="${MW-(i+1)*cw+2}" y="${H-9}" width="${cw-4}" height="5" rx="2"/>`).join(''):''; const vi=shield>=0&&!open?ST.findIndex(s=>s.a>shield):-1; svg.querySelector('#st-v').innerHTML=vi>=0?`<rect x="0" y="28" width="${MW-vi*cw}" height="${H-28}"/><text x="${(MW-vi*cw)/2}" y="${H/2+20}">بعد الأرك الذي وصلت إليه</text>`:''; faces();
  if(MW>box.clientWidth+2){ const x=px(cur), r=box.getBoundingClientRect(), s=svg.getBoundingClientRect(), at=s.left+x-r.left; if(jump||at<60||at>r.width-60) box.scrollBy({left:at-r.width/2,behavior:jump||reduced()?'auto':'smooth'}); } }

/* ───── المحطة ───── */
function scene(s){ const sc=window.ABILITY_SCENE.make({u:'',n:s.i},{s:s.s}); sc.look(window.NEN_DRAW.css(COL[s.a]),null); return sc; }
function station(sc){ const s=ST[cur], P=path(), k=P.indexOf(cur), pv=P.filter(i=>i<cur).pop(), nx=P.find(i=>i>cur), e=episodes(s), cv=veiled(cur);
  const go=(i,c,t)=>i===undefined?'<span></span>':`<a class="ng-go ${c}" href="#/story/${ST[i].i}" data-i="${i}"><small>${t}</small><b>${esc(veiled(i)?'محطة مخفية':ST[i].t)}</b></a>`;
  const head=`<header><p class="ng-k"><a href="${arcUrl(s.a)}">${esc(arc(s.a).ar)}</a><span>${esc(range(s.c[0],s.c[1],'الفصل','الفصول'))}</span></p><h2>${esc(s.t)}</h2><p class="ng-g">${esc(s.p)}</p></header>`, nav=`<nav class="ng-pn" aria-label="المحطة السابقة والتالية">${go(pv,'p','السابقة')}${go(nx,'n','التالية')}</nav>`;
  if(cv) return `<article class="card ng-art st-a" tabindex="-1" style="--tc:var(${COL[s.a]})"><header><p class="ng-k"><a href="${arcUrl(s.a)}">${esc(arc(s.a).ar)}</a></p><h2>محطة مخفية</h2></header><p>هذه المحطة بعد الأرك الذي حددته في درع الحرق: ${esc(arc(shield).ar)}.</p><p><button type="button" class="btn primary" data-open="1">أظهر ما بعد أركي</button></p>${nav}</article>`;
  return `<article class="card ng-art st-a" tabindex="-1" style="--tc:var(${COL[s.a]})">${head}
   ${idea&&s.w[idea]?`<p class="st-w"><b>${esc(S.ideas[idea][0])}:</b> ${esc(s.w[idea])}</p>`:''}
   <div class="ng-lab"><div class="ng-stage"><canvas role="img" aria-label="مشهد: ${esc(s.t)}"></canvas><div class="ng-dom" hidden></div></div><p class="ng-say" role="status" aria-live="polite"></p><div class="ng-met"></div><div class="ng-ctl"></div></div>
   <div class="ng-read"><div><p class="ng-t">ما الذي حدث <small>اضغط العبارات التي تحتها خط لترى مشهدها</small></p><div class="ng-text">${window.AB_UI.textHtml(s.x,sc.links())}</div>
    <p class="st-l"><a class="btn" href="#/read/${s.c[0]}">اقرأ من الفصل ${s.c[0]}</a>${e?`<a class="btn" href="#/watch/${e[0]}">${e[0]===e[1]?`شاهد الحلقة ${e[0]}`:`شاهد الحلقات ${e[0]}–${e[1]}`}</a>`:'<span class="muted">لم يصل أنمي 2011 إلى هذه الأحداث.</span>'}</p></div>
    <div class="st-g"><p class="ng-t">أين الجميع الآن؟</p>${G[cur].map(g=>`<div><span class="st-th">${g.m.map(c=>`<a href="${X().href(W[c][0])}" title="${esc(W[c][1])}" aria-label="${esc(W[c][1])}" style="--c:${W[c][2]}">${thumb(W[c][0])}</a>`).join('')}</span><p><b>${g.m.map(c=>esc(W[c][1])).join(' و')}</b>${esc(g.l)}</p></div>`).join('')}</div></div>
   ${who||idea?`<p class="st-pos">${who?`محطات ${esc(W[who][1])}`:''}${who&&idea?' في فكرة ':''}${idea?`«${esc(S.ideas[idea][0])}»`:''}: ${k>=0?`${k+1} من ${P.length}`:`${stN(P.length)}، وهذه ليست منها`}</p>`:''}${nav}</article>`; }
function show(i,o){ o=o||{}; cur=i; const s=ST[i], root=D.getElementById('st-s'); if(!root) return; D.title=veiled(i)?'القصة':s.t+' — القصة'; const sc=scene(s); root.innerHTML=station(sc); if(!veiled(i)) window.NEN_UI.mount(root.firstElementChild,{id:s.i},{l:sc.links()},sc); const r=D.getElementById('st-r'); r.value=i; r.setAttribute('aria-valuetext',veiled(i)?'محطة مخفية':s.t); D.getElementById('st-n').textContent=`المحطة ${i+1} من ${ST.length}`; paint(); buttons();
  if(o.top){ const y=root.getBoundingClientRect().top; if(y<70||y>innerHeight*.7) scrollTo({top:Math.max(0,y+scrollY-84),behavior:'auto'}); root.firstElementChild.focus({preventScroll:true}); } }
function buttons(){ const P=path(); D.getElementById('st-p').disabled=!P.some(i=>i<cur); D.getElementById('st-x').disabled=!P.some(i=>i>cur); const b=D.getElementById('st-y'); b.textContent=play?'أوقف':'شغّل القصة'; b.setAttribute('aria-pressed',!!play); }
function filters(){ const C=D.getElementById('st-w'); C.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===who)); C.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===idea)); D.getElementById('st-d').textContent=idea?S.ideas[idea][1]+` تجدها في ${stN(path().length).replace('محطتان','محطتين')} على الخريطة.`:who?`خط ${W[who][1]} وحده مضاء. السابقة والتالية تتبعان محطاته.`:'كل خط شخصية. حين تتلاصق الخطوط فأصحابها في مكان واحد، والخط المتقطع غياب.'; }

/* ───── الأركات بأحجامها ───── */
function arcs(){ const E=Object.values(X().E), O=X().ARC_ORDER, R=O.map(a=>{ const n=t=>E.filter(e=>e.ty===t&&e.arc===a&&e.number!=null).map(e=>e.number).sort((x,y)=>x-y); return {c:n('chapter'),e:n('episode')}; }), mx=Math.max(...R.map(r=>r.c.length)); const span=v=>v.length?`${v[0]}–${v[v.length-1]}`:'';
  return `<ol class="st-ar">${R.map((r,i)=>`<li><a href="${arcUrl(i)}" style="--tc:var(${COL[i]})">${X().E[O[i]]?X().thumb(X().E[O[i]],'st-im'):''}<span class="st-an"><b>${esc(arc(i).ar)}</b>${esc(arc(i).tagline)}</span><span class="st-b"><span><i style="width:${100*r.c.length/mx}%"></i></span><em>${r.c.length} فصلاً <small>(${span(r.c)})</small></em><span>${r.e.length?`<i class="e" style="width:${100*r.e.length/mx}%"></i>`:''}</span><em>${r.e.length?`${r.e.length} ${r.e.length<11?'حلقات':'حلقة'} <small>(${span(r.e)})</small>`:'لا حلقات في أنمي 2011'}</em></span></a></li>`).join('')}</ol>`; }

/* ───── أيهما حدث أولاً؟ ───── */
function quiz(){ const Q=D.getElementById('st-q'), O=()=>ST.map((_,i)=>i).filter(i=>shield<0||open||ST[i].a<=shield); let a=0,b=0,ans=-1,ok=0,n=0; const f=D.getElementById('st-qb');
  const pick=()=>{ const L=O(); let x,y,t=0; do{ x=L[Math.random()*L.length|0]; y=L[Math.random()*L.length|0]; t++; }while((x===y||Math.abs(x-y)<2||Math.abs(x-y)>12)&&t<400); a=x; b=y; ans=-1; draw(); };
  const draw=()=>{ const first=Math.min(a,b), last=Math.max(a,b); f.innerHTML=`<div class="st-2">${[a,b].map(i=>`<button type="button" data-v="${i}"${ans>=0?' disabled':''} class="${ans<0?'':i===first?'ok':i===ans?'no':''}">${esc(ST[i].t)}${ans>=0?`<small>${esc(sname(ST[i].a))}، ${esc(range(ST[i].c[0],ST[i].c[1],'الفصل','الفصول'))}</small>`:''}</button>`).join('')}</div><p class="st-e">${ans>=0?`<b>${ans===first?'صحيح.':'العكس.'}</b> بين الحدثين ${num(ST[last].c[0]-ST[first].c[0],'فصل واحد','فصلان','فصول','فصلاً')}. نتيجتك ${ok} من ${n}.`:'اختر الحدث الأقدم.'}</p><button type="button" class="btn${ans>=0?' primary':''}" data-n="1">حدثان آخران</button>`; };
  Q.addEventListener('click',ev=>{ const t=ev.target.closest('button'); if(!t) return; if(t.dataset.n){ pick(); f.querySelector('[data-v]').focus({preventScroll:true}); } else if(t.dataset.v&&ans<0){ ans=+t.dataset.v; n++; if(ans===Math.min(a,b)) ok++; draw(); f.querySelector('[data-n]').focus({preventScroll:true}); } }); Q.pick=pick; pick(); }

/* ───── الصفحة ───── */
function stop(){ clearInterval(play); play=0; if(D.getElementById('st-y')) buttons(); }
function view(id){ shield=readShield(); stop(); const C=X().C, at=ST.findIndex(s=>s.i===id); who=''; idea=''; cur=at<0?0:at;
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › القصة</div>
  <div class="ng-top"><h1>قصة هنتر × هنتر</h1><p class="lead">فتى يخرج ليبحث عن أبيه، فيمتد طريقه 420 فصلاً. هذه القصة كلها في ${ST.length} محطة: من كان مع من، وأين، وما الذي تغيّر.</p></div>
  <section class="ng-lab st-m" aria-label="خريطة خيوط القصة">
   <div id="st-w"><div role="group" aria-label="اتبع شخصية"><span class="ng-cl">اتبع شخصية</span><div class="ng-seg">${IDS.slice().sort((a,b)=>'gkrlhsjnm'.indexOf(a)-'gkrlhsjnm'.indexOf(b)).map(c=>`<button type="button" data-c="${c}" aria-pressed="false" style="--tc:${W[c][2]}" class="tc">${esc(W[c][1])}</button>`).join('')}</div></div>
   <div role="group" aria-label="أو فكرة"><span class="ng-cl">أو فكرة تقوم عليها القصة</span><div class="ng-seg">${Object.entries(S.ideas).map(([k,v])=>`<button type="button" data-k="${k}" aria-pressed="false">${esc(v[0])}</button>`).join('')}</div></div><p id="st-d" role="status" aria-live="polite"></p></div>
   <div id="st-map"></div>
   <div class="st-t"><button type="button" class="btn" id="st-p">السابقة</button><input type="range" id="st-r" min="0" max="${ST.length-1}" value="0" aria-label="المحطة"><button type="button" class="btn" id="st-x">التالية</button><span id="st-n"></span><button type="button" class="btn primary" id="st-y" aria-pressed="false">شغّل القصة</button></div></section>
  <div id="st-s"></div>
  <section class="st-sec"><h2>سبعة أركات بأحجامها</h2><p class="nx-in">طول الشريط عدد الفصول، وتحته عدد حلقات أنمي 2011. اضغط الأرك لتفتح صفحته.</p>${arcs()}</section>
  <section class="st-sec" id="st-q"><h2>أيهما حدث أولاً؟</h2><p class="nx-in">حدثان من القصة. رتّبهما من ذاكرتك.</p><div id="st-qb"></div></section>
  <p class="note">ملخصات بصياغة عربية مستقلة اعتماداً على Hunterpedia، حتى الفصل 420. المشاهد رسوم توضيحية وليست لقطات من القصة. الموقع يحوي حرقاً كاملاً، ويمكنك إخفاء ما بعد أركك من زر «درع الحرق» أعلى الصفحة.</p>`);
  const url=()=>'#/story/'+ST[cur].i, go=(i,push,top)=>{ if(i===undefined||i<0) return; if(push) X().setHash('#/story/'+ST[i].i,{},true); show(i,{top}); };
  const M=D.getElementById('st-map'), step=d=>{ const P=path(); return d>0?P.find(i=>i>cur):P.filter(i=>i<cur).pop(); };
  mapSvg(); filters(); show(cur); quiz();
  if('ResizeObserver' in window){ let w=M.clientWidth; const ro=new ResizeObserver(()=>{ if(!M.isConnected){ ro.disconnect(); return; } if(Math.abs(M.clientWidth-w)>2){ w=M.clientWidth; mapSvg(); } }); ro.observe(M); }
  M.addEventListener('click',ev=>{ const t=ev.target.closest('[data-i]'); if(t){ stop(); go(+t.dataset.i,true); } });
  D.getElementById('st-w').addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return; if(b.dataset.c) who=who===b.dataset.c?'':b.dataset.c; else idea=idea===b.dataset.k?'':b.dataset.k; filters(); const P=path(); if(P.length&&!P.includes(cur)){ const n=P.find(i=>i>cur); go(n===undefined?P[P.length-1]:n,false); X().setHash(url(),{},false); } else show(cur); });
  D.getElementById('st-p').addEventListener('click',()=>{ stop(); go(step(-1),true); }); D.getElementById('st-x').addEventListener('click',()=>{ stop(); go(step(1),true); });
  const R=D.getElementById('st-r'); R.addEventListener('input',()=>{ stop(); show(+R.value); }); R.addEventListener('change',()=>X().setHash(url(),{},false));
  D.getElementById('st-y').addEventListener('click',()=>{ if(play){ stop(); return; } const tick=()=>{ if(!M.isConnected){ stop(); return; } const n=step(1); if(n===undefined||veiled(n)){ stop(); return; } show(n); X().setHash(url(),{},false); }; play=setInterval(tick,11500); if(step(1)===undefined){ const P=path(); show(P[0]); } buttons(); });
  D.getElementById('st-s').addEventListener('click',ev=>{ if(ev.target.closest('[data-open]')){ open=true; mapSvg(); show(cur); D.getElementById('st-q').pick(); return; } if(play&&ev.target.closest('.ng-ctl,.ng-text')) stop(); const a=ev.target.closest('a[data-i]'); if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.button) return; ev.preventDefault(); stop(); go(+a.dataset.i,true,true); });
}
window.HXH_STORY={shield(){ const v=readShield(); if(v===shield) return; shield=v; open=false; const q=D.getElementById('st-q'); if(!q) return; mapSvg(); show(cur); q.pick(); }};
window.EXTRA=window.EXTRA||{}; window.EXTRA.story=async id=>view(id);
})();
