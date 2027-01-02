/* أرك امتحان الصيادين بمقياس حقيقي (#/places/arc1): كل محطة أرض بالمتر، والإنسان 1.7 م.
   الأشكال مبنية بالكود، مستلهمة من لقطات الأنمي (1999 و2011) ورسوم المانغا؛ المقاسات تقديرية إلا ما كُتب «من القصة».
   three.js من vendor/ (يحمّلها map.js قبل هذا الملف). */
(function(){
'use strict';
const D=document, T=window.THREE;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{ const t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };

/* ── ضجيج ── */
const hash=(x,y)=>{ let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; };
const noise=(x,y)=>{ const i=Math.floor(x), j=Math.floor(y), a=x-i, b=y-j, u=a*a*(3-2*a), v=b*b*(3-2*b); return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v); };
const fbm=(x,y,o=5)=>{ let s=0,a=.5,f=1; for(let k=0;k<o;k++){ s+=a*noise(x*f+k*17.3,y*f+k*9.1); a*=.5; f*=2.03; } return s; };
const ridged=(x,y,o=5)=>{ let s=0,a=.5,f=1,w=1; for(let k=0;k<o;k++){ let n=1-Math.abs(noise(x*f+k*31.7,y*f+k*11.9)*2-1); n*=n*w; w=clamp(n*1.8,0,1); s+=a*n; a*=.5; f*=2.07; } return s; };
const seeded=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;
/* سلسلة جبال بعيدة تحيط بالمشهد */
const rim=()=>0;   /* الجبال البعيدة من أرض العالم نفسها */

/* ── أدوات البناء ── */
function kit(ctx){
  const {scene,own,rnd,low}=ctx;
  const C=h=>new T.Color(h).convertSRGBToLinear();
  const mat=(color,o={})=>own(new T.MeshStandardMaterial({color:C(color),roughness:.92,metalness:0,...o}));
  const add=(geo,m,x=0,y=0,z=0,cast=true)=>{ const q=new T.Mesh(own(geo),m); q.position.set(x,y,z); q.castShadow=cast; q.receiveShadow=true; scene.add(q); return q; };
  const canvas=(w,h,draw,rep)=>{ const c=D.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=own(new T.CanvasTexture(c)); t.encoding=T.sRGBEncoding; t.anisotropy=8; if(rep){ t.wrapS=t.wrapT=T.RepeatWrapping; } return t; };
  const grain=canvas(256,256,(q,w,h)=>{ const d=q.createImageData(w,h), r=seeded(91); for(let i=0;i<w*h;i++){ const x=i%w, y=i/w|0, v=205+50*(.55*noise(x/9,y/9)+.45*r()); d.data.set([v,v,v,255],i*4); } q.putImageData(d,0,0); },true);

  /* دمج أشكال بلون لكل جزء في شكل واحد */
  const merge=parts=>{ const P=[],N=[],K=[]; parts.forEach(([g,color])=>{ const n=g.index?g.toNonIndexed():g, p=n.attributes.position.array, q=n.attributes.normal.array, c=C(color);
      for(let i=0;i<p.length;i+=3){ P.push(p[i],p[i+1],p[i+2]); N.push(q[i],q[i+1],q[i+2]); const s=.86+.28*hash(i*7,p.length); K.push(c.r*s,c.g*s,c.b*s); } g.dispose(); });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('color',new T.Float32BufferAttribute(K,3)); return g; };
  const vmat=(o={})=>own(new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,...o}));
  /* نسخ كثيرة: list = [x,y,z,scale,yaw,color?,sx?,sy?,sz?] */
  const many=(geo,m,list,cast=true)=>{ if(!list.length) return null; const q=new T.InstancedMesh(own(geo),m,list.length), o=new T.Object3D();
    list.forEach((a,i)=>{ o.position.set(a[0],a[1],a[2]); o.rotation.set(0,a[4]||0,0); const s=a[3]||1; o.scale.set(s*(a[6]||1),s*(a[7]||1),s*(a[8]||1)); o.updateMatrix(); q.setMatrixAt(i,o.matrix); if(a[5]!==undefined&&a[5]!==null) q.setColorAt(i,C(a[5])); });
    q.castShadow=cast; q.receiveShadow=true; q.frustumCulled=false; scene.add(q); return q; };

  /* ── الأرض ── شبكة كثيفة في الوسط تتسع نحو الأطراف */
  function terrain(size,h,color,seg=low?220:360){
    if(ctx.rec){ ctx.rec.h=h; ctx.rec.color=color; return null; }
    const g=new T.PlaneGeometry(2,2,seg,seg); g.rotateX(-Math.PI/2);
    const p=g.attributes.position, uv=g.attributes.uv, map=u=>size/2*(.24*u+.76*u*u*u);
    for(let i=0;i<p.count;i++){ const x=map(p.getX(i)), z=map(p.getZ(i)); p.setXYZ(i,x,h(x,z),z); uv.setXY(i,x/14,z/14); }
    g.computeVertexNormals();
    const n=g.attributes.normal, K=new Float32Array(p.count*3), c=new T.Color();
    for(let i=0;i<p.count;i++){ c.set(color(p.getX(i),p.getY(i),p.getZ(i),1-n.getY(i))).convertSRGBToLinear(); const s=.82+.36*fbm(p.getX(i)/37,p.getZ(i)/37,3); K.set([c.r*s,c.g*s,c.b*s],i*3); }
    g.setAttribute('color',new T.BufferAttribute(K,3));
    const q=add(g,own(new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.97,metalness:0})),0,0,0,false); return q;
  }
  function water(y,size,color='#1d5a74',o={}){
    if(ctx.rec){ ctx.rec.water={y,color,o}; return null; }
    const nm=canvas(256,256,(q,w,h)=>{ const d=q.createImageData(w,h), per=(x,y,n)=>{ const u=x/256*n, v=y/256*n, i=Math.floor(u), j=Math.floor(v), a=u-i, b=v-j, h=(p,q)=>hash(((p%n)+n)%n+n,((q%n)+n)%n), e=a*a*(3-2*a), g=b*b*(3-2*b); return mix(mix(h(i,j),h(i+1,j),e),mix(h(i,j+1),h(i+1,j+1),e),g); }, f=(x,y)=>4*per(x,y,8)+2*per(x,y,19)+per(x,y,47);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const dx=f(x+1,y)-f(x-1,y), dy=f(x,y+1)-f(x,y-1); d.data.set([128-dx*190,128-dy*190,255,255],(y*w+x)*4); } q.putImageData(d,0,0); },true);
    nm.encoding=T.LinearEncoding; nm.repeat.set(size/60,size/60);
    const q=add(new T.PlaneGeometry(size,size),mat(color,{roughness:.16,metalness:.25,normalMap:nm,normalScale:new T.Vector2(.5,.5),...o}),0,y,0,false); q.rotation.x=-Math.PI/2;
    ctx.ticks.push(t=>nm.offset.set(t*.012,t*.007)); return q;
  }

  /* ── النبات ── أشكال بارتفاع 1 م تُكبَّر */
  const blob=(r,x,y,z,seed)=>{ const g=new T.IcosahedronGeometry(r,0), p=g.attributes.position; for(let i=0;i<p.count;i++){ const a=p.getX(i),b=p.getY(i),c=p.getZ(i), s=.72+.55*noise(a*9+seed,(b+c)*9); p.setXYZ(i,a*s+x,b*s*.8+y,c*s+z); } const n=g.attributes.normal; for(let i=0;i<p.count;i++){ const a=p.getX(i)-x,b=p.getY(i)-y,c=p.getZ(i)-z, l=Math.hypot(a,b,c)||1; n.setXYZ(i,a/l,b/l,c/l); } return g; };
  const trunk=(r,h,y=0)=>{ const g=new T.CylinderGeometry(r*.6,r,h,6); g.translate(0,y+h/2,0); return g; };
  const cone=(r,h,y)=>{ const g=new T.ConeGeometry(r,h,8); g.translate(0,y+h/2,0); return g; };
  const TREES={
    broad:()=>merge([[trunk(.035,.55),'#5b4632'],[blob(.23,0,.68,0,1),'#3f6b34'],[blob(.17,.17,.57,.05,5),'#356030'],[blob(.18,-.15,.6,-.08,9),'#497a39'],[blob(.15,.02,.84,.08,13),'#568640']]),
    pine:()=>merge([[trunk(.03,.35),'#54402f'],[cone(.24,.42,.2),'#27503a'],[cone(.19,.36,.42),'#2d5a3f'],[cone(.13,.34,.64),'#356645']]),
    tall:()=>merge([[trunk(.022,.9),'#6d6256'],[blob(.13,0,.9,0,2),'#5d8c47'],[blob(.1,.09,.8,.04,6),'#4d7c3c'],[blob(.09,-.08,.83,-.05,8),'#6a9a4e']]),
    bush:()=>merge([[blob(.55,0,.35,0,3),'#4e6b35'],[blob(.4,.4,.25,.1,7),'#5d7a3a']])
  };
  /* يوزّع n نبتة داخل دائرة حيث ok(x,z,h) */
  function plant(kind,n,cx,cz,R,h,ok,s0,s1){ n=low?n*.45|0:n; const list=[]; for(let i=0,tries=0;i<n&&tries<n*4;tries++){ const r=Math.sqrt(rnd())*R, a=rnd()*6.283, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, y=h(x,z); if(ok&&!ok(x,z,y)) continue; const v=190+rnd()*65|0; list.push([x,y-.2,z,mix(s0,s1,rnd()),rnd()*6.28,`rgb(${v},${v},${v*.94|0})`]); i++; }
    return many(TREES[kind](),vmat(),list); }
  function grass(n,cx,cz,R,h,ok,s,color='#8a9a4a'){ n=low?n*.4|0:n; const blades=[]; for(let k=0;k<7;k++){ const g=new T.ConeGeometry(.05,1,3); g.translate(0,.5,0); g.rotateZ((hash(k,1)-.5)*.6); g.rotateX((hash(k,2)-.5)*.6); g.translate((hash(k,3)-.5)*.7,0,(hash(k,4)-.5)*.7); blades.push([g,color]); }
    const list=[]; for(let i=0;i<n;i++){ const r=rnd()*R, a=rnd()*6.283, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, y=h(x,z); if(ok&&!ok(x,z,y)) continue; list.push([x,y,z,s*(.6+rnd()*.8),rnd()*6.28]); }
    return many(merge(blades),vmat(),list,false); }

  /* ── الناس ── 1.7 م */
  function people(list){
    const leg=x=>{ const g=new T.CylinderGeometry(.09,.08,.82,6); g.translate(x,.41,0); return g; }, arm=x=>{ const g=new T.CylinderGeometry(.055,.045,.62,5); g.translate(x,1.1,0); return g; };
    const torso=new T.CylinderGeometry(.22,.17,.64,8); torso.scale(1,1,.65); torso.translate(0,1.13,0); const head=new T.SphereGeometry(.13,10,8); head.translate(0,1.57,0); const hair=new T.SphereGeometry(.14,8,6,0,6.283,0,1.5); hair.translate(0,1.59,-.01);
    const body=merge([[torso,'#ffffff'],[arm(-.27),'#e8e8e8'],[arm(.27),'#e8e8e8']]), rest=merge([[leg(-.11),'#33343c'],[leg(.11),'#33343c'],[head,'#d9a884'],[hair,'#2b1f18']]);
    const dress=['#3f6f8f','#8a3f37','#5d6b46','#6a5a83','#b89a5e','#d8d4c8','#2f3a55','#7b4b2d'];
    many(body,vmat(),list.map((a,i)=>[a[0],a[1],a[2],a[3]||1,a[4]??rnd()*6.28,dress[(i*7)%dress.length]])); many(rest,vmat(),list.map((a,i)=>[a[0],a[1],a[2],a[3]||1,a[4]??rnd()*6.28]));
  }
  const crowd=(n,cx,cz,rx,rz,h,yaw)=>people(Array.from({length:low?n*.6|0:n},()=>{ const x=cx+(rnd()-.5)*2*rx, z=cz+(rnd()-.5)*2*rz; return [x,h(x,z),z,.94+rnd()*.12,yaw===undefined?undefined:yaw+(rnd()-.5)*.3]; }));

  /* ── العمران ── */
  const facade=(wall,floors,bays,seed)=>canvas(256,64*floors,(q,w,h)=>{ const r=seeded(seed); q.fillStyle=wall; q.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){ q.fillStyle=`rgba(0,0,0,${r()*.06})`; q.fillRect(r()*w,r()*h,3,2); }
    for(let f=0;f<floors;f++){ const y=h-(f+1)*64; q.fillStyle='rgba(255,255,255,.35)'; q.fillRect(0,y,w,4); for(let b=0;b<bays;b++){ const x=(b+.22)*w/bays, ww=w/bays*.56;
        if(!f){ q.fillStyle='#4b3a30'; q.fillRect(x-4,y+14,ww+8,50); q.fillStyle='#6f93a4'; q.fillRect(x,y+20,ww,30); }
        else { const arch=(a,b,c,d)=>{ q.beginPath(); q.moveTo(a,b+d); q.lineTo(a,b+c/2); q.arc(a+c/2,b+c/2,c/2,Math.PI,0); q.lineTo(a+c,b+d); q.fill(); }; q.fillStyle='#efe9dc'; arch(x-3,y+11,ww+6,42); q.fillStyle=r()<.25?'#8a7a52':'#3d5566'; arch(x,y+14,ww,36); q.fillStyle='#efe9dc'; q.fillRect(x+ww/2-1,y+16,2,34); q.fillRect(x-5,y+52,ww+10,4); } } } });
  const roofGeo=()=>{ const s=new T.Shape(); s.moveTo(-.54,0); s.lineTo(0,1); s.lineTo(.54,0); s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:1.04,bevelEnabled:false}); g.translate(0,0,-.52); return g; };
  /* lots = [x,z,width,depth,floors,yaw] */
  function buildings(lots,h){
    const walls=['#e7d3b0','#d9b99b','#eee6d6','#c9a37a','#d8c9c0','#b9c4c2'], roofs=['#a4462f','#8f3a2c','#b85a36','#6d5148'], box=new Map(), roof=[], flat=[];
    lots.forEach(([x,z,w,d,f,yaw],i)=>{ const fl=clamp(f|0,2,6), k=(i*5%walls.length)+'-'+fl, y=h(x,z)-.5, H=fl*3.3+.5; if(!box.has(k)) box.set(k,[]); box.get(k).push([x,y+H/2,z,1,yaw||0,null,w,H,d]);
      if(i%5) roof.push([x,y+H,z,1,yaw||0,roofs[i%roofs.length],w,Math.min(w,d)*.3,d]); else flat.push([x,y+H+.4,z,1,yaw||0,'#a79a86',w+.6,.8,d+.6]); });
    const top=mat('#8f857a');
    box.forEach((list,k)=>{ const [wi,f]=k.split('-').map(Number), side=own(new T.MeshStandardMaterial({map:facade(walls[wi],f,4,wi*13+f),roughness:.9}));
      many(new T.BoxGeometry(1,1,1),[side,side,top,top,side,side],list); });
    many(roofGeo(),mat('#ffffff'),roof); many(new T.BoxGeometry(1,1,1),mat('#ffffff'),flat);
  }
  function rocks(n,cx,cz,R,h,ok,s,color='#7d756a'){ const g=blob(1,0,0,0,21), list=[]; for(let i=0;i<n;i++){ const r=rnd()*R, a=rnd()*6.283, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, y=h(x,z); if(ok&&!ok(x,z,y)) continue; list.push([x,y,z,s*(.3+rnd()*rnd()*1.6),rnd()*6.28]); } many(g,mat(color,{flatShading:true}),list); }
  function ship(x,y,z,L,yaw,hull='#7a2f28'){ const s=new T.Shape(); s.moveTo(-L/2,-L*.11); s.lineTo(L*.28,-L*.11); s.quadraticCurveTo(L*.5,-L*.05,L*.52,0); s.quadraticCurveTo(L*.5,L*.05,L*.28,L*.11); s.lineTo(-L/2,L*.11); s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:L*.1,bevelEnabled:false}); g.rotateX(-Math.PI/2); const G=new T.Group(); const H=new T.Mesh(own(g),mat(hull)); H.position.y=-L*.02; G.add(H);
    [[-.22,.22,.09,.14,'#e8e4da'],[-.25,.12,.15,.1,'#cfc9bb']].forEach(([a,w,h,d,c])=>{ const b=new T.Mesh(own(new T.BoxGeometry(L*w,L*h,L*d)),mat(c)); b.position.set(L*a,L*(.08+h/2),0); G.add(b); });
    const m=new T.Mesh(own(new T.CylinderGeometry(L*.006,L*.008,L*.36,6)),mat('#3a3430')); m.position.set(L*.12,L*.26,0); G.add(m);
    G.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); G.position.set(x,y,z); G.rotation.y=yaw; scene.add(G); }
  function airship(x,y,z,L,yaw){ const G=new T.Group(), hull=new T.Mesh(own(new T.SphereGeometry(L/2,28,18)),mat('#cfe4f2',{roughness:.45})); hull.scale.set(1,.36,.36); G.add(hull);
    const nose=new T.Mesh(own(new T.SphereGeometry(L*.135,18,12)),mat('#2d3a52')); nose.position.x=L*.4; nose.scale.set(1.1,.95,.95); G.add(nose);
    const belt=new T.Mesh(own(new T.CylinderGeometry(L*.181,L*.181,L*.05,28)),mat('#3f6fa8')); belt.rotation.z=Math.PI/2; G.add(belt);
    const car=new T.Mesh(own(new T.BoxGeometry(L*.26,L*.055,L*.09)),mat('#7f93ad')); car.position.y=-L*.21; G.add(car);
    [[0,L*.18,0],[0,-L*.02,L*.16],[0,-L*.02,-L*.16]].forEach(([a,b,c],i)=>{ const f=new T.Mesh(own(new T.BoxGeometry(L*.16,i?L*.012:L*.16,i?L*.14:L*.012)),mat('#3f6fa8')); f.position.set(-L*.43,b,c); G.add(f); });
    G.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); G.position.set(x,y,z); G.rotation.y=yaw; scene.add(G); }
  return {C,mat,add,merge,vmat,many,canvas,terrain,water,plant,grass,people,crowd,buildings,rocks,ship,airship,blob,trunk,cone,grain};
}

