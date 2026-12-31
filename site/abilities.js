/* كتالوج القدرات التفاعلي (#/abilities/الشخصية/القدرة): لكل قدرة لوح قصصي متحرك مربوط بعبارات نصها.
   النص: data/lore.json · الألواح: abilities_data1.js و abilities_data2.js · الرسم: ability_scenes.js · التحكم: nen_guide.js (NEN_UI.mount) */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, SEEN='hxh_ab_seen', N=window.NEN_DRAW; let L=null, A=[], cur=null, flt={q:'',t:''};
const esc=s=>X().esc(String(s)), E=id=>X().E[id], nm=u=>E(u)?X().title(E(u)):u, key=a=>a.u+'|'+a.n, url=a=>'#/abilities/'+X().enc(a.u)+'/'+X().enc(a.n);
const board=a=>window.ABILITY_BOARD[key(a)]||window.ABILITY_BOARD[a.n];
const seen=()=>{ try{ return new Set(JSON.parse(localStorage.getItem(SEEN)||'[]')); }catch(_){ return new Set(); } };
const mark=k=>{ const s=seen(); if(s.has(k)) return; s.add(k); try{ localStorage.setItem(SEEN,JSON.stringify([...s])); }catch(_){} };
const imp=u=>{ const e=E(u); return e?(e.ar?10000:0)+(e.ni||0):0; };
const tag=t=>`<span class="tag nen" style="background:var(${N.VAR[t]})">${N.AR[t]}</span>`;
const thumb=u=>{ const e=E(u), t=e?X().thumb(e,'who-img'):''; return t?`<span class="who-th">${t}</span>`:''; };
async function load(){ if(L) return; const r=await fetch('data/lore.json'); if(!r.ok) throw new Error('lore.json'); L=await r.json(); const us=[...new Set(L.abilities.map(a=>a.u))].sort((x,y)=>imp(y)-imp(x)||x.localeCompare(y)); A=us.flatMap(u=>L.abilities.filter(a=>a.u===u)); }
/* موضع الوجه في صورة الشخصية حين لا يكفي القص الافتراضي: مركز س، مركز ص، عرض (نِسب) */
const CROP=Object.fromEntries('Abengane .5 .3 .42|Baise .5 .38 .5|Bat .5 .35 .55|Beyond Netero .49 .35 .38|Bill .5 .42 .6|Bloster .5 .35 .5|Bonolenov Ndongo .5 .42 .65|Chimera Ant Queen .5 .14 .3|Chrollo Lucilfer .62 .47 .72|Cluck .46 .68 .5|Dogman .44 .35 .6|Feitan Portor .52 .4 .7|Furykov .5 .32 .4|Gateaume .5 .4 .4|Gel .5 .45 .6|Genthru .45 .45 .65|Gido .5 .38 .7|Gotoh .78 .42 .32|Hina .5 .42 .7|Hollow .5 .32 .6|Ikalgo .5 .45 .55|Kalluto Zoldyck .5 .5 .6|Knov .5 .36 .5|Koala .5 .2 .75|Leech .55 .33 .7|Leol .5 .4 .6|Leorio Paradinight .5 .33 .45|Longhi .47 .28 .42|Luini .5 .36 .5|Lynch Fullbokko .37 .28 .42|Machi Komacine .6 .45 .65|Maor .5 .28 .42|Melody .5 .45 .45|Menthuthuyoupi .5 .3 .45|Montreux .47 .42 .55|Nanika .5 .42 .45|Neferpitou .53 .42 .5|Neon Nostrade .5 .18 .42|Ortho Siblings .5 .35 .65|Owl .55 .5 .6|Padaille .5 .4 .5|Pirate boxer .5 .33 .5|Porcupine .5 .25 .8|Razor .5 .1 .45|Renko .45 .4 .4|Sadaso .62 .45 .5|Saiyu .5 .36 .55|Shachmono Tocino .5 .36 .6|Shizuku Murasaki .5 .44 .65|Silva Zoldyck .5 .5 .6|Small Beetle .5 .36 .6|Tokarine .5 .27 .55|Tsubone .5 .16 .7|Tserriednich Hui Guo Rou .5 .42 .55|Tuffdy .58 .33 .38|Vict .5 .4 .5|Vincent .5 .35 .45|Welfin .7 .4 .55|Worm .5 .15 .42|Yushohi .53 .16 .35|Zakuro Custard .47 .26 .45|Zazan .5 .15 .45'.split('|').map(s=>{ const m=s.match(/^(.*?) (\.\d+) (\.\d+) (\.\d+)$/); return [m[1],[+m[2],+m[3],+m[4]]]; }));
/* وجه الشخصية للمشهد: النسخة المحلية ثم الويكي */
function face(u,cb){ const e=E(u), h=e?X().thumb(e,''):''; if(!h) return; const t=D.createElement('template'); t.innerHTML=h; const m=t.content.querySelector('img'); if(!m) return; const im=new Image(); im.crop=CROP[u]; im.referrerPolicy='no-referrer'; im.onload=()=>cb(im); im.onerror=()=>{ const r=m.dataset.r; if(r&&im.src!==r){ im.onerror=null; im.src=r; } }; im.src=m.getAttribute('src'); }
const pass=a=>(!flt.t||(flt.t==='none'?!a.ty.length:a.ty.includes(flt.t)))&&(!flt.q||X().norm([a.n,a.ar,a.u,nm(a.u),a.note,a.l||''].join(' ')).includes(X().norm(flt.q)));
/* العبارات المربوطة داخل النص */
function textHtml(note,links){ const R=[]; links.forEach(([p],i)=>{ const at=note.indexOf(p); if(at<0) return; const q=R.find(r=>r.a===at&&r.b===at+p.length); if(q){ q.i.push(i); return; } if(R.some(r=>at<r.b&&at+p.length>r.a)) return; R.push({a:at,b:at+p.length,i:[i]}); }); R.sort((x,y)=>x.a-y.a); let o='',z=0; R.forEach(r=>{ o+=esc(note.slice(z,r.a))+`<span class="ng-s" role="button" tabindex="0" aria-pressed="false" data-l="${r.i.join(',')}">${esc(note.slice(r.a,r.b))}</span>`; z=r.b; }); return o+esc(note.slice(z)); }
function facts(a){ const F=[], e=E(a.u), own=e&&e.nen, lent=/مستعارة|مسروقة|سرقها|«سرقها»|ورثها/.test(a.note);
  F.push(['نوع القدرة',a.ty.length?a.ty.map(tag).join(' '):'<span class="muted">غير محدد في المصدر</span>']);
  if(own&&N.VAR[own]) F.push(['نوع صاحبها',tag(own)]);
  if(own&&N.VAR[own]&&own!=='Specialization'&&!lent){ const T=a.ty.filter(t=>t!=='Specialization'); if(T.length) F.push(['إتقانه لنوعها',T.map(t=>`${N.AR[t]} ${t===own?100:N.pct(own,t)}٪`).join('، ')]); }
  if(a.r) F.push(['بالرومانجي',`<span dir="ltr">${esc(a.r)}</span>`]); if(a.l) F.push(['المعنى الحرفي',`<span dir="ltr">${esc(a.l)}</span>`]);
  const o=A.filter(b=>b.n===a.n&&b.u!==a.u); if(o.length) F.push(['يستعملها أيضاً',o.slice(0,5).map(b=>`<a href="${url(b)}" data-k="${esc(key(b))}">${esc(nm(b.u))}</a>`).join('، ')+(o.length>5?` و${o.length-5} غيرهم`:'')]);
  return `<dl class="ng-f">${F.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl>`; }
