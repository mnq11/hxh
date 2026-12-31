/* الشروط والقيود (#/vows و#/vows/الفئة/الشخصية|القدرة): لكل شرط مشهد بحالتين، حين يتحقق وحين ينكسر.
   النص: data/lore.json (vows) · الحالتان: vows_data.js · الرسم: ability_scenes.js · التحكم: NEN_UI.mount */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, SEEN='hxh_vow_seen', N=window.NEN_DRAW; let L=null, A=[], AB={}, cur=null, flt={q:'',t:''};
const esc=s=>X().esc(String(s)), E=id=>X().E[id], nm=u=>E(u)?X().title(E(u)):u, key=x=>x.us[0]+'|'+x.n, url=x=>'#/vows/'+x.c+'/'+X().enc(key(x)), ab=x=>AB[key(x)], ar=x=>ab(x).ar, cat=id=>L.vows.cats.find(c=>c.id===id);
const thumb=u=>{ const e=E(u), t=e?X().thumb(e,'who-img'):''; return t?`<span class="who-th">${t}</span>`:''; }, tag=t=>`<span class="tag nen" style="background:var(${N.VAR[t]})">${N.AR[t]}</span>`;
const seen=()=>{ try{ return new Set(JSON.parse(localStorage.getItem(SEEN)||'[]')); }catch(_){ return new Set(); } };
const mark=k=>{ const s=seen(); if(s.has(k)) return; s.add(k); try{ localStorage.setItem(SEEN,JSON.stringify([...s])); }catch(_){} };
const board=x=>{ const p=window.VOW_BOARD[key(x)].split('§'), q=p[0][0]==='!'; return {q,t:q?p[0].slice(1):p[0],o:[{l:p[1],s:p[2],fx:p[3],p:p[7]},{l:p[4],s:p[5],fx:p[6],p:p[8]}]}; };
const color=x=>{ const t=ab(x).ty[0]; return t?N.css(N.VAR[t]):'#ffd76a'; }, fc=x=>' face:'+x.us[0].replace(/ /g,'_'), P=fx=>window.ABILITY_SCENE.parse(fx);
const imp=x=>E(x.us[0])?X().importance(E(x.us[0])):0;
async function load(){ if(L) return; const r=await fetch('data/lore.json'); if(!r.ok) throw new Error('lore.json'); const j=await r.json(); j.abilities.forEach(a=>AB[a.u+'|'+a.n]=a); L=j; A=L.vows.cats.flatMap(c=>L.vows.items.filter(x=>x.c===c.id).sort((a,b)=>imp(b)-imp(a))); }
/* المشهد: يعرض الحالة الأولى ثم الثانية مرة واحدة، ثم يترك التبديل للزائر */
function scene(x){ const B=board(x), sc=window.ABILITY_SCENE.make(ab(x),{alt:{l:'بدّل بين الحالتين',o:B.o.map(o=>[o.l,[`${o.p}§${o.s}§${o.fx}`]])}}); sc.tick=(k,S)=>{ if(!S.auto||k.t<4.6) return false; S.auto=0; S.alt='1'; return true; }; sc.look(color(x),null); window.HXH_FACE(x.us[0],im=>sc.setFace(im)); return {sc,B}; }