/* ═════ المحطات ═════ كل محطة تعيد: h الارتفاع، view منظر الطيران، walk موضع المشي، labels */
/* ── أجزاء مشتركة: المطعم والنفق ── */
function grouped(scene,x,y,z,fn){ const n=scene.children.length; const r=fn(); const G=new T.Group(); scene.children.slice(n).forEach(c=>G.add(c)); scene.add(G); G.position.set(x,y,z); return {G,r}; }

/* محل «الوجبات» من ح3: واجهته على z=0 نحو +z، صالة 9×7 م، وخلفها غرفة 6×6 م هي المصعد */
function eatery(K,ctx){
  const box=(m,x,y,z,w,h,d)=>K.add(new T.BoxGeometry(w,h,d),m,x,y,z);
  const wood=K.mat('#7c3b2e'), dark=K.mat('#4a261f'), cream=K.mat('#e4d2ad'), red=K.mat('#a2352f'), gold=K.mat('#caa14a',{roughness:.4,metalness:.5}), floor=K.mat('#8a5a3a'), white=K.mat('#efe9dc');
  /* الصالة */
  box(floor,0,.02,-3.5,9,.04,7); [-4.6,4.6].forEach(x=>box(cream,x,1.9,-3.5,.2,3.8,7)); box(dark,0,3.9,-3.5,9.4,.2,7.2);
  [-2.75,2.75].forEach(x=>box(cream,x,1.9,-7,3.5,3.8,.2)); box(cream,0,3.25,-7,2,1.1,.2);
  box(red,-2.5,1.05,-3.6,1,.12,4.6); box(wood,-2.5,.5,-3.6,.8,1,4.4); for(let i=0;i<6;i++){ K.add(new T.CylinderGeometry(.22,.22,.08,14),red,-1.6,.62,-1.6-i*.78); K.add(new T.CylinderGeometry(.05,.05,.6,8),dark,-1.6,.3,-1.6-i*.78); }
  [1.4,2.1,2.8].forEach(y=>{ box(wood,-4.3,y,-3.6,.45,.08,4.6); for(let i=0;i<14;i++) K.add(new T.CylinderGeometry(.11,.13,.32,10),i%3?dark:white,-4.3,y+.22,-1.5-i*.31); });
  box(red,-4.45,3.45,-3.6,.06,.55,5.6); for(let i=0;i<13;i++) box(K.mat('#e0b94f'),-4.4,3.45,-1.1-i*.42,.03,.42,.24);
  for(let i=0;i<7;i++) box(white,4.48,2.25+(i%2)*.14,-1-i*.8,.03,.6,.42);
  box(K.mat('#3a2a22'),-1.9,.9,-5.4,.7,.05,.5); /* المقلاة */ K.add(new T.SphereGeometry(.38,16,8,0,6.283,1.57,1.57),K.mat('#222222'),-3.1,1.35,-4.2);
  K.people([[-3.4,0,-4.2,1,1.57],[-1.6,-.15,-2.4,.92,-1.57],[-1.6,-.15,-3.9,.92,-1.57]]);
  /* الواجهة */
  [-3.3,3.3].forEach(x=>{ box(wood,x,1.55,0,2.8,3.1,.24); for(let k=-1;k<=1;k+=.5) box(dark,x+k,1.7,.15,.08,1.7,.06); box(white,x,1.7,.13,2.2,1.6,.02); });
  box(wood,0,3.35,0,9.4,.6,.3); const leaf=[-1.5,1.5].map(x=>box(wood,x*.55,1.5,.05,.9,3,.1));
  box(red,0,2.95,.35,3.4,.55,.06);
  const roof=(y,d)=>{ const r=box(K.mat('#4b302b'),0,y,d,10.2,.22,1.5); r.rotation.x=.38; }; roof(3.85,.5); roof(7.5,.4);
  box(cream,0,5.6,-.25,9.4,3.6,.5); box(cream,0,5.6,-6.9,9.4,3.4,.3); [-4.6,4.6].forEach(x=>box(cream,x,5.6,-3.5,.25,3.4,7));
  const ivy=[]; for(let i=0;i<420;i++) ivy.push([(ctx.rnd()-.5)*9.2,4.2+ctx.rnd()*3,.05+ctx.rnd()*.12,.16+ctx.rnd()*.14]); K.many(K.blob(1,0,0,0,3),K.mat('#4f7038'),ivy,false);
  const sign=K.canvas(512,160,(q)=>{ q.fillStyle='#efe7d2'; q.fillRect(0,0,512,160); q.strokeStyle='#5a4030'; q.lineWidth=12; q.strokeRect(6,6,500,148); q.fillStyle='#3a2a20'; q.font='bold 96px serif'; q.textAlign='center'; q.textBaseline='middle'; q.fillText('ごはん',256,84); });
  K.add(new T.PlaneGeometry(4,1.25),ctx.own(new T.MeshStandardMaterial({map:sign})),-.6,4.75,.55,false);
  const bowl=K.add(new T.SphereGeometry(1.15,20,12,0,6.283,1.57,1.57),K.mat('#d9c9a4'),3,5.3,.5); bowl.scale.set(1,.85,.55); const rim=K.add(new T.CylinderGeometry(1.15,1.15,.2,24),K.mat('#6a9a4a'),3,5.35,.5); rim.scale.z=.55;
  const yolk=K.add(new T.SphereGeometry(.3,12,10),K.mat('#eab532'),3.4,5.55,.75); yolk.scale.y=.7; [-.5,0,.4].forEach(d=>{ const m=box(red,3+d-.3,5.85,.65,.18,1,.1); m.rotation.z=.35; });
  /* الغرفة الخلفية (المصعد) */
  const room=grouped(ctx.scene,0,0,-10,()=>{
    box(K.mat('#6e4638'),0,.05,0,6,.06,6); box(cream,0,3.35,0,6,.1,6);
    const wall=(x,z,ry)=>{ const W=grouped(ctx.scene,x,0,z,()=>{ box(cream,0,2.2,0,6,2.3,.1); box(K.mat('#7d2630'),0,.55,0,6,1.1,.14); box(gold,0,1.13,0,6,.07,.17); [-1.9,0,1.9].forEach(dx=>{ if(!dx) return; box(gold,dx,2.2,0,1.5,1.9,.12); box(red,dx,2.2,0,1.38,1.78,.14); }); }).G; W.rotation.y=ry; };
    wall(-3,0,1.5708); wall(3,0,-1.5708);
    const doors=[3,-3].map(z=>[-1,1].map(s=>{ const d=grouped(ctx.scene,s*.62,0,z,()=>{ box(red,0,1.4,0,1.22,2.8,.1); box(gold,0,1.4,0,.9,2.3,.12); box(red,0,1.4,0,.8,2.2,.14); }).G; return d; }));
    [3,-3].forEach(z=>{ [-2.12,2.12].forEach(x=>{ box(cream,x,2.2,z,1.75,2.3,.1); box(K.mat('#7d2630'),x,.55,z,1.75,1.1,.14); }); box(cream,0,3.05,z,2.5,.55,.1); box(gold,0,2.84,z,2.6,.08,.16); });
    K.add(new T.CylinderGeometry(1.15,1.15,.1,36),red,0,.82,0); K.add(new T.CylinderGeometry(.5,.5,.05,28),wood,0,.9,0); K.add(new T.CylinderGeometry(.14,.3,.8,14),dark,0,.4,0); [-.1,.1].forEach(x=>K.add(new T.CylinderGeometry(.05,.06,.18,10),white,x,1.02,0));
    [[-1.65,0],[1.65,0],[0,1.65],[0,-1.65]].forEach(([x,z])=>{ box(dark,x,.48,z,.5,.08,.5); box(dark,x*1.14,.85,z*1.14,x?.08:.5,.75,x?.5:.08); box(dark,x,.22,z,.4,.45,.4); });
    [-1.8,1.8].forEach(x=>[-1.8,1.8].forEach(z=>K.add(new T.SphereGeometry(.12,10,8),ctx.own(new T.MeshBasicMaterial({color:'#fff3c8'})),x,3.25,z,false)));
    return {doors};
  });
  return {leaf,room:room.G,doors:room.r.doors};
}

/* نفق ح3–4: يبدأ عند z=0 ويمتد نحو -z مسافة flat ثم يصعد درجاً 240 م أفقياً و120 م ارتفاعاً */
function tunnelSet(K,ctx,flat){
  const R=9.5, CY=3, W=2*Math.sqrt(R*R-CY*CY), th=Math.acos(-CY/R), SL=Math.hypot(240,120), a=Math.atan(.5);
  const panel=K.canvas(256,256,(q)=>{ const r=seeded(5); q.fillStyle='#55613d'; q.fillRect(0,0,256,256); for(let i=0;i<2600;i++){ q.fillStyle=r()<.6?'rgba(0,0,0,.09)':'rgba(190,205,140,.07)'; q.fillRect(r()*256,r()*256,2+r()*7,2+r()*16); } q.strokeStyle='rgba(8,12,4,.75)'; q.lineWidth=4; for(let i=0;i<=256;i+=64){ q.beginPath(); q.moveTo(i,0); q.lineTo(i,256); q.stroke(); } q.lineWidth=7; q.beginPath(); q.moveTo(0,3); q.lineTo(256,3); q.stroke(); },true);
  const tile=(ru,rv,o={})=>{ const t=panel.clone(); t.needsUpdate=true; t.repeat.set(ru,rv); ctx.own(t); return ctx.own(new T.MeshStandardMaterial({map:t,roughness:.85,...o})); };
  const vault=(len)=>{ const g=new T.CylinderGeometry(R,R,len,48,1,true,Math.PI-th,2*th); g.rotateX(Math.PI/2); return g; };
  K.add(vault(flat),tile(7,flat/6,{side:T.BackSide}),0,CY,-flat/2,false);
  const f=K.add(new T.PlaneGeometry(W,flat),tile(2,flat/9,{color:K.C('#8a8f74')}),0,0,-flat/2,false); f.rotation.x=-Math.PI/2;
  const up=K.add(vault(SL),tile(7,SL/6,{side:T.BackSide}),0,CY+60,-flat-120,false); up.rotation.x=a;
  const uf=K.add(new T.PlaneGeometry(W,SL),K.mat('#3c4230'),0,59.4,-flat-120,false); uf.rotation.x=-Math.PI/2+a;
  const ribs=[]; for(let z=-4;z>-flat;z-=9) ribs.push([0,CY,z]); const rg=new T.TorusGeometry(R-.12,.22,6,40,2*th); rg.rotateZ(Math.PI/2-th); K.many(rg,K.mat('#37402a'),ribs,false);
  const pt=(an,rad,z,y=0)=>new T.Vector3(Math.sin(an)*rad,CY+Math.cos(an)*rad+y,z);
  const rise=z=>z<-flat?Math.min(120,(-flat-z)*.5):0;
  [[1.45,.34],[1.62,.22],[1.78,.28],[-1.45,.34],[-1.62,.22],[-1.78,.28],[.55,.16],[-.62,.2]].forEach(([an,r],k)=>{ const c=[]; for(let z=0;z>=-flat-240;z-=24) c.push(pt(an+.035*Math.sin(z*.11+k*2),R-.55-.25*Math.abs(Math.sin(z*.13+k)),z,rise(z))); K.add(new T.TubeGeometry(new T.CatmullRomCurve3(c),340,r,7,false),K.mat(k%3?'#1d2416':'#2c3a22',{roughness:.6}),0,0,0,false); });
  const red=ctx.own(new T.MeshBasicMaterial({color:'#ff2410',toneMapped:false,fog:false})), lamp=ctx.own(new T.MeshBasicMaterial({color:'#d9e6a8'})), reds=[], lamps=[];
  for(let z=-6;z>-flat;z-=13){ [-1.15,1.15].forEach(an=>{ const q=pt(an,R-.3,z+(an>0?5:0)); reds.push([q.x,q.y,q.z]); }); } for(let z=-12;z>-flat-230;z-=26) lamps.push([0,CY+R-.25+rise(z),z,1,0,null,1.6,.12,.5]);
  K.many(new T.SphereGeometry(.17,8,6),red,reds,false); K.many(new T.BoxGeometry(1,1,1),lamp,lamps,false);
  for(let z=-30;z>-420;z-=55){ const l=new T.PointLight('#cfe0a0',.5,70,1.6); l.position.set(0,CY+R-1.5,z); ctx.scene.add(l); }
  const steps=[]; for(let i=0;i<480;i++) steps.push([0,i*.25-.1,-flat-i*.5,1,0,null,7,.35,.52]); K.many(new T.BoxGeometry(1,1,1),K.mat('#8d9188'),steps,false);
  [-1,1].forEach(side=>{ const c=[]; for(let i=0;i<=24;i++){ const d=i*10; c.push(new T.Vector3(side*(4.9+.8*Math.sin(i*.9)),d*.5+1.1,-flat-d)); } const path=new T.CatmullRomCurve3(c);
    K.add(new T.TubeGeometry(path,260,1.25,12,false),K.mat('#4f7a4a',{roughness:.55}),0,0,0,false); const rings=[]; for(let i=0;i<=150;i++){ const q=path.getPointAt(i/150); rings.push([q.x,q.y,q.z]); } const t=new T.TorusGeometry(1.3,.09,6,16); t.rotateX(-.46); K.many(t,K.mat('#2f4a2d'),rings,false); });
  /* جدار البداية وفيه باب المصعد */
  const sh=new T.Shape(); const a0=Math.asin(-CY/R); sh.absarc(0,CY,R,a0,Math.PI-a0,false); sh.closePath();
  const hole=new T.Path(); hole.moveTo(-1.25,.05); hole.lineTo(1.25,.05); hole.lineTo(1.25,2.8); hole.lineTo(-1.25,2.8); hole.closePath(); sh.holes.push(hole);
  K.add(new T.ShapeGeometry(sh,48),K.mat('#4d5838',{side:T.DoubleSide}),0,0,-.08,false);
  return {W};
}

function plaza(K,ctx){
  const box=(m,x,y,z,w,h,d)=>K.add(new T.BoxGeometry(w,h,d),m,x,y,z);
  const cream=K.mat('#e7d9bd'), brown=K.mat('#9a5a44'), glass=K.mat('#6f93ad',{roughness:.25,metalness:.3}), white=K.mat('#eceae4'), blue=K.mat('#3f6fa8');
  /* مبنى النوافذ المقوّسة يسار المحل */
  box(cream,-12.5,7,-5,15,14,10); for(let i=0;i<3;i++){ const x=-17+i*4.4; box(glass,x,7.6,.06,3,6,.1); const ar=K.add(new T.CylinderGeometry(1.5,1.5,.1,20,1,false,Math.PI/2,Math.PI),glass,x,10.6,.06); ar.rotation.x=-Math.PI/2; }
  for(let i=0;i<4;i++) K.add(new T.CylinderGeometry(.45,.5,4.4,12),brown,-18.8+i*4.3,2.2,.7); box(brown,-12.5,4.6,.5,15.4,.5,1.2);
  /* بيت أبيض بمظلة زرقاء يمينه */
  box(white,10,4,-4,10,8,8); [7.6,10,12.4].forEach(x=>{ box(blue,x,5.4,.06,1.5,1.9,.1); box(white,x,5.4,.1,.1,1.9,.1); }); const aw=box(blue,10,2.9,.8,8,.15,1.8); aw.rotation.x=.25; box(glass,10,1.3,.06,6,2.4,.1);
  
  box(white,46,40,-26,14,80,14); for(let y=4;y<78;y+=3.6) box(glass,46,y,-18.9,12,2,.1);
  { const x=34,z=34; K.add(new T.CylinderGeometry(14,15,10,32),brown,x,5,z); K.add(new T.CylinderGeometry(11,14,10,32),cream,x,15,z); K.add(new T.CylinderGeometry(6,11,9,32),cream,x,24.5,z); K.add(new T.SphereGeometry(6,24,12,0,6.283,0,1.57),glass,x,29,z); }
}
/* مسار جولة «من المطعم إلى المخرج» داخل العالم نفسه: محل زابان، فالنفق تحته، فمخرج المستنقع */
function makeRide({E,run,swamp}){
  const O=[REST[0],0,REST[1]], add=(p,o)=>[p[0]+o[0],p[1]+o[1],p[2]+o[2]];
  const path=(keys,t)=>{ let i=0; while(i<keys.length-2&&t>keys[i+1][0]) i++; const a=keys[i], b=keys[i+1], u=smooth(a[0],b[0],t); return [a[1].map((v,k)=>mix(v,b[1][k],u)),a[2].map((v,k)=>mix(v,b[2][k],u))]; };
  const Z0=-13, FLAT=600;
  const top=[[0,[17,3.2,30],[-16,14,-6]],[5,[5,2,15],[0,3.6,0]],[9,[0,1.65,3],[0,1.5,-6]],[12,[1.4,1.65,-1.8],[-3,1.2,-4]],[15,[0,1.65,-5.6],[0,1.4,-10]],[18,[1.9,2.6,-7.5],[-.6,.7,-10.6]],[23,[1.9,2.3,-7.7],[-.6,.9,-11]],[28,[.4,1.65,-7.6],[0,2.5,-13]]];
  const CAP=[[0,'ح3 · 2:16 — ساحة في زابان، والمحل بين مبنيين كبيرين'],[5,'ح3 · 2:34 — لافتة المحل وطبق الحساء'],[9,'ح3 · 2:49 — الصالة: المنضدة والطاهي'],[15,'ح3 · 3:02 — «اذهب إلى الغرفة الخلفية»'],[18,'ح3 · 3:10 — غرفة بطاولة مستديرة'],[28,'ح3 · 3:57 — الغرفة مصعد ينزل'],[36,'ح3 · 6:07 — B100: بداية النفق'],[44,'ح3 · 18:18 — الركض خلف الممتحن'],[60,'ح4 · 3:55 — أربع ساعات، نحو 60 كم'],[66,'ح4 · 5:57 — 80 كم، ويبدأ الدرج'],[82,'ح4 · 12:46 — المخرج من النفق إلى المستنقع']];
  const ride={dur:94, cap:'', num:'', at(t){
    const dr=smooth(6,8.5,t)*(1-smooth(11,13,t)); E.leaf[0].position.x=-.825-dr*.85; E.leaf[1].position.x=.825+dr*.85;
    const inOpen=smooth(12.5,14,t)*(1-smooth(17,19,t)), outOpen=smooth(36,38,t);
    E.doors[0].forEach((d,i)=>d.position.x=(i?1:-1)*(.62+inOpen*1.15)); E.doors[1].forEach((d,i)=>d.position.x=(i?1:-1)*(.62+outOpen*1.15));
    const down=smooth(28,36,t), ry=DEEP*down; E.room.position.y=ry;
    let pos,look,floor=null,km=null;
    if(t<28) [pos,look]=path(top,t);
    else if(t<36){ pos=[.4,1.65+ry,-7.6]; look=[0,2.5+ry,-13]; floor=Math.max(1,Math.round(down*100)); }
    else if(t<44){ [pos,look]=path([[36,[.4,DEEP+1.65,-7.6],[0,DEEP+2.4,-14]],[39,[0,DEEP+1.8,-12],[0,DEEP+2,-40]],[44,[0,DEEP+5,-20],[0,DEEP+1.5,-62]]],t); floor=t<39?100:null; km=t<39?null:0; }
    else if(t<70){ km=t<60?60*(t-44)/16:t<66?60+20*(t-60)/6:80;
      const d=t<66?30+((t-44)*22)%234:mix(470,FLAT,(t-66)/4), y=DEEP+mix(5,2.6,smooth(44,47,t))+Math.sin(t*9)*.08; pos=[Math.sin(t*.7)*.8,y,Z0-d]; look=[0,y-.6,Z0-d-40]; }
    else if(t<82){ const d=FLAT+240*(t-70)/12, y=DEEP+(d-FLAT)*.5+2.6; pos=[0,y,Z0-d]; look=[0,y+11,Z0-d-22]; km=80; }
    else { [pos,look]=path([[82,[0,2.6,84],[0,2.6,40]],[86,[0,2.4,66],[0,2,10]],[94,[0,11,30],[14,3,-110]]],t); km=80; }
    const out=t>=82, o=out?[swamp[0],0,swamp[1]]:O;
    run.visible=t>=44&&t<82;
    if(run.visible){ const d=Z0-pos[2], s=Math.max(0,d-FLAT); run.rotation.x=s?Math.atan(.5)*smooth(0,30,s):0; run.position.set(O[0],DEEP+s*.5,O[2]+pos[2]+4); }
    let cap=''; for(const [s,c] of CAP) if(t>=s) cap=c; ride.cap=cap; ride.num=floor!=null?'B'+floor:km!=null&&t<86?Math.round(km)+' كم':'';
    return {pos:add(pos,o), look:add(look,o), tun:t>=36&&t<82, shaft:t>=28&&t<36, surface:t<28.4||t>=82};
  }};
  return ride;
}