function article(a,sc,links){ const V=A.filter(pass), W=V.includes(a)?V:A, i=W.indexOf(a), p=W[i-1], n=W[i+1], mates=A.filter(b=>b.u===a.u&&b!==a), vw=(L.vows.items||[]).filter(v=>v.us.includes(a.u)&&v.n===a.n&&v.t!==a.note);
  const go=(b,c,t)=>b?`<a class="ng-go ${c}" href="${url(b)}" data-k="${esc(key(b))}"><small>${t}</small><b>${esc(b.ar)}</b></a>`:'<span></span>';
  return `<article class="card ng-art" id="ab" tabindex="-1">
    <header><p class="ng-k"><a class="sp-c" href="${X().href(a.u)}">${thumb(a.u)}<span>${esc(nm(a.u))}</span></a> <span>${i+1} من ${W.length}</span></p><h2>${esc(a.ar)} <span dir="ltr">${esc(a.n)}</span></h2></header>
    <div class="ng-lab"><div class="ng-stage"><canvas role="img" aria-label="مشهد يشرح قدرة ${esc(a.ar)}"></canvas><div class="ng-dom" hidden></div></div><p class="ng-say" role="status" aria-live="polite"></p><div class="ng-met"></div><div class="ng-ctl"></div></div>
    <div class="ng-read"><div><p class="ng-t">الشرح${links.some(l=>a.note.includes(l[0]))?' <small>اضغط العبارات التي تحتها خط لترى معناها في المشهد</small>':''}</p><div class="ng-text">${textHtml(a.note,links)}</div>${vw.length?`<div class="ab-vow"><p class="ng-t">الشرط أو الثمن</p>${vw.map(v=>`<p>${esc(v.t)}</p>`).join('')}<a href="#/vows/${vw[0].c}/${X().enc(vw[0].us[0]+'|'+vw[0].n)}">شاهد الشرط في مشهد بحالتين</a></div>`:''}</div>${facts(a)}</div>
    ${mates.length?`<div class="ng-mix"><span class="ng-t">قدرات أخرى لـ${esc(nm(a.u))}</span>${mates.map(b=>`<a href="${url(b)}" data-k="${esc(key(b))}">${esc(b.ar)}</a>`).join('')}</div>`:''}
    <nav class="ng-pn" aria-label="القدرة السابقة والتالية">${go(p,'p','السابقة')}${go(n,'n','التالية')}</nav></article>`; }
