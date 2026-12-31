/* مشغّل الفيديو: شريط تحكم خاص بالموقع بدل أزرار المتصفح (التي تُخفي الترجمة عند ملء الشاشة).
   HXH_PLAYER.html(o) يبني الأزرار، وattach(stage,v,o) يشغّلها. يُستخدم في صفحة المشاهدة وصفحة الحلقة وتحديد المتحدثين.
   o: {next, menu (HTML للقائمة), cc, auto, theater, compact, thumbs: {list,url(i)}} */
(function(){
'use strict';
const D=document, LS=window.localStorage, VK='hxh_w_vol';
const P={play:'M7 4.5v15l12.5-7.5z',pause:'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z',replay:'M12 5V1.8L6.8 6.6 12 11.4V8a5.5 5.5 0 1 1-5.5 5.5h-3A8.5 8.5 0 1 0 12 5z',next:'M5 4.5v15l10.5-7.5zM16.8 4.5h2.7v15h-2.7z',
  vol2:'M3 9v6h4l5.5 5V4L7 9zM15 8.2a4.6 4.6 0 0 1 0 7.6zM15 3.6v2.2a6.6 6.6 0 0 1 0 12.4v2.2a8.7 8.7 0 0 0 0-16.8z',vol1:'M3 9v6h4l5.5 5V4L7 9zM15 8.2a4.6 4.6 0 0 1 0 7.6z',vol0:'M3 9v6h4l5.5 5V4L7 9zM15.4 8.6l1.5-1.5 2.4 2.4 2.4-2.4 1.5 1.5-2.4 2.4 2.4 2.4-1.5 1.5-2.4-2.4-2.4 2.4-1.5-1.5 2.4-2.4z',
  cc:'M4.5 4.5h15A1.8 1.8 0 0 1 21.300 6.300v11.400a1.800 1.800 0 0 1-1.800 1.800h-15a1.800 1.800 0 0 1-1.800-1.800V6.300a1.800 1.800 0 0 1 1.800-1.800zM5.500 11.200v2h4v-2zM11 11.200v2h7.500v-2zM5.500 14.800v2h7.500v-2zM14.500 14.800v2h4v-2z',
  gear:'M10.300 2.500h3.400l.5 2.600 1.900 1.100 2.500-.9 1.700 2.900-2 1.700v2.200l2 1.700-1.700 2.900-2.500-.9-1.900 1.100-.5 2.600h-3.400l-.5-2.600-1.900-1.100-2.500.9-1.700-2.900 2-1.700V9.900l-2-1.700 1.700-2.900 2.500.9 1.900-1.100zM12 8a3.200 3.200 0 1 0 0 6.400A3.200 3.200 0 0 0 12 8z',
  wide:'M2.500 6.500h19v11h-19zM4.500 8.500v7h15v-7z',narrow:'M4.500 5h15v14h-15zM6.500 7v10h11V7z',full:'M4 4h6v2.200H6.200V10H4zM14 4h6v6h-2.200V6.200H14zM4 14h2.200v3.800H10V20H4zM17.800 14H20v6h-6v-2.200h3.800z',exit:'M7.800 4H10v6H4V7.800h3.800zM14 4h2.200v3.800H20V10h-6zM4 14h6v6H7.800v-3.800H4zM14 14h6v2.200h-3.800V20H14z'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${P[k]}"/></svg>`;
const fmt=s=>{ s=Math.max(0,Math.floor(s||0)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=String(s%60).padStart(2,'0'); return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x; };
const b=(id,cls,icon,label,extra)=>`<button type="button" class="yp-b ${cls}"${id?` id="${id}"`:''} aria-label="${label}" title="${label}"${extra||''}>${svg(icon)}</button>`;
function html(o){ o=o||{}; return `<div class="yp${o.compact?' yp-sm':''}" dir="ltr">
  <div class="yp-shade" aria-hidden="true"></div><div class="yp-spin" aria-hidden="true"></div><div class="yp-bez" aria-hidden="true"></div><div class="yp-hud" role="status" aria-live="polite"></div>
  <button type="button" class="yp-mid" aria-label="تشغيل">${svg('play')}</button>
  ${o.menu?`<div class="yp-menu" dir="rtl" role="dialog" aria-label="الإعدادات" hidden>${o.menu}</div>`:''}
  <div class="yp-bot"><div class="yp-prog" role="slider" tabindex="0" aria-label="موضع التشغيل" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"><div class="yp-segs"></div><span class="yp-knob"></span><div class="yp-tip" aria-hidden="true"><img alt="" hidden><b></b><span></span></div></div>
   <div class="yp-row">${b('','yp-play','play','تشغيل (K)')}${o.next?`<a class="yp-b yp-next" href="${o.next.href}" aria-label="${o.next.label} (N)" title="${o.next.label} (N)">${svg('next')}</a>`:''}
    <span class="yp-vol">${b('','yp-mute','vol2','كتم الصوت (M)')}<input type="range" class="yp-vr" min="0" max="100" step="1" aria-label="مستوى الصوت"></span>
    <span class="yp-time"><span class="yp-cur">0:00</span> / <span class="yp-dur">0:00</span></span><span class="yp-chap" dir="rtl"></span><span class="yp-gap"></span>
    ${o.auto!==undefined?`<button type="button" class="yp-b yp-auto" id="wauto" aria-pressed="${!!o.auto}" aria-label="التشغيل التلقائي للحلقة التالية" title="التشغيل التلقائي للحلقة التالية"><i></i></button>`:''}
    ${o.cc!==undefined?b('wsub','yp-cc','cc','الترجمة (C)',` aria-pressed="${!!o.cc}"`):''}${o.menu?b('','yp-gear','gear','الإعدادات',' aria-haspopup="dialog" aria-expanded="false"'):''}
    ${o.theater?b('','yp-wide','wide','وضع العرض الواسع (T)'):''}${b('wfs','yp-full','full','ملء الشاشة (F)')}</div></div></div>`; }

/* ملء الشاشة للإطار كاملاً (الفيديو + الترجمة + الأزرار). إن منعه المتصفح يملأ النافذة بدلاً منه */
const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement||null;
const isFs=st=>fsEl()===st||st.classList.contains('yp-fill');
/* الطبقة العليا (popover) تُحرّر المشغّل من حاويات الصفحة، فلا يقيّده transform في عنصر أعلى */
function layer(st,on){ try{ if(on){ if(st.showPopover){ st.setAttribute('popover','manual'); st.showPopover(); } } else if(st.hasAttribute('popover')){ if(st.matches(':popover-open')) st.hidePopover(); st.removeAttribute('popover'); } }catch(_){ st.removeAttribute('popover'); } }
function fill(st,on){ st.classList.toggle('yp-fill',on); layer(st,on); D.documentElement.classList.toggle('yp-lock',on); st.dispatchEvent(new Event('yp-fs')); }
function toggleFs(st){ if(!st) return; const v=st.querySelector('video');
  if(st.classList.contains('yp-fill')){ fill(st,false); return; }
  if(fsEl()){ (D.exitFullscreen||D.webkitExitFullscreen).call(D); return; }
  const rq=st.requestFullscreen||st.webkitRequestFullscreen;
  if(!rq){ if(v&&v.webkitEnterFullscreen) v.webkitEnterFullscreen(); else fill(st,true); return; }
  const late=setTimeout(()=>{ if(!fsEl()&&st.isConnected&&!st.classList.contains('yp-fill')) fill(st,true); },900);   // بعض المتصفحات المدمجة تتجاهل الطلب بلا خطأ
  try{ const p=rq.call(st); if(p&&p.then) p.then(()=>{ try{ const q=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape'); if(q&&q.catch) q.catch(()=>{}); }catch(_){} }).catch(()=>{ clearTimeout(late); fill(st,true); }); }catch(_){ clearTimeout(late); fill(st,true); } }

function attach(st,v,o){
  o=o||{}; const Y=st.querySelector('.yp'), q=s=>Y.querySelector(s), box=Y.parentNode; const prog=q('.yp-prog'), segs=q('.yp-segs'), tip=q('.yp-tip'), menu=q('.yp-menu'), gear=q('.yp-gear'), vr=q('.yp-vr');
  v.controls=false; v.removeAttribute('controls'); box.tabIndex=-1; box.classList.add('yp-box');
  let CH=[{t:0,l:''}], hideT=0, hudT=0, drag=false, wasPlay=false, lastSeek=0, hov=-1, touch=false, tapT=0, tapX=0, acc=0, TH=null, thP=null, lastX=null;
  const dur=()=>isFinite(v.duration)&&v.duration>0?v.duration:(o.duration||0);
  /* ظهور الأزرار واختفاؤها */
  const busy=()=>v.paused||drag||(menu&&!menu.hidden);
  const show=ms=>{ st.classList.add('ctl'); clearTimeout(hideT); hideT=setTimeout(()=>{ if(!busy()) st.classList.remove('ctl'); },ms||2600); };
  const hide=()=>{ clearTimeout(hideT); if(!busy()) st.classList.remove('ctl'); };
  box.addEventListener('pointermove',e=>{ if(e.pointerType!=='touch') show(); }); box.addEventListener('pointerleave',e=>{ if(e.pointerType!=='touch') hide(); }); st.addEventListener('focusin',()=>show()); st.addEventListener('keydown',()=>show());
  /* التشغيل */
  const bez=k=>{ const e=q('.yp-bez'); e.innerHTML=svg(k); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
  const hud=t=>{ const e=q('.yp-hud'); e.textContent=t; e.classList.add('on'); clearTimeout(hudT); hudT=setTimeout(()=>e.classList.remove('on'),900); };
  const toggle=()=>{ if(v.paused||v.ended){ v.play().catch(()=>{}); bez('play'); } else { v.pause(); bez('pause'); } };
  const seek=(t,msg)=>{ v.currentTime=Math.max(0,Math.min(dur()||1e9,t)); if(msg) hud(msg); show(); draw(); };
  const icons=()=>{ const p=q('.yp-play'), e=v.ended, k=e?'replay':v.paused?'play':'pause', l=e?'أعِد المشاهدة':v.paused?'تشغيل (K)':'إيقاف مؤقت (K)'; p.innerHTML=svg(k); p.title=l; p.setAttribute('aria-label',l); const m=q('.yp-mid'); m.innerHTML=svg(k); m.setAttribute('aria-label',l); st.classList.toggle('is-paused',v.paused); st.classList.toggle('yp-started',v.currentTime>0||!v.paused); };
  ['play','pause','ended','seeked','loadedmetadata'].forEach(e=>v.addEventListener(e,icons)); v.addEventListener('play',()=>{ show(1600); loadTh(); }); v.addEventListener('pause',()=>show());
  const spin=on=>st.classList.toggle('yp-wait',on); v.addEventListener('waiting',()=>spin(true)); ['playing','canplay','seeked','pause','error'].forEach(e=>v.addEventListener(e,()=>spin(false)));
  q('.yp-play').addEventListener('click',toggle); q('.yp-mid').addEventListener('click',toggle);
  box.addEventListener('pointerdown',e=>{ touch=e.pointerType==='touch'; if(e.target===v) box.focus({preventScroll:true}); });
  v.addEventListener('click',e=>{ if(menu&&!menu.hidden){ openMenu(false); return; }
    if(!touch){ toggle(); return; }
    const r=v.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, now=Date.now(); if(now-tapT<320&&Math.abs(x-tapX)<.25&&(x<.35||x>.65)){ tapT=now; const d=x<.35?-10:10; seek(v.currentTime+d,(d>0?'+':'−')+'10 ثوانٍ'); return; } tapT=now; tapX=x; if(st.classList.contains('ctl')&&!v.paused) hide(); else show(3200); });
  v.addEventListener('dblclick',e=>{ e.preventDefault(); if(!touch) toggleFs(st); });
  /* الصوت: الزر والشريط والعجلة، ويُحفظ المستوى */
  try{ const s=JSON.parse(LS.getItem(VK)||'null'); if(s&&s.v>=0&&s.v<=1){ v.volume=s.v; v.muted=!!s.m; } }catch(_){}
  const vol=()=>{ const x=v.muted?0:v.volume, m=q('.yp-mute'), l=x?'كتم الصوت (M)':'إلغاء الكتم (M)'; m.innerHTML=svg(!x?'vol0':x<.5?'vol1':'vol2'); m.title=l; m.setAttribute('aria-label',l); vr.value=Math.round(x*100); vr.style.setProperty('--x',Math.round(x*100)+'%'); };
  v.addEventListener('volumechange',()=>{ vol(); try{ LS.setItem(VK,JSON.stringify({v:+v.volume.toFixed(2),m:v.muted})); }catch(_){} });
  const setVol=x=>{ x=Math.max(0,Math.min(1,Math.round(x*100)/100)); v.volume=x; v.muted=x===0; hud('الصوت '+Math.round(x*100)+'٪'); show(); };
  const stepVol=d=>setVol((v.muted?0:v.volume)+d); const mute=()=>{ if(v.muted||!v.volume){ v.muted=false; if(!v.volume) v.volume=.5; } else v.muted=true; hud(v.muted?'الصوت مكتوم':'الصوت '+Math.round(v.volume*100)+'٪'); show(); };
  q('.yp-mute').addEventListener('click',mute); vr.addEventListener('input',()=>{ v.volume=vr.value/100; v.muted=+vr.value===0; show(); });
  box.addEventListener('wheel',e=>{ if(e.ctrlKey||(e.target.closest&&e.target.closest('.yp-menu,.w-pop,.w-err'))) return; const dy=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:0; e.preventDefault(); if(!dy) return; acc+=e.deltaMode===1?dy*33:e.deltaMode===2?dy*100:dy; const n=Math.trunc(acc/50); if(!n) return; acc-=n*50; stepVol(-Math.max(-2,Math.min(2,n))*.05); if(Math.abs(n)>=2) acc=0; },{passive:false});
  /* شريط التقدم: مقسّم بفصول المانغا، مع معاينة من لقطات الحلقة عند المرور */
  const ends=i=>i+1<CH.length?CH[i+1].t:dur(); const at=t=>{ let i=0; CH.forEach((c,j)=>{ if(t>=c.t-.05) i=j; }); return i; };
  const build=()=>{ const T=dur(); segs.innerHTML=CH.map((c,i)=>`<span class="yp-seg" style="flex:${Math.max(.5,(T?ends(i)-c.t:1)).toFixed(2)}"><i class="b"></i><i class="h"></i><i class="p"></i></span>`).join(''); draw(); };
  const bars=(cls,t)=>{ [...segs.children].forEach((s,i)=>{ const a=CH[i].t, e=ends(i), w=e>a?Math.max(0,Math.min(1,(t-a)/(e-a))):0; s.querySelector(cls).style.width=(w*100).toFixed(2)+'%'; }); };
  const draw=()=>{ const T=dur(), t=v.currentTime||0; if(!T) return; bars('.p',t); let bf=0; for(let i=0;i<v.buffered.length;i++) if(v.buffered.start(i)<=t+.5) bf=Math.max(bf,v.buffered.end(i)); bars('.b',bf); q('.yp-knob').style.left=(t/T*100).toFixed(3)+'%'; q('.yp-cur').textContent=fmt(t); q('.yp-dur').textContent=fmt(T); prog.setAttribute('aria-valuemax',Math.floor(T)); prog.setAttribute('aria-valuenow',Math.floor(t)); prog.setAttribute('aria-valuetext',fmt(t)+' من '+fmt(T)); const c=q('.yp-chap'), l=CH[at(t)].l; if(c.textContent!==l) c.textContent=l; };
  ['timeupdate','progress','seeking','seeked'].forEach(e=>v.addEventListener(e,draw)); ['loadedmetadata','durationchange'].forEach(e=>v.addEventListener(e,build));
  const loadTh=()=>{ if(TH||thP||!o.thumbs) return; thP=fetch(o.thumbs.list,{cache:'force-cache'}).then(r=>r.ok?r.json():null).then(j=>{ if(j&&j.t&&j.t.length){ TH=j.t; if(prog.classList.contains('hov')&&lastX!==null) tipAt(lastX); } }).catch(()=>{}); };
  const ratio=x=>{ const r=prog.getBoundingClientRect(); return Math.max(0,Math.min(1,(x-r.left)/r.width)); };
  const tipAt=x=>{ lastX=x; const T=dur(); if(!T) return; const f=ratio(x), t=f*T, W=prog.clientWidth; loadTh(); bars('.h',t); tip.querySelector('b').textContent=fmt(t); tip.querySelector('span').textContent=CH[at(t)].l; const im=tip.querySelector('img'); if(TH){ let lo=0,hi=TH.length-1,i=0; while(lo<=hi){ const m=(lo+hi)>>1; if(TH[m]<=t+.05){ i=m; lo=m+1; } else hi=m-1; } if(i!==hov){ hov=i; im.src=o.thumbs.url(i+1); im.hidden=false; } }
    const w=tip.offsetWidth/2; tip.style.left=Math.max(w,Math.min(W-w,f*W))+'px'; };
  tip.querySelector('img').addEventListener('error',e=>{ e.target.hidden=true; });
  prog.addEventListener('pointerenter',()=>prog.classList.add('hov')); prog.addEventListener('pointermove',e=>{ tipAt(e.clientX); if(drag){ q('.yp-knob').style.left=ratio(e.clientX)*100+'%'; const n=performance.now(); if(n-lastSeek>140){ lastSeek=n; v.currentTime=ratio(e.clientX)*dur(); } } });
  prog.addEventListener('pointerleave',()=>{ if(!drag){ prog.classList.remove('hov'); bars('.h',0); } });
  prog.addEventListener('pointerdown',e=>{ if(e.button) return; drag=true; wasPlay=!v.paused; prog.setPointerCapture(e.pointerId); prog.classList.add('hov','drag'); st.classList.add('ctl'); tipAt(e.clientX); v.currentTime=ratio(e.clientX)*dur(); lastSeek=performance.now(); if(wasPlay) v.pause(); });
  const up=e=>{ if(!drag) return; drag=false; prog.classList.remove('drag','hov'); bars('.h',0); if(e.type==='pointerup') v.currentTime=ratio(e.clientX)*dur(); if(wasPlay) v.play().catch(()=>{}); draw(); show(); }; prog.addEventListener('pointerup',up); prog.addEventListener('pointercancel',up);
  /* القائمة */
  const openMenu=on=>{ if(!menu) return; menu.hidden=!on; gear.setAttribute('aria-expanded',on); st.classList.toggle('yp-mopen',on); show(); };
  if(menu){ gear.addEventListener('click',()=>openMenu(menu.hidden)); D.addEventListener('pointerdown',function h(e){ if(!st.isConnected){ D.removeEventListener('pointerdown',h,true); return; } if(!menu.hidden&&!menu.contains(e.target)&&!gear.contains(e.target)&&e.target!==v) openMenu(false); },true);
    menu.addEventListener('click',e=>{ if(e.target.closest('[data-close]')) openMenu(false); }); st.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!menu.hidden){ e.stopPropagation(); openMenu(false); gear.focus(); } }); }
  /* ملء الشاشة والعرض الواسع */
  const fsUi=()=>{ const on=isFs(st), e=q('.yp-full'), l=on?'الخروج من ملء الشاشة (F)':'ملء الشاشة (F)'; e.innerHTML=svg(on?'exit':'full'); e.title=l; e.setAttribute('aria-label',l); st.classList.toggle('yp-isfs',on); show(); };
  q('.yp-full').addEventListener('click',()=>toggleFs(st)); st.addEventListener('yp-fs',fsUi);
  const onFs=()=>{ if(!st.isConnected){ D.removeEventListener('fullscreenchange',onFs); D.removeEventListener('webkitfullscreenchange',onFs); D.documentElement.classList.remove('yp-lock'); return; } if(fsEl()===st&&st.classList.contains('yp-fill')){ st.classList.remove('yp-fill'); layer(st,false); D.documentElement.classList.remove('yp-lock'); } fsUi(); }; D.addEventListener('fullscreenchange',onFs); D.addEventListener('webkitfullscreenchange',onFs);
  D.addEventListener('keydown',function h(e){ if(!st.isConnected){ D.removeEventListener('keydown',h,true); D.documentElement.classList.remove('yp-lock'); return; } if(e.key==='Escape'&&st.classList.contains('yp-fill')&&!(menu&&!menu.hidden)){ e.stopPropagation(); fill(st,false); } },true);
  const wide=q('.yp-wide'); if(wide&&o.theater){ const ui=()=>{ const on=o.theater.get(); wide.innerHTML=svg(on?'narrow':'wide'); const l=on?'العرض العادي (T)':'وضع العرض الواسع (T)'; wide.title=l; wide.setAttribute('aria-label',l); }; wide.addEventListener('click',()=>{ o.theater.toggle(); ui(); }); ui(); }
  /* بعد الضغط بالفأرة لا يبقى التركيز على الزر، فتعمل المسافة للتشغيل لا لإعادة ضغطه */
  Y.addEventListener('click',e=>{ const x=e.target.closest('button'); if(x&&e.detail>0&&!x.closest('.yp-menu')) box.focus({preventScroll:true}); }); vr.addEventListener('pointerup',()=>box.focus({preventScroll:true}));
  vol(); icons(); build(); show();
  return {hud,toggle,seek,stepVol,mute,fs:()=>toggleFs(st),wide:()=>wide&&wide.click(),focused:()=>isFs(st)||st.contains(D.activeElement),dur,chapters:c=>{ if(c&&c.length){ CH=c; build(); } }};
}
window.HXH_PLAYER={html,attach,toggleFs,fmt};
})();