/* ── بيت ميتو وسفينة الرحيل: نموذجان أصليان بمقاسات تقديرية، وأجزاؤهما تُرفع لرؤية الداخل ── */
const prism=(w,rise,len)=>{ const sh=new T.Shape(); sh.moveTo(-w/2,0); sh.lineTo(0,rise); sh.lineTo(w/2,0); sh.closePath(); const g=new T.ExtrudeGeometry(sh,{depth:len,bevelEnabled:false}); g.translate(0,0,-len/2); g.rotateY(Math.PI/2); return g; };
const parts=(K,ctx)=>{ const box=(m,x,y,z,w,h,d)=>K.add(new T.BoxGeometry(w,h,d),m,x,y+h/2,z), cyl=(m,x,y,z,r0,h,r1=r0,n=12)=>K.add(new T.CylinderGeometry(r1,r0,h,n),m,x,y+h/2,z), group=fn=>grouped(ctx.scene,0,0,0,fn).G; return {box,cyl,group}; };
function house(K,ctx){
  const {box,cyl,group}=parts(K,ctx), m=c=>K.mat(c), wood=m('#8a6240'), dark=m('#5a3d28'), floor=m('#9a6b43'), wall=m('#eadfc6'), stone=m('#9b968c'), glass=m('#7fa9bd'), white=m('#f2efe6');
  const chair=(x,z,dx,dz)=>{ box(wood,x,.57,z,.45,.06,.45); box(wood,x+dx*.2,.63,z+dz*.2,dx?.05:.45,.5,dz?.05:.45); [-.18,.18].forEach(a=>[-.18,.18].forEach(b=>box(dark,x+a,.15,z+b,.05,.42,.05))); };
  /* الدور الأرضي: صالة الطعام */
  box(floor,0,0,0,13,.15,8); box(stone,0,0,-4,13,3,.2); [-6.5,6.5].forEach(x=>box(stone,x,0,0,.2,3,8));
  box(wood,0,.87,0,1.2,.07,2.8); [-.5,.5].forEach(a=>[-1.25,1.25].forEach(b=>box(dark,a,.15,b,.09,.72,.09)));
  [-.7,.7].forEach(z=>{ chair(-.95,z,-1,0); chair(.95,z,1,0); }); chair(0,1.75,0,1);
  box(wood,-2,.15,-3.65,2.2,.6,.5); box(glass,-2,1.05,-3.88,2,1.4,.06); [-2.65,-2,-1.35].forEach(x=>box(dark,x,1.05,-3.84,.06,1.4,.04)); [-3.15,-.85].forEach(x=>box(m('#d98d93'),x,.95,-3.8,.28,1.6,.1));
  box(wood,2,.15,-3.65,1.1,2,.45); box(glass,2,1.25,-3.41,.9,.75,.02);
  box(wood,-5.9,.15,.6,.6,1.15,1.5); box(white,-5.55,.87,.6,.14,.05,1.3); [[.1,'#6d8a6a'],[1.1,'#8a5a6a']].forEach(([z,c])=>box(m(c),-6.38,1.7,z,.04,.65,.55));
  for(let i=0;i<10;i++) box(dark,5.6,.15,2.4-i*.3,1.3,.29*(i+1),.3);
  const lamp=m('#3f6f63'); cyl(lamp,0,2.5,0,.45,.14,.15);
  const gFront=group(()=>{ box(stone,-3.6,0,4,5.8,3,.2); box(stone,3.6,0,4,5.8,3,.2); box(stone,0,2.3,4,1.4,.7,.2); box(dark,0,.15,4.04,1.35,2.15,.08); [-4.2,4.2].forEach(x=>box(glass,x,1.1,4.12,1.7,1.2,.06)); });
  /* الدور العلوي: غرفة غون */
  let upFront; const upper=group(()=>{
    box(floor,0,3,0,13,.15,8); box(wall,0,3.15,-4,13,2.75,.2); [-6.5,6.5].forEach(x=>box(wall,x,3.15,0,.2,2.75,8)); box(wall,-.9,3.15,0,.15,2.75,7.8);
    box(m('#5f86b8'),-3.6,3.15,.3,2.6,.02,3); [[-.3,-.3,'#5e7d45'],[.3,-.3,'#f2efe6'],[-.3,.3,'#f2efe6'],[.3,.3,'#5e7d45']].forEach(([a,b,c])=>box(m(c),-3.6+a,3.17,.3+b,.6,.01,.6));
    box(dark,-4.6,3.15,-3.88,.9,2.05,.06); cyl(m('#c9a54a'),-4.3,4.15,-3.82,.04,.06);
    box(wood,-2,3.15,-3.5,1,.95,.5); [3.23,3.53,3.83].forEach(y=>box(dark,-2,y,-3.24,.9,.24,.02));
    [-.9,-.6].forEach(z=>cyl(m('#6b4a2c'),-6.3,3.15,z,.018,2.1)); cyl(lamp,-3.6,5.45,.3,.45,.12,.15);
    upFront=group(()=>{ box(wall,0,3.15,4,13,2.75,.2); [-6.5,-2.2,2.2,6.5].forEach(x=>box(dark,x,3,4.14,.22,2.9,.08)); [3,5.75].forEach(y=>box(dark,0,y,4.15,13.2,.16,.08)); [-4.4,0,4.4].forEach(x=>box(glass,x,3.9,4.13,1.7,1.15,.06)); });
  });
  const roof=group(()=>{ K.add(prism(9.6,3.3,14.2),m('#5a463c'),0,5.9,0); box(m('#8a5a48'),3.6,7,-1.5,.9,2.9,.9); });
  return c=>{ gFront.visible=c!=='ground'; upper.visible=c!=='ground'; upFront.visible=c!=='room'; roof.visible=!c||(c!=='ground'&&c!=='room'); };
}
function voyager(K,ctx){
  const {box,cyl,group}=parts(K,ctx), m=c=>K.mat(c), hull=m('#5a3d28'), wood=m('#8a6240'), deck=m('#c9ac7e'), dark=m('#3d2a1c'), glass=m('#7fa9bd'), brass=m('#c9a54a'), sail=K.mat('#e9e2cf',{side:T.DoubleSide});
  const shape=(w,h,y,mat_)=>{ const sh=new T.Shape(); sh.moveTo(-17,-w); sh.lineTo(10,-w); sh.lineTo(17,0); sh.lineTo(10,w); sh.lineTo(-17,w); sh.closePath(); const g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false}); g.rotateX(-Math.PI/2); return K.add(g,mat_,0,y,0); };
  shape(5,4.3,-1.4,hull); shape(4.8,.12,2.9,deck);
  [-5,5].forEach(z=>{ box(wood,-3.5,4.05,z,27,.14,.16); for(let x=-17;x<=10;x+=1.1) box(wood,x,3,z,.12,1.05,.12); });
  [[-1,19],[9,15]].forEach(([x,H])=>{ cyl(dark,x,3,0,.34,H,.18); box(dark,x,3+H*.8,0,.2,.2,9.6); const q=K.add(new T.PlaneGeometry(9,H*.42),sail,x+.25,3+H*.58,0); q.rotation.y=Math.PI/2; });
  cyl(wood,-1,18.6,0,.8,.9,1.05);
  for(let i=0;i<6;i++){ box(dark,3+i*.44,3.02,0,.08,.08,2.4); box(dark,4.1,3.02,-1.1+i*.44,2.4,.08,.08); }
  [[7,2.6],[7.9,2.6],[7.4,-2.8],[-5,-3.6]].forEach(([x,z])=>box(m('#a8814f'),x,3,z,.8,.7,.8));
  for(let i=0;i<9;i++) box(dark,-7.2-i*.22,3+i*.29,3.4,.26,.09,1.2);
  /* غرفة القيادة في مؤخرة السطح */
  const X=-13; box(m('#8f7560'),X,3.02,0,8,.05,5); box(m('#b98f66'),X,3,-2.5,8,2.6,.16); [-4,4].forEach(dx=>box(m('#b98f66'),X+dx,3,0,.16,2.6,5));
  [-2.7,-.9,.9].forEach(dx=>{ box(dark,X+dx,4.05,-2.4,1.7,1.25,.05); box(glass,X+dx,4.13,-2.36,1.52,1.08,.03); }); box(brass,X-.9,3.95,-2.28,5.4,.06,.06);
  box(m('#b9d3c4'),X-3.9,3.9,0,.05,1.4,2.6); box(wood,X+2.9,3,-2.4,.9,1.95,.08);
  box(dark,X+1.4,3,-.9,.25,.9,.25); const rim=K.add(new T.TorusGeometry(.52,.06,8,24),m('#a8742f'),X+1.4,4.12,-.75);
  for(let i=0;i<4;i++){ const q=K.add(new T.BoxGeometry(1.34,.07,.06),rim.material,X+1.4,4.12,-.75); q.rotation.z=i*Math.PI/4; }
  box(m('#9fb0a2'),X+3,3,.9,1.2,.85,1.8);
  const lid=group(()=>{ box(wood,X,5.6,0,8.5,.25,5.5); box(m('#b98f66'),X,3,2.5,8,2.6,.16); [-2.4,0,2.4].forEach(dx=>box(glass,X+dx,4.1,2.6,1.4,1,.04)); });
  return c=>{ lid.visible=c!=='bridge'; };
}

