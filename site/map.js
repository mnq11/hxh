/* خريطة العالم (#/places): خريطة واحدة متصلة من القارة المظلمة إلى شوارع يورك نيو.
   البيانات: map_data.js (أشكال ومواقع ورحلات) · النصوص والصور: entities.json · درع الحرق: ux.js يستدعي HXH_WORLDMAP.shield
   الماء واليابسة على canvas، والأماكن أزرار HTML فوقها فتصلها لوحة المفاتيح وقارئ الشاشة. */
(function(){
'use strict';
const D=document, M=window.HXH_MAP, X=()=>window.HXH_CTX, E=id=>X().E[id], P=M.P, esc=s=>X().esc(String(s)), $=(q,r)=>(r||D).querySelector(q), $$=(q,r)=>[...(r||D).querySelectorAll(q)];
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KIND={r:'قارة أو إقليم',c:'دولة',c0:'دولة أو إقليم',t:'مدينة أو بلدة',i:'جزيرة',n:'معلم طبيعي',b:'مبنى أو منشأة',w:'مسطح مائي',x:'كارثة'}, NOTE=['لا يحدد المصدر موقعه','موقعه تقريبي: المصدر يذكر منطقته لا نقطته','موقعه بحسب خريطة في المصدر'];
const full=id=>M.NAMES[id]||(E(id)?X().title(E(id)):id), short=id=>M.SHORT[id]||full(id), prec=id=>P[id][4]===1?2:P[id][4]===2?1:0;
const num=(n,a,b,c,d)=>n===1?a:n===2?b:(n%100>=3&&n%100<=10)?n+' '+c:n+' '+d;
const PLACES=()=>Object.values(X().E).filter(e=>e.ty==='location').map(e=>e.id);
/* ── درع الحرق ── */
const readShield=()=>{ try{ const v=JSON.parse(localStorage.getItem('hxh_shield')); return Number.isInteger(v)&&v>=0&&v<7?v:-1; }catch(_){ return -1; } };
let shield=-1, open=false; const arcOf=c=>{ const e=E('Chapter '+c); return e?X().ARC_ORDER.indexOf(e.arc):-1; };
const field=(e,k)=>(e&&e.f&&e.f[k])||{t:'',l:[]}, debut=e=>{ const m=/Chapter (\d+)/.exec(field(e,'manga debut').t||''); return m?+m[1]:0; }, FAR={'@human':342,'@edge':342,'@port':343,'@test':287,'@tree':337};
const late=id=>{ if(shield<0||open) return false; const c=FAR[id]||(P[id]&&P[id][5]==='x'?338:E(id)?debut(E(id)):0); return c>0&&arcOf(c)>shield; };

/* ── سواحل متعرجة ثابتة: إزاحة منتصف الضلع ببذرة من طرفيه، فيتطابق الضلع المشترك بين دولتين ── */
const rnd=s=>{ let h=2166136261; for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619); return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; };
const ek=(a,b)=>{ const p=a[0].toFixed(3)+','+a[1].toFixed(3), q=b[0].toFixed(3)+','+b[1].toFixed(3); return p<q?[p+'|'+q,0]:[q+'|'+p,1]; };
function rough(a,b,amp,lv){ const [k,rev]=ek(a,b), r=rnd(k); let L=rev?[b,a]:[a,b], f=amp; for(let i=0;i<lv;i++){ const o=[L[0]]; for(let j=1;j<L.length;j++){ const p=L[j-1], q=L[j], dx=q[0]-p[0], dy=q[1]-p[1], t=(r()-.5)*2*f; o.push([(p[0]+q[0])/2-dy*t,(p[1]+q[1])/2+dx*t],q); } L=o; f*=.94; } return rev?L.reverse():L; }
const poly=(L,amp,lv)=>{ const o=[]; L.forEach((p,i)=>{ const e=rough(p,L[(i+1)%L.length],amp,lv); e.pop(); o.push(...e); }); return o; };
const path=(L,close)=>{ const p=new Path2D(); L.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1])); if(close!==false) p.closePath(); return p; };
let G=null;
function geo(){ if(G) return G; G={faces:[],coast:new Path2D(),bord:new Path2D()};
  M.LAND.forEach(l=>{ const cnt={}; l.f.forEach(([ix])=>ix.forEach((a,i)=>{ const k=ek(l.v[a],l.v[ix[(i+1)%ix.length]])[0]; cnt[k]=(cnt[k]||0)+1; }));
    const done={}; l.f.forEach(([ix,c])=>{ const pts=[]; ix.forEach((a,i)=>{ const A=l.v[a], B=l.v[ix[(i+1)%ix.length]], k=ek(A,B)[0], shared=cnt[k]>1, e=rough(A,B,shared?.1:.2,5); if(!done[k]){ done[k]=1; (shared?G.bord:G.coast).addPath(path(e,false)); } e.pop(); pts.push(...e); });
      const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); G.faces.push({p:path(pts),c:c||'#6a6653',un:!c,b:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}); }); });
  const lp=poly(M.LAKE,.2,5); G.lake=path(lp); const cx=750, cy=420; G.edge=path(lp.filter((_,i)=>i%6===0).map(p=>[cx+(p[0]-cx)*.72,cy+(p[1]-cy)*.72])); G.lakes=M.LAKES.map(l=>path(poly(l,.2,4))); G.riv=new Path2D(); M.RIVERS.forEach(r=>{ for(let i=1;i<r.length;i++) G.riv.addPath(path(rough(r[i-1],r[i],.14,4),false)); });
  /* علامات القارة المظلمة: جبال وأشجار ومستنقعات موزعة ببذرة ثابتة */
  const c=D.createElement('canvas').getContext('2d'), r=rnd('dark'); G.mt=new Path2D(); G.tr=new Path2D(); G.sw=new Path2D();
  for(let y=-5200;y<6600;y+=330) for(let x=-9000;x<10600;x+=380){ const a=x+(r()-.5)*330, b=y+(r()-.5)*280, s=70+r()*90, k=r(); if(c.isPointInPath(G.lake,a,b)||[[-60,0],[60,0],[0,90],[0,-90]].some(d=>c.isPointInPath(G.lake,a+d[0]*2,b+d[1]*1.6))) continue; const south=b>2300, ne=b<-900&&a>2600;
    if(south&&k<.62){ for(let i=0;i<3;i++){ const u=a+(i-1)*s*.55, v=b+(i%2)*s*.3; G.sw.moveTo(u-s*.28,v); G.sw.quadraticCurveTo(u-s*.14,v-s*.16,u,v); G.sw.quadraticCurveTo(u+s*.14,v+s*.16,u+s*.28,v); } }
    else if(ne?k<.8:k<.36){ G.mt.moveTo(a-s*.7,b+s*.4); G.mt.lineTo(a,b-s*.7); G.mt.lineTo(a+s*.7,b+s*.4); G.mt.moveTo(a,b-s*.7); G.mt.lineTo(a+s*.12,b-s*.1); G.mt.lineTo(a+s*.3,b+s*.4); }
    else if(k<.86){ for(let i=0;i<3;i++){ const u=a+(i-1)*s*.62, v=b+(i===1?-s*.25:0), q=s*.26; G.tr.moveTo(u+q,v); G.tr.arc(u,v,q,0,7); G.tr.moveTo(u,v+q); G.tr.lineTo(u,v+q*2); } } }
  /* مخطط يورك نيو */
  const [x0,y0,k]=M.YK, z=(u,v)=>[x0+u*k,y0+v*k], q=rnd('yk'), a=-.2, ca=Math.cos(a), sa=Math.sin(a); G.city=path(poly([[-50,-26],[-30,-42],[2,-40],[34,-42],[54,-22],[58,12],[66,34],[46,46],[20,40],[-4,44],[-34,42],[-50,20]].map(p=>z(...p)),.1,4)); G.bld=new Path2D(); G.park=path(poly([[-8,20],[9,19],[11,33],[-7,35]].map(p=>z(...p)),.06,3)); G.air=path(poly([[40,25],[62,23],[60,40],[42,40]].map(p=>z(...p)),.03,2));
  for(let i=-16;i<17;i++) for(let j=-13;j<14;j++){ if(i%5===0||j%4===0) continue; const u=i*4, v=j*4, w=1.3+q()*1.9, h=1.3+q()*1.9, px=u*ca-v*sa, py=u*sa+v*ca, o=z(px,py); if(!c.isPointInPath(G.city,...o)||c.isPointInPath(G.park,...o)||c.isPointInPath(G.air,...o)) continue; [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].forEach((d,n)=>{ const t=z(px+d[0]*ca-d[1]*sa,py+d[0]*sa+d[1]*ca); n?G.bld.lineTo(...t):G.bld.moveTo(...t); }); G.bld.closePath(); }
  return G; }

/* ── الحالة ── */
let R=null, V={x:775,y:425,s:1400}, W=800, H=560, DPR=1, raf=0, fly=null, MK=[], sel='', trip=null, step=0, prog=1, play=0, full_=false, RO=null;
const key=()=>W/V.s;
function fit(b,pad){ const w=b[2]-b[0], h=b[3]-b[1]; return {x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,s:Math.max(w,h*W/H)*(pad||1.05)}; }
const bound=v=>{ v.s=clamp(v.s,1.4,Math.min(15500,15500*W/Math.max(H,1)*.62+2000)); v.x=clamp(v.x,-6800,8300); v.y=clamp(v.y,-3900,4800); return v; };
/* انتقال فان ويك: يبتعد ثم يقترب، فلا تضيع الوجهة */
function goTo(t,ms){ t=bound({...t}); if(reduced()||ms===0){ fly=null; V=t; return paint(); }
  const a={...V}, w0=a.s, w1=t.s, dx=t.x-a.x, dy=t.y-a.y, u1=Math.hypot(dx,dy), rho=1.35; let S, f;
  if(u1<w0*1e-4){ S=Math.abs(Math.log(w1/w0))/rho; const d=w1<w0?-1:1; f=s=>[0,w0*Math.exp(d*rho*s)]; }
  else { const r2=rho*rho, b0=(w1*w1-w0*w0+r2*r2*u1*u1)/(2*w0*r2*u1), b1=(w1*w1-w0*w0-r2*r2*u1*u1)/(2*w1*r2*u1), r0=Math.log(Math.sqrt(b0*b0+1)-b0), r1=Math.log(Math.sqrt(b1*b1+1)-b1); S=(r1-r0)/rho; f=s=>{ const c=Math.cosh(r0), u=w0/(r2*u1)*(c*Math.tanh(rho*s+r0)-Math.sinh(r0)); return [u,w0*c/Math.cosh(rho*s+r0)]; }; }
  const T=ms||clamp(S*420,500,2600), t0=performance.now(); fly=now=>{ const p=clamp((now-t0)/T,0,1), e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2; if(p>=1){ V=t; fly=null; return; } const [u,w]=f(e*S); V={x:a.x+dx*u,y:a.y+dy*u,s:w}; }; tick(); }