function drawNav(){ const s=seen(), V=A.filter(pass), el=D.getElementById('ngnav'); let u=''; el.innerHTML=V.length?`<ul class="ab-l">${V.map(a=>{ const h=a.u!==u?`<li class="ab-u">${thumb(a.u)}<span>${esc(nm(a.u))}</span></li>`:''; u=a.u; return h+`<li><a href="${url(a)}" data-k="${esc(key(a))}"${a===cur?' aria-current="page"':''} class="${s.has(key(a))?'seen':''}">${a.ty.length?a.ty.map(t=>`<i style="background:var(${N.VAR[t]})"></i>`).join(''):'<i class="no"></i>'}${esc(a.ar)}</a></li>`; }).join('')}</ul>`:'<p class="muted">لا نتائج. جرّب كلمة أقصر أو نوعاً آخر.</p>';
  D.getElementById('ncnt').textContent=flt.q||flt.t?`${V.length} من ${A.length} قدرة`:''; const c=el.querySelector('[aria-current]'); if(c) el.scrollTop=Math.max(0,c.offsetTop-el.clientHeight/2); const b=D.getElementById('ngpr'); b.style.width=100*Math.min(1,s.size/A.length)+'%'; b.parentNode.setAttribute('aria-label',`شاهدت ${s.size} من ${A.length} قدرة`); }
function show(a,move){ cur=a; mark(key(a)); D.title=`${a.ar} — القدرات`; const B=board(a), sc=window.ABILITY_SCENE.make(a,B), links=sc.links(); const l=D.getElementById('ablist'); l.innerHTML=article(a,sc,links); drawNav(); D.getElementById('ngsel').value=key(a);
  sc.look(a.ty.length?N.css(N.VAR[a.ty[0]]):'#ffd76a',null); face(a.u,im=>sc.setFace(im)); window.NEN_UI.mount(l.firstElementChild,{id:key(a)},{l:links},sc);
  if(move){ const r=l.firstElementChild, y=r.getBoundingClientRect().top; if(y<70||y>innerHeight*.6) scrollTo({top:Math.max(0,y+scrollY-84),behavior:'auto'}); r.focus({preventScroll:true}); } }