const STATIONS=[
{k:'whale',t:'جزيرة الحوت',arc:'ف1 · ح1',size:'جزيرة طولها نحو 4 كم: جبل مخروطي ارتفاعه نحو 330 م، وذيل منخفض يمتد شرقاً. المقاس تقديري.',note:'موطن غون. من الحلقة 1: شكلها من البحر كالحوت (6:38)، وميناء صيد برصيف حجري وقوارب (0:47–3:20)، وبيت ميتو فوق تلة مزهرة تطل على البحر (3:56–6:02)، وبحيرة فيها شجرة عملاقة ملتوية حيث اصطاد «سيد البحيرة» (1:41–2:26). أما موقعها في العالم فلا يحدده المصدر، ووضعها جنوب الميناء اختيار للرسم.',
 build(K,ctx){
  const PORT=[700,560], HOUSE=[1480,-120], POND=[-330,760];
  const raw=(x,z)=>{ const a=Math.atan2(z,x), wob=.86+.28*noise(a*3+2,4.4);
    const head=Math.hypot(x/1.05,z)/(1080*wob), tail=Math.hypot((x-1500)/1250,(z-20)/(330*wob));
    let y=-14; if(head<1) y=mix(3,330*Math.pow(1-head,1.25)+ (ridged(x/260,z/260,4)-.4)*60*(1-head),smooth(1,.86,head))+0; else if(head<1.12) y=mix(3,-14,smooth(1,1.12,head));
    if(tail<1) y=Math.max(y,3+14*fbm(x/200,z/200,3)*smooth(1,.6,tail)); else if(tail<1.18) y=Math.max(y,mix(3,-14,smooth(1,1.18,tail)));
    y+=62*smooth(210,40,Math.hypot(x-2560,z-20));                       /* صخرة طرف الذيل */
    y+=34*smooth(230,60,Math.hypot(x-HOUSE[0],z-HOUSE[1]))*(y>0?1:0);   /* تلة البيت */
    const p=smooth(330,200,Math.hypot(x-PORT[0],(z-PORT[1])*1.5)); if(p) y=mix(y,z>PORT[1]+55?-9:3,p);
    const q=smooth(190,110,Math.hypot(x-POND[0],z-POND[1])); if(q) y=mix(y,Math.hypot(x-POND[0],z-POND[1])<100?2.2:5,q);
    return y; };
  const HY=raw(...HOUSE), h=(x,z)=>mix(raw(x,z),HY,smooth(120,60,Math.hypot(x-HOUSE[0],z-HOUSE[1])));
  K.terrain(7000,h,(x,y,z,s)=>y<0?'#2f6d72':y<3.6?'#d9c9a0':s>.34?'#7d756a':Math.hypot(x-HOUSE[0],z-HOUSE[1])<120&&fbm(x/14,z/14)>.62?'#d9b9c8':fbm(x/120,z/120)>.5?'#3f6a34':'#6c9444');
  const box=(m,x,y,z,w,hh,d,yaw)=>{ const q=K.add(new T.BoxGeometry(w,hh,d),m,x,y,z); if(yaw) q.rotation.y=yaw; return q; };
  const stone=K.mat('#e6e0d2'), wood=K.mat('#8a6a48'), dark=K.mat('#4a3628'), white=K.mat('#efe8da'), red=K.mat('#a4462f'), glass=K.mat('#5c7f93',{roughness:.25,metalness:.3});
  /* الميناء: رصيف حجري أبيض، ورصيفان خشبيان، وقوارب، وصناديق السمك، والسوق */
  const [px,pz]=PORT;
  box(stone,px,1.6,pz+38,360,3,40); [-110,60].forEach(dx=>{ box(wood,px+dx,2.2,pz+110,7,.8,110); for(let z=65;z<160;z+=14) box(dark,px+dx-3,-1,pz+z,.7,7,.7); });
  for(let i=0;i<14;i++){ const x=px-150+i*22+(i%3)*4, z=pz+75+(i%2)*26; if(Math.abs(x-px+110)<9||Math.abs(x-px-60)<9) continue; K.ship(x,.4,z,9+(i%4)*2,Math.PI/2,['#a4462f','#e6e2d8','#2f4d6b'][i%3]); }
  const lots=[]; for(let x=px-190;x<=px+190;x+=26) for(let z=pz-110;z<=pz-6;z+=28){ if(Math.abs(x-px)<34&&z>pz-40) continue; lots.push([x+ctx.rnd()*5,z+ctx.rnd()*5,11+ctx.rnd()*5,10+ctx.rnd()*4,2+ctx.rnd()*1.6,(ctx.rnd()-.5)*.2]); } K.buildings(lots,h);
  { const y=3, x=px, z=pz-52; box(white,x,y+9,z,44,18,16); const roof=K.add(new T.ConeGeometry(34,11,4),red,x,y+23.5,z); roof.rotation.y=Math.PI/4; roof.scale.z=.42; for(let i=-3;i<=3;i++) for(let f=0;f<2;f++){ box(glass,x+i*5.6,y+7+f*6,z+8.1,2.4,3.2,.2); } box(dark,x,y+2,z+8.2,4,4,.2); }
  { const list=[]; for(let i=0;i<60;i++){ list.push([px-130+ctx.rnd()*260,3.4,pz+24+ctx.rnd()*28,1,ctx.rnd()*3,i%4?'#b08b52':'#5d7f96',.9,.55,.9]); } K.many(new T.BoxGeometry(1,1,1),K.mat('#ffffff'),list); }
  K.crowd(90,px,pz+36,120,16,()=>3.1);
  /* «سيد البحيرة» معروضاً على الرصيف */
  { const f=K.mat('#2f7fb5',{roughness:.4}), x=px+14,z=pz+36; const b=K.add(new T.SphereGeometry(1,20,14),f,x,4.4,z); b.scale.set(4.6,1.3,1.5); const t=K.add(new T.ConeGeometry(1.9,2.6,4),f,x-5.6,4.5,z); t.rotation.z=-Math.PI/2; t.scale.z=.25; K.crowd(34,x,z,9,7,()=>3.1); }
  /* سفينة الرحيل: سطح وصاريان وغرفة قيادة */
  const SHIP=[px+175,pz+150], shipG=grouped(ctx.scene,SHIP[0],0,SHIP[1],()=>voyager(K,ctx));
  /* بيت ميتو: دور حجري فيه صالة الطعام، وفوقه غرفة غون، وصندوق بريد وممر إلى الميناء */
  const [hx,hz]=HOUSE, hy=h(hx,hz), houseG=grouped(ctx.scene,hx,hy,hz,()=>house(K,ctx));
  { box(dark,hx+11,hy+.6,hz+9,.18,1.2,.18); box(red,hx+11,hy+1.35,hz+9,.5,.4,.8); K.people([[hx-1.4,hy,hz+8,1,0],[hx+1,hy,hz+9,.72,Math.PI]]);
    const path=[]; for(let i=0;i<=150;i++){ const u=i/150, X=mix(hx,px+185,u)+Math.sin(u*9)*22*(1-u), Z=mix(hz+8,pz-60,u); const v=u+1/150, X2=mix(hx,px+185,v)+Math.sin(v*9)*22*(1-v), Z2=mix(hz+8,pz-60,v); path.push([X,h(X,Z)+.02,Z,1,Math.atan2(X2-X,Z2-Z),'#cdb083',3.4,.2,Math.hypot(X2-X,Z2-Z)+1.2]); } K.many(new T.BoxGeometry(1,1,1),K.mat('#ffffff'),path,false); }
  /* بحيرة الغابة وشجرتها الملتوية */
  { const [x,z]=POND, w=K.add(new T.CircleGeometry(104,40),K.mat('#4d7a63',{roughness:.12,metalness:.35}),x,3.1,z,false); w.rotation.x=-Math.PI/2;
    const bark=K.mat('#6d6048'), leaf=K.mat('#4e7c3a'), tx=x+46, tz=z-20;
    for(let i=0;i<7;i++){ const a=i*.9, t=K.add(new T.CylinderGeometry(1.1,2.2,26,6),bark,tx+Math.cos(a)*3.4,14,tz+Math.sin(a)*3.4); t.rotation.z=Math.cos(a)*.2-.04; t.rotation.x=Math.sin(a)*.2; }
    for(let i=0;i<8;i++){ const a=i*.8, b=K.add(new T.CylinderGeometry(.6,1.3,17,5),bark,tx+Math.cos(a)*8,29+(i%3)*2,tz+Math.sin(a)*8); b.rotation.z=-Math.cos(a)*.95; b.rotation.x=Math.sin(a)*.95; K.add(new T.IcosahedronGeometry(5+(i%3),1),leaf,tx+Math.cos(a)*16,33+(i%3)*2,tz+Math.sin(a)*16); }
    K.add(new T.IcosahedronGeometry(8,1),leaf,tx,40,tz); const log=K.add(new T.CylinderGeometry(1,1.4,34,6),bark,tx-20,10,tz+8); log.rotation.z=1.32;
    K.people([[tx-24,10.6,tz+8,.72,-1.2]]); }
  /* منارة صغيرة على صخرة الذيل */
  { const y=h(2560,20); K.add(new T.CylinderGeometry(3,4,18,10),white,2560,y+9,20); K.add(new T.ConeGeometry(4,5,10),red,2560,y+20.5,20); }
  const free=(x,z,y)=>y>4.5&&Math.hypot(x-px,(z-pz)*1.4)>260&&Math.hypot(x-HOUSE[0],z-HOUSE[1])>80&&Math.hypot(x-POND[0],z-POND[1])>125;
  K.plant('broad',4200,0,0,1150,h,free,7,15); K.plant('broad',700,1500,0,1100,h,free,5,10); K.plant('bush',900,HOUSE[0],HOUSE[1],420,h,(x,z,y)=>y>4&&Math.hypot(x-HOUSE[0],z-HOUSE[1])>30,1,2.6); K.plant('broad',260,POND[0],POND[1],240,h,(x,z,y)=>y>3.4&&Math.hypot(x-POND[0],z-POND[1])>112,9,17);
  return {h, view:{t:[550,60,150],d:3900,yaw:.12,pitch:.2}, walk:[px-26,pz+6,2.72,-.02], labels:[[px,26,pz+30,'ميناء الصيد'],[HOUSE[0],h(...HOUSE)+22,HOUSE[1],'بيت ميتو'],[POND[0]+46,60,POND[1]-20,'بحيرة «سيد البحيرة»'],[px+175,46,pz+150,'سفينة الرحيل']],
    cut:c=>{ houseG.r(c); shipG.r(c); },
    shots:(()=>{ const H_=(x,y,z)=>[hx+x,hy+y,hz+z], S_=(x,y,z)=>[SHIP[0]+x,y,SHIP[1]+z], q=(t,c,a,p,l,o={})=>({t,c,a,p,l,...o});
      return [
        q('0:40','الجزيرة من البحر','لقطة بعيدة من مستوى الماء',[650,45,2500],[450,90,0]),
        q('0:50','فرز السمك على رصيف الميناء','من أعلى',[px-46,20,pz+84],[px,3,pz+22]),
        q('1:40','البحيرة والشجرة الملتوية','بمستوى النظر',[POND[0]-165,34,POND[1]+105],[POND[0]+36,18,POND[1]-18]),
        q('3:00','الرصيف بعد صيد السمكة','من أعلى',[px-9,10,pz+54],[px,3.6,pz+32]),
        q('3:40','صالة الطعام','من ركن مرتفع',H_(4.9,2.75,3.6),H_(-1.6,.8,-1.8),{cut:'ground'}),
        q('4:00','غرفة غون','من فوق',H_(-1.5,7.3,3.4),H_(-3.8,3.2,-.9),{cut:'room'}),
        q('5:00','أمام البيت عند الوداع','من أعلى',H_(9,12,24),H_(-1,1,5)),
        q('6:00','البيت على التلة','من أسفل',H_(-27,1,38),H_(0,6.5,0)),
        q('6:20','السفينة تغادر الميناء','لقطة جوية',[px+265,130,pz+340],[px+90,0,pz+90]),
        q('6:40','الجزيرة من ظهر السفينة','من خلف المسافر',S_(4,6.8,4),[SHIP[0]-30,40,-60]),
        q('7:10','سطح السفينة','من أعلى',S_(-6,19,20),S_(1,3,0)),
        q('11:10','غرفة القيادة','بمستوى النظر',S_(-13,4.75,6.4),S_(-13,4.25,-2),{cut:'bridge'}),
        q('17:10','السطح في العاصفة','منخفضة على السطح',S_(6,4.8,-2.6),S_(-10,4.4,-.4),{dark:true})]; })()};
 }},
{k:'harbor',t:'ميناء دولي',arc:'ف3 · ح1–2',size:'خليج عرضه نحو 2 كم، ومبانٍ من 4 إلى 6 طوابق، وأرصفة بطول 90–160 م.',note:'يصل غون بالسفينة. من حلقتي 1 و2: ميناء مزدحم بأسطح حمراء، والبلدة تصعد سفح الجبل، ومحطة حافلات بمظلة زجاجية ولوحة خريطة.',sky:{top:'#3f7fc4',hor:'#cfe3ef',fog:.00009,sun:[.5,.62,.6]},
 build(K,ctx){
  const h=(x,z)=>{ const shore=70*Math.sin(x/420)+ (Math.abs(x)>900?(Math.abs(x)-900)*.45:0); const d=shore-z; if(d<0) return -6-Math.min(30,-d*.04);
    return 3+smooth(380,1500,d)*(40+320*ridged(x/900+3,z/900,5))+rim(x,z,3500,6500,500)*(z<0?1:0); };
  K.terrain(14000,h,(x,y,z,s)=>y<0?'#5f6b55':s>.28?'#8b7a66':y<6?'#b9ad97':y<60&&z>-600?'#a59a86':fbm(x/160,z/160)>.52?'#4f6e39':'#6d8446');
  K.water(0,30000,'#17618a');
  const lots=[]; for(let x=-760;x<=760;x+=22) for(let z=-520;z<=40;z+=24){ const s=70*Math.sin(x/420); if(z>s-34||ctx.rnd()<.14||Math.abs((x+760)%132)<12||Math.abs((z+520)%96)<14) continue; lots.push([x+ctx.rnd()*4,z+ctx.rnd()*4,13+ctx.rnd()*7,12+ctx.rnd()*8,3+ctx.rnd()*3.5,(ctx.rnd()-.5)*.12]); }
  for(let i=0;i<420;i++){ const x=(ctx.rnd()-.5)*1900, z=-540-ctx.rnd()*ctx.rnd()*520; if(h(x,z)>130) continue; lots.push([x,z,10+ctx.rnd()*6,9+ctx.rnd()*5,2+ctx.rnd()*2,(ctx.rnd()-.5)*.8]); }
  K.buildings(lots,h);
  const red=K.mat('#a4462f'), stone=K.mat('#d9cbb0');
  [[-420,-40],[-180,-20],[60,-70],[330,-30],[520,-140],[-620,-200]].forEach(([x,z])=>{ const y=h(x,z); K.add(new T.CylinderGeometry(6,7,34,12),stone,x,y+17,z); K.add(new T.ConeGeometry(8.5,18,12),red,x,y+43,z); });
  const deck=K.mat('#9c8a70'), quay=K.mat('#b3a893');
  for(let x=-800;x<=800;x+=40){ const s=70*Math.sin(x/420); K.add(new T.BoxGeometry(43,5,16),quay,x,1,s-6); }
  [-560,-380,-200,-20,180,360,540].forEach((x,i)=>{ const s=70*Math.sin(x/420), L=90+(i*37)%70; K.add(new T.BoxGeometry(9,1.4,L),deck,x,2,s+L/2); for(let z=10;z<L;z+=14) K.add(new T.CylinderGeometry(.35,.35,8,6),K.mat('#54473a'),x,-2,s+z);
    for(let k=0;k<3;k++){ K.ship(x+(k%2?16:-16),.3,s+20+k*26,14+(i+k)%4*3,Math.PI/2,['#e6e2d8','#2f4d6b','#7a2f28'][(i+k)%3]); } });
  { const y=3.6, post=K.mat('#a8835a'), glass=K.mat('#a9cfe0',{transparent:true,opacity:.55,roughness:.2});
    for(let x=-150;x<=-110;x+=8) [-36,-30].forEach(z=>K.add(new T.BoxGeometry(.3,4,.3),post,x,y+2,z));
    [-1,1].forEach(s=>{ const r=K.add(new T.BoxGeometry(44,.2,3.8),glass,-130,y+4.6,-33+s*1.7); r.rotation.x=s*.45; }); K.add(new T.BoxGeometry(44,.25,.4),post,-130,y+5.45,-33);
    K.add(new T.BoxGeometry(9,2.6,2.8),K.mat('#d9b93f'),-142,y+1.9,-25); K.add(new T.BoxGeometry(8,1,2.9),K.mat('#3d5566'),-142,y+2.6,-25); [-145,-139].forEach(x=>{ const w=K.add(new T.CylinderGeometry(.6,.6,3,12),K.mat('#222222'),x,y+.6,-25); w.rotation.x=Math.PI/2; });
    K.add(new T.BoxGeometry(.3,4.4,5.4),K.mat('#8a6a3a'),-176,y+2.4,-30); K.add(new T.BoxGeometry(.1,3.6,4.6),K.mat('#b9d0a8'),-175.8,y+2.6,-30); K.crowd(30,-125,-33,14,1.5,()=>y); }
  K.ship(-260,.5,420,85,.3); K.ship(330,.5,560,60,2.6,'#2f3a4a'); K.ship(80,.5,900,110,-.5,'#33363c');
  K.plant('broad',2600,0,-1000,1300,h,(x,z,y)=>y>8&&!(Math.abs(x)<780&&z>-540),5,11);
  K.crowd(420,0,-12,620,5,(x)=>3.6); K.crowd(60,-200,100,4,60,()=>2.8);
  return {h:(x,z)=>Math.max(h(x,z),Math.abs(x+200)<5&&z>0&&z<170?2.7:-1e9), view:{t:[-80,20,-80],d:820,yaw:.62,pitch:.25}, walk:[-98,-42,1.75], labels:[[-200,22,80,'الأرصفة'],[60,70,-70,'البلدة'],[80,30,900,'سفينة من بعيد']]};
 }},
{k:'pine',t:'الصنوبرة المنفردة',arc:'ف3–5 · ح2',size:'جبل بارتفاع نحو 800 م، وشجرة على قمته بطول 75 م (44 ضعف طول الإنسان).',note:'كوخ الكيريكو وسط غابة من جذوع عارية (حلقة 2، والمشهد فيها ليلاً: جرّب زر «ليل»). من 2011: جبل مكسوّ بالغابة فوق البلدة؛ ومن 1999 والمانغا: قمة مستديرة فيها شجرة واحدة.',sky:{top:'#2f78c8',hor:'#d7e9f2',fog:.00008,sun:[-.4,.66,.5]},
 build(K,ctx){
  const peak=(x,z)=>{ const r=Math.hypot(x*.85,z); return 800*Math.exp(-Math.pow(r/820,1.5)); };
  const raw=(x,z)=>{ const p=peak(x,z), top=smooth(30,260,Math.hypot(x,z)); return 4+p+(ridged(x/430,z/430,6)-.35)*200*top*smooth(2600,500,Math.hypot(x,z))+rim(x,z,3000,6000,620); };
  /* فسحة مستوية للكوخ على السفح */
  const flat=raw(-130,560), h=(x,z)=>mix(raw(x,z),flat,smooth(75,32,Math.hypot(x+130,z-560)));
  K.terrain(15000,h,(x,y,z,s)=>s>.36?'#6f6459':Math.hypot(x,z)<95+50*noise(x/30,z/30)?(fbm(x/14,z/14)>.5?'#8f9a55':'#a99a6c'):fbm(x/190,z/190)>.5?'#3f6138':'#577341');
  K.plant('pine',5200,0,0,1300,h,(x,z,y)=>Math.hypot(x,z)>95&&y>12&&Math.hypot(x+130,z-560)>90,9,17); K.plant('broad',4200,0,300,2300,h,(x,z,y)=>Math.hypot(x,z)>700&&!(z>1250&&Math.abs(x)<700),7,13);
  const y0=h(0,0), bark=K.mat('#5a4331'), leaf=K.mat('#1f4430',{flatShading:true}), tree=(g,m,x,y,z)=>{ const q=K.add(g,m,x,y0+(y-y0)*1.4,z); q.scale.setScalar(1.4); return q; };
  tree(new T.CylinderGeometry(1,2.6,48,10),bark,0,y0+23,0);
  for(let i=0;i<9;i++){ const r=16-i*1.55; const g=new T.ConeGeometry(r,9,14), p=g.attributes.position; for(let j=0;j<p.count;j++){ const a=p.getX(j),c=p.getZ(j), s=.8+.4*noise(a+i*5,c); p.setX(j,a*s); p.setZ(j,c*s); } g.computeVertexNormals(); tree(g,leaf,0,y0+15+i*4.9,0); }
  K.grass(2600,0,0,110,h,(x,z)=>Math.hypot(x,z)>5,.45,'#9aa552'); K.rocks(160,0,0,220,h,(x,z)=>Math.hypot(x,z)>18,1.6);
  const lots=[]; for(let x=-620;x<=620;x+=26) for(let z=1380;z<=1900;z+=28) if(ctx.rnd()>.35) lots.push([x+ctx.rnd()*8,z+ctx.rnd()*8,11+ctx.rnd()*5,10+ctx.rnd()*5,2+ctx.rnd()*2.5,ctx.rnd()*.4]); K.buildings(lots,h);
  { const cx=-130, cz=560, cy=h(cx,cz); const wood=K.mat('#5d4634'), white=K.mat('#d8d2c2');
    K.add(new T.BoxGeometry(12,6,9),wood,cx,cy+2,cz); const r=K.add(new T.CylinderGeometry(6.4,6.4,13,3),K.mat('#3c2c22'),cx,cy+6.6,cz); r.rotation.z=Math.PI/2; r.scale.set(.55,1,.95);
    [-1.1,1.1].forEach(d=>K.add(new T.BoxGeometry(1.9,3,.12),white,cx+d,cy+1.5,cz+4.57)); [-4.2,4.2].forEach(d=>K.add(new T.BoxGeometry(2,1.5,.12),white,cx+d,cy+3,cz+4.57));
    const bare=K.merge([[K.trunk(.035,1),'#4a4038'],[(()=>{ const g=K.trunk(.014,.3); g.rotateZ(.9); g.translate(.03,.6,0); return g; })(),'#4a4038']]), list=[];
    for(let i=0;i<260;i++){ const a=ctx.rnd()*6.28, d=13+ctx.rnd()*80, x=cx+Math.cos(a)*d, z=cz+Math.sin(a)*d; if(Math.abs(x-cx)<7&&z>cz) continue; list.push([x,h(x,z)-.5,z,8+ctx.rnd()*9,ctx.rnd()*6.28]); } K.many(bare,K.vmat(),list);
    K.crowd(3,cx,cz+13,3,2,h,Math.PI); }
  return {h, view:{t:[0,640,120],d:1500,yaw:.25,pitch:.12}, walk:[-130,588,0], labels:[[0,y0+88,0,'الصنوبرة'],[-130,h(-130,560)+18,560,'كوخ الكيريكو'],[0,h(0,1600)+40,1600,'البلدة']]};
 }},
{k:'zaban',t:'مدينة زابان',arc:'ف5–6 · ح3',size:'مدينة قطرها نحو 1.8 كم، وشارع سوق عرضه 20 م، ومبانٍ من 4 إلى 6 طوابق.',note:'من حلقة 3: مبانٍ كريمية بنوافذ مقوّسة وواجهة عالية بقوس زجاجي، وشارع سوق تصطف فيه المظلات. المطعم صغير، بابه منزلق ولافتته على شكل طبق، ومصعده ينزل 100 طابق (من القصة).',sky:{top:'#5b93cf',hor:'#dde8ee',fog:.00014,sun:[.35,.7,.45]},
 build(K,ctx){
  const h=(x,z)=>rim(x,z,1500,3800,560);
  K.terrain(11000,h,(x,y,z,s)=>Math.hypot(x,z)<townR(x,z)+40?(Math.abs(x)<11||Math.abs(z+120)<70&&Math.abs(x)<90?'#c9bfae':'#9d948a'):s>.3?'#7f756a':fbm(x/220,z/220)>.5?'#4f6b3a':'#74844a');
  const lots=[]; for(let x=-880;x<=880;x+=24) for(let z=-880;z<=880;z+=26){ if(Math.hypot(x,z)>townR(x,z)||Math.abs(x)<24||Math.abs(z+120)<84&&Math.abs(x)<108||Math.abs(x%120)<11||Math.abs(z%130)<12||x>8&&x<104&&z>14&&z<116||Math.abs(x+46)<24&&Math.abs(z-24)<24) continue; if(ctx.rnd()<.13) continue; lots.push([x+(ctx.rnd()-.5)*5,z+(ctx.rnd()-.5)*5,13+ctx.rnd()*10,13+ctx.rnd()*11,2.4+ctx.rnd()*4-Math.hypot(x,z)/800,Math.sin(x/190)*Math.cos(z/230)*.5+(ctx.rnd()-.5)*.14]); }
  for(let z=-860;z<=860;z+=17) if(Math.abs(z+120)>86&&Math.abs(z-60)>14){ if(Math.abs(z-24)>24) lots.push([-17,z,13,16,3.6+ctx.rnd()*2.4,0]); if(z<14||z>116) lots.push([17,z,13,16,3.6+ctx.rnd()*2.4,0]); }
  K.buildings(lots,h);
  { /* الضواحي: بيوت متناثرة تخفّ بعيداً عن المدينة وتصطف على جانبي الطريق الجنوبي، وحقول حولها */
    const out=[], field=[], tones=['#c7b25a','#8fa64a','#a8884f','#6f9145','#d6c77a'];
    for(let i=0;i<460;i++){ const a=ctx.rnd()*6.283, ux=Math.cos(a), uz=Math.sin(a), d=townR(ux,uz)+30+ctx.rnd()*ctx.rnd()*900; const x=ux*d, z=uz*d; if(Math.abs(x)<26) continue; out.push([x,z,8+ctx.rnd()*6,8+ctx.rnd()*5,2.6+ctx.rnd()*2,ctx.rnd()*6.28]); }
    for(let z=760;z<2100;z+=24) [-24,24].forEach(x=>{ if(ctx.rnd()<.25+(z-760)/1900&&z>townR(x,z)) out.push([x,z,10,12,3+ctx.rnd()*2,0]); });
    K.buildings(out,h);
    for(let x=-2200;x<=2200;x+=130) for(let z=-2200;z<=2200;z+=105){ const d=Math.hypot(x,z); if(d<townR(x,z)+190||d>2200||Math.abs(x)<80||ctx.rnd()<.35+(d-1200)/1500) continue; field.push([x+(ctx.rnd()-.5)*40,.12+ctx.rnd()*.06,z+(ctx.rnd()-.5)*30,1,(noise(x/600,z/600)-.5)*.9,tones[ctx.rnd()*5|0],70+ctx.rnd()*70,.2,55+ctx.rnd()*55]); }
    K.many(new T.BoxGeometry(1,1,1),K.mat('#ffffff'),field,false); }
  const cols=['#b5473b','#3f6f8f','#d9a441','#5d7c4a','#e4ded0'], awn=[], stall=[], post=[];
  for(let z=-620;z<=620;z+=5.2) if(Math.abs(z+120)>80&&Math.abs(z-60)>16) [-7.6,7.6].forEach(x=>{ if(ctx.rnd()<.22) return; awn.push([x,2.8,z,1,0,cols[ctx.rnd()*5|0],3.6,.12,4.4]); stall.push([x+(x<0?-.5:.5),.5,z,1,0,'#8a6a48',1.6,1,3.4]); post.push([x+(x<0?1.5:-1.5),1.4,z-1.9,1,0,'#4a3c30',.1,2.8,.1]); });
  [awn,stall,post].forEach(l=>K.many(new T.BoxGeometry(1,1,1),K.mat('#ffffff'),l));
  { const c=K.mat('#e9dcc0'), t=K.mat('#a8795c'), g=K.mat('#7fa3bd',{roughness:.2,metalness:.35}), x=-44,z=24, f=z=>z; 
    K.add(new T.BoxGeometry(20,34,26),c,x-2,17,z); const arch=K.add(new T.CylinderGeometry(7,7,.5,28,1,false,0,Math.PI),g,x+8.2,25,z); arch.rotation.z=Math.PI/2;
    K.add(new T.BoxGeometry(.5,9,14),g,x+8.1,20.5,z); for(let k=-6;k<=6;k+=3) K.add(new T.BoxGeometry(.4,15,.35),t,x+8.5,23,z+k); [16,20.5,25].forEach(y=>K.add(new T.BoxGeometry(.4,.4,14),t,x+8.5,y,z));
    K.add(new T.BoxGeometry(22,1.4,28),t,x-2,34.6,z); K.add(new T.BoxGeometry(21,1,27),t,x-2,14,z); for(let k=-9;k<=9;k+=4.5) K.add(new T.BoxGeometry(.4,7,2.6),K.mat('#4b5f6e'),x+8.1,6,z+k); }
  const stone=K.mat('#d8cdb8'), dome=K.mat('#4f6d77',{roughness:.5,metalness:.3}), spire=K.mat('#6d4038');
  for(let i=0;i<34;i++){ const x=(ctx.rnd()-.5)*1500, z=(ctx.rnd()-.5)*1500; if(Math.abs(x)<60||Math.hypot(x,z)>townR(x,z)-50) continue; const H=26+ctx.rnd()*22, r=5+ctx.rnd()*4; K.add(new T.CylinderGeometry(r,r*1.1,H,12),stone,x,H/2,z); if(i%2){ K.add(new T.SphereGeometry(r*1.15,16,10,0,6.283,0,1.57),dome,x,H,z); K.add(new T.CylinderGeometry(.25,.25,6,6),dome,x,H+r+2,z); } else K.add(new T.ConeGeometry(r*1.25,r*3,12),spire,x,H+r*1.5,z); }
  K.plant('broad',1100,0,0,900,h,(x,z)=>Math.abs(x)>28&&!(Math.abs(z+120)<70&&Math.abs(x)<90)&&Math.hypot(x-46,z-62)>48,5,9);
  K.crowd(900,0,0,5,600,h); K.crowd(220,0,-120,80,60,h);
  /* المحل نفسه الذي تدخله الجولة، بمقاسه */
  grouped(ctx.scene,40,0,57.8,()=>{ ctx.E=eatery(K,ctx); plaza(K,ctx); });
  K.crowd(5,39,68,3,2,h,Math.PI); K.plant('broad',900,0,0,2200,h,(x,z)=>Math.hypot(x,z)>townR(x,z)+60,6,11);
  return {h, view:{t:[0,10,-80],d:430,yaw:.16,pitch:.34}, walk:[6,56,.93,.2], labels:[[40,12,58,'مطعم الامتحان'],[0,30,-120,'الساحة'],[0,26,260,'شارع السوق']]};
 }},
{k:'ride',t:'من المطعم إلى المخرج',arc:'ح3–4 · جولة بالكاميرا',size:'المحل 9 أمتار عرضاً وصالته 9 × 7 م، والغرفة الخلفية 6 × 6 م. المصعد ينزل 100 طابق (نحو 300 م). النفق مختصر في الرسم، والعدّاد يعرض المسافة كما تذكرها الحلقة.',note:'جولة متصلة في العالم نفسه من لقطات ح3 وح4: محل زابان، فالغرفة الخلفية التي هي مصعد، فالنفق تحت المدينة، فالدرج، فالمخرج عند مستنقعات ميلسي شمالاً.'},
{k:'tunnel',t:'النفق',arc:'ف6–7 · ح3–4',size:'من ح4: نحو 60 كم بعد أربع ساعات، و80 كم قبل الدرج، ثم المخرج. المرسوم هنا مقطع مختصر بقطر نحو 18 م.',note:'يركض 404 متقدمين خلف ساتوتس (منهم من ينسحب). نفق مقبّب أخضر قاتم، كابلات غليظة على جانبيه ومصابيح حمراء، وفي آخره درج طويل تحفّ به أنابيب خضراء. المانجا (ف6) تذكر 40 كم بعد ثلاث ساعات ثم أكثر من 60 كم دون انسحاب.'},
{k:'swamp',t:'مستنقعات ميلسي',arc:'ف8–10 · ح4–5',size:'سهل مائي يمتد كيلومترات، أشجاره 6–14 م، والضباب يحجب ما بعد بضع مئات من الأمتار.',note:'«مستنقع المخادعين». من حلقة 5: ضباب أبيض كثيف، وجذوع عالية داكنة، ووحوش منها سلحفاة عملاقة تنبت على ظهرها الفراولة.',sky:{top:'#a9c0ca',hor:'#c6d5da',fog:.0036,sun:[.3,.5,.6]},
 build(K,ctx){
  const h=(x,z)=>{ const wx=x+260*fbm(x/500,z/500,3), wz=z+260*fbm(x/500+9,z/500,3), n=noise(wx/110,wz/110)*.7+noise(wx/47,wz/47)*.3; return (n-.47)*(n<.47?9:4)+.5*fbm(x/13,z/13,3)-.25+rim(x,z,2600,5000,260); };
  K.terrain(11000,h,(x,y,z)=>y<.2?'#4a4434':y<.75?'#6b5a3e':fbm(x/60,z/60)>.52?'#56682f':'#6d7440');
  K.water(0,20000,'#46585a',{roughness:.12,normalScale:new T.Vector2(.18,.18)});
  const dry=(x,z,y)=>y>.6, grove=(x,z,y)=>y>.5&&fbm(x/170,z/170)>.47&&Math.abs(x-30*Math.sin(z/70))>9;
  K.plant('broad',4200,0,0,1100,h,grove,5,12); K.plant('tall',700,0,0,900,h,grove,9,15); K.plant('bush',4200,0,0,620,h,(x,z,y)=>y>.5&&Math.abs(x-30*Math.sin(z/70))>8,.8,2.6);
  K.grass(14000,0,0,300,h,(x,z,y)=>y>-.15&&y<1.5,1.3,'#7e8a42'); K.rocks(220,0,0,600,h,dry,.9,'#5f5a4c');
  const snag=K.merge([[K.trunk(.055,1),'#333a38'],[(()=>{ const g=K.trunk(.012,.3); g.rotateZ(1); g.translate(.03,.55,0); return g; })(),'#3b4142'],[(()=>{ const g=K.trunk(.012,.26); g.rotateZ(-.9); g.translate(-.02,.72,0); return g; })(),'#3b4142']]);
  const trunks=[]; for(let i=0;i<700;i++){ const x=(ctx.rnd()-.5)*700, z=(ctx.rnd()-.6)*800; if(Math.abs(x-30*Math.sin(z/70))<16||fbm(x/90+4,z/90)<.5) continue; trunks.push([x,Math.max(h(x,z),-1)-.5,z,14+ctx.rnd()*18,ctx.rnd()*6.28]); } K.many(snag,K.vmat(),trunks);
  /* سلحفاة تزرع الفراولة على ظهرها */
  { const x=-46,z=-40,y=Math.max(h(x,z),0); const shell=K.add(new T.SphereGeometry(9,20,12,0,6.283,0,1.57),K.mat('#6a5b3e'),x,y+2,z); shell.scale.set(1,.65,1.25);
    const neck=K.add(new T.CylinderGeometry(1.1,2,11,10),K.mat('#a89a62'),x+9,y+7,z+6); neck.rotation.z=-.75; const head=K.add(new T.SphereGeometry(2.3,14,10),K.mat('#a89a62'),x+13.5,y+11,z+6); head.scale.set(1.35,.8,1);
    const leaf=[], berry=[]; for(let i=0;i<60;i++){ const a=ctx.rnd()*6.28, r=ctx.rnd()*7.5, bx=x+Math.cos(a)*r, bz=z+Math.sin(a)*r*1.25, by=y+2+5.85*Math.sqrt(Math.max(0,1-(r/9)*(r/9))); leaf.push([bx,by,bz,.7]); if(i%2) berry.push([bx+.3,by+.9,bz,.45]); }
    K.many(K.blob(1,0,0,0,4),K.mat('#4d6b35'),leaf); K.many(new T.ConeGeometry(1,1.7,8).rotateX(Math.PI),K.mat('#c63a4a'),berry); }
  const run=[]; for(let i=0;i<(ctx.low?200:380);i++){ const z=-ctx.rnd()*200+30, x=30*Math.sin(z/70)+(ctx.rnd()-.5)*12; run.push([x,Math.max(h(x,z),-.4),z,.95+ctx.rnd()*.1,Math.PI]); } K.people(run);
  return {h, view:{t:[0,2,-60],d:150,yaw:.4,pitch:.17}, walk:[2,48,0], labels:[[0,6,-150,'المتقدمون'],[-46,18,-40,'سلحفاة الفراولة']]};
 }},
{k:'visca',t:'محمية فيسكا',arc:'ف10–12 · ح5–7',size:'ساحة مسوّرة نحو 110 × 130 م، ومبنى من ثلاثة طوابق عرضه 52 م. خنزير «الختم العظيم» من القصة ضِعفا طول الإنسان.',note:'من حلقتي 6 و7: بوابة ببرجين لهما سقف مخروطي أحمر، وخلفها صفوف أحواض الطبخ، ثم مبنى كريمي بسقف أحمر، والغابة تحيط بكل ذلك.',sky:{top:'#7fb4d8',hor:'#e4f1e6',fog:.0011,sun:[-.35,.72,.4]},
 build(K,ctx){
  const stream=x=>-330+90*Math.sin(x/170);
  const yard=(x,z)=>Math.max(Math.abs(x)-58,Math.abs(z+35)-70);
  const h=(x,z)=>{ const clear=smooth(0,90,yard(x,z)); return 2+(fbm(x/260,z/260)-.4)*34*clear-(Math.abs(z-stream(x))<14?(1-Math.abs(z-stream(x))/14)*6:0)+rim(x,z,2400,4600,330); };
  K.terrain(10000,h,(x,y,z,s)=>yard(x,z)<0?(Math.abs(x)<7?'#d8c49a':fbm(x/8,z/8)>.46?'#b9c088':'#cdbd92'):Math.abs(x-6*Math.sin(z/60))<4&&z>30?'#c2a673':s>.3?'#77705f':fbm(x/70,z/70)>.5?'#547a3c':'#6c8c45');
  K.water(.2,9000,'#4a7f76');
  const free=(x,z,y)=>y>1&&yard(x,z)>9&&!(Math.abs(x-6*Math.sin(z/60))<11&&z>30&&z<260)&&Math.abs(z-stream(x))>17;
  K.plant('tall',3800,0,0,520,h,free,18,28); K.plant('broad',4600,0,0,1700,h,(x,z,y)=>free(x,z,y)&&Math.hypot(x,z)>330,12,21); K.plant('bush',2200,0,0,300,h,free,.8,2.4);
  K.grass(6000,0,0,240,h,(x,z,y)=>y>1&&yard(x,z)>4,.45,'#7fa04a');
  const cream=K.mat('#eadfbf'), red=K.mat('#b4574c'), trim=K.mat('#f6f1e2'), wall=K.mat('#d9c9a2'), glass=K.mat('#8fb2c2',{roughness:.25,metalness:.2});
  const box=(m,x,y,z,w,hh,d)=>K.add(new T.BoxGeometry(w,hh,d),m,x,y,z);
  /* السور والبوابة */
  [[-58,-35,1.6,140],[58,-35,1.6,140],[0,-105,116,1.6]].forEach(([x,z,w,d])=>{ box(wall,x,h(x,z)+2.2,z,w,4.4,d); box(red,x,h(x,z)+4.6,z,w+.5,.5,d+.5); });
  [-1,1].forEach(s=>{ box(wall,s*33,4.2,35,50,4.4,1.6); box(red,s*33,6.6,35,50.5,.5,2.1);
    [8,58].forEach(x=>{ K.add(new T.CylinderGeometry(3.1,3.4,9,14),wall,s*x,6.5,35); K.add(new T.CylinderGeometry(3.5,3.5,.6,14),trim,s*x,11.2,35); K.add(new T.ConeGeometry(3.9,6.5,14),red,s*x,14.7,35); }); });
  /* المبنى */
  const roof=(w,d,hh,x,y,z)=>{ const sh=new T.Shape(); sh.moveTo(-w/2,0); sh.lineTo(-w/2+hh*1.3,hh); sh.lineTo(w/2-hh*1.3,hh); sh.lineTo(w/2,0); sh.closePath(); const g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); K.add(g,red,x,y,z); };
  box(cream,0,9.5,-88,52,15,16); roof(55,18.5,6,0,17,-88); box(cream,0,10.5,-78.5,14,17,4); roof(16,6,5,0,19,-78.5); box(trim,0,2.6,-88,53,1.2,17); [7.4,12.4].forEach(y=>box(trim,0,y,-88,52.6,.45,16.6));
  for(let x=-23;x<=23;x+=4.2) [5,9.9,14.6].forEach(y=>{ if(Math.abs(x)<8&&y<10) return; box(trim,x,y,Math.abs(x)<8?-76.4:-79.9,2.4,3.2,.3); box(glass,x,y,Math.abs(x)<8?-76.2:-79.7,1.9,2.7,.2); });
  box(K.mat('#5a4636'),0,4.6,-76.4,5.4,5.2,.4); box(trim,0,8,-74.5,11,.7,4.6); [-4.6,4.6].forEach(x=>box(trim,x,4.6,-72.8,.9,6.6,.9)); box(K.mat('#cfc4a6'),0,2.4,-71,16,.7,8);
  const face=K.add(new T.CylinderGeometry(1.5,1.5,.3,24),K.mat('#fdfbf4'),0,17.6,-76.3); face.rotation.x=Math.PI/2; box(K.mat('#222222'),0,18.1,-76.05,.16,1.1,.1); box(K.mat('#222222'),.35,17.6,-76.05,.75,.16,.1);
  box(K.mat('#a8453f'),0,3.3,-68,6,1.2,2.6); box(K.mat('#a8453f'),0,4.5,-69.1,6,2,.6);
  /* أحواض الطبخ */
  const top=[], cab=[], sink=[], food=[], cols=['#c95a3f','#7ba04a','#d9a441','#e8e2d4'];
  for(let x=13;x<=48;x+=7) for(let z=-55;z<=18;z+=8) [-1,1].forEach(s=>{ const X=s*x, y=h(X,z); cab.push([X,y+.45,z,1,0,'#7b6a5a',3.6,.9,1.7]); top.push([X,y+.95,z,1,0,'#f2f0ea',3.9,.12,1.95]); sink.push([X-.9,y+1.03,z,1,0,'#9fb4bd',1.1,.08,.9]); for(let i=0;i<3;i++) food.push([X+.2+i*.55,y+1.15,z+(i%2?.35:-.35),.22+ctx.rnd()*.14,0,cols[ctx.rnd()*4|0]]); });
  [cab,top,sink].forEach(l=>K.many(new T.BoxGeometry(1,1,1),K.mat('#ffffff'),l)); K.many(new T.SphereGeometry(1,8,6),K.mat('#ffffff'),food,false);
  /* الختم العظيم: وردي بأنف ضخم */
  const part=(g,c,x,y,z,sx=1,sy=1,sz=1)=>{ g.scale(sx,sy,sz); g.translate(x,y,z); return [g,c]; }, ball=r=>new T.SphereGeometry(r,16,12), horn=()=>{ const g=new T.ConeGeometry(.28,1.9,8); g.rotateX(1.15); return g; };
  const pig=K.merge([part(ball(1.75),'#eea0ab',0,2.05,-.2,1,.98,1.35),part(ball(1.3),'#f0a8b2',0,2.35,2.2),part(ball(.8),'#f7bec6',0,2,3.35,1.25,1,.8),part(ball(.13),'#7a3b48',-.34,2.05,4),part(ball(.13),'#7a3b48',.34,2.05,4),part(ball(.14),'#2a1c1c',-.62,2.95,3.05),part(ball(.14),'#2a1c1c',.62,2.95,3.05),
    part(horn(),'#f4ecd8',-1,2.2,3.5),part(horn(),'#f4ecd8',1,2.2,3.5),...[[-.95,-1.3],[.95,-1.3],[-.95,1.1],[.95,1.1]].map(([a,b])=>part(new T.CylinderGeometry(.42,.34,1.1,8),'#d98e9a',a,.55,b)),...[-.8,.8].map(a=>part(new T.ConeGeometry(.38,.8,6),'#e895a2',a,3.6,1.8))]);
  K.many(pig,K.vmat(),[[88,h(88,30),30,1,-1.9],[104,h(104,4),4,.92,-2.3],[-92,h(-92,22),22,1,1.7],[-76,h(-76,72),72,.9,2.4],[22,h(22,96),96,1.05,-.4]]);
  K.crowd(150,0,-34,6,20,h,Math.PI);
  return {h, view:{t:[0,6,-40],d:215,yaw:.14,pitch:.4}, walk:[3,78,.03], labels:[[0,27,-82,'مبنى المرحلة الثانية'],[0,18,35,'البوابة'],[30,4,-20,'أحواض الطبخ'],[88,h(88,30)+6,30,'الختم العظيم']]};
 }},
{k:'split',t:'الجبل المنشق',arc:'ف12–13 · ح7',size:'جبل صخري وردي بارتفاع نحو 420 م وعرض 1.3 كم، وشقّ يقسمه بعرض نحو 40 م.',note:'يقفز الممتحنون في الشق ليأخذوا بيض العقاب العنكبوتي، ويحملهم تيار صاعد (من القصة). من حلقة 7: سطح أجرد وردي، وشقّ طويل مستقيم، وداخله جدران رمادية وخيوط يتدلى منها البيض.',sky:{top:'#4a8fc8',hor:'#cfe6e6',fog:.00011,sun:[.55,.55,.4]},
 build(K,ctx){
  const gap=z=>16*Math.sin(z/130)+9*Math.sin(z/47);
  const river=z=>900+220*Math.sin(z/420)+60*Math.sin(z/130);
  const h=(x,z)=>{ const a=Math.atan2(z,x), r=Math.hypot(x,z*1.18), R=640*(1+.16*(fbm(Math.cos(a)*3+7,Math.sin(a)*3)-.5)+.03*Math.sin(a*26+4*noise(a*5,2)));
    const rd=Math.abs(x-river(z)); let y=rd<26?-3:mix(6+12*fbm(x/300,z/300),6,smooth(160,40,rd))+rim(x,z,3200,6200,700);
    const edge=smooth(R,R-190,r); if(edge>0){ let t=Math.pow(edge,.6)*(190+240*Math.sqrt(Math.max(0,1-(r/R)*(r/R))))+22*fbm(x/60,z/60,4)*edge; t=mix(t,Math.round(t/46)*46,.35);
      const d=Math.abs(x-gap(z)); if(d<36) t*=mix(.05,1,smooth(20,36,d)); y+=t; }
    return y; };
  const band=['#b9705a','#d58d72','#e4a287','#c67f66','#dd9679'];
  K.terrain(15000,h,(x,y,z,s)=>Math.hypot(x,z*1.18)<700&&y>34?(Math.abs(x-gap(z))<37&&s>.35?(fbm(x/9,y/14)>.5?'#837c80':'#6c666b'):s<.14&&y>260?(fbm(x/45,z/45)>.5?'#e9ab90':'#dc9a80'):band[((y+18*fbm(x/90,z/90))/26|0)%5]):fbm(x/240,z/240)>.5?'#3d6236':'#53743f',ctx.low?260:420);
  K.water(2.5,24000,'#3b7b86');
  const wood=(x,z,y)=>Math.hypot(x,z*1.18)>690&&y>6&&Math.abs(x-river(z))>30;
  K.plant('broad',8000,0,0,2200,h,wood,10,19); K.rocks(420,0,0,900,h,(x,z)=>Math.hypot(x,z*1.18)>560,7,'#9a5a3c');
  K.crowd(60,-80,40,26,30,h); K.airship(520,640,-260,130,2.4);
  /* خيوط العقاب العنكبوتي وبيضه داخل الشق */
  const web=[], eggs=[];
  for(let i=0;i<26;i++){ const z=-330+i*26+ctx.rnd()*14, c=gap(z), y=170+ctx.rnd()*150; for(let k=0;k<3;k++) web.push(c-34,y+ctx.rnd()*26,z+(ctx.rnd()-.5)*22, c+34,y+ctx.rnd()*26,z+(ctx.rnd()-.5)*22);
    if(i%2){ const ex=c+(ctx.rnd()-.5)*30; for(let k=0;k<9;k++) eggs.push([ex+(ctx.rnd()-.5)*4,y-3-ctx.rnd()*5,z+(ctx.rnd()-.5)*4,1.3]); web.push(ex,y+14,z, ex,y-4,z); } }
  const wg=ctx.own(new T.BufferGeometry()); wg.setAttribute('position',new T.Float32BufferAttribute(web,3)); ctx.scene.add(new T.LineSegments(wg,ctx.own(new T.LineBasicMaterial({color:'#f2f2f2',transparent:true,opacity:.75}))));
  K.many(new T.SphereGeometry(1,10,8),K.mat('#f6f3ea',{roughness:.4}),eggs);
  return {h, view:{t:[0,170,0],d:1850,yaw:.28,pitch:.34}, walk:[-62,62,-1.9], labels:[[0,470,0,'الشق'],[520,690,-260,'منطاد الرابطة'],[river(500),30,500,'النهر']]};
 }},
{k:'tower',t:'برج الخدع',arc:'ف15–22 · ح8–11',size:'برج أسطواني بارتفاع نحو 320 م وقطر 70 م، فوق هضبة صخرية ارتفاعها 180 م.',note:'سجن. يُترك المتقدمون (40 من القصة) على قمته ولديهم 72 ساعة للنزول أحياء. من اللقطات: عمود أملس وحيد على هضبة جرفية وسط سهل فيه نهر وجبال بعيدة.',sky:{top:'#5a8fc0',hor:'#d5e4e0',fog:.0001,sun:[-.5,.5,.55]},
 build(K,ctx){
  const R=290, MH=180, river=z=>720+190*Math.sin(z/380)+50*Math.sin(z/110);
  const edge=a=>R*(1+.14*(fbm(Math.cos(a)*2.6+3,Math.sin(a)*2.6)-.5));
  const ground=(x,z)=>{ const d=Math.abs(x-river(z)); return d<34?-3:mix(4+26*fbm(x/700,z/700),7,smooth(240,45,d))+rim(x,z,3300,6300,900); };
  const h=(x,z)=>{ const r=Math.hypot(x,z), e=edge(Math.atan2(z,x)); if(r<e-6) return MH+4*fbm(x/60,z/60)*smooth(36,90,r)-1.5*smooth(e-40,e-6,r); return ground(x,z)+smooth(e+120,e,r)*30; };
  K.terrain(15000,(x,z)=>{ const r=Math.hypot(x,z); return r<edge(Math.atan2(z,x))-6?h(x,z)-2:h(x,z); },(x,y,z,s)=>y>MH-14&&Math.hypot(x,z)<R*1.2?(fbm(x/45,z/45)>.5?'#5c7c3b':'#b3a478'):s>.3?'#8a7358':fbm(x/260,z/260)>.52?'#5d7a44':'#849257');
  /* الجرف: أسطوانة مخددة */
  const cg=new T.CylinderGeometry(1,1,1,220,24,true), p=cg.attributes.position, col=[];
  for(let i=0;i<p.count;i++){ const a=Math.atan2(p.getZ(i),p.getX(i)), v=p.getY(i)+.5, e=edge(a)*(1+.1*(1-v))-4+11*Math.abs(Math.sin(a*41+3*noise(a*6,v*2)))*(1-.5*v)+18*(noise(a*17,v*6)-.5)*(1-smooth(.92,1,v)); p.setXYZ(i,Math.cos(a)*e,v*(MH+2),Math.sin(a)*e);
    const c=K.C(v>.93?'#6d7440':['#8f6f50','#a3835f','#7d5f45','#b09270'][(v*11+2*noise(a*8,v*3)|0)%4]), s=.75+.5*noise(a*60,v*9); col.push(c.r*s,c.g*s,c.b*s); }
  cg.setAttribute('color',new T.Float32BufferAttribute(col,3)); cg.computeVertexNormals(); K.add(cg,K.vmat({flatShading:true}));
  const top=K.add(new T.RingGeometry(36,R*.9,120,8),K.mat('#87905a'),0,MH-2.2,0,false); top.rotation.x=-Math.PI/2;
  const stone=K.canvas(512,512,(q)=>{ const r=seeded(7); q.fillStyle='#c7996f'; q.fillRect(0,0,512,512); for(let i=0;i<9000;i++){ q.fillStyle=r()<.5?'rgba(0,0,0,.07)':'rgba(255,240,220,.07)'; q.fillRect(r()*512,r()*512,3+r()*6,2+r()*14); } q.fillStyle='rgba(0,0,0,.16)'; for(let y=0;y<512;y+=32) q.fillRect(0,y,512,1.5); },true); stone.repeat.set(3,6);
  K.add(new T.CylinderGeometry(34,38,320,64,1),ctx.own(new T.MeshStandardMaterial({map:stone,roughness:.85})),0,MH+160,0);
  const pave=K.canvas(512,512,(q)=>{ const r=seeded(12); q.fillStyle='#e2b98a'; q.fillRect(0,0,512,512); for(let i=0;i<2400;i++){ q.fillStyle=r()<.5?'rgba(140,90,50,.12)':'rgba(255,245,225,.14)'; q.beginPath(); q.arc(r()*512,r()*512,1+r()*7,0,6.3); q.fill(); } q.strokeStyle='rgba(120,80,50,.5)'; q.lineWidth=2; for(let i=0;i<=512;i+=64){ q.strokeRect(i,0,0,512); q.strokeRect(0,i,512,0); } },true); pave.repeat.set(2,2);
  K.add(new T.CylinderGeometry(35.5,34,2,64),ctx.own(new T.MeshStandardMaterial({map:pave,roughness:.9})),0,MH+321,0);
  K.crowd(40,0,0,21,21,()=>MH+322); K.crowd(6,30,60,6,5,h);
  K.water(4,24000,'#4d86a0');
  K.plant('bush',2600,0,0,R*.92,h,(x,z)=>Math.hypot(x,z)>65&&fbm(x/70,z/70)>.46,2.5,6); K.plant('broad',380,0,0,R*.9,h,(x,z)=>Math.hypot(x,z)>110&&fbm(x/45,z/45)>.53,6,12);
  K.plant('broad',7000,0,0,2600,ground,(x,z,y)=>Math.hypot(x,z)>R+130&&fbm(x/330,z/330)>.5&&Math.abs(x-river(z))>45,8,15); K.rocks(300,0,0,R+200,h,(x,z)=>Math.hypot(x,z)>R+25,8,'#8a7358');
  return {h, view:{t:[0,300,0],d:1550,yaw:.6,pitch:.13}, walk:[10,165,0], labels:[[0,MH+345,0,'قمة البرج'],[0,MH+14,0,'قاعدة البرج'],[river(0),30,0,'النهر']]};
 }},
{k:'zevil',t:'جزيرة زيفيل',arc:'ف23–33 · ح12–16',size:'جزيرة طولها نحو 2.6 كم من كتلتين يصلهما برزخ، وبجانبها جزيرة صغيرة. من القصة: ساعتان بالقارب من البرج.',note:'24 متقدماً يصطاد بعضهم بعضاً أسبوعاً. الشكل من لقطات 2011 و1999 ورسم المانغا؛ فيها غابة كثيفة وحقول عشب طويل.',sky:{top:'#2d74c0',hor:'#cbe4f2',fog:.00009,sun:[.4,.68,.5]},
 build(K,ctx){
  const lobe=(x,z,cx,cz,rx,rz)=>1-Math.hypot((x-cx)/rx,(z-cz)/rz);
  const neck=(x,z)=>{ const ax=-40, az=250, bx=210, bz=-330, dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); return 1-Math.hypot(x-ax-t*dx,z-az-t*dz)/120; };
  const h=(x,z)=>{ const wx=x+190*(fbm(x/330,z/330)-.5), wz=z+190*(fbm(x/330+5,z/330)-.5);
    const m=Math.max(lobe(wx,wz,-200,640,640,760),lobe(wx,wz,300,-720,520,600),neck(wx,wz)*.55,lobe(wx,wz,-690,-560,150,160));
    if(m<0) return Math.max(-40,m*90)-1.5; return -1.5+smooth(0,.07,m)*5+Math.pow(smooth(.08,.85,m),1.2)*(60+150*ridged(x/420,z/420,5)); };
  K.terrain(9000,h,(x,y,z,s)=>y<.3?'#3f7f76':y<4?'#d9c99c':s>.34?'#7f7262':fbm(x/190+2,z/190)>.57&&y<60?'#9aa552':fbm(x/60,z/60)>.5?'#36582f':'#48683a');
  K.water(0,30000,'#14587f');
  const meadow=(x,z,y)=>fbm(x/190+2,z/190)>.57&&y<60&&y>4;
  K.plant('broad',ctx.low?9000:11000,0,0,1600,h,(x,z,y)=>y>5&&!meadow(x,z,y),8,16); K.plant('tall',900,0,0,1500,h,(x,z,y)=>y>8&&!meadow(x,z,y),16,26);
  K.grass(9000,90,-40,420,h,(x,z,y)=>y>2.5&&y<60,1.5,'#a7ab58'); K.grass(9000,-150,1260,180,h,(x,z,y)=>y>2.2,1.3,'#5f8440'); K.rocks(260,0,0,1500,h,(x,z,y)=>y>-1&&y<5,3.5);
  K.ship(-140,.3,1560,38,Math.PI/2,'#e9e4d8');
  K.add(new T.CylinderGeometry(1.5,1.7,10,12),K.mat('#b0342c'),-140,13,1566); const smoke=[]; for(let i=0;i<9;i++) smoke.push([-140-i*1.5,20+i*3.2,1566+i*4,1.6+i*.55]); K.many(K.blob(1,0,0,0,8),K.mat('#3c3c3e'),smoke,false);
  const wings=[]; for(let i=0;i<90;i++){ const x=-150+(ctx.rnd()-.5)*60, z=1250+(ctx.rnd()-.5)*160; wings.push([x,h(x,z)+1+ctx.rnd()*2.4,z,.16+ctx.rnd()*.1,ctx.rnd()*6.28]); } K.many(new T.TetrahedronGeometry(1),ctx.own(new T.MeshBasicMaterial({color:'#ff9ab8'})),wings,false); K.crowd(24,-150,1372,14,8,h,Math.PI);
  let sz=1500; while(sz>1200&&h(-150,sz)<1.5) sz-=5;
  return {h, view:{t:[0,0,0],d:3100,yaw:.35,pitch:.58}, walk:[-150,sz,0], labels:[[-200,230,640,'الكتلة الجنوبية'],[60,40,-40,'البرزخ'],[300,220,-720,'الكتلة الشمالية'],[-690,90,-560,'الجزيرة الصغيرة'],[-140,30,1560,'القارب']]};
 }}
];
const LEG=['يغادر غون بالسفينة، ويعبر عاصفة في البحر','يأخذه الطريق من الميناء إلى الجبل','من القصة: الدليلان الكيريكو يوصلانهم إلى زابان','من المطعم ينزل المصعد 100 طابق','النفق وحده في المحطة التالية، تتجوّل فيه بحرية','نحو 80 كم تحت الأرض ثم الدرج','الركض نفسه يستمر عبر المستنقع','بعد الطبخ يُنقلون إلى الجبل','ليلة على المنطاد إلى البرج','ساعتان بالقارب'];