const zoomAt=(f,px,py)=>{ fly=null; const k=key(), wx=V.x+(px-W/2)/k, wy=V.y+(py-H/2)/k, s=bound({...V,s:V.s*f}).s, k2=W/s; V=bound({x:wx-(px-W/2)/k2,y:wy-(py-H/2)/k2,s}); paint(); };
function tick(){ if(raf) return; raf=requestAnimationFrame(now=>{ raf=0; if(!R||!R.isConnected) return stop(); if(fly) fly(now); let more=!!fly; if(prog<1&&!fly){ prog=Math.min(1,prog+(reduced()?1:.022)); more=true; } draw(); if(more||fly) tick(); else if(play&&trip) queue(); }); }
const paint=tick;
function stop(){ fly=null; clearTimeout(play); play=0; if(RO){ RO.disconnect(); RO=null; } }

/* ── الرسم ── */
function draw(){ const cv=$('canvas',R), c=cv.getContext('2d'), g=geo(), k=key(), s=V.s, ox=W/2-V.x*k, oy=H/2-V.y*k, view=[V.x-s/2,V.y-H/k/2,V.x+s/2,V.y+H/k/2], sees=b=>b[2]>view[0]&&b[0]<view[2]&&b[3]>view[1]&&b[1]<view[3], px=n=>n/k;
  const world=()=>c.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy); c.setTransform(DPR,0,0,DPR,0,0); c.lineJoin=c.lineCap='round'; const far=s>2600&&!late('Dark Continent');
  c.fillStyle=far?'#17191d':'#132646'; c.fillRect(0,0,W,H); world();
  if(far){ c.lineWidth=px(1.3); c.strokeStyle='#3a3f49'; c.stroke(g.mt); c.strokeStyle='#2c3a33'; c.stroke(g.tr); c.strokeStyle='#2b3b45'; c.stroke(g.sw);
    [[26,'#1d2733'],[17,'#1c3046'],[9,'#1d3a58']].forEach(([w,q])=>{ c.lineWidth=px(w); c.strokeStyle=q; c.stroke(g.lake); }); c.fillStyle='#0b1730'; c.fill(g.lake); c.fillStyle='#10213f'; c.fill(g.edge); c.setLineDash([px(3),px(7)]); c.lineWidth=px(1.6); c.strokeStyle='#6f86b5'; c.stroke(g.edge); c.setLineDash([]); c.lineWidth=px(1.6); c.strokeStyle='#8a93a5'; c.stroke(g.lake); }
  if(s>1000&&far){ const q=c.createRadialGradient(750,425,500,750,425,1240); q.addColorStop(0,'#1d3a66'); q.addColorStop(1,'#16294c'); c.beginPath(); c.arc(750,425,1240,0,7); c.fillStyle=q; c.fill(); c.lineWidth=px(1.5); c.setLineDash([px(8),px(6)]); c.strokeStyle='#8fb0e6'; c.stroke(); c.setLineDash([]); }
  /* شبكة خفيفة على مستوى العالم */
  if(s<3200&&s>240){ c.lineWidth=px(1); c.strokeStyle='#ffffff10'; c.beginPath(); for(let x=Math.ceil(view[0]/100)*100;x<view[2];x+=100){ c.moveTo(x,view[1]); c.lineTo(x,view[3]); } for(let y=Math.ceil(view[1]/100)*100;y<view[3];y+=100){ c.moveTo(view[0],y); c.lineTo(view[2],y); } c.stroke(); }
  const F=g.faces.filter(f=>sees([f.b[0]-px(30),f.b[1]-px(30),f.b[2]+px(30),f.b[3]+px(30)])), tiny=s>4200;
  if(!tiny) [[25,'#1b3560'],[22,'#132646'],[16,'#234474'],[13,'#132646'],[7,'#2d5590']].forEach(([w,q])=>{ c.lineWidth=px(w); c.strokeStyle=q; F.forEach(f=>c.stroke(f.p)); });
  F.forEach(f=>{ c.fillStyle=tiny?'#cfae74':f.c; c.fill(f.p); if(tiny) return; c.save(); c.clip(f.p); c.strokeStyle=f.un?'#00000014':'#00000018'; c.lineWidth=px(26); c.stroke(f.p); c.lineWidth=px(11); c.stroke(f.p);
    if(f.un){ const b=f.b, st=px(11), L=[Math.max(b[0],view[0]),Math.max(b[1],view[1]),Math.min(b[2],view[2]),Math.min(b[3],view[3])], h=L[3]-L[1]; c.beginPath(); for(let x=Math.floor((L[0]-h)/st)*st;x<L[2];x+=st){ c.moveTo(x,L[3]); c.lineTo(x+h,L[1]); } c.lineWidth=px(1); c.strokeStyle='#00000030'; c.stroke(); } c.restore(); });
  if(!tiny){ c.fillStyle='#1b3560'; g.lakes.forEach(l=>{ c.fill(l); c.lineWidth=px(1.2); c.strokeStyle='#0d1424'; c.stroke(l); }); if(s<420){ c.strokeStyle='#2f5f9e'; c.lineWidth=px(s<150?2.4:1.4); c.stroke(g.riv); }
    c.lineWidth=px(1.3); c.setLineDash([px(5),px(4)]); c.strokeStyle='#12101acc'; c.stroke(g.bord); c.setLineDash([]); c.lineWidth=px(1.8); c.strokeStyle='#0d0f18'; c.stroke(g.coast);
    M.PEAKS.forEach(([x,y,z])=>{ if(z*k<4||x<view[0]-z||x>view[2]+z||y<view[1]-z||y>view[3]+z) return; c.beginPath(); c.moveTo(x-z*.7,y+z*.5); c.lineTo(x,y-z*.6); c.lineTo(x+z*.7,y+z*.5); c.closePath(); c.fillStyle='#4b3b2b'; c.fill(); c.beginPath(); c.moveTo(x,y-z*.6); c.lineTo(x+z*.14,y); c.lineTo(x+z*.7,y+z*.5); c.closePath(); c.fillStyle='#0000003a'; c.fill(); }); }
  if(s<60&&sees([196,583,203,589])){ c.globalAlpha=clamp((60-s)/35,0,1); c.fillStyle='#8f6c3d'; c.fill(g.city); c.fillStyle='#5f8a5a'; c.fill(g.park); c.fillStyle='#6f747d'; c.fill(g.air); c.fillStyle='#e2cba0'; c.fill(g.bld); c.lineWidth=px(1.5); c.strokeStyle='#3b2c17'; c.stroke(g.city); c.globalAlpha=1; }
  if(s<4200){ const b=M.INSET; c.fillStyle='#0e1a33'; c.fillRect(...b); c.lineWidth=px(2); c.strokeStyle='#5f78a8'; c.strokeRect(...b); c.lineWidth=px(1); c.strokeRect(b[0]+6,b[1]+6,b[2]-12,b[3]-12); }
  if(trip) route(c,k,px);
  marks(k,ox,oy); }
const pt=id=>P[id]&&P[id][4]!==0?P[id]:null;
function seg(i){ const s=trip.s[i], b=pt(s.p), a=s.f?pt(s.f):i?pt(trip.s[i-1].p):null; return a&&b?[a,b]:null; }
const bow=(a,b)=>{ const dx=b[0]-a[0], dy=b[1]-a[1]; return [(a[0]+b[0])/2+dy*.16,(a[1]+b[1])/2-dx*.16]; };
function route(c,k,px){ const upTo=trip.far&&trip.k==='v5'?step:step; for(let i=0;i<=upTo;i++){ const q=seg(i); if(!q) continue; const [a,b]=q, m=bow(a,b), e=i===step?prog:1, n=40; c.beginPath(); for(let j=0;j<=n*e;j++){ const t=j/n, u=1-t, x=u*u*a[0]+2*u*t*m[0]+t*t*b[0], y=u*u*a[1]+2*u*t*m[1]+t*t*b[1]; j?c.lineTo(x,y):c.moveTo(x,y); } c.lineWidth=px(6); c.strokeStyle='#0d0b13cc'; c.stroke(); c.lineWidth=px(3); c.strokeStyle=i===step?'#f4c542':'#f4c54288'; c.setLineDash(i===step?[]:[px(7),px(6)]); c.stroke(); c.setLineDash([]); } }

/* ── العلامات ── */
function build(){ const L=$('.mp-l',R); L.textContent=''; MK=[]; const on=Object.keys(P).filter(id=>id==='@human'||id[0]!=='@'), T=new Set(trip?trip.s.map(s=>s.p):[]); T.forEach(id=>{ if(P[id]&&!on.includes(id)) on.push(id); });
  on.forEach(id=>{ if(late(id)) return; const p=P[id], t=p[5]==='c0'?'t':p[5], b=D.createElement('button'); b.type='button'; b.className=`mp-m k-${t} p${p[4]}`; b.dataset.id=id; b.innerHTML=`${t==='c'||t==='r'?'':'<i></i>'}<span>${esc(short(id))}</span>`; L.append(b); MK.push({id,b,x:p[0],y:p[1],max:p[2],pr:p[3],t}); });
  M.TEXTS.forEach(([t,x,y,a,z])=>{ if(late('Dark Continent')) return; const b=D.createElement('span'); b.className='mp-t'; b.textContent=t; L.append(b); MK.push({b,x,y,min:a,max:z,pr:10,t:'s'}); });
  { const b=D.createElement('span'), i=M.INSET; b.className='mp-t in'; b.textContent='أماكن لا يحدد المصدر موقعها'; L.append(b); MK.push({b,x:i[0]+i[2]/2,y:i[1]+34,max:2300,pr:95,t:'s'}); }
  MK.forEach(m=>{ const q=m.b.querySelector('span')||m.b; m.w=q.offsetWidth; m.h=q.offsetHeight; m.st=''; }); }