/* ───── الفهرس ───── */
const REP={trigger:'Genthru|Countdown',tool:'Basho|Great Hiker',limit:'Shizuku Murasaki|Blinky',time:'Phinks Magcub|Ripper Cyclotron',cost:'Kurapika|Emperor Time',vow:'Kurapika|Chain Jail',risk:'Hanzo|Hanzo Skill 4',death:"Camilla Hui Guo Rou|Cat's Name",target:'Illumi Zoldyck|Needle People'};
const rep=c=>A.find(x=>x.c===c&&key(x)===REP[c])||A.find(x=>x.c===c);
function hub(){ D.title='الشروط والقيود — مرجع هنتر × هنتر'; const V=L.vows, R=V.cats.map(c=>rep(c.id));
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/nen">نظام النن</a> › الشروط والقيود</div>
  <div class="ng-top"><h1>الشروط والقيود</h1><p class="lead">القيد قد يقوّي القدرة، وقد يكسرها. هنا ${V.stats.items} شرطاً لـ ${V.stats.users} شخصية. ولكل شرط مشهد بحالتين: ماذا يحدث حين يتحقق، وماذا يحدث حين ينكسر.</p></div>
  <form class="vw-f" role="search"><input type="search" name="q" placeholder="ابحث بالشخصية أو القدرة أو الشرط…" aria-label="ابحث في الشروط والقيود" autocomplete="off"><button class="btn primary">ابحث</button><a class="btn" href="#/vows/all">تصفّحها كلها</a></form>
  <section id="vw-c"><h2>تسعة أشكال للقيد</h2><div class="nt-g">${V.cats.map((c,i)=>`<div class="nt-c vw-c"><h3><a href="#/vows/${c.id}">${esc(c.ar)} <span>${V.stats.by_cat[c.id]||0}</span></a></h3><div class="ng-stage"><canvas role="img" data-i="${i}"></canvas></div><p class="nt-d" data-i="${i}"></p><a class="nt-a" href="${url(R[i])}">${esc(ar(R[i]))} <span>${esc(nm(R[i].us[0]))}</span></a><p class="nt-q">${esc(c.desc)}</p></div>`).join('')}</div></section>
  <section id="nt-q" class="vw-q"><h2>هل ستعمل القدرة؟</h2><p class="nx-in">تعرف صاحب القدرة والموقف. احكم قبل أن ترى المشهد.</p><div class="ng-lab nx-g"><div class="nx-p"><p class="vw-w"></p><p class="vw-s" role="status" aria-live="polite"></p><div class="ng-seg" id="nt-o" role="group" aria-label="هل ستعمل القدرة؟"><button type="button" data-v="0">نعم، تعمل</button><button type="button" data-v="1">لا، لن تعمل</button></div><div class="nt-r" role="status" aria-live="polite"></div><div class="nx-nav"><button type="button" class="btn" data-n="1">موقف آخر</button></div></div><div class="nx-s"><div class="ng-stage"><canvas role="img" aria-label="مشهد الموقف"></canvas></div></div></div></section>
  <p class="note">الشروح بصياغة عربية مستقلة اعتماداً على Hunterpedia، والمشاهد رسوم توضيحية للفكرة. قدرات أخرى شروطها غير معلنة في القصة فلا تظهر هنا. المبدأ العام في موسوعة النن: <a href="#/nen-guide/vow">القيود والعهود</a> و<a href="#/nen-guide/conditions">الشروط</a> و<a href="#/nen-guide/risk">المخاطرة</a>.</p>`);
  const Q=D.querySelector('.vw-q'), C=D.getElementById('vw-c'); let q=null, side=0, ans='', ok=0, n=0, bag=[];
  const cells=R.map((x,i)=>{ const o=board(x).o, cv=C.querySelector(`canvas[data-i="${i}"]`), d=C.querySelector(`p[data-i="${i}"]`); let st=-1; const put=j=>{ st=j; d.innerHTML=`<b>${esc(o[j].l)}:</b> ${esc(o[j].s)}`; cv.setAttribute('aria-label',o[j].l+': '+o[j].s); }; put(0); return {cv,draw(k){ if(k.t0===undefined) k.t0=k.t; const j=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.floor((k.t-k.t0+i*.55)/5)%2; if(j!==st){ put(j); k.ps={}; delete k.ac; k.t1=k.t; } window.ABILITY_SCENE.draw(k,P(o[j].fx+fc(x)),color(x),null,k.t-(k.t1===undefined?k.t0:k.t1)+.001); }}; });
  const pool=A.filter(x=>board(x).q);
  const paint=()=>{ const B=board(q), o=B.o[side], good=String(side); Q.querySelector('.vw-w').innerHTML=`${thumb(q.us[0])}<span><b>${esc(ar(q))}</b>${esc(nm(q.us[0]))}</span>`; Q.querySelector('.vw-s').innerHTML=`<small>الموقف</small>${esc(o.l)}`;
    Q.querySelectorAll('#nt-o button').forEach(b=>{ b.disabled=!!ans; b.classList.toggle('ok',!!ans&&b.dataset.v===good); b.classList.toggle('no',!!ans&&b.dataset.v===ans&&ans!==good); b.setAttribute('aria-pressed',b.dataset.v===ans); });
    Q.querySelector('.nt-r').innerHTML=ans?`<p><b>${ans===good?'صحيح.':side?'بل لا تعمل.':'بل تعمل.'}</b> ${esc(o.s)}</p><p>${side?`وتعمل في هذا الموقف: ${esc(B.o[0].l)}.`:`ولا تعمل في هذا الموقف: ${esc(B.o[1].l)}.`}</p><p><a href="${url(q)}">اقرأ الشرط كاملاً</a> نتيجتك ${ok} من ${n}.</p>`:''; Q.querySelector('[data-n]').classList.toggle('primary',!!ans); };
  const pick=()=>{ if(!bag.length) bag=pool.slice().sort(()=>Math.random()-.5); q=bag.pop(); side=Math.random()<.5?0:1; ans=''; paint(); };
  const LQ={cv:Q.querySelector('canvas'),max:400,draw(k){ const id=key(q)+side+ans; if(k.id!==id){ k.id=id; k.t0=k.t; k.ps={}; delete k.ac; } window.ABILITY_SCENE.draw(k,P((ans?board(q).o[side].fx:'still ic:❔,m,.42')+fc(q)),color(q),null,k.t-k.t0+.001); }};
  pick(); const lp=window.NEN_TYPE.loopAll([...cells,LQ]);
  Q.addEventListener('click',ev=>{ const b=ev.target.closest('button'); if(!b) return; if(b.dataset.n) pick(); else if(b.dataset.v&&!ans){ ans=b.dataset.v; n++; if(ans===String(side)) ok++; paint(); Q.querySelector('[data-n]').focus({preventScroll:true}); } if(matchMedia('(prefers-reduced-motion:reduce)').matches) lp.reset(); });
  D.querySelector('.vw-f').addEventListener('submit',ev=>{ ev.preventDefault(); const v=ev.target.q.value.trim(); location.hash='#/vows/all'+(v?'?q='+encodeURIComponent(v):''); });
}

/* ───── القارئ ───── */
const pass=x=>(!flt.t||ab(x).ty.includes(flt.t))&&(!flt.q||X().norm([x.us.map(u=>u+' '+nm(u)).join(' '),x.n,ar(x),x.t,cat(x.c).ar,board(x).t].join(' ')).includes(X().norm(flt.q)));
function article(x,sc,B){ const V=A.filter(pass), W=V.includes(x)?V:A, i=W.indexOf(x), p=W[i-1], n=W[i+1], a=ab(x), c=cat(x.c), same=A.filter(y=>y!==x&&y.us.some(u=>x.us.includes(u))), G=A.filter(y=>y.c===x.c);
  const go=(b,k,t)=>b?`<a class="ng-go ${k}" href="${url(b)}" data-k="${esc(key(b))}"><small>${t}</small><b>${esc(ar(b))}</b></a>`:'<span></span>', who=u=>`<a class="sp-c" href="${X().href(u)}">${thumb(u)}<span>${esc(nm(u))}</span></a>`;
  const F=[['شكل القيد',`${esc(c.ar)}<small>${esc(c.desc)}</small>`],['نوع القدرة',a.ty.length?a.ty.map(tag).join(' '):'<span class="muted">غير محدد في المصدر</span>'],['القدرة كاملة',`<a href="#/abilities/${X().enc(a.u)}/${X().enc(a.n)}">شاهد كيف تعمل ${esc(a.ar)}</a>`]]; if(x.us.length>1) F.push(['يسري على',x.us.map(u=>`<a href="${X().href(u)}">${esc(nm(u))}</a>`).join('، ')]);
  return `<article class="card ng-art" id="vw" tabindex="-1">
    <header><p class="ng-k">${who(x.us[0])}<span>${esc(c.ar)}، ${G.indexOf(x)+1} من ${G.length}</span></p><h2>${esc(a.ar)} <span dir="ltr">${esc(x.n)}</span></h2><p class="ng-g">${esc(B.t)}</p></header>
    <div class="ng-lab vw-l"><div class="ng-stage"><canvas role="img" aria-label="مشهد بحالتين: ${esc(B.o[0].l)}، ${esc(B.o[1].l)}"></canvas><div class="ng-dom" hidden></div></div><p class="ng-say" role="status" aria-live="polite"></p><div class="ng-met"></div><div class="ng-ctl"></div></div>
    <div class="ng-read"><div><p class="ng-t">نص الشرط <small>اضغط العبارات التي تحتها خط لترى حالتها في المشهد</small></p><div class="ng-text">${window.AB_UI.textHtml(x.t,sc.links())}</div></div><dl class="ng-f">${F.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl></div>
    ${same.length?`<div class="ng-mix"><span class="ng-t">شروط أخرى لـ${esc(nm(x.us[0]))}</span>${same.map(b=>`<a href="${url(b)}" data-k="${esc(key(b))}">${esc(ar(b))}</a>`).join('')}</div>`:''}
    <nav class="ng-pn" aria-label="الشرط السابق والتالي">${go(p,'p','السابق')}${go(n,'n','التالي')}</nav></article>`; }
function drawNav(){ const s=seen(), V=A.filter(pass), el=D.getElementById('ngnav'), f=flt.q||flt.t; el.innerHTML=V.length?L.vows.cats.map(c=>{ const xs=V.filter(x=>x.c===c.id); if(!xs.length) return ''; return `<details${f||cur&&cur.c===c.id?' open':''}><summary>${esc(c.ar)}<span>${xs.filter(x=>s.has(key(x))).length}/${xs.length}</span></summary><ul>${xs.map(x=>`<li><a href="${url(x)}" data-k="${esc(key(x))}"${x===cur?' aria-current="page"':''} class="${s.has(key(x))?'seen':''}">${esc(ar(x))} <small>${esc(nm(x.us[0]))}</small></a></li>`).join('')}</ul></details>`; }).join(''):'<p class="muted">لا نتائج. جرّب كلمة أقصر أو نوعاً آخر.</p>';
  D.getElementById('ncnt').textContent=f?`${V.length} من ${A.length} شرطاً`:''; const c=el.querySelector('[aria-current]'); if(c) el.scrollTop=Math.max(0,c.offsetTop-el.clientHeight/2); const b=D.getElementById('ngpr'), d=A.filter(x=>s.has(key(x))).length; b.style.width=100*d/A.length+'%'; b.parentNode.setAttribute('aria-label',`شاهدت ${d} من ${A.length} شرطاً`); }
function show(x,move){ cur=x; mark(key(x)); D.title=`${ar(x)} — الشروط والقيود`; const {sc,B}=scene(x), l=D.getElementById('vwlist'); l.innerHTML=article(x,sc,B); drawNav(); D.getElementById('ngsel').value=key(x); window.NEN_UI.mount(l.firstElementChild,{id:key(x)},{l:sc.links()},sc);
  if(move){ const r=l.firstElementChild, y=r.getBoundingClientRect().top; if(y<70||y>innerHeight*.6) scrollTo({top:Math.max(0,y+scrollY-84),behavior:'auto'}); r.focus({preventScroll:true}); } }
function reader(c,k){ const a0=A.find(x=>key(x)===k), base=c||'all', first=a0||A.find(x=>pass(x)&&(base==='all'||x.c===base))||A.find(pass)||A[0], cnt=t=>A.filter(x=>ab(x).ty.includes(t)).length;
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/nen">نظام النن</a> › <a href="#/vows">الشروط والقيود</a> › التصفح</div>
  <div class="ng-top"><h1>الشروط والقيود</h1><p class="lead">بدّل بين الحالتين لترى متى تعمل القدرة، ومتى تنكسر، وماذا تكلّف صاحبها.</p></div>
  <div class="ab-ty" role="group" aria-label="رشّح بنوع النن"><button type="button" data-t="" aria-pressed="${!flt.t}">الكل</button>${N.RING.map(t=>`<button type="button" data-t="${t}" style="--tc:var(${N.VAR[t]})" aria-pressed="${flt.t===t}">${N.AR[t]} <span>${cnt(t)}</span></button>`).join('')}</div>
  <div class="ng"><aside class="ng-nav"><div class="ng-find"><input id="nq" type="search" placeholder="ابحث بالشخصية أو الشرط…" aria-label="ابحث بالشخصية أو القدرة أو الشرط" value="${esc(flt.q)}" autocomplete="off"><p class="muted" id="ncnt" role="status" aria-live="polite"></p></div><div class="ng-pr" role="img"><i id="ngpr"></i></div><select id="ngsel" aria-label="انتقل إلى شرط"></select><nav id="ngnav" aria-label="الشروط والقيود"></nav></aside><div class="ng-main" id="vwlist"></div></div>
  <p class="note">الشروح بصياغة عربية مستقلة اعتماداً على Hunterpedia، والمشاهد رسوم توضيحية للفكرة وليست لقطات من القصة.</p>`);
  const sel=()=>{ const V=A.filter(pass), s=D.getElementById('ngsel'); s.innerHTML=(V.includes(cur)||!cur?'':`<option value="${esc(key(cur))}">${esc(ar(cur))}</option>`)+L.vows.cats.map(g=>{ const xs=V.filter(x=>x.c===g.id); return xs.length?`<optgroup label="${esc(g.ar)}">${xs.map(x=>`<option value="${esc(key(x))}">${esc(ar(x))}، ${esc(nm(x.us[0]))}</option>`).join('')}</optgroup>`:''; }).join(''); if(cur) s.value=key(cur); };
  const Q=()=>({q:flt.q,t:flt.t}); let moved=!!a0; const go=(k2,push)=>{ const x=A.find(y=>key(y)===k2); if(!x) return; moved=true; if(push) X().setHash(url(x),Q(),true); show(x,true); };
  const refilter=()=>{ const V=A.filter(pass); drawNav(); sel(); if(V.length&&!V.includes(cur)){ show(V[0]); sel(); } X().setHash(moved?url(cur):'#/vows/'+base,Q(),false); };
  cur=first; sel(); show(first);
  D.querySelector('.ng').addEventListener('click',ev=>{ const a=ev.target.closest('a[data-k]'); if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.button) return; ev.preventDefault(); go(a.dataset.k,true); });
  D.getElementById('ngsel').addEventListener('change',ev=>go(ev.target.value,true)); let T=0;
  D.getElementById('nq').addEventListener('input',ev=>{ clearTimeout(T); T=setTimeout(()=>{ if(!ev.target.isConnected) return; flt.q=ev.target.value.trim(); refilter(); },220); });
  D.querySelector('.ab-ty').addEventListener('click',ev=>{ const b=ev.target.closest('[data-t]'); if(!b) return; flt.t=b.dataset.t; D.querySelectorAll('.ab-ty button').forEach(z=>z.setAttribute('aria-pressed',z===b)); refilter(); });
}
async function view(c,k){ await load(); const H=X().parseHash(); flt={q:H.q.q||'',t:N.VAR[H.q.t]?H.q.t:''}; if(c&&c!=='all'&&!cat(c)) c=''; if(c||flt.q||flt.t) reader(c,k); else hub(); }
window.EXTRA=window.EXTRA||{}; window.EXTRA.vows=view;
})();