/* ════ عالم واحد: كل المحطات على أرض واحدة بإحداثيات واحدة (بالمتر، -z شمالاً) ════
   المواقع النسبية اختيار للرسم يوافق ما تذكره القصة من ترتيب ومسافات (النفق 80 كم، ليلة بالمنطاد، ساعتان بالقارب). */
const SITES={whale:[4000,21000,3300,4300],harbor:[0,0,2400,5000],pine:[800,-9500,2600,4700],zaban:[2500,-26000,2300,4300],swamp:[2500,-106000,2500,5000],
  visca:[9500,-115000,2000,4000],split:[23000,-126000,2500,5000],tower:[95000,-62000,2600,5200],zevil:[140000,-22000,3000,5500]};
const ORDER=['harbor','pine','zaban','tunnel','swamp','visca','split','tower','zevil','whale'];   /* لبذور العشوائية */
/* حدّ زابان: متعرّج لا دائرة */
const townR=(x,z)=>{ const a=Math.atan2(z,x); return 720+420*noise(a*2.3+5,1.7)+140*noise(a*7,3.1); };
const REST=[SITES.zaban[0]+40,SITES.zaban[1]+57.8], DEEP=-300;
const ROADS=[[[0,-320],[-900,-3600],[-2100,-8200],[-1500,-12500],[600,-18500],[2300,-22800],[2500,-24200],[2500,-25140]]];
const seg=(x,z,a,b)=>{ const dx=b[0]-a[0], dz=b[1]-a[1], u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1); return Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u); };
const roadDist=(x,z)=>{ let m=1e9; ROADS.forEach(r=>{ for(let i=1;i<r.length;i++) m=Math.min(m,seg(x,z,r[i-1],r[i])); }); return m; };
/* أرض ما بين المحطات: بحر في الجنوب والشرق، وجبال وسهول، وسهل منخفض حول المستنقع */
function baseH(x,z){
  /* سواحل متعرجة من الجهات الأربع، وتبقى مستقيمة تقريباً عند الميناء */
  const bay=(fbm(x/11000+2,z/11000,4)-.5), far=smooth(3500,15000,Math.abs(x));
  const land=Math.min(1100+900*(noise(x/3100,7)-.5)-z+far*bay*22000, 112000+9000*(fbm(z/13000,3,4)-.5)-x, x+34000+34000*(fbm(z/17000,5,4)-.47)+bay*9000, z+148000+32000*(fbm(x/19000,9,4)-.47)-bay*9000);
  if(land<0) return -4-Math.min(40,-land*.02);
  const dw=Math.hypot(x-SITES.swamp[0],z-SITES.swamp[1]), low=smooth(4500,11000,dw);
  const m=smooth(.34,.66,fbm(x/21000+4,z/21000,3))*smooth(150,2600,roadDist(x,z))*low;
  let near=1e9; for(const k in SITES) near=Math.min(near,Math.hypot(x-SITES[k][0],z-SITES[k][1]));
  const range=smooth(9000,20000,near)*smooth(.5,.72,fbm(x/34000+11,z/34000,3))*2100*ridged(x/9500,z/9500,5);
  return mix(-1,mix(1,8,low)+m*(60+620*ridged(x/5200,z/5200,5))+range+low*22*fbm(x/900,z/900,3),smooth(0,700,land));
}
const baseCol=(x,y,z,s)=>y<0?'#3f5f57':y<3.2?'#b9ad88':y>1300?'#e6e8ea':s>.3?'#7b6e60':y>520?'#8b8272':fbm(x/2300,z/2300,3)>.52?'#43653a':fbm(x/700,z/700,3)>.55?'#8a8f55':'#5b7c43';