async function view(u,n){
  await load(); const H=X().parseHash(); flt={q:H.q.q||'',t:H.q.type||''}; const a0=A.find(a=>a.u===u&&(!n||a.n===n)), first=a0||A.find(pass)||A[0]; const cnt=t=>L.abilities.filter(a=>t==='none'?!a.ty.length:a.ty.includes(t)).length;
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/nen">نظام النن</a> › القدرات</div>
  <div class="ng-top"><h1>كتالوج القدرات</h1><p class="lead">${A.length} قدرة لـ ${new Set(A.map(a=>a.u)).size} شخصية، ولكل قدرة مشهد يريك كيف تعمل خطوة بخطوة.</p></div>
  <div class="ab-ty" role="group" aria-label="رشّح بنوع النن"><button type="button" data-t="" aria-pressed="${!flt.t}">الكل</button>${N.RING.map(t=>`<button type="button" data-t="${t}" style="--tc:var(${N.VAR[t]})" aria-pressed="${flt.t===t}">${N.AR[t]} <span>${cnt(t)}</span></button>`).join('')}<button type="button" data-t="none" aria-pressed="${flt.t==='none'}">غير محدد <span>${cnt('none')}</span></button></div>
  <div class="ng"><aside class="ng-nav"><div class="ng-find"><input id="nq" type="search" placeholder="ابحث بالقدرة أو الشخصية…" aria-label="ابحث باسم القدرة أو الشخصية" value="${esc(flt.q)}" autocomplete="off"><p class="muted" id="ncnt" role="status" aria-live="polite"></p></div><div class="ng-pr" role="img"><i id="ngpr"></i></div><select id="ngsel" aria-label="انتقل إلى قدرة"></select><nav id="ngnav" aria-label="القدرات"></nav></aside><div class="ng-main" id="ablist"></div></div>
  <p class="note">الشروح مكتوبة بصياغة عربية مستقلة اعتماداً على Hunterpedia. المشاهد رسوم توضيحية للفكرة وليست لقطات من القصة، والمقاييس توضيحية إلا ما ذكره النص. انظر أيضاً <a href="#/nen-guide">موسوعة النن</a> و<a href="#/vows">الشروط والقيود</a>.</p>`);
  const sel=()=>{ const V=A.filter(pass), us=[...new Set(V.map(a=>a.u))]; D.getElementById('ngsel').innerHTML=(V.includes(cur)||!cur?'':`<option value="${esc(key(cur))}">${esc(cur.ar)}</option>`)+us.map(u=>`<optgroup label="${esc(nm(u))}">${V.filter(a=>a.u===u).map(a=>`<option value="${esc(key(a))}">${esc(a.ar)}</option>`).join('')}</optgroup>`).join(''); if(cur) D.getElementById('ngsel').value=key(cur); };
  const Q=()=>({q:flt.q,type:flt.t}); let moved=!!a0;
  const go=(k,push)=>{ const a=A.find(x=>key(x)===k); if(!a) return; moved=true; if(push) X().setHash(url(a),Q(),true); show(a,true); };
  const refilter=()=>{ drawNav(); sel(); const V=A.filter(pass); if(V.length&&!V.includes(cur)) { show(V[0]); sel(); } X().setHash(moved?url(cur):'#/abilities',Q(),false); };
  cur=first; sel(); show(first);
  D.querySelector('.ng').addEventListener('click',ev=>{ const a=ev.target.closest('a[data-k]'); if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.button) return; ev.preventDefault(); go(a.dataset.k,true); });
  D.getElementById('ngsel').addEventListener('change',ev=>go(ev.target.value,true)); let T=0;
  D.getElementById('nq').addEventListener('input',ev=>{ clearTimeout(T); T=setTimeout(()=>{ flt.q=ev.target.value.trim(); refilter(); },220); });
  D.querySelector('.ab-ty').addEventListener('click',ev=>{ const b=ev.target.closest('[data-t]'); if(!b) return; flt.t=b.dataset.t; D.querySelectorAll('.ab-ty button').forEach(x=>x.setAttribute('aria-pressed',x===b)); refilter(); });
}
window.AB_UI={textHtml}; window.HXH_FACE=face; /* وجه الشخصية للمشاهد، تستعمله صفحة نظام النن أيضاً */
window.EXTRA=window.EXTRA||{}; window.EXTRA.abilities=view;
})();