/* أضيق مشهد تبقى فيه العلامة: أسماء الدول والقارات تختفي حين ندخلها */
const MIN={r:420,c:26,w:900}; const minOf=m=>m.min||(m.id==='@human'?2600:m.id==='Mitene Union'?230:m.id==='Balsa Islands'?300:m.id==='Dark Continent'||m.id==='Lake Mobius'||m.id==='New Continent'||m.t==='x'?m.id==='New Continent'?30:2600:m.id==='Yorknew City'?14:m.id==='Greed Island'?44:m.t==='c'&&P[m.id][6]==='Mitene Union'?20:m.t==='c'?170:MIN[m.t]||0);
function marks(k,ox,oy){ const s=V.s, cur=trip&&trip.s[step].p, T=new Set(trip?trip.s.slice(0,step+1).map(q=>q.p):[]), box=[W<=760?[0,0,165,64]:[0,H-66,165,H]], pins=[], hit=(a)=>box.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
  const rank=m=>m.id===sel||m.id===cur?1e3:T.has(m.id)?500+m.pr:m.pr+(W<=760&&(m.t==='c'||m.t==='r')?20:0); MK.sort((a,b)=>rank(b)-rank(a));
  MK.forEach(m=>{ const top=rank(m)>=500, x=m.x*k+ox, y=m.y*k+oy; let st=''; const inSpan=s<=m.max&&s>=minOf(m);
    if((inSpan||(top&&(m.id===sel||m.id===cur||s<m.max*6)))&&x>-40&&x<W+40&&y>-30&&y<H+30){ const lb=m.t==='c'||m.t==='r'||m.t==='s', w=m.w/2+3, O=lb?[['',[x-w,y-m.h/2,x+w,y+m.h/2]]]:[['',[x-w,y-9,x+w,y+m.h+5]],['t',[x-w,y-m.h-7,x+w,y+9]],['l',[x-m.w-15,y-m.h/2,x+9,y+m.h/2]],['r',[x-9,y-m.h/2,x+m.w+15,y+m.h/2]]], f=M.SIDE[m.id]; if(f) O.sort((a,b)=>(b[0]===f)-(a[0]===f)); let o=O.find(q=>!hit(q[1])&&(lb||q[1][0]>0&&q[1][2]<W)); if(!o&&top&&(m.id===sel||m.id===cur)) o=O[0]; if(o){ st='a'; if(m.sd!==o[0]){ m.b.dataset.s=o[0]; m.sd=o[0]; } box.push(o[1]); if(!lb) pins.push([x,y]); } else if(!lb&&!pins.some(q=>Math.hypot(q[0]-x,q[1]-y)<19)){ st='d'; pins.push([x,y]); } }
    if(st) m.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const cl=st+(m.id===sel?' on':'')+(m.id===cur?' cur':''); if(cl!==m.st){ m.b.classList.toggle('a',st==='a'); m.b.classList.toggle('d',st==='d'); m.b.classList.toggle('on',m.id===sel); m.b.classList.toggle('cur',m.id===cur); m.st=cl; } });
  const tk=$('.mp-who',R); if(trip){ const q=seg(step), b=P[trip.s[step].p]; let x=b&&b[0], y=b&&b[1]; if(q&&prog<1){ const [a,z]=q, n=bow(a,z), t=prog, u=1-t; x=u*u*a[0]+2*u*t*n[0]+t*t*z[0]; y=u*u*a[1]+2*u*t*n[1]+t*t*z[1]; } tk.hidden=!b; if(b) tk.style.transform=`translate(${(x*k+ox).toFixed(1)}px,${(y*k+oy).toFixed(1)}px)`; } else tk.hidden=true;
  const lv=level(); $$('.mp-lv button',R).forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===lv)); $('[data-z="1"]',R).disabled=V.s<=1.45; }
function level(){ const s=V.s, c=[V.x,V.y]; if(s>5200) return 'dark'; const L=M.LEVELS.filter(l=>l.k!=='dark'&&l.k!=='world').find(l=>{ const b=l.b, w=fit(b).s; return c[0]>b[0]&&c[0]<b[2]&&c[1]>b[1]&&c[1]<b[3]&&s<w*1.5; }); return L?L.k:s>620&&s<2600?'world':''; }

/* ── المكان المختار ── */
const kids=id=>PLACES().filter(k=>P[k]&&P[k][6]===id&&!late(k)), chain=id=>{ const o=[]; let q=P[id]&&P[id][6]; while(q&&o.length<6){ o.unshift(q); q=P[q]&&P[q][6]; } return o; };
const view4=id=>{ const p=P[id]; const lv=M.LEVELS.find(l=>l.s===id); if(lv) return fit(lv.b); const k=kids(id).concat(kids(id).flatMap(kids)); if(k.length&&p[5]!=='r'){ const xs=k.map(i=>P[i][0]).concat(p[0]), ys=k.map(i=>P[i][1]).concat(p[1]), w=Math.max(...xs)-Math.min(...xs), h=Math.max(...ys)-Math.min(...ys); return fit([Math.min(...xs)-w*.2-.6,Math.min(...ys)-h*.25-.6,Math.max(...xs)+w*.2+.6,Math.max(...ys)+h*.25+.6]); } return {x:p[0],y:p[1],s:p[5]==='r'||p[5]==='c'&&p[2]>1000?760:Math.min(p[2]*.6,520)}; };
const chRef=c=>c?`<a class="chip" data-ni="1" href="#/read/${c}">الفصل ${c}</a>`:'', epRef=e=>{ const m=/Episode (\d+) \(2011\)/.exec(field(e,'anime debut').t||''); return m?`<a class="chip" data-ni="1" href="${X().href('Episode '+m[1]+' (2011)')}">الحلقة ${m[1]}</a>`:''; };
const mini=(id)=>`<button type="button" class="mp-s" data-go="${esc(id)}">${esc(short(id))}</button>`;
function card(id){ const e=E(id), b=$('.mp-p',R); if(!id||!e&&id[0]!=='@'){ b.hidden=true; b.innerHTML=''; return; }
  const p=P[id], im=e&&e.im&&e.im.length?X().thumb(e,'mp-img'):'', ch=chain(id), K=kids(id), who=e?['inhabitants','controlled by'].flatMap(k=>field(e,k).l||[]).filter((w,i,a)=>E(w)&&E(w).ty==='character'&&a.indexOf(w)===i&&!(shield>=0&&!open&&Math.min(...((E(w).arcs||[]).map(a=>X().ARC_ORDER.indexOf(a)).filter(i=>i>=0)),9)>shield)).slice(0,7):[];
  const txt=id==='@human'?'كل القارات والبحار التي يعرفها البشر، وكل ما حدث في القصة حتى الآن، داخل هذه البقعة وسط بحيرة واحدة.':e&&e.ar&&e.ar.t||'';
  b.innerHTML=`<button type="button" class="mp-x" data-x aria-label="أغلق البطاقة">✕</button>${im?`<div class="mp-im">${im}</div>`:''}<div class="mp-b">${ch.length?`<p class="mp-c">${ch.map(mini).join('<span aria-hidden="true">›</span>')}</p>`:''}<h2 tabindex="-1">${esc(full(id))}</h2><p class="mp-k"><span class="mp-d p${p?p[4]:0}"></span>${p?`${KIND[p[5]]||''}. ${NOTE[prec(id)]}.`:''}</p>${txt?`<p class="mp-tx">${esc(txt)}</p>`:''}
    ${e?`<p class="mp-r">${chRef(debut(e))}${epRef(e)}</p>`:''}${K.length?`<h3>${id==='Yorknew City'||P[id][5]==='t'?'داخل المدينة':'في داخله'} <small>${K.length}</small></h3><p class="mp-ks">${K.map(mini).join('')}</p>`:''}${who.length?`<h3>مرتبطون بالمكان</h3><p class="mp-w">${who.map(w=>`<a href="${X().href(w)}" title="${esc(full(w))}" aria-label="${esc(full(w))}" data-ni="1"><span class="who-th">${X().thumb(E(w),'who-img')}</span></a>`).join('')}</p>`:''}
    ${id==='@human'?'<p><button type="button" class="btn primary" data-lv="world">ادخل العالم المعروف</button></p>':e?`<p class="mp-go">${window.HXH_SCENE3D&&window.HXH_SCENE3D.keyFor(id)?'<a class="btn primary" href="#/places/'+window.HXH_SCENE3D.keyFor(id)+'">ادخله ثلاثي الأبعاد</a>':''}${K.length||P[id]?`<button type="button" class="btn primary" data-zoom="${esc(id)}">${K.length?'ادخله على الخريطة':'قرّب إليه'}</button>`:''}<a class="btn" href="${X().href(id)}">الصفحة الكاملة</a></p>`:''}</div>`; b.hidden=false; b.scrollTop=0; }
function pick(id,o){ o=o||{}; if(trip&&!o.keep) endTrip(); sel=id||''; card(sel); if(!o.silent) hash(); if(sel&&P[sel]&&o.move!==false) goTo(o.zoom?view4(sel):frame(sel)); paint(); if(o.focus){ const h=$('.mp-p h2',R); if(h) h.focus({preventScroll:true}); } }
/* يكفي أن يصير المكان في المشهد ظاهراً باسمه، فلا نقفز إن كان كذلك */
function frame(id){ const p=P[id], k=key(), x=(p[0]-V.x)*k+W/2, y=(p[1]-V.y)*k+H/2, side=W>760&&!$('.mp-p',R).hidden?330:0, ok=V.s<=p[2]&&V.s>=minOf({id,t:p[5]})&&x>40&&x<W-side-20&&y>40&&y<H-60; if(ok) return V; const v=view4(id); return side?{...v,x:v.x+side/2/(W/v.s)}:v; }
function hash(){ const h='#/places'+(sel&&sel[0]!=='@'?'/'+encodeURIComponent(sel):''); if(location.hash!==h) try{ history.replaceState(history.state,'',h); }catch(_){ } }