let live=null;
function stopWorld(){ if(live){ live.quit(); live=null; } }

function buildWorld(box,layer,onSite){
  let renderer; try{ renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true}); }catch(_){ box.querySelector('.a1-wait').textContent='متصفحك لا يدعم العرض ثلاثي الأبعاد.'; return null; }
  const low=innerWidth<760||(navigator.hardwareConcurrency||8)<4, still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(low?1.5:2,devicePixelRatio||1)); renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(55,1,.3,1500000), bin=[], ticks=[];
  const own=o=>(bin.push(o),o), mkctx=n=>({scene,own,rnd:seeded(1000+n*77),low,ticks});
  const SKY={top:'#5b93cf',hor:'#dde8ee'}, sunDir=new T.Vector3(.35,.7,.45).normalize();
  scene.fog=new T.FogExp2(SKY.hor,.00004);
  const hemi=new T.HemisphereLight(SKY.top,'#8a7a5c',.62); scene.add(hemi);
  const sun=new T.DirectionalLight('#fff0d4',1.75); sun.castShadow=true; sun.shadow.mapSize.set(low?1024:2048,low?1024:2048); sun.shadow.bias=-.0004; sun.shadow.normalBias=.6; scene.add(sun,sun.target);
  const dome=new T.Mesh(own(new T.SphereGeometry(1000,32,20)),own(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{top:{value:new T.Color(SKY.top)},hor:{value:new T.Color(SKY.hor)},s:{value:sunDir},t:{value:0}},
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nuniform vec3 top,hor,s; uniform float t; varying vec3 v;\nfloat h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\nfloat n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }\nvoid main(){\n#include <logdepthbuf_fragment>\n float y=max(v.y,0.); vec3 c=mix(hor,top,pow(y,.55)); vec2 p=v.xz/(y+.12)*1.7+t*.004; float f=0.,a=.5; for(int k=0;k<5;k++){ f+=a*n(p); p*=2.1; a*=.5; } float cl=smoothstep(.5,.78,f)*smoothstep(.01,.16,v.y); c=mix(c,vec3(.97,.97,.98)-.12*smoothstep(.7,.95,f),cl*.9); float d=max(dot(v,s),0.); c+=vec3(1.,.9,.7)*(pow(d,900.)+.18*pow(d,18.)); gl_FragColor=vec4(c,1.); }'})));
  dome.frustumCulled=false; dome.renderOrder=-10; scene.add(dome);
  ticks.push(t=>{ dome.material.uniforms.t.value=t; dome.position.copy(cam.position); });

  /* ── المحطات: كل بناء يسجّل أرضه أولاً، ثم تُدمج الأراضي كلها في دالة واحدة ── */
  const sites={};
  Object.keys(SITES).forEach(k=>{ const [x,z,ri,ro]=SITES[k]; sites[k]={k,x,z,ri,ro,S:STATIONS.find(s=>s.k===k),rec:{},G:null,W3:null}; });
  const buildSite=s=>{ if(s.W3) return; const ctx=mkctx(ORDER.indexOf(s.k)); ctx.rec=s.rec; const g=grouped(scene,s.x,0,s.z,()=>s.S.build(kit(ctx),ctx)); s.G=g.G; s.W3=g.r; s.E=ctx.E; };
  const list=Object.values(sites);
  /* تسجيل دالة الأرض: البناء نفسه يسجّلها، فنبني كل المحطات مرة ثم نخفي البعيد */
  list.forEach(buildSite);
  const H=(x,z)=>{ let y=baseH(x,z); for(const s of list){ const dx=x-s.x, dz=z-s.z; if(Math.abs(dx)<s.ro&&Math.abs(dz)<s.ro){ const w=smooth(s.ro,s.ri,Math.hypot(dx,dz)); if(w) y=mix(y,s.rec.h(dx,dz),w); } } return y; };
  const col=(x,y,z,sl)=>{ for(const s of list){ const dx=x-s.x, dz=z-s.z; if(Math.abs(dx)<s.ro&&Math.abs(dz)<s.ro&&Math.hypot(dx,dz)<(s.ri+s.ro)/2+250*(noise(x/400,z/400)-.5)) return s.rec.color(dx,y,dz,sl); } return baseCol(x,y,z,sl); };
  const land=new T.Group(); scene.add(land);
  const K=kit(mkctx(20));
  const patch=s=>{ const m=K.terrain(s.ro*2,(x,z)=>H(x+s.x,z+s.z),(x,y,z,sl)=>col(x+s.x,y,z+s.z,sl),low?170:260); m.position.set(s.x,0,s.z); land.add(m); };
  list.forEach(patch);
  { /* الأرض البعيدة: شبكة واحدة للعالم كله، منخفضة قليلاً تحت رقع المحطات */
    const X0=-70000,X1=200000,Z0=-175000,Z1=60000, nx=low?360:560, nz=low?320:490;
    const g=new T.PlaneGeometry(X1-X0,Z1-Z0,nx,nz); g.rotateX(-Math.PI/2); g.translate((X0+X1)/2,0,(Z0+Z1)/2); const p=g.attributes.position;
    for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i); let dip=1; for(const s of list) if(Math.max(Math.abs(x-s.x),Math.abs(z-s.z))<s.ro) dip=Math.max(Math.abs(x-s.x),Math.abs(z-s.z))<s.ro-600?90:12; p.setY(i,H(x,z)-dip); }
    g.computeVertexNormals(); const n=g.attributes.normal, C=new Float32Array(p.count*3), c=new T.Color();
    for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i); c.set(col(x,H(x,z),z,1-n.getY(i))).convertSRGBToLinear(); const v=.86+.28*fbm(x/900,z/900,3); C.set([c.r*v,c.g*v,c.b*v],i*3); }
    g.setAttribute('color',new T.BufferAttribute(C,3)); const m=new T.Mesh(own(g),own(new T.MeshStandardMaterial({vertexColors:true,roughness:.97,metalness:0}))); m.frustumCulled=false; land.add(m); }
  const sea=K.water(0,900000,'#17618a'); sea.position.set(60000,-.8,-40000); sea.material.normalMap.repeat.set(9000,9000); land.add(sea);
  list.forEach(s=>{ const w=s.rec.water; if(!w) return; const q=K.water(w.y||.03,s.ri*2,w.color,w.o); q.geometry.dispose(); q.geometry=own(new T.CircleGeometry(s.ri,64)); q.material.normalMap.repeat.set(s.ri/30,s.ri/30); q.position.set(s.x,w.y||.03,s.z); land.add(q); });
  /* الطريق من الميناء إلى زابان */
  ROADS.forEach(r=>{ const pts=new T.CatmullRomCurve3(r.map(([x,z])=>new T.Vector3(x,0,z))).getSpacedPoints(2200), P=[], I=[];
    pts.forEach((p,i)=>{ const q=pts[Math.min(i+1,pts.length-1)], o=pts[Math.max(i-1,0)], dx=q.x-o.x, dz=q.z-o.z, l=Math.hypot(dx,dz)||1, nx=-dz/l*6, nz=dx/l*6; P.push(p.x+nx,H(p.x+nx,p.z+nz)+1.1,p.z+nz,p.x-nx,H(p.x-nx,p.z-nz)+1.1,p.z-nz); if(i) I.push(i*2-2,i*2-1,i*2, i*2,i*2-1,i*2+1); });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); const m=new T.Mesh(own(g),K.mat('#c9ab74',{side:T.DoubleSide})); m.receiveShadow=true; scene.add(m); land.add(m); });

  /* ── مخرج النفق عند المستنقع ── */
  const sw=sites.swamp, portal=grouped(scene,sw.x,0,sw.z+86,()=>{ const stone=K.mat('#7d8272'), dark=K.mat('#14170f'), box_=(m,x,y,z,a,b,c)=>K.add(new T.BoxGeometry(a,b,c),m,x,y,z);
    box_(stone,-4.4,2.6,0,2,5.4,5); box_(stone,4.4,2.6,0,2,5.4,5); box_(stone,0,6,0,10.8,1.6,5); box_(dark,0,2.4,1.9,7,5,.3); for(let i=0;i<5;i++) box_(stone,0,.15+i*.04,-2.4+i*.55,6.6,.3,.55); }).G;

  /* ── تحت زابان: النفق ── */
  const under=grouped(scene,REST[0],DEEP,REST[1]-13,()=>{ const c=mkctx(3), k=kit(c); tunnelSet(k,c,600); k.crowd(340,0,-34,5.8,24,()=>0,Math.PI); k.people([[0,0,-62,1.12,0]]); }).G; under.visible=false;
  const run=grouped(scene,REST[0],DEEP,REST[1]-13,()=>{ const k=kit(mkctx(41)); k.crowd(110,0,-30,5.4,22,()=>0,Math.PI); k.people([[0,0,-56,1.12,Math.PI]]); }).G; run.visible=false;
  const ride=makeRide({E:sites.zaban.E,run,swamp:[sw.x,sw.z]});

  /* ── معالم تُرى من بعيد، وخطوط الرحلة في منظر العالم ── */
  const proxy=(k,build)=>{ const g=grouped(scene,sites[k].x,0,sites[k].z,build).G; sites[k].proxy=g; };
  proxy('pine',()=>{ const y=H(sites.pine.x,sites.pine.z); K.add(new T.ConeGeometry(17,66,9),K.mat('#27503a'),0,y+42,0,false); });
  proxy('tower',()=>{ K.add(new T.CylinderGeometry(34,38,320,20),K.mat('#c7996f'),0,340,0,false); });
  const routes=new T.Group(); scene.add(routes);
  const route=(pts,color,lift,dash,name)=>{ const curve=new T.CatmullRomCurve3(pts.map(([x,z,y])=>new T.Vector3(x,(y!==undefined?y:H(x,z))+lift,z))), m=own(new T.MeshBasicMaterial({color,fog:false,depthTest:false,transparent:true,opacity:.92}));
    const n=dash?22:1; for(let i=0;i<n;i++){ const part=[]; for(let j=0;j<=(dash?3:90);j++) part.push(curve.getPointAt((i+(dash?.62*j/3:j/90))/n)); const q=new T.Mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(part),dash?6:180,340,5,false)),m); q.renderOrder=5; q.frustumCulled=false; routes.add(q); }
    return {name,p:curve.getPointAt(.5)}; };
  const Z=sites.zaban, legs=[
    route(ROADS[0],'#f2d58a',60,false,'الطريق إلى زابان'),
    route([[REST[0],REST[1]],[3600,-55000],[1500,-82000],[sw.x,sw.z]],'#ff5a46',500,true,'النفق: 80 كم تحت الأرض'),
    route([[sw.x,sw.z],[sites.visca.x,sites.visca.z],[sites.split.x,sites.split.z]],'#ffffff',400,false,'سيراً إلى محمية فيسكا'),
    route([[sites.split.x,sites.split.z,600],[60000,-105000,2500],[sites.tower.x,sites.tower.z,700]],'#8fd0ff',0,true,'المنطاد: ليلة كاملة'),
    route([[sites.tower.x,sites.tower.z,300],[112000,-42000,200],[sites.zevil.x,sites.zevil.z,200]],'#9ff0d0',0,true,'قارب: ساعتان'),
    route([[sites.whale.x+875,sites.whale.z+710,40],[6800,11000,40],[-200,1500,40]],'#ffd9a0',0,true,'السفينة: العاصفة في الطريق')];

  /* ── العلامات ── */
  const mk=(t,p,cls)=>{ const el=D.createElement('span'); el.textContent=t; if(cls) el.className=cls; layer.append(el); return {el,p,show:false}; };
  const top={whale:400,harbor:90,pine:1000,zaban:160,swamp:80,visca:90,split:600,tower:620,zevil:250};
  const names=list.map(s=>({...mk(s.S.t,new T.Vector3(s.x,top[s.k],s.z),'a1-site'),s}));
  const local=list.flatMap(s=>s.W3.labels.map(([x,y,z,t])=>({...mk(t,new T.Vector3(s.x+x,y,s.z+z)),s})));
  const tunnelMarks=[mk('الممتحن في المقدمة',new T.Vector3(REST[0],DEEP+3,REST[1]-75)),mk('الدرج إلى السطح',new T.Vector3(REST[0],DEEP+16,REST[1]-633))];
  const legMarks=legs.slice(1).map(l=>mk(l.name,l.p,'a1-leg'));

  /* ── الكاميرا ── */
  const air={t:new T.Vector3(),d:1000,yaw:0,pitch:.4}, foot={x:0,z:0,yaw:0,pitch:.04};
  let shot=null, cutSite=null, cutNow='', mode='air', cur='world', fly=null, rt=0, playing=false, ly=0, lp=0, night=false, W=1, Hh=1, dead=false, onRide=null;
  const OVER={t:[62000,0,-66000],d:250000,yaw:0,pitch:1.15};
  const viewOf=k=>{ if(k==='world') return OVER; const s=sites[k], v=s.W3.view; return {t:[s.x+v.t[0],v.t[1],s.z+v.t[2]],d:v.d*(box.clientWidth<600?1.35:1),yaw:v.yaw,pitch:v.pitch}; };
  const size=()=>{ W=box.clientWidth||800; Hh=box.clientHeight||500; renderer.setSize(W,Hh); cam.aspect=W/Hh; cam.fov=W<Hh?68:55; cam.updateProjectionMatrix(); };
  const setNear=n=>{ if(cam.near!==n){ cam.near=n; cam.updateProjectionMatrix(); } };
  function go(k,jump){
    cur=k; rt=0; ly=lp=0;
    if(k==='ride'){ mode='ride'; playing=!still; fly=null; return; }
    if(k==='tunnel'){ mode='tunnel'; fly=null; Object.assign(foot,{x:REST[0],z:REST[1]-21,yaw:0,pitch:.02}); return; }
    mode='air'; const v=viewOf(k), to=new T.Vector3(...v.t);
    if(jump||still){ air.t.copy(to); air.d=v.d*(k==='world'&&box.clientWidth<600?1.7:1); air.yaw=v.yaw; air.pitch=v.pitch; fly=null; return; }
    const dist=air.t.distanceTo(to); fly={u:0,dur:clamp(1.2+Math.log10(dist+10)*.55,1.5,4.5),t0:air.t.clone(),t1:to,d0:air.d,d1:v.d*(k==='world'&&box.clientWidth<600?1.7:1),y0:air.yaw,y1:v.yaw,p0:air.pitch,p1:v.pitch,hump:k==='world'?0:Math.min(dist*.55,60000)};
  }
  const camLook=new T.Vector3();
  const toShot=i=>{ const s=sites[cur]; if(!s||!s.W3.shots) return; const n=s.W3.shots.length, d=s.W3.shots[(i%n+n)%n], off=v=>new T.Vector3(s.x+v[0],v[1],s.z+v[2]);
    const from=cam.position.clone(), look=mode==='shot'?camLook.clone():air.t.clone(); camLook.copy(look);
    shot={i:(i%n+n)%n,n,d,s,from,look,p:off(d.p),l:off(d.l),u:still?1:0}; mode='shot'; fly=null; ly=lp=0; };
  const ground=(x,z)=>H(x,z);
  const move=(f,s)=>{ const sy=Math.sin(foot.yaw), cy=Math.cos(foot.yaw); foot.x+=-sy*f+cy*s; foot.z+=-cy*f-sy*s; if(mode==='tunnel'){ foot.x=clamp(foot.x,REST[0]-7.6,REST[0]+7.6); foot.z=clamp(foot.z,REST[1]-13-840,REST[1]-14); } };
  const zoom=f=>{ if(mode==='walk'||mode==='tunnel') move(f<1?6:-6,0); else if(mode==='air'){ fly=null; air.d=clamp(air.d*f,12,420000); } };
  const surface=on=>{ land.visible=on; portal.visible=on; };
  const place=()=>{
    let under_=false, dist=air.d, focus=air.t;
    if(mode==='ride'){ const p=ride.at(rt); cam.position.set(...p.pos); cam.lookAt(...p.look); cam.rotateY(ly); cam.rotateX(lp); setNear(.1);
      under_=p.tun; surface(p.surface); under.visible=p.tun||p.shaft; dist=3; focus=cam.position; }
    else if(mode==='tunnel'){ const d=REST[1]-13-foot.z, y=DEEP+Math.max(0,d-600)*.5; cam.position.set(foot.x,y+1.65,foot.z); cam.rotation.set(foot.pitch,foot.yaw,0,'YXZ'); setNear(.15); under_=true; surface(false); under.visible=true; run.visible=false; dist=3; focus=cam.position; }
    else if(mode==='shot'){ const u=smooth(0,1,shot.u); cam.position.lerpVectors(shot.from,shot.p,u); camLook.lerpVectors(shot.look,shot.l,u); cam.lookAt(camLook); cam.rotateY(ly); cam.rotateX(lp); setNear(.15); surface(true); under.visible=run.visible=false; dist=cam.position.distanceTo(camLook); focus=camLook; }
    else if(mode==='walk'){ const y=ground(foot.x,foot.z); cam.position.set(foot.x,Math.max(y,0)+1.62,foot.z); cam.rotation.set(foot.pitch,foot.yaw,0,'YXZ'); setNear(.2); surface(true); under.visible=run.visible=false; dist=30; focus=cam.position; }
    else { const c=Math.cos(air.pitch); cam.position.set(air.t.x+Math.sin(air.yaw)*c*air.d,air.t.y+Math.sin(air.pitch)*air.d,air.t.z+Math.cos(air.yaw)*c*air.d);
      if(air.d<20000) cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+3,3); cam.lookAt(air.t); setNear(clamp(air.d/900,.5,200)); surface(true); under.visible=run.visible=false; }
    const want=mode==='shot'?shot.d.cut||'':''; if(mode==='shot') cutSite=shot.s; if(cutSite&&want!==cutNow){ cutSite.W3.cut(want); cutNow=want; }
    const dk=night||(mode==='shot'&&!!shot.d.dark);
    /* ما يظهر: تفاصيل القريب فقط، ومعالم البعيد */
    const over=mode==='air'&&air.d>30000;
    list.forEach(s=>{ const d=Math.hypot(focus.x-s.x,focus.z-s.z), on=!under_&&!over&&d<(low?14000:24000)&&(mode!=='ride'||s.k==='zaban'||s.k==='swamp'); s.G.visible=on||(mode==='ride'&&s.k==='zaban'); if(s.proxy) s.proxy.visible=!under_&&!on; });
    if(mode==='ride') sites.zaban.G.visible=true;
    routes.visible=over; dome.visible=!under_; dome.scale.setScalar(1);
    /* الضوء والضباب */
    const ds=Math.hypot(focus.x-sw.x,focus.z-sw.z), mist=smooth(6000,2500,ds);
    let fog=over?.0000011:.000045*clamp(2500/dist,.06,1); fog=Math.max(fog,.0036*mist*Math.min(1,150/dist)*(over?0:1));
    const hz=new T.Color(dk?'#1d2a44':SKY.hor).lerp(new T.Color(dk?'#1d2a44':'#c6d5da'),mist*(over?0:1));
    if(under_){ scene.background=new T.Color('#050604'); scene.fog.color.set('#050604'); scene.fog.density=.0085; hemi.color.set('#cfe0a0'); hemi.groundColor.set('#2c3220'); hemi.intensity=.75; sun.intensity=.06; }
    else { scene.background=hz; scene.fog.color.copy(hz); scene.fog.density=fog; dome.material.uniforms.hor.value.copy(hz); dome.material.uniforms.top.value.set(dk?'#070d1f':SKY.top); hemi.color.set(dk?'#5f78b8':SKY.top); hemi.groundColor.set(dk?'#141a28':'#8a7a5c'); hemi.intensity=.62; sun.color.set(dk?'#9fb8ff':'#fff0d4'); sun.intensity=dk?.55:1.75; }
    const r=mode==='air'?clamp(air.d*.75,120,2200):mode==='shot'?clamp(dist*1.2,30,1500):90; sun.position.copy(sunDir).multiplyScalar(r*2.4).add(focus); sun.target.position.copy(focus); const s=sun.shadow.camera; if(s.right!==r){ s.left=s.bottom=-r; s.right=s.top=r; s.near=1; s.far=r*6; s.updateProjectionMatrix(); sun.shadow.normalBias=r/700; }
    return {over,under_};
  };
  const v3=new T.Vector3();
  const paint=(m,on,far)=>{ if(on){ v3.copy(m.p).project(cam); on=v3.z<1&&Math.abs(v3.x)<.95&&Math.abs(v3.y)<.92; } m.el.style.display=on?'':'none'; if(on){ m.el.style.transform=`translate(${(v3.x+1)/2*W}px,${(1-v3.y)/2*Hh}px) translate(-50%,-100%)`; if(far!==undefined) m.el.textContent=far; } };
  const held=new Set();
  let last=performance.now(); const t0=last;
  const frame=now=>{ if(dead) return; if(!box.isConnected){ stopWorld(); return; } requestAnimationFrame(frame); const dt=Math.min(.05,(now-last)/1000); last=now;
    const f=(held.has('ArrowUp')||held.has('w')?1:0)-(held.has('ArrowDown')||held.has('s')?1:0), s=(held.has('ArrowRight')||held.has('d')?1:0)-(held.has('ArrowLeft')||held.has('a')?1:0);
    if(f||s){ if(mode==='walk'||mode==='tunnel'){ const v=(held.has('Shift')?30:6)*dt; move(f*v,s*v); } else if(mode==='air'){ fly=null; const v=air.d*.6*dt, sy=Math.sin(air.yaw), cy=Math.cos(air.yaw); air.t.x+=(-sy*f+cy*s)*v; air.t.z+=(-cy*f-sy*s)*v; } }
    if(fly){ fly.u=Math.min(1,fly.u+dt/fly.dur); const u=smooth(0,1,fly.u); air.t.lerpVectors(fly.t0,fly.t1,u); air.d=Math.exp(mix(Math.log(fly.d0),Math.log(fly.d1),u))+Math.sin(Math.PI*u)*fly.hump; air.yaw=mix(fly.y0,fly.y1,u); air.pitch=mix(fly.p0,fly.p1,u)+Math.sin(Math.PI*u)*(fly.hump?.25:0); if(fly.u>=1) fly=null; }
    if(mode==='shot') shot.u=Math.min(1,shot.u+dt/1.4);
    if(mode==='ride'&&playing){ rt+=dt; if(rt>=ride.dur){ rt=ride.dur; playing=false; } }
    const tm=(now-t0)/1000; ticks.forEach(k=>k(tm)); const st=place(); renderer.render(scene,cam);
    names.forEach(m=>{ if(st.over){ paint(m,true,m.s.S.t); if(m.s.k==='visca') m.el.style.transform+=' translateY(130%)'; } else { const d=cam.position.distanceTo(m.p); const here=Math.hypot(air.t.x-m.s.x,air.t.z-m.s.z)<m.s.ri; paint(m,mode==='air'&&!here&&d<45000,`${m.s.S.t} · ${Math.round(d/1000)} كم`); } });
    local.forEach(m=>paint(m,!st.over&&!st.under_&&mode!=='ride'&&mode!=='shot'&&m.s.G.visible&&cam.position.distanceTo(m.p)<(mode==='walk'?700:6000)));
    tunnelMarks.forEach(m=>paint(m,mode==='tunnel'));
    legMarks.forEach(m=>paint(m,st.over));
    if(onRide) onRide(mode,rt,playing,ride);
  };
  const ptr=new Map(); let pinch=0;
  box.addEventListener('pointerdown',e=>{ if(e.target.closest('button,input')) return; box.setPointerCapture(e.pointerId); ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey}); box.focus({preventScroll:true}); });
  box.addEventListener('pointermove',e=>{ const p=ptr.get(e.pointerId); if(!p) return; const dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY;
    if(ptr.size===2&&mode!=='shot'){ const [a,b]=[...ptr.values()], d=Math.hypot(a.x-b.x,a.y-b.y); if(pinch){ if(mode==='walk'||mode==='tunnel') move((d-pinch)*.08,0); else zoom(pinch/d); } pinch=d; return; }
    if(mode==='ride'||mode==='shot'){ ly+=dx*.005; lp=clamp(lp+dy*.004,-1,1); }
    else if(mode!=='air'){ foot.yaw+=dx*.005; foot.pitch=clamp(foot.pitch+dy*.004,-1.3,1.3); }
    else if(p.pan){ fly=null; const u=air.d/Hh, sy=Math.sin(air.yaw), cy=Math.cos(air.yaw); air.t.x+=(-cy*dx-sy*dy)*u; air.t.z+=(sy*dx-cy*dy)*u; }
    else { fly=null; air.yaw-=dx*.006; air.pitch=clamp(air.pitch+dy*.004,.02,1.5); } });
  ['pointerup','pointercancel'].forEach(n=>box.addEventListener(n,e=>{ ptr.delete(e.pointerId); pinch=0; }));
  box.addEventListener('contextmenu',e=>e.preventDefault());
  box.addEventListener('wheel',e=>{ e.preventDefault(); zoom(Math.exp(e.deltaY*.0012)); },{passive:false});
  box.addEventListener('keydown',e=>{ if(e.target.closest('button,input')) return; const k=e.key.length===1?e.key.toLowerCase():e.key; if(mode==='shot'&&/^(ArrowLeft|ArrowRight|Escape)$/.test(k)){ toShot_(k); e.preventDefault(); return; } if(k==='+'||k==='=') zoom(.8); else if(k==='-') zoom(1.25); else if(/^(Arrow|Shift)|^[wasd]$/.test(k)) held.add(k); else return; e.preventDefault(); });
  const toShot_=k=>{ if(k==='Escape') api.leave(); else toShot(shot.i+(k==='ArrowLeft'?1:-1)); };
  box.addEventListener('keyup',e=>{ held.delete(e.key.length===1?e.key.toLowerCase():e.key); });
  box.addEventListener('blur',()=>held.clear());
  const api={
    go, get mode(){ return mode; }, get cur(){ return cur; },
    walk(){ if(mode==='walk'){ mode='air'; } else if(mode==='air'){ fly=null; const s=sites[cur]||sites.zaban, w=s.W3.walk; Object.assign(foot,{x:s.x+w[0],z:s.z+w[1],yaw:w[2],pitch:w[3]||.04}); mode='walk'; } },
    zoom, shot:toShot, get shotState(){ return mode==='shot'?shot:null; }, get hasShots(){ return !!(sites[cur]&&sites[cur].W3.shots); }, leave(){ if(mode==='shot') go(cur); },
    night(){ night=!night; return night; },
    play(){ if(!playing&&rt>=ride.dur) rt=0; playing=!playing; if(playing) ly=lp=0; }, seek(x){ rt=x; playing=false; },
    set onRide(f){ onRide=f; },
    quit(){ if(dead) return; dead=true; ro.disconnect(); scene.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); }); bin.forEach(o=>o.dispose&&o.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
    air, foot, info:()=>renderer.info.render, H
  };
  box.querySelector('.a1-wait').remove(); box.prepend(renderer.domElement);
  const ro=new ResizeObserver(size); ro.observe(box); size(); requestAnimationFrame(frame);
  return api;
}

const NAV=[{k:'world',t:'العالم كله',arc:'خريطة الرحلة',size:'نحو 210 × 170 كم على أرض واحدة متصلة.',note:'كل المحطات في عالم واحد: جزيرة الحوت في البحر جنوباً، ثم بالسفينة إلى الميناء على الساحل الجنوبي، وشماله جبل الصنوبرة ثم زابان يصلها طريق، ومن تحت مطعمها نفق إلى المستنقع، ثم محمية فيسكا والجبل المنشق، فالمنطاد إلى البرج، فالقارب إلى زيفيل. ترتيب المواقع ومسافة النفق ومدد السفر من القصة، أما الاتجاهات الدقيقة فاختيار للرسم.'},...STATIONS];
/* التنقّل بين المحطات دون إعادة رسم الصفحة، كي يبقى العالم نفسه وتطير الكاميرا فيه */
const goTo=k=>{ history.pushState(history.state,'','#/places/arc1-'+k); view(k); };
function view(key){
  const X=window.HXH_CTX, i=Math.max(0,NAV.findIndex(s=>s.k===key)), S=NAV[i];
  X.setTitle(S.t+' · رحلة الامتحان');
  const info=`<p><b>المقاس:</b> ${S.size}</p><p>${S.note}</p>${i&&LEG[i-1]?`<p class="muted">إلى المحطة التالية: ${LEG[i-1]}.</p>`:''}
      <p class="a1-nav">${i?`<a class="btn" href="#/places/arc1-${NAV[i-1].k}">→ ${NAV[i-1].t}</a>`:''}${NAV[i+1]?`<a class="btn primary" href="#/places/arc1-${NAV[i+1].k}">${NAV[i+1].t} ←</a>`:''}</p>`;
  const mark=root=>{ root.querySelectorAll('.a1-route button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===S.k)); const sel=root.querySelector('.a1-route [aria-pressed="true"]'), r=sel.parentNode; r.scrollLeft+=sel.getBoundingClientRect().left-r.getBoundingClientRect().left-r.clientWidth/3;
    const ride=S.k==='ride'; root.querySelector('.a1-walkctl').hidden=ride; root.querySelector('.a1-ride').hidden=!ride; root.querySelector('.a1-hud').hidden=!ride;
    const mb=root.querySelector('[data-a="mode"]'); mb.hidden=S.k==='tunnel'||S.k==='world'; mb.textContent='امشِ'; mb.setAttribute('aria-pressed',false); };
  if(live&&live.box.isConnected){ const root=D.querySelector('main');
    /* الموجّه يجهّز هيكل التحميل عند تغيّر العنوان (زر الرجوع)؛ page() يلغيه، ونعيد العناصر نفسها كي لا يُبنى العالم من جديد */
    const keep=[...root.childNodes], y=scrollY; X.page(''); root.replaceChildren(...keep); scrollTo({top:y,behavior:'instant'});
    root.querySelector('h1').textContent=S.t; root.querySelector('.a1-info').innerHTML=info; live.box.setAttribute('aria-label',`مجسّم ${S.t}`); mark(root); live.w.go(S.k); return; }
  stopWorld();
  X.page(`<div class="crumbs"><a href="#/">الرئيسية</a> › <a href="#/places">الأماكن</a> › <a href="#/places/3d">العالم ثلاثي الأبعاد</a> › أرك امتحان الصيادين</div>
    <h1>${S.t}</h1><p class="muted">رحلة الامتحان الـ287 في عالم واحد متصل بمقياس حقيقي. اختر محطة فتطير الكاميرا إليها، واسحب للتدوير، وقرّب بالعجلة أو بإصبعين، أو اختر «امشِ» لترى المكان بعين إنسان طوله 1.7 م. المقاسات تقديرية إلا ما ذُكر أنه من القصة.</p>
    <div class="k3-stages a1-route" role="group" aria-label="محطات الرحلة">${NAV.map((s,j)=>`<button type="button" data-k="${s.k}" aria-pressed="false"><b>${j?j+'. ':''}${s.t}</b><small>${s.arc}</small></button>`).join('')}</div>
    <div class="a1-view" tabindex="0" role="application" aria-label="مجسّم ${S.t}. الأسهم أو WASD للحركة، و + و - للتقريب"><p class="a1-wait">يُبنى العالم…</p><div class="a1-l" aria-hidden="true"></div>
      <div class="a1-hud" aria-live="polite" hidden><b></b><span></span></div><div class="a1-flash" aria-hidden="true"></div>
      <div class="a1-ctl a1-walkctl"><button type="button" data-a="mode">امشِ</button><button type="button" data-a="in" aria-label="تقريب أو تقدّم">+</button><button type="button" data-a="out" aria-label="إبعاد أو رجوع">−</button><button type="button" data-a="night">ليل</button><button type="button" data-a="shots" hidden>لقطات الحلقة 1</button><button type="button" data-a="full" aria-label="ملء الشاشة">⛶</button></div>
      <div class="a1-ctl a1-shots" hidden><button type="button" data-a="prev" aria-label="اللقطة السابقة">→</button><button type="button" data-a="next" aria-label="اللقطة التالية">←</button><button type="button" data-a="exit">خروج</button><button type="button" data-a="full" aria-label="ملء الشاشة">⛶</button></div>
      <div class="a1-ctl a1-ride" hidden><button type="button" data-a="play">⏸</button><input type="range" min="0" max="1000" value="0" aria-label="موضع الجولة"><button type="button" data-a="full" aria-label="ملء الشاشة">⛶</button></div></div>
    <div class="a1-info">${info}</div>`);
  const root=D.querySelector('main'), box=root.querySelector('.a1-view');
  root.querySelector('.a1-route').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) goTo(b.dataset.k); });
  root.querySelector('.a1-info').addEventListener('click',e=>{ const a=e.target.closest('a[href^="#/places/arc1-"]'); if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){ e.preventDefault(); goTo(a.getAttribute('href').split('arc1-')[1]); } });
  mark(root);
  /* إطار واحد كي تظهر رسالة البناء قبل العمل الثقيل */
  setTimeout(()=>{ if(!box.isConnected||(live&&live.box===box)) return; const want=(location.hash.split('arc1-')[1])||'world';
    let w; try{ w=buildWorld(box,box.querySelector('.a1-l')); }catch(err){ console.error(err); box.querySelector('.a1-wait').textContent='تعذر بناء المشهد.'; return; }
    if(!w) return; live={w,box,quit:w.quit}; w.go(NAV.some(s=>s.k===want)?want:'world',true);
    const q=s=>box.querySelector(s), shotsB=q('[data-a="shots"]'), shotsBar=q('.a1-shots'), walkBar=q('.a1-walkctl'), bar=q('input[type=range]'), hud=q('.a1-hud'), playB=q('[data-a="play"]'), flash=q('.a1-flash'); let shown='';
    w.onRide=(mode,rt,playing,ride)=>{ const st=w.shotState; shotsB.hidden=!w.hasShots; shotsBar.hidden=!st; walkBar.hidden=!!st||mode==='ride'; hud.hidden=!st&&mode!=='ride';
      if(st){ const t=st.d.t+st.i; if(t!==shown){ shown=t; hud.firstChild.textContent=`ح1 · ${st.d.t} — ${st.d.c}`; hud.lastChild.textContent=`${st.i+1}/${st.n} · ${st.d.a}`; } }
      if(mode!=='ride'){ flash.style.opacity=0; return; } bar.value=rt/ride.dur*1000; const k=(playing?'⏸':'▶'); if(playB.textContent!==k){ playB.textContent=k; playB.setAttribute('aria-label',playing?'إيقاف':'تشغيل'); }
      flash.style.opacity=clamp(1-Math.abs(rt-82)/1.2,0,1); const t=ride.cap+ride.num; if(t!==shown){ shown=t; hud.firstChild.textContent=ride.cap; hud.lastChild.textContent=ride.num; } };
    bar.addEventListener('input',()=>w.seek(bar.value/1000*94));
    box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.a;
      if(a==='shots'){ w.shot(0); box.focus({preventScroll:true}); } else if(a==='next'||a==='prev') w.shot(w.shotState.i+(a==='next'?1:-1)); else if(a==='exit') w.leave(); else if(a==='play') w.play(); else if(a==='mode'){ w.walk(); const on=w.mode==='walk'; b.textContent=on?'من الجو':'امشِ'; b.setAttribute('aria-pressed',on); box.focus({preventScroll:true}); }
      else if(a==='night'){ const n=w.night(); b.textContent=n?'نهار':'ليل'; b.setAttribute('aria-pressed',n); }
      else if(a==='full'){ if(D.fullscreenElement) D.exitFullscreen(); else box.requestFullscreen&&box.requestFullscreen(); } else if(a==='in'||a==='out') w.zoom(a==='in'?.75:1.33); });
    window.HXH_ARC1._=w;
  },30);
}
window.HXH_ARC1={view,keys:NAV.map(s=>s.k)};
})();