/* ── الرحلات ── */
const live=t=>t.s.filter(s=>{ const c=s.c||debut(E(s.p))||FAR[s.p]; return !(shield>=0&&!open&&c&&arcOf(c)>shield); });
function startTrip(k){ const t=M.TRIPS.find(q=>q.k===k), s=live(t); if(!s.length) return; sel=''; card(''); hash(); trip={...t,s,cut:s.length<t.s.length}; step=0; prog=1; build(); $('.mp-who',R).innerHTML=`<span class="who-th">${X().thumb(E(t.who),'who-img')}</span>`; $$('.mp-tr button',R).forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===k)); show(0); }
function endTrip(){ if(!trip) return; clearTimeout(play); play=0; trip=null; $('.mp-j',R).hidden=true; $$('.mp-tr button',R).forEach(b=>b.setAttribute('aria-pressed','false')); build(); paint(); }
function show(i){ if(!trip) return; step=clamp(i,0,trip.s.length-1); const s=trip.s[step], q=seg(step), b=pt(s.p), j=$('.mp-j',R), e=E(s.p), c=s.c||debut(e), off=s.p==='@tree'||P[s.p]&&P[s.p][4]===0; prog=q?0:1; j.hidden=false;
  const last=step===trip.s.length-1; j.innerHTML=`<div class="mp-jt"><b>${esc(trip.t)}</b><span>${step+1} من ${trip.s.length}</span><button type="button" class="mp-x" data-end aria-label="أنهِ الرحلة">✕</button></div><div class="mp-pr"><i style="width:${100*(step+1)/trip.s.length}%"></i></div><h2>${e&&s.p[0]!=='@'?`<button type="button" class="mp-s big" data-info="${esc(s.p)}">${esc(full(s.p))}</button>`:esc(full(s.p))}${off?'<small>خارج الخريطة</small>':''}</h2><p role="status" aria-live="polite">${esc(s.t)}</p><div class="mp-jn"><button type="button" class="btn" data-st="-1"${step?'':' disabled'}>السابق</button><button type="button" class="btn primary" data-st="1"${last?' disabled':''}>التالي</button><button type="button" class="btn" data-play aria-pressed="${!!play}">${play?'أوقف':'شغّلها'}</button>${c?chRef(c):''}</div>${last&&trip.cut?'<p class="mp-cut">بقية الرحلة مخفية: فيها أحداث بعد الأرك الذي حددته في درع الحرق.</p>':''}`;
  let t; if(s.p==='@tree') t=null; else if(q){ const [a,z]=q, m=bow(a,z), x=[a[0],z[0],m[0]], y=[a[1],z[1],m[1]], f=fit([Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)],1.7); t={...f,s:clamp(f.s,Math.min(90,P[s.p][2]*.5),P[s.p][2]*.92)}; if(t.s<f.s*.98) t={x:z[0],y:z[1],s:t.s}; if(trip.far&&Math.hypot(z[0]-750,z[1]-425)>1100) t={...f,s:Math.max(f.s,6000)}; } else if(P[s.p]) t={x:P[s.p][0],y:P[s.p][1],s:off?Math.min(820,820*W/H*.7):Math.min(P[s.p][2]*.6,900)};
  if(t){ if(W<=760) t.y+=0; goTo(t); } paint(); }
function halt(){ clearTimeout(play); play=0; const b=R&&$('[data-play]',R); if(b){ b.textContent='شغّلها'; b.setAttribute('aria-pressed','false'); } }
function queue(){ clearTimeout(play); if(!trip||!play) return; play=setTimeout(()=>{ if(!trip) return; if(step>=trip.s.length-1) return halt(); show(step+1); },Math.max(2600,trip.s[step].t.length*62)); }

/* ── الصفحة ── */
function index(){ const inR=new Set(), tree=id=>[id,...PLACES().filter(k=>P[k]&&P[k][6]===id).flatMap(tree)], rows=M.REGIONS.map(([t,roots])=>[t,roots.flatMap(tree).filter(id=>E(id)&&!inR.has(id)&&(inR.add(id),true))]); let hid=0;
  /* مدينة يورك نيو لها قسمها، فلا تتكرر تحت يوربيا */
  const yk=new Set(tree('Yorknew City')); rows.forEach(r=>{ if(r[0]!=='مدينة يورك نيو') r[1]=r[1].filter(id=>!yk.has(id)); else r[1]=[...yk]; }); const left=PLACES().filter(id=>!inR.has(id)&&!yk.has(id)); if(left.length) rows.push(['أماكن أخرى',left]);
  const html=rows.map(([t,L])=>{ const v=L.filter(id=>!late(id)); hid+=L.length-v.length; return v.length?`<section><h3>${t} <small>${v.length}</small></h3><div class="mp-ix">${v.map(id=>`<button type="button" data-go="${esc(id)}"><span class="mp-th">${X().thumb(E(id),'mp-ti')}</span><span><b>${esc(full(id))}</b><small>${E(id).ar&&E(id).ar.r?esc(E(id).ar.r):''}</small></span></button>`).join('')}</div></section>`:''; }).join(''); return {html,hid}; }
function view(id){ shield=readShield(); open=false; stop(); trip=null; sel=''; D.title='خريطة العالم — مرجع هنتر × هنتر'; const n=PLACES().length, ix=index();
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › الأماكن</div><div class="ng-top"><h1>خريطة العالم</h1><p class="lead">${n} مكاناً على خريطة واحدة. ${late('Dark Continent')?'قرّب من القارات':'قرّب من القارة المظلمة'} حتى شوارع يورك نيو، واضغط أي مكان لتعرفه، أو اتبع رحلة من رحلات القصة.</p></div>
  <p class="mp-3d"><a class="btn primary" href="#/places/3d">العالم كله ثلاثي الأبعاد</a> <a class="btn" href="#/places/arc1">أرك الامتحان بمقياس حقيقي</a> <a class="btn" href="#/places/index">فهرس أماكن الحلقات</a></p>
  ${window.HXH_SCENE3D?window.HXH_SCENE3D.gallery():''}
  <div class="mp"><div class="mp-top"><div class="mp-f"><input type="search" id="mp-q" placeholder="ابحث عن مكان" aria-label="ابحث عن مكان" autocomplete="off"><div class="mp-res" hidden></div></div><div class="ng-seg mp-lv" role="group" aria-label="انتقل إلى">${M.LEVELS.map(l=>`<button type="button" data-k="${l.k}" aria-pressed="false"${l.s&&late(l.s)?' disabled title="بعد الأرك الذي حددته في درع الحرق"':''}>${l.t}</button>`).join('')}</div></div>
   <div class="mp-v" tabindex="0" role="application" aria-label="خريطة العالم. الأسهم للتحريك، و + و - للتقريب والإبعاد"><canvas aria-hidden="true"></canvas><div class="mp-l"></div><div class="mp-who" hidden></div><div class="mp-z"><button type="button" data-z="1" aria-label="قرّب">+</button><button type="button" data-z="-1" aria-label="أبعد">−</button><button type="button" data-full aria-pressed="false" aria-label="ملء الشاشة"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div><p class="mp-h" hidden></p><aside class="mp-p" hidden aria-label="المكان المختار"></aside></div>
   <div class="mp-j" hidden></div>
   <div class="mp-tr"><h2>اتبع رحلة</h2><div>${M.TRIPS.map(t=>{ const q=live(t).length; return `<button type="button" data-t="${t.k}" aria-pressed="false"${q?'':' disabled title="بعد الأرك الذي حددته في درع الحرق"'}><span class="who-th">${q?X().thumb(E(t.who),'who-img'):''}</span><span><b>${t.t}</b><small>${q?num(q,'محطة واحدة','محطتان','محطات','محطة'):'مخفية'}</small></span></button>`; }).join('')}</div></div>
   <p class="mp-lg"><span><i class="mp-d p1"></i>موقعه على خريطة في المصدر</span><span><i class="mp-d p2"></i>موقعه تقريبي داخل منطقته</span><span><i class="mp-d p0"></i>لا يحدد المصدر موقعه</span><span><i class="mp-ht"></i>بلاد بلا اسم في المصدر</span></p></div>
  <p class="muted relnote">السواحل رسم أصلي مبسّط لهذا الموقع. المواقع النسبية من خريطة العالم وخريطة اتحاد ميتيني ونصوص الأماكن في Hunterpedia، وترتيب الأماكن داخل المدن وجزيرة الطمع تخطيطي.</p>
  <section class="md-sec mp-all"><h2>كل الأماكن</h2>${ix.hid?`<div class="md-cv"><p>${num(ix.hid,'مكان واحد مخفي','مكانان مخفيان','أماكن مخفية','مكاناً مخفياً')}: يظهر بعد الأرك الذي حددته في درع الحرق.</p><button type="button" class="btn primary" data-open>أظهرها</button></div>`:''}${ix.html}</section>`);
  R=$('.mp'); wire(); size(); build(); const L=M.LEVELS[1]; V=bound(fit(W>760&&L.wide?L.wide:L.b,1.02)); draw(); if(D.fonts&&D.fonts.ready) D.fonts.ready.then(()=>{ if(R&&R.isConnected){ build(); paint(); } });
  if(id&&P[id]&&!late(id)) pick(id,{zoom:true,silent:true}); else if(id&&E(id)) X().toast&&X().toast('هذا المكان مخفي بدرع الحرق.'); }
function size(){ const v=$('.mp-v',R), c=$('canvas',R); W=v.clientWidth||800; H=v.clientHeight||560; DPR=Math.min(2,devicePixelRatio||1); const p=$('.mp-p',R), nar=innerWidth<=760; if(nar!==(p.parentElement!==v)) nar?v.after(p):v.append(p); c.width=W*DPR; c.height=H*DPR; }
let hintT=0; const hint=t=>{ const h=$('.mp-h',R); h.textContent=t; h.hidden=false; clearTimeout(hintT); hintT=setTimeout(()=>{ h.hidden=true; },1600); };
function setFull(on){ full_=on; R.classList.toggle('full',on); D.documentElement.classList.toggle('mp-lock',on); const b=$('[data-full]',R); b.setAttribute('aria-pressed',on); b.setAttribute('aria-label',on?'اخرج من ملء الشاشة':'ملء الشاشة'); size(); paint(); }
function wire(){ const me=R, gone=()=>R!==me||!me.isConnected, v=$('.mp-v',R), q=$('#mp-q',R), res=$('.mp-res',R), PT=new Map(); let moved=0, pd=0, down=null; full_=false; D.documentElement.classList.remove('mp-lock');
  const lv=k=>{ const l=M.LEVELS.find(z=>z.k===k); if(trip) endTrip(); sel=''; card(''); hash(); goTo(fit(k==='world'&&W>760?l.wide:l.b)); };
  const main=R.closest('main')||D.getElementById('app')||D.body;
  main.addEventListener('click',on); function on(ev){ if(gone()){ main.removeEventListener('click',on); return; } const t=ev.target.closest('button'); if(!t||!main.contains(t)) return; const d=t.dataset;
    if(d.open!==undefined){ open=true; const s=sel; viewOpen(s); return; }
    if(t.classList.contains('mp-m')){ if(moved>6) return; if(d.id==='@human') return pick('@human',{move:false}); if(d.id[0]==='@') return; pick(d.id,{keep:false,focus:ev.detail===0}); if(W<=760) reveal(); return; }
    if(d.go){ const far=!R.contains(t); res.hidden=true; if(far) R.scrollIntoView({block:'start',behavior:reduced()?'auto':'smooth'}); pick(d.go,{zoom:far||!!t.closest('.mp-res'),focus:ev.detail===0&&far}); return; }
    if(d.zoom) return goTo(view4(d.zoom)); if(d.lv) return lv(d.lv); if(t.closest('.mp-lv')) return lv(d.k);
    if(d.x!==undefined){ pick(''); v.focus({preventScroll:true}); return; } if(d.end!==undefined) return endTrip();
    if(d.z) return goTo({...V,s:V.s*(d.z==='1'?.5:2)},320); if(d.full!==undefined) return setFull(!full_);
    if(d.t){ if(trip&&trip.k===d.t) return endTrip(); startTrip(d.t); reveal(); return; } if(d.st){ clearTimeout(play); play=0; const back=d.st; show(step+ +d.st); const b=$(`[data-st="${back}"]`,R); if(b&&!b.disabled) b.focus({preventScroll:true}); return; }
    if(d.play!==undefined){ if(play) halt(); else { play=1; if(step>=trip.s.length-1) show(0); else show(step+1); } return; }
    if(d.info){ const id=d.info; halt(); card(id); return; } }
  const reveal=()=>{ const r=v.getBoundingClientRect(), h=parseInt(getComputedStyle(D.documentElement).getPropertyValue('--hdr'),10)||66; if(r.top<h||r.top>innerHeight*.3) scrollBy({top:r.top-h-10,behavior:reduced()?'auto':'smooth'}); };
  /* السحب والتقريب. إصبع واحدة تمرر الصفحة، وإصبعان تحركان الخريطة؛ في ملء الشاشة تكفي إصبع */
  v.addEventListener('pointerdown',ev=>{ if(ev.button||ev.target.closest('.mp-p,.mp-z')) return; moved=0; PT.set(ev.pointerId,[ev.clientX,ev.clientY]); down=ev.target; if(PT.size===2){ const [a,b]=[...PT.values()]; pd=Math.hypot(a[0]-b[0],a[1]-b[1]); } });
  v.addEventListener('pointermove',ev=>{ const p=PT.get(ev.pointerId); if(!p) return; const dx=ev.clientX-p[0], dy=ev.clientY-p[1], one=PT.size===1; if(one&&ev.pointerType==='touch'&&!full_){ moved+=Math.abs(dx)+Math.abs(dy); if(moved>24&&Math.abs(dx)>Math.abs(dy)) hint('حرّك الخريطة بإصبعين'); p[0]=ev.clientX; p[1]=ev.clientY; return; }
    moved+=Math.abs(dx)+Math.abs(dy); if(moved<4) return; if(!v.hasPointerCapture(ev.pointerId)) try{ v.setPointerCapture(ev.pointerId); }catch(_){ } v.classList.add('drag'); fly=null; const k=key(), n=PT.size; p[0]=ev.clientX; p[1]=ev.clientY; V=bound({...V,x:V.x-dx/k/n,y:V.y-dy/k/n});
    if(n===2){ const [a,b]=[...PT.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), r=v.getBoundingClientRect(); if(pd&&d) zoomAt(pd/d,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top); pd=d; } paint(); });
  const up=ev=>{ PT.delete(ev.pointerId); pd=0; if(!PT.size){ v.classList.remove('drag'); setTimeout(()=>{ moved=0; },0); } }; v.addEventListener('pointerup',up); v.addEventListener('pointercancel',up);
  v.addEventListener('wheel',ev=>{ if(ev.target.closest('.mp-p')) return; if(!ev.ctrlKey&&!ev.metaKey&&!full_&&D.activeElement!==v){ hint('اضغط الخريطة أولاً، أو Ctrl مع العجلة، للتقريب'); return; } ev.preventDefault(); const r=v.getBoundingClientRect(); zoomAt(Math.exp(clamp(ev.deltaY*(ev.deltaMode?30:1),-240,240)*.0022),ev.clientX-r.left,ev.clientY-r.top); },{passive:false});
  v.addEventListener('dblclick',ev=>{ if(ev.target.closest('button,.mp-p')) return; const r=v.getBoundingClientRect(), k=key(); goTo({x:V.x+(ev.clientX-r.left-W/2)/k*.6,y:V.y+(ev.clientY-r.top-H/2)/k*.6,s:V.s*.42},420); });
  v.addEventListener('keydown',ev=>{ if(ev.ctrlKey||ev.metaKey||ev.altKey) return; const A={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]}[ev.key]; if(A&&!ev.target.closest('.mp-p')){ ev.preventDefault(); ev.stopPropagation(); goTo({...V,x:V.x+A[0]*V.s,y:V.y+A[1]*V.s*H/W},220); } else if(ev.key==='+'||ev.key==='='){ ev.preventDefault(); goTo({...V,s:V.s*.6},260); } else if(ev.key==='-'){ ev.preventDefault(); goTo({...V,s:V.s*1.7},260); } });
  const esc_=ev=>{ if(gone()){ D.removeEventListener('keydown',esc_); if(!R||!R.isConnected) D.documentElement.classList.remove('mp-lock'); return; } if(ev.key!=='Escape') return; if(!res.hidden){ res.hidden=true; return; } if(sel){ pick(''); } else if(full_) setFull(false); }; D.addEventListener('keydown',esc_);
  /* البحث */
  const N=s=>X().norm(s); q.addEventListener('input',()=>{ const k=N(q.value); if(k.length<2){ res.hidden=true; return; } const L=PLACES().filter(id=>P[id]&&!late(id)&&N(full(id)+' '+short(id)+' '+id).includes(k)).sort((a,b)=>(N(short(b)).startsWith(k)-N(short(a)).startsWith(k))||P[b][3]-P[a][3]).slice(0,8); res.innerHTML=L.length?L.map(id=>`<button type="button" data-go="${esc(id)}"><span class="mp-th">${X().thumb(E(id),'mp-ti')}</span><span><b>${esc(full(id))}</b><small>${esc(chain(id).map(short).join(' › ')||KIND[P[id][5]])}</small></span></button>`).join(''):'<p>لا مكان بهذا الاسم.</p>'; res.hidden=false; });
  q.addEventListener('keydown',ev=>{ const b=$$('button',res); if(ev.key==='Enter'&&b[0]&&!res.hidden){ ev.preventDefault(); b[0].click(); } else if(ev.key==='ArrowDown'&&b[0]){ ev.preventDefault(); b[0].focus(); } }); res.addEventListener('keydown',ev=>{ const b=$$('button',res), i=b.indexOf(D.activeElement); if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ ev.preventDefault(); const n=b[i+(ev.key==='ArrowDown'?1:-1)]; (n||q).focus(); } });
  D.addEventListener('pointerdown',function f(ev){ if(gone()){ D.removeEventListener('pointerdown',f); return; } if(!ev.target.closest('.mp-f')) res.hidden=true; });
  RO=new ResizeObserver(()=>{ if(!R||!R.isConnected) return; size(); draw(); }); RO.observe(v); }
function viewOpen(s){ const y=scrollY; view(''); open=true; const o=index(); $('.mp-all').innerHTML='<h2>كل الأماكن</h2>'+o.html; $$('.mp-lv button',R).forEach(b=>{ b.disabled=false; b.title=''; }); $$('.mp-tr button',R).forEach((b,i)=>{ const t=M.TRIPS[i]; b.disabled=false; b.title=''; $('.who-th',b).innerHTML=X().thumb(E(t.who),'who-img'); $('small',b).textContent=num(t.s.length,'محطة واحدة','محطتان','محطات','محطة'); }); build(); scrollTo(0,y); if(s) pick(s); paint(); }

/* زر «على الخريطة» في صفحة المكان */
D.addEventListener('hxh:render',()=>{ const m=location.hash.match(/^#\/e\/([^?]+)/); if(!m) return; let id; try{ id=decodeURIComponent(m[1]); }catch(_){ return; } const e=E(id); if(!e||e.ty!=='location'||!P[id]||D.querySelector('.mp-on')) return; const h=D.querySelector('main .ehead'); if(h) h.insertAdjacentHTML('beforeend',`<p class="mp-on"><a class="btn" href="#/places/${encodeURIComponent(id)}">على الخريطة</a></p>`); });
/* العالم المجسّم (#/places/3d): يُحمَّل مع three.js عند أول فتح */
const script=(src,have)=>have()?Promise.resolve():new Promise((ok,no)=>{ const s=D.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>{ s.remove(); no(new Error(src)); }; D.head.appendChild(s); });
const view3d=()=>Promise.all([script('vendor/three.min.js',()=>window.THREE),script('world3d.js',()=>window.HXH_WORLD3D)]).then(()=>{ if(location.hash.startsWith('#/places/3d')) window.HXH_WORLD3D.view(); });
const lib={geo,full,short,KIND,NOTE,prec,minOf:id=>minOf({id,t:P[id][5]}),late:id=>{ shield=readShield(); open=false; return late(id); }};
window.HXH_WORLDMAP={lib,shield(){ if(D.querySelector('.w3')) return window.HXH_WORLD3D.shield(); const s=readShield(); if(s===shield||!R||!R.isConnected) return; const y=scrollY; view(''); scrollTo(0,y); },_:()=>({V,W,H,MK,trip,step,sel,level})};
/* أرك الامتحان بمقياس حقيقي (#/places/arc1-<محطة>) */
const arc1=id=>script('vendor/three.min.js',()=>window.THREE).then(()=>script('exam3d.js',()=>window.HXH_ARC1)).then(()=>{ if(location.hash.startsWith('#/places/arc1')) window.HXH_ARC1.view(id.slice(5)); });
/* فهرس أماكن الحلقات (#/places/index): اسم المكان وتوقيته وترتيبه وما قيل عن المسافات، بمخطط من تصميم الموقع */
const EPS=[
  {n:1,t:'الانطلاق من جزيرة الحوت',note:'لا تُذكر مسافة ولا مدة للرحلة البحرية.',s:[
    ['ميناء جزيرة الحوت','0:47','مرفأ صيد، ومنه يبدأ السفر.'],
    ['بحيرة «سيد البحيرة»','1:41','في الغابة.'],
    ['صالة الطعام في البيت','3:40','مائدة طويلة ونافذة بارزة ودرج.'],
    ['بيت ميتو','3:56','على تلة قرب البحر.'],
    ['غرفة غون','4:00','غرفة بسجادة وخزانة أدراج وصنارات.'],
    ['السفينة','6:47','تنقل المتقدّمين إلى أقرب ميناء من موقع الامتحان.'],
    ['سطح السفينة','7:10','سطح خشبي وسارية بمرقب.'],
    ['عنبر الركّاب','10:00','ركّاب متكدّسون بين الصناديق.'],
    ['غرفة القيادة','11:10','صفّ نوافذ وخرائط ودفّة.']]},
  {n:2,t:'من الميناء إلى المرشدين',note:'لا تُذكر مسافات بالكيلومترات.',s:[
    ['ميناء دولي','0:20','أقرب ميناء إلى موقع الامتحان بحسب القبطان.'],
    ['لوحة الخريطة على الواجهة البحرية','1:30','لوحة كبيرة أمام مبنى بمظلات.'],
    ['سهل بطريق ترابي','3:10','طريق متعرّج في أرض مفتوحة.'],
    ['البلدة المهجورة','3:24','المرور بها لازم للوصول إلى الشجرة.'],
    ['ساحة السؤال','4:30','منصّة خشبية وباب مزدوج داخل البلدة.'],
    ['الطريق إلى القمة','9:33','المُعلن ساعتان، وعند حلول الظلام كان قد مضى نحو أربع.'],
    ['ممرّ الغابة','11:40','طريق ليلي عليه لافتة.'],
    ['كوخ المرشدين','12:05','أسفل الشجرة التي على التلة، وهي بعكس اتجاه طريق زابان.'],
    ['الطيران إلى موقع الامتحان','19:55','مع المرشدين، ولا تُذكر المسافة.']]},
  {n:3,t:'مدينة زابان ومدخل الامتحان',note:'لا تُذكر مسافات.',s:[
    ['مدينة زابان','0:26','موقع الامتحان، ولا يُبلغ من دون مساعدة المرشدين.'],
    ['المطعم','2:17','مدخل الامتحان، ويبدو مطعماً عادياً.'],
    ['الغرفة الخلفية','3:57','هي في الحقيقة مصعد ينزل إلى ما تحت الأرض.'],
    ['قاعة التجمّع في النفق','6:16','ينتظر فيها المتقدّمون، والمصعد هو طريق الانسحاب.']]},
  {n:4,t:'النفق وما بعده',note:'المذكور مسافات مقطوعة حتى لحظتها، ولا يُذكر طول النفق كاملاً.',s:[
    ['النفق','0:55','بعد ساعتين من البدء. يُقال إن طول المضمار تاريخياً 40 كم.'],
    ['النفق بعد أربع ساعات','3:55','المقطوع نحو 60 كم.'],
    ['بداية الدرج','5:57','المقطوع 80 كم.'],
    ['مخرج النفق','12:46','نهاية الدرج، وفوقه أرض عشبية يغطيها الضباب.'],
    ['مستنقعات نوميري','19:54','المرحلة التالية، وتُعرف بمستنقع الأكاذيب.']]},
  {n:5,t:'المستنقعات والغابة',note:'لا تُذكر مسافة.',s:[
    ['مستنقعات نوميري','1:59','أرض يغطيها ضباب كثيف، ويقطعها المتقدّمون ركضاً.'],
    ['الأرض العشبية','8:07','منطقة مفتوحة ضبابية خارج مسار المتقدّمين.'],
    ['طريق الغابة','17:13','يقود إلى موقع المرحلة الثانية.'],
    ['بوابة موقع المرحلة الثانية','19:24','سور وبوابة في نهاية الطريق.']]},
  {n:6,t:'محمية بيسكا ثم الوادي',note:'لا تُذكر مسافة.',s:[
    ['ساحة الاختبار في محمية بيسكا','1:27','مبنى أمامه ساحة فيها مطابخ للطهي.'],
    ['غابة بيسكا','4:31','غابة مجاورة للساحة يجري فيها الصيد.'],
    ['الوادي العميق','15:29','شقّ في أرض صخرية حمراء، ينتقلون إليه بالمنطاد.']]},
  {n:7,t:'على متن المنطاد',note:'الوصول مُعلن في الثامنة صباح اليوم التالي.',s:[
    ['قاعة المأدبة','1:24','يُذكر أن العشاء فيها.'],
    ['ممرّ النوافذ','6:37','ممرّ يطلّ على أضواء المدن ليلاً.'],
    ['صالة الرياضة','12:00','غرفة مبطّنة الجدران بأرضية خشبية.']]},
  {n:8,t:'قمة برج الخداع وداخله',note:'المهلة المعلنة للنزول 72 ساعة.',s:[
    ['قمة برج الخداع','1:14','سطح مكشوف، والمطلوب بلوغ أسفل البرج.'],
    ['غرفة الخماسي','5:36','غرفة مغلقة لا يُفتح بابها إلا بخمسة متسابقين.'],
    ['ساحة النزال','12:21','منصّة مربّعة فوق هاوية.']]},
  {n:9,t:'نزالات البرج',note:'لا تُذكر مسافة.',s:[
    ['ساحة النزال','1:46','المنصّة نفسها فوق الهاوية، تصلها جسور تمتدّ من الجانبين.']]},
  {n:10,t:'داخل البرج',note:'تظهر على الساعة 60 ساعة و57 دقيقة متبقية.',s:[
    ['ساحة النزال','1:43','موقع جولات فريق جون.'],
    ['قاعة الشموع','7:24','قاعة أخرى في البرج يحيط بها درج.']]},
  {n:11,t:'برج الخداع',note:'لا تُذكر مسافة.',s:[
    ['ساحة النزال','1:40','المنصّة فوق الهاوية داخل البرج.']]},
  {n:12,t:'من الانتظار إلى أسفل البرج',note:'خسارة رهان تكلّف الفريق 50 ساعة من المهلة.',s:[
    ['غرفة الانتظار','2:52','فيها أرائك ورفوف كتب وساعة العدّ.'],
    ['ممرّ العربة','11:09','سكّة داخل البرج.'],
    ['غرفة الأسلحة','13:24','جدرانها حمراء وعليها أسلحة.'],
    ['القاعة السفلى','19:37','نقطة الوصول أسفل البرج.']]},
  {n:14,t:'القارب وجزيرة زيفيل',note:'القارب يستغرق ساعتين، والبقاء في الجزيرة أسبوع.',s:[
    ['ساحل الانطلاق','1:40','أرض رملية مطلّة على البحر.'],
    ['القارب','5:25','ينقل المتقدّمين إلى الجزيرة.'],
    ['شاطئ جزيرة زيفيل','9:31','موضع النزول.'],
    ['الأعشاب العالية','12:48','أرض مفتوحة بين الأشجار.'],
    ['النهر','18:34','مجرى ماء داخل الغابة.']]},
  {n:15,t:'جزيرة زيفيل',note:'يبقى عند 19:59 أربعة أيام من المرحلة.',s:[
    ['جزيرة زيفيل','0:28','اليوم الثاني من المرحلة.']]},
  {n:16,t:'جزيرة زيفيل',note:'لا تُذكر مسافة.',s:[
    ['جزيرة زيفيل','2:56','البحث عن الأهداف في أنحاء الجزيرة.']]},
  {n:17,t:'غابات الجزيرة وساحلها',note:'يبقى يوم واحد عند 8:09.',s:[
    ['غابة الجذور','2:32','أشجار ضخمة تغطي جذورها الأرض.'],
    ['الساحل','8:33','حافة خضراء تشرف على البحر.']]},
  {n:18,t:'الكهف ونهاية المرحلة',note:'لا تُذكر مسافة.',s:[
    ['كهف الأفاعي','0:21','مدخله تحت جذور الأشجار.'],
    ['نقطة التجمّع','10:27','أرض صخرية بجانب مركبة العودة.']]},
  {n:19,t:'فندق الهيئة وقاعة النزال',note:'لا تُذكر مسافة.',s:[
    ['فندق هيئة الصيادين','0:42','نزل المتأهلين حتى انتهاء المرحلة الأخيرة.'],
    ['قاعة النزال الأخير','4:26','قاعة ذات أقواس وأعمدة.']]},
  {n:20,t:'ختام المرحلة الأخيرة',note:'لا تُذكر مسافة.',s:[
    ['غرفة الانتظار','0:58','بجوار قاعة النزال.'],
    ['غرفة النوم في الفندق','1:35','يستيقظ فيها جون.']]},
  {n:21,t:'بعد الامتحان',note:'الوجهة جمهورية بادوكيا، والوصول جواً في ثلاثة أيام.',s:[
    ['قاعة الاجتماع','2:55','مقاعد متدرّجة أمام منصّة.'],
    ['ساحة الأروقة والحديقة','10:55','فناء تحيط به أقواس.'],
    ['الطريق إلى المطار','18:15','بداية السفر إلى جبل كوكورو.']]},
  {n:22,t:'جبل كوكورو',note:'ارتفاع الجبل المذكور 3722 م، في مقاطعة دينتورا بجمهورية بادوكيا.',s:[
    ['البلدة أسفل الجبل','1:35','منها تنطلق حافلة سياحية.'],
    ['جبل كوكورو','2:14','يسكن عليه آل زولديك.'],
    ['بوابة الاختبار','2:54','سبع بوابات يتضاعف وزنها، والمدخل الأمامي لأملاك العائلة.'],
    ['كوخ الحارس','6:15','قرب البوابة.']]},
  {n:23,t:'داخل أملاك زولديك',note:'لا تُذكر مسافة من البوابة إلى القصر.',s:[
    ['بيت الخدم','1:35','أثاثه وأوانيه ثقيلة للتدريب.'],
    ['الزنزانة','5:35','مكان احتجاز كيلوا.'],
    ['الدرب نحو الجبل','12:35','يقود إلى القصر.'],
    ['حدّ منطقة رئيس الخدم','14:55','فاصل في الغابة تحرسه متدرّبة.']]},
  {n:24,t:'الغابة والقصر',note:'لا تُذكر مسافة.',s:[
    ['الغابة المؤدية إلى القصر','1:35','يبحثون فيها عن القصر.'],
    ['الحبس الانفرادي','12:15','داخل القصر.'],
    ['غرفة سيلفا','15:35','غرفة واسعة مظلمة.']]},
  {n:25,t:'المغادرة',note:'موعد اللقاء القادم في يورك نيو أول سبتمبر.',s:[
    ['بيت رؤساء الخدم','3:35','نُزل للخدم وليس القصر الرئيسي.'],
    ['القطار','13:35','رحلة العودة من الجبل.']]},
  {n:27,t:'حلبة السماء',note:'251 طابقاً بارتفاع 991 م.',s:[
    ['برج حلبة السماء','0:29','مقصد جون وكيلوا.'],
    ['مكتب التسجيل','1:38','تعبئة استمارة الالتحاق.'],
    ['الطابق 50','5:36','مرحلة متقدّمة في النزالات.'],
    ['غرفة الطابق 100','16:47','من هذا المستوى تُمنح غرفة خاصة.']]},
  {n:28,t:'الصعود إلى الطابق 200',note:'يُذكر أن في الطابق 200 عدد 173 مقاتلاً.',s:[
    ['مكان تدريب وينج','3:35','غرفة فيها لوحة لمبادئ التدريب الأربعة.'],
    ['برج الحلبة ليلاً','4:55','يظهر البرج مضاءً بين مباني المدينة.'],
    ['ممرّ الطابق 200','11:34','مدخل مستوى مستخدمي النين.'],
    ['استقبال الطابق 200','13:06','تسجيل النزالات.'],
    ['مبنى إقامة وينج','17:35','مبنى بنوافذ مضاءة ليلاً.']]},
  {n:29,t:'الطابق 200',note:'الطابق الأخير على ارتفاع 1000 م تقريباً.',s:[
    ['الغرفتان 2207 و2223','15:40','غرفتا جون وكيلوا.']]},
  {n:30,t:'التعافي والتدريب',note:'مدة شفاء جون المقدّرة أربعة أشهر.',s:[
    ['حلبة الطابق 200','0:17','النزال الأول لجون.'],
    ['غرفة جون','8:55','فترة العلاج.'],
    ['الغابة','12:55','حديث بين وينج وكيلوا.'],
    ['مدينة أخرى','16:55','يظهر فيها كورابيكا، ولم أتحقّق من اسمها.']]},
  {n:31,t:'نزالات حلبة السماء',note:'لا تُذكر مسافات. أسماء بعض الأماكن وصفية.',s:[
    ['شرفة مطعم','1:35','وجبة في الهواء الطلق.'],
    ['سلالم البرج المتحركة','2:55','داخل برج الحلبة.'],
    ['غرفة المشاهدة','6:15','متابعة النزال على التلفاز.'],
    ['ممرّ الطابق 200','8:55','لقاء كيلوا مع مقاتل من الطابق.'],
    ['حلبة النزال','10:15','نزال هيسوكا أمام الجمهور.']]},
  {n:32,t:'بعد النزال',note:'تُذكر يورك نيو موعداً لتجمّع أفراد العصابة آخر أغسطس.',s:[
    ['حلبة النزال','1:35','تتمّة نزال هيسوكا.'],
    ['غرفة هيسوكا','8:15','ماتشي تعالج جراحه.'],
    ['زقاق ليلي','18:15','ماتشي تمشي في طريق مرصوف.']]},
  {n:33,t:'العودة إلى التدريب',note:'تُذكر مهلة التسجيل: 9 يونيو لكيلوا و10 يونيو لجون.',s:[
    ['غرفة وينج','1:35','تدريب على النين بعد شهرين من الإيقاف.'],
    ['ممرّ الطابق 200','9:35','مواجهة مع ثلاثة مقاتلين.'],
    ['شارع المدينة','10:55','وقت الغروب.'],
    ['منضدة التسجيل','12:55','تحديد موعد النزال.'],
    ['المدينة ليلاً','14:15','أبراج مضاءة.']]},
  {n:34,t:'جون وكيلوا يقاتلان',note:'حلبة السماء 251 طابقاً بارتفاع 991 م.',s:[
    ['غرفة مقاتل','3:35','غرفة مظلمة يجتمع فيها الخصوم.'],
    ['حلبة الطابق 200','4:55','منصّة مربّعة تحيط بها المدرّجات.'],
    ['ردهة البرج','15:35','حديث بين جون وكيلوا.']]},
  {n:35,t:'تحديد نوع النين',note:'لا تُذكر مسافة.',s:[
    ['غرفة وينج','4:55','اختبار كأس الماء.'],
    ['الشارع قرب البرج','6:55','البرج ظاهر ليلاً.'],
    ['قسم الإدارة','14:15','مكاتب موظفي الحلبة.'],
    ['حلبة النزال','15:35','بداية نزال جون وهيسوكا.']]},
  {n:36,t:'وداع حلبة السماء',note:'الوجهة التالية جزيرة الحوت.',s:[
    ['حلبة النزال','2:55','نزال جون وهيسوكا.'],
    ['المدينة ليلاً','19:35','منظر المدينة والبرج.']]},
  {n:37,t:'العودة إلى جزيرة الحوت',note:'الجزيرة محطة استراحة للصيادين في رحلاتهم الطويلة.',s:[
    ['بيت ميتو','1:35','غرفة الطعام.'],
    ['ساحل الغروب','4:15','البحر وقت المغيب.'],
    ['مخيّم الغابة','5:35','نار وحديث ليلي.'],
    ['غرفة النوم','16:15','في بيت ميتو.']]},
  {n:38,t:'لعبة غريد آيلاند',note:'لا تُذكر مسافة.',s:[
    ['بيت ميتو من الخارج','5:35','بيت من طابقين في أرض مفتوحة على البحر.'],
    ['مدخل البيت','7:35','باب ودرجات وأحواض زهور.'],
    ['غرفة جون','8:15','فحص بطاقة الذاكرة.'],
    ['غرفة ميلوكي','14:15','مكالمة هاتفية من قصر زولديك.'],
    ['ميناء الجزيرة','18:55','وداع الأهل عند السفينة.']]},
  {n:39,t:'كورابيكا يبدأ مسعاه',note:'المزاد في يورك نيو أول سبتمبر.',s:[
    ['مكتبة الوسيطة','1:35','طلب عمل.'],
    ['غابة التدريب','3:35','تدريب كورابيكا مع معلّمه.'],
    ['حفل مسائي','12:15','حديث عن المزاد.'],
    ['قصر ربّ العمل','15:35','ممرّ تزيّنه لوحات.']]},
  {n:40,t:'اختبار التوظيف',note:'يبقى نحو شهر على المزاد.',s:[
    ['قاعة القصر','2:55','اختبار المرشحين.'],
    ['ساحة الكلاب','13:35','فناء مفتوح.'],
    ['السفينة','18:55','جون وكيلوا في البحر نحو يورك نيو.']]},
  {n:41,t:'الوصول إلى يورك نيو',note:'يُذكر مطار لينجون خارج يورك نيو، على نحو 90 دقيقة من الفندق.',s:[
    ['حانة المعلومات','2:15','بحث عن أخبار لعبة غريد آيلاند.'],
    ['ساحة الدرج والكنيسة','4:55','منظر من المدينة.'],
    ['قصر ليلاً','5:35','مبنى حجري كبير.'],
    ['غرفة الخريطة','6:15','كورابيكا وزملاؤه حول طاولة مضيئة.'],
    ['طريق صحراوي','10:55','موكب سيارات متوقف.'],
    ['مخبأ العصابة','17:35','مكان مدمّر مظلم.']]},
  {n:42,t:'يوم في المدينة',note:'المزاد الرئيسي في سوزرن بيس، والسرّي في مكان آخر.',s:[
    ['سوق الهواتف','2:15','جون وكيلوا مع ليوريو.'],
    ['شارع المدينة','2:55','زحام أمام المباني.'],
    ['قاعة الاجتماع','7:35','صالة بستائر حمراء.'],
    ['غرفة فندق مبعثرة','14:15','آثار تفتيش في الغرفة.'],
    ['سطح ليلاً','14:55','كورابيكا يراقب المدينة.'],
    ['مبنى المزاد','19:35','واجهة مضاءة.']]},
  {n:43,t:'ليلة المزاد السرّي',note:'الخزانة المذكورة مساحتها 100 متر، والمطاردة نحو صحراء جورديو.',s:[
    ['قاعة المزاد','2:15','جمهور أمام المنصّة.'],
    ['أبراج المدينة ليلاً','6:15','برجان مضاءان.'],
    ['المنطاد','8:55','يحلّق خارج المدينة.'],
    ['وادي جورديو الصخري','14:55','مواجهة مع رجال المافيا.'],
    ['حفرة في الصخر','18:15','أرض منخفضة تحيط بها الصخور.']]},
  {n:44,t:'القتال في الصحراء',note:'لا تُذكر مسافة.',s:[
    ['الوادي الصخري','2:55','أرض المعركة.'],
    ['الحفرة العميقة','4:55','أثر ضربة في الأرض.'],
    ['طريق ليلي','20:55','سيارة تنطلق.']]},
  {n:45,t:'الأسير',note:'يُذكر طابق تحت الأرض رقم 2.',s:[
    ['طريق بين الصخور','2:15','مواجهة على الطريق ليلاً.'],
    ['غرفة تقييد','8:55','أوفو مقيّد على سرير.'],
    ['مدينة الملاهي','16:15','كورابيكا أمام الدوّامة.'],
    ['مكتب الاستقبال','18:15','غرفة بها منضدة وباب.']]},
  {n:46,t:'المزاد المشروط',note:'قيمة الاشتراك المذكورة 5 ملايين جيني.',s:[
    ['مدينة الملاهي','1:35','لقاء ليلي.'],
    ['غرفة الفندق','3:35','مع ابنة ربّ العمل.'],
    ['حانة المعلومات','7:35','بحث على الشاشة.'],
    ['شارع مدخل المزاد','13:35','انتظار أمام الباب.'],
    ['قاعة المزاد المشروط','15:35','تُعلن فيها المطاردة ذات المكافأة.']]},
  {n:47,t:'كورابيكا وأوفو',note:'لا تُذكر مسافة.',s:[
    ['الوادي ليلاً','1:35','موعد القتال خارج المدينة.'],
    ['غابة التدريب','10:55','استرجاع لأيام التدريب.'],
    ['مخبأ العصابة','19:35','أفرادها مجتمعون حول الشموع.']]},
  {n:48,t:'السوق والأثريّات',note:'يبدأ مزاد غريد آيلاند من 8.9 مليار جيني.',s:[
    ['سوق البسطات','3:35','بضائع مسعّرة.'],
    ['محلّ التحف','6:15','عرض القطع للتقييم.'],
    ['مطعم','13:35','مقصورة ببلاط أخضر.'],
    ['ساحة السوق','20:15','طريق بين المباني.']]},
  {n:49,t:'مطاردة العصابة',note:'يُذكر أن الهدفين يسيران في شارع مستقيم.',s:[
    ['مطعم بفواصل','2:15','مراقبة من الطاولة.'],
    ['مقهى في الساحة','9:35','طاولات في الهواء الطلق.'],
    ['المرسى','10:15','قوارب على الرصيف.'],
    ['زقاق الشاحنة','11:35','تتبّع في شارع جانبي.'],
    ['مبنى مهجور','13:35','مدخل وسط العشب.']]},
  {n:50,t:'في مخبأ العصابة',note:'يُذكر الطابق الرابع ثم الخامس.',s:[
    ['قاعة الأنقاض','2:15','أفراد العصابة بين الحجارة.'],
    ['طاولة الحجر','2:55','مصارعة ذراعين.'],
    ['غرفة الشمعة','11:35','احتجاز جون وكيلوا.'],
    ['السياج ليلاً','18:55','الخروج من المكان.']]},
  {n:51,t:'التوجّه إلى مبنى المزاد',note:'يبدأ المزاد عند التاسعة. تُذكر الغرفة 501 في الطابق الخامس.',s:[
    ['ردهة تجارية','2:15','مقاعد وأكياس تسوّق.'],
    ['طريق المبنى','7:35','نقطة تفتيش للشرطة ليلاً.'],
    ['مطعم بنافذة على المدينة','8:55','لقاء على طاولة.'],
    ['غرفة الفندق','15:35','كورابيكا مع ربّ عمله.'],
    ['محيط المبنى','17:35','رجال مسلّحون.']]},
  {n:52,t:'القتال في مبنى المزاد',note:'تُذكر دائرة مسح نصف قطرها 100 متر.',s:[
    ['غرفة نوم','1:35','ابنة ربّ العمل على السرير.'],
    ['واجهة المبنى','6:15','مدخل مضاء وسيارات.'],
    ['صالة الاستقبال','12:55','مقاعد ونوافذ كبيرة.'],
    ['قاعة مظلمة واسعة','14:15','مواجهة بين زعيم العصابة وقاتلين.']]},
  {n:53,t:'المزاد يُستأنف',note:'قاعة المزاد في الطابق العاشر، والبثّ مباشر.',s:[
    ['ردهة الحضور','1:35','جمع من الرجال.'],
    ['قاعة مهدّمة','4:15','أثر القتال.'],
    ['قاعة المزاد','12:15','مقدّم المزاد على المنصّة.'],
    ['غرفة علاج','13:35','سرير طبي.'],
    ['غرفة جون ورفاقه','17:35','جلسة على الأرض.']]},
  {n:54,t:'مدينة الشهاب',note:'مدينة الشهاب غير مأهولة رسمياً، ويُذكر أن سكانها عشرة ملايين.',s:[
    ['حديقة عامة','1:35','عشب واسع وناس جالسون.'],
    ['غرفة الفندق','6:15','الأربعة يتبادلون المعلومات.'],
    ['مخبأ العصابة','7:35','قاعة فيها صناديق ونافذة مستديرة.']]},
  {n:55,t:'النبوءات',note:'مزاد سوزرن بيس بعد يومين.',s:[
    ['مخبأ العصابة','2:55','اجتماع حول الزعيم.'],
    ['صالة الفندق','10:55','جلسة بين الأصدقاء الأربعة.']]},
  {n:56,t:'المطاردة تحت المطر',note:'يُذكر فندق بيتشكال على بعد 2500 متر شمال غرب.',s:[
    ['سطح تحت المطر','5:35','مراقبة من أعلى.'],
    ['خريطة المدينة','8:15','تتبّع موقع الفندق.'],
    ['درج مبنى كبير','12:15','كيلوا يتابع بالهاتف.'],
    ['شارع ماطر','15:35','مواجهة ليلية.']]},
  {n:57,t:'في ردهة الفندق',note:'الموعد في الفندق عند السابعة.',s:[
    ['الطريق السريع','10:55','سيارة تحت المطر.'],
    ['ردهة الفندق','16:15','قاعة بعدة طوابق وأعمدة.']]},
  {n:58,t:'تبادل الرهائن',note:'المزاد المذكور للعبة في القاعة ب.',s:[
    ['سفينة هوائية من الداخل','4:55','ممرّ فيه صناديق.'],
    ['مخبأ العصابة','5:35','جون وكيلوا محتجزان.'],
    ['مطار المناطيد','9:35','إقلاع تحت المطر.'],
    ['منطقة صخرية','11:35','مكان التبادل.'],
    ['غرفة في مبنى قديم','16:15','إقامة جون وكيلوا.'],
    ['ممرّ بسجاد أحمر','18:55','دخول المزاد.']]},
  {n:59,t:'مزاد غريد آيلاند',note:'تبدأ المزايدة بمبلغ 900 مليون جيني.',s:[
    ['قاعة المزاد','4:15','مزايدة على اللعبة.'],
    ['صالة دار المزاد','8:15','حديث مع رجلين ببدل رسمية.'],
    ['غرفة جون وكيلوا','12:55','تدريب على النين.']]},
  {n:60,t:'دخول اللعبة',note:'يُذكر أن اللعبة بيعت إحدى نسخها بـ 30.5 مليار جيني.',s:[
    ['طريق نحو المدينة','2:55','أبراج في الأفق.'],
    ['قاعة الاختبار','4:15','مقاعد متدرّجة أمام منصّة.'],
    ['محطة القطار','13:35','السفر إلى مكان اللعبة.'],
    ['جهاز اللعب','15:35','توصيل بطاقة الذاكرة.'],
    ['غرفة استقبال اللعبة','16:15','قاعة بيضاء مستديرة.'],
    ['أرض غريد آيلاند','20:55','عشب مفتوح.']]}];
function viewIndex(){ stop(); D.title='فهرس أماكن الحلقات — مرجع هنتر × هنتر';
  X().page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/places">الأماكن</a> › فهرس الحلقات</div><div class="ng-top"><h1>أماكن الحلقات</h1><p class="lead">الأماكن بترتيب ظهورها، مع توقيت كل مكان في الحلقة وما يُقال فيها عن الطريق.</p></div>${EPS.map(e=>`<section class="md-sec ep-ix" aria-labelledby="ep${e.n}"><h2 id="ep${e.n}">الحلقة ${e.n}: ${e.t}</h2><ol>${e.s.map(([p,at,txt])=>`<li><b>${p}</b><span class="ep-at">عند <bdi>${at}</bdi></span><p>${txt}</p></li>`).join('')}</ol><p class="muted">${e.note}</p></section>`).join('')}`); }
window.EXTRA=window.EXTRA||{}; window.EXTRA.places=async id=>id==='index' ? viewIndex() : id==='3d' ? view3d() : id&&id.startsWith('arc1') ? arc1(id) : window.HXH_SCENE3D && window.HXH_SCENE3D.isKey(id) ? window.HXH_SCENE3D.view(id) : view(id);
})();
