(function(){
'use strict';
const S = window.HXH_SCENES = window.HXH_SCENES || {};

/* ---------- جبل كوكورو ---------- */
const spots = {
  all:['المكان كله',0,-18,170,0],
  out:['ساحة الزوار',0,52,42,0],
  gate:['بوابة الاختبار',0,34,60,6,null,null,4],
  cabin:['مسكن حارس البوابة',-22,18,34,0],
  woods:['غابة الحراسة',24,14,40,0],
  line:['حد كاناري',0,2,30,0],
  butlers:['مسكن الخدم',-16,-18,34,0],
  summit:['قصر القمة',0,-66,52,6,40.6,null,7],
  cell:['غرفة العقاب (تحت الجبل)',22,-34,34,0],
  vault:['غرفة ألوكا المعزولة (تحت الأرض)',-34,-40,34,0]
};
const stages = [
 ['الوصول إلى البوابة',39,40,'يصل غون وكورابيكا وليوريو إلى جبل كوكورو بحثاً عن كيلوا، فيقفون أمام بوابة الاختبار.',[
   ['Gon Freecss','out','جاء ليرى صديقه كيلوا'],['Kurapika','out','يرافق غون'],['Leorio Paradinight','out','يرافق غون'],
   ['Zebro','gate','حارس البوابة'],['Seaquant','cabin','يعمل مع زيبرو'],['Mike','woods','يفترس من يدخل بغير البوابة']]],
 ['التدريب عند الحارس',40,41,'يقيم الثلاثة في مسكن الحارس ويتدرّبون نحو 20 يوماً حتى يفتحوا البوابة بأنفسهم.',[
   ['Gon Freecss','cabin','يتدرّب على فتح البوابة'],['Kurapika','cabin','يتدرّب'],['Leorio Paradinight','cabin','يتدرّب'],
   ['Zebro','cabin','يعينهم على التدريب'],['Seaquant','cabin','في المسكن'],['Mike','woods','يجوب أرض العائلة']]],
 ['حد كاناري',40,42,'في الطريق إلى القصر تمنعهم كاناري من عبور الحد، وكيلوا محتجز تحت الجبل.',[
   ['Gon Freecss','line','يصرّ على العبور'],['Kurapika','line','ينتظر غون'],['Leorio Paradinight','line','ينتظر غون'],['Canary','line','تمنعهم من دخول أرض العائلة'],
   ['Kikyo Zoldyck','line','تأتي إلى الحد'],['Kalluto Zoldyck','line','يرافق أمه'],['Killua Zoldyck','cell','مقيّد بالسلاسل'],['Milluki Zoldyck','cell','يجلده عقاباً']]],
 ['مسكن الخدم وخروج كيلوا',43,43,'يستضيف الخدم الثلاثة، بينما يسمح سيلفا لكيلوا بالرحيل.',[
   ['Gon Freecss','butlers','ينتظر كيلوا'],['Kurapika','butlers','ينتظر'],['Leorio Paradinight','butlers','ينتظر'],['Canary','butlers','تقودهم إلى المسكن'],['Gotoh','butlers','رئيس الخدم المستقبِل'],
   ['Silva Zoldyck','summit','يأخذ على كيلوا عهداً ويأذن له'],['Killua Zoldyck','summit','يودّع أباه'],['Zeno Zoldyck','summit','في القصر'],['Kikyo Zoldyck','summit','تعارض رحيله'],['Milluki Zoldyck','cell','في غرفته تحت الجبل']]],
 ['غرفة ألوكا',322,323,'يعود كيلوا ليخرج أخته ألوكا من عزلتها لإنقاذ غون.',[
   ['Killua Zoldyck','vault','جاء ليخرج ألوكا'],['Silva Zoldyck','vault','يفتح له أبواب العزل'],['Alluka Zoldyck','vault','محتجزة في غرفة معزولة'],
   ['Kikyo Zoldyck','summit','في القصر'],['Zeno Zoldyck','summit','في القصر'],['Milluki Zoldyck','summit','صاحب الأمنية الأخيرة'],['Gotoh','butlers','في خدمة العائلة'],['Canary','butlers','في خدمة العائلة']]],
 ['الخروج بألوكا',324,327,'تراقب العائلة كيلوا وألوكا وهما يغادران برفقة الخدم.',[
   ['Killua Zoldyck','gate','يغادر بأخته'],['Alluka Zoldyck','gate','مع أخيها'],['Tsubone','gate','أمرها سيلفا بمرافقتهما'],['Amane','gate','مكلَّفة بمرافقة ألوكا'],['Gotoh','gate','يرافق الموكب'],['Canary','gate','ترافق الموكب'],
   ['Silva Zoldyck','summit','يراقب من القصر'],['Kikyo Zoldyck','summit','تراقب عبر الكاميرا'],['Milluki Zoldyck','summit','يندم على أمنيته'],['Zeno Zoldyck','summit','في القصر']]]
];

const about = {
  out:['ساحة أمام السور ينزل فيها زوار الحافلة السياحية.'],
  gate:['سبعة أبواب يتضاعف وزنها بابٌ بعد باب، وأخفها 4 أطنان. هي الطريق الآمن إلى أرض العائلة.','Testing Gate'],
  cabin:['مسكن زيبرو وسيكوانت قرب البوابة، وفيه تدرّب غون ورفيقاه.','Zebro'],
  woods:['أرض يحرسها الكلب مايك، ويفترس من يدخل بغير البوابة.','Mike'],
  line:['الحد الذي تحرسه كاناري ولا تسمح لأحد بعبوره.','Canary'],
  butlers:['مقر خدم العائلة، وفيه استُقبل غون ورفيقاه.'],
  summit:['قصر آل زولديك في أعلى الجبل.','Zoldyck Family'],
  cell:['غرفة مليئة بأدوات التعذيب تحت الجبل.','Kukuroo Mountain'],
  vault:['غرفة معزولة خلف أبواب كثيرة، احتُجزت فيها ألوكا.','Alluka Zoldyck']
};

function kukuroo({T, scene, mat, add, rnd}){
  /* الأرض والجبل دالة ارتفاع واحدة، فيجلس كل شيء عليها */
  const MX=0, MZ=-66, R=50, TOP=9, H=40;
  const height = (x,z) => {
    const dx=x-MX, dz=z-MZ, d=Math.hypot(dx,dz), a=Math.atan2(dz,dx);
    if(d>=R) return 0;
    const t = Math.min(1,(R-d)/(R-TOP)), ridge = (Math.sin(a*9)+Math.sin(a*17+2))*1.1*t*(1-t)*2.4;
    return Math.pow(t,1.5)*H + ridge;
  };
  const ground = new T.PlaneGeometry(520,520,260,260); ground.rotateX(-Math.PI/2);
  const p = ground.attributes.position, col = [];
  const green = new T.Color(0x4f7a3e), rock = new T.Color(0x8d7b6c), dark = new T.Color(0x5f5049);
  for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), h=height(x,z); p.setY(i,h);
    const c = green.clone().lerp(rock, Math.min(1,h/12)).lerp(dark, Math.max(0,(h-26)/14)); c.offsetHSL(0,0,(rnd()-.5)*.04); col.push(c.r,c.g,c.b); }
  ground.setAttribute('color', new T.Float32BufferAttribute(col,3)); ground.computeVertexNormals();
  scene.add(new T.Mesh(ground, mat(0xffffff,{vertexColors:true})));
  // حافة الفوهة المسنّنة خلف القصر
  for(let i=0;i<11;i++){ const a=Math.PI*(1+i/10), r=TOP-.5; add(new T.ConeGeometry(1.3, 3+rnd()*5, 5), mat(0x54463f), MX+Math.cos(a)*r, height(MX+Math.cos(a)*r, MZ+Math.sin(a)*r)+1.5, MZ+Math.sin(a)*r); }

  /* الطريق من البوابة إلى القمة */
  const way = [[0,36],[0,18],[0,2],[-9,-8],[-16,-18],[-4,-24],[8,-32],[-7,-42],[6,-50],[0,-58]];
  const curve = new T.CatmullRomCurve3(way.map(w=>new T.Vector3(w[0],0,w[1])));
  const road = curve.getPoints(260).map(v=>new T.Vector3(v.x, height(v.x,v.z)+.45, v.z));
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(road), 300, .9, 5, false), mat(0xcdb48a)));
  add(new T.CircleGeometry(15,32).rotateX(-Math.PI/2), mat(0xcdb48a), 0, .15, 52);

  /* الغابة */
  const keep = Object.values({a:[0,52,19],g:[0,32,12],c:[-22,18,11],l:[0,2,9],b:[-16,-18,11],e:[22,-34,7],v:[-34,-40,7],m:[24,14,7]});
  const trees = [];
  for(let n=0; trees.length<1500 && n<9000; n++){ const x=(rnd()-.5)*270, z=(rnd()-.5)*230-15, h=height(x,z);
    if(h>11 || (z>26 && z<37 && Math.abs(x)<68)) continue;
    if(keep.some(k=>Math.hypot(x-k[0],z-k[1])<k[2]) || road.some((r,i)=>i%4===0 && Math.hypot(x-r.x,z-r.z)<3.4)) continue;
    trees.push([x,h,z,.7+rnd()*.9]); }
  const trunk = new T.InstancedMesh(new T.CylinderGeometry(.22,.3,1.6,5), mat(0x5b432f), trees.length);
  const leaf = new T.InstancedMesh(new T.IcosahedronGeometry(1.7,0), mat(0xffffff), trees.length);
  const d = new T.Object3D(), tint = new T.Color();
  trees.forEach(([x,h,z,s],i)=>{ d.position.set(x,h+.8*s,z); d.scale.setScalar(s); d.updateMatrix(); trunk.setMatrixAt(i,d.matrix);
    d.position.y=h+2.6*s; d.scale.set(s,s*(i%3?1:1.7),s); d.updateMatrix(); leaf.setMatrixAt(i,d.matrix); leaf.setColorAt(i, tint.setHSL(.29+rnd()*.05,.36,.24+rnd()*.12)); });
  scene.add(trunk, leaf);

  /* السور وبوابة الاختبار */
  const WZ = 31, stone = mat(0xa8998a);
  for(let i=-6;i<=6;i++){ if(!i) continue; const x=i*10 + (i<0?2:-2), hh=17+((i+6)%3)*.8; add(new T.BoxGeometry(10.1,hh,3), stone, x, hh/2, WZ-Math.pow(Math.abs(i),2)*.35); add(new T.BoxGeometry(.6,hh+.4,3.4), mat(0x8c7f72), x+5, hh/2, WZ-Math.pow(Math.abs(i),2)*.35); }
  const door = document.createElement('canvas'); door.width=512; door.height=768;
  const g = door.getContext('2d'); g.fillStyle='#343a3d'; g.fillRect(0,0,512,768);
  const marks = ['ⅠΛⅠ','ΛⅠ','Λ','Ⅸ','三','二','一'];
  marks.forEach((m,i)=>{ const w=440-i*56, h=720-i*96, x=256-w/2, y=768-h; g.fillStyle=`hsl(205,7%,${42+i*3}%)`; g.fillRect(x,y,w,h); g.strokeStyle='#22272a'; g.lineWidth=6; g.strokeRect(x,y,w,h);
    g.beginPath(); g.moveTo(256,y); g.lineTo(256,768); g.lineWidth=2; g.stroke(); g.fillStyle='#23282b'; g.font=`bold ${44-i*3}px sans-serif`; g.textAlign='center'; g.fillText(m,256,y+58-i*3); });
  const dt = new T.CanvasTexture(door); dt.encoding = T.LinearEncoding;
  add(new T.BoxGeometry(18,20,3.4), mat(0x2f3335), 0, 10, WZ);
  add(new T.PlaneGeometry(14,18.6), new T.MeshLambertMaterial({map:dt}), 0, 9.3, WZ+1.76);
  add(new T.BoxGeometry(19.4,1.4,4.2), mat(0x24282a), 0, 20.4, WZ);
  [-9.4,9.4].forEach(x=>add(new T.BoxGeometry(1.4,20.6,4.2), mat(0x24282a), x, 10.3, WZ));
  const scale = mat(0x3f5a4f);
  [-1,1].forEach(s=>{ const pts=[]; for(let i=0;i<=14;i++){ const x=s*(9+i*3.4), q=Math.abs(x)/10; pts.push(new T.Vector3(x, 19+Math.sin(i*1.25)*1.5+(i?0:2), WZ+1.2-q*q*.35)); }
    const c=new T.CatmullRomCurve3(pts); scene.add(new T.Mesh(new T.TubeGeometry(c,90,1.05,7,false), scale));
    c.getPoints(34).forEach((v,i)=>{ if(i%2) add(new T.ConeGeometry(.45,1.5,4), scale, v.x, v.y+1.4, v.z); });
    const head=new T.Group(); head.position.set(s*7.6,22.4,WZ+2); scene.add(head);
    add(new T.BoxGeometry(3.4,2.4,2.6), scale, 0,0,0, head); add(new T.BoxGeometry(2.8,.8,2), scale, -s*2.7,.5,0, head); add(new T.BoxGeometry(2.4,.6,1.8), scale, -s*2.4,-1.1,0, head);
    [-.8,.8].forEach(z=>{ add(new T.ConeGeometry(.35,2.2,5), mat(0xd8cfbd), s*1,2,z, head).rotation.z=-s*.5; add(new T.SphereGeometry(.28,6,6), new T.MeshBasicMaterial({color:0xffd36a}), -s*1.2,.6,z*1.7, head); }); });

  /* المباني */
  const house = (x,z,w,h,depth,wall,roof) => { const y=height(x,z), G=new T.Group(); G.position.set(x,y,z); scene.add(G);
    add(new T.BoxGeometry(w,h,depth), mat(wall), 0,h/2,0, G); const r=add(new T.ConeGeometry(Math.max(w,depth)*.76,h*.75,4), mat(roof), 0,h+h*.37,0, G); r.rotation.y=Math.PI/4;
    add(new T.BoxGeometry(w*.18,h*.55,.3), mat(0x3a2a20), 0,h*.28,depth/2, G);
    [-.3,.3].forEach(k=>add(new T.PlaneGeometry(w*.16,h*.22), new T.MeshBasicMaterial({color:0xffd98a}), w*k,h*.6,depth/2+.06, G)); return G; };
  house(-28,15,8,4.4,6,0xcabfa6,0x7c4b36);
  house(-23,-23,12,5.6,8,0xd8cdb8,0x52404a);
  // قصر القمة
  const py = height(0,MZ);
  add(new T.CylinderGeometry(TOP+.6,TOP+2,1.6,20), mat(0x6b5c53), 0, py-.4, MZ);
  house(0,MZ-3,7,5,5,0x5d5662,0x2c2833).position.y = py;
  [[-6,-2,9],[6,-2,9],[-3.5,-6,12],[3.5,-6,11]].forEach(([x,z,h])=>{ add(new T.CylinderGeometry(1.3,1.6,h,8), mat(0x544d59), x, py+h/2, MZ+z); add(new T.ConeGeometry(1.8,3.4,8), mat(0x25212c), x, py+h+1.7, MZ+z); });
  // مداخل ما تحت الأرض
  [[22,-34],[-34,-40]].forEach(([x,z])=>{ const y=height(x,z); add(new T.TorusGeometry(2.8,.8,6,14,Math.PI), mat(0x6f655c), x, y+.2, z); add(new T.CircleGeometry(2.6,16,0,Math.PI), new T.MeshBasicMaterial({color:0x111014}), x, y+.2, z-.1); });
  // حد كاناري وحافلة الزوار
  for(let x=-7;x<=7;x+=2) if(Math.abs(x)>1) add(new T.DodecahedronGeometry(.6,0), mat(0x8f8a82), x, .5, 2);
  [-7.6,7.6].forEach(x=>{ add(new T.BoxGeometry(1,5,1), mat(0x6f655c), x, 2.5, 2); add(new T.SphereGeometry(.7,8,8), mat(0x3f5a4f), x, 5.4, 2); });
  const bus = new T.Group(); bus.position.set(11,0,55); bus.rotation.y=-.5; scene.add(bus);
  add(new T.BoxGeometry(3.6,3,8), mat(0xb8403a), 0,2.2,0, bus); add(new T.BoxGeometry(3.7,1.1,6.6), mat(0xf1e8d6), 0,2.8,0, bus);
  [[-1.6,2.6],[1.6,2.6],[-1.6,-2.6],[1.6,-2.6]].forEach(([x,z])=>add(new T.CylinderGeometry(.8,.8,.5,10).rotateZ(Math.PI/2), mat(0x1d1d20), x,.8,z, bus));

  /* الغيوم حول سفح الجبل */
  const puff = document.createElement('canvas'); puff.width=puff.height=128;
  const q = puff.getContext('2d'), rg = q.createRadialGradient(64,64,4,64,64,64); rg.addColorStop(0,'rgba(255,255,255,.9)'); rg.addColorStop(1,'rgba(255,255,255,0)'); q.fillStyle=rg; q.fillRect(0,0,128,128);
  const puffT = new T.CanvasTexture(puff), clouds = new T.Group(); clouds.position.set(MX,0,MZ); scene.add(clouds);
  const cm = new T.SpriteMaterial({map:puffT, transparent:true, opacity:.5, depthWrite:false});
  for(let i=0;i<46;i++){ const a=rnd()*Math.PI*2, r=24+rnd()*20, s=new T.Sprite(cm); s.position.set(Math.cos(a)*r, 15+rnd()*7, Math.sin(a)*r); s.scale.set(16+rnd()*14, 6+rnd()*4, 1); clouds.add(s); }

  return { height, animate:()=>{ clouds.rotation.y+=.0016; }, time:n=>cm.color.set(n?0xe8b4a0:0xffffff) };
}
S.kukuroo = {title:'جبل كوكورو', entity:'Kukuroo Mountain', pages:['Kukuroo Mountain','Testing Gate','Zoldyck Family'],
  intro:'أرض آل زولديك من بوابة الاختبار إلى قصر القمة.', teaser:'تجوّل من بوابة الاختبار إلى قصر القمة، وشاهد من كان هناك في كل مرحلة',
  spots, stages, about, build:kukuroo, sky:[0xbfd8e8,0xc9806a], cam:{th:.18,ph:1.18,r:170,t:[0,24,-18]},
  up:{gate:24,summit:20,line:10,out:12,woods:9,cabin:9,butlers:10,cell:9,vault:9}};

/* ---------- أدوات مشتركة ---------- */
function windows(T, base, lit, share, rnd){
  const c=document.createElement('canvas'); c.width=64; c.height=128; const k=c.getContext('2d');
  k.fillStyle=base; k.fillRect(0,0,64,128);
  for(let y=4;y<124;y+=9) for(let x=4;x<60;x+=9){ k.fillStyle=rnd()<share?lit:'rgba(10,14,30,.55)'; k.fillRect(x,y,5,5); }
  return new T.CanvasTexture(c);
}
/* مدينة من أبراج متفرقة، مع ترك مساحات فارغة [x,z,نصف القطر] */
function city({T,add,mat,rnd}, mats, span, clear, maxH){
  for(let x=-span;x<=span;x+=13) for(let z=-span;z<=span;z+=13){
    const px=x+(rnd()-.5)*5, pz=z+(rnd()-.5)*5, h=4+rnd()*rnd()*maxH;
    if(clear.some(c=>Math.hypot(px-c[0],pz-c[1])<c[2])) continue;
    add(new T.BoxGeometry(5+rnd()*3,h,5+rnd()*3), mats[Math.floor(rnd()*mats.length)], px,h/2,pz);
  }
}
function airship({T,mat,add,scene}, x,y,z, color, s){
  const g=new T.Group(); g.position.set(x,y,z); g.scale.setScalar(s||1); scene.add(g);
  add(new T.SphereGeometry(5,14,10), mat(color), 0,0,0,g).scale.set(2,.85,.85);
  add(new T.BoxGeometry(6,1.6,2.4), mat(0x2a2a33), 0,-4.6,0,g);
  add(new T.BoxGeometry(2,4,.4), mat(color), -9.6,1.5,0,g);
  return g;
}
const tree=(W,x,y,z,s)=>{ const {T,add,mat}=W; add(new T.ConeGeometry(1.4*s,4*s,6), mat(0x2f6b39), x,y+2*s,z); };

/* ---------- حلبة السماء ---------- */
function heavens(W){
  const {T,scene,mat,add,rnd}=W;
  add(new T.PlaneGeometry(600,600), mat(0x8d949c), 0,0,0).rotation.x=-Math.PI/2;
  add(new T.CylinderGeometry(27,27,.4,40), mat(0xb9bdc2), 0,.2,6);
  city(W, [0x9aa4b0,0x747d8a,0xc2c6cc,0x5f6877].map(c=>new T.MeshLambertMaterial({map:windows(T,'#'+c.toString(16),'#dfe9f5',.35,rnd)})), 130, [[0,8,36],[-46,32,17]], 26);
  const white=mat(0xeef2f6), shade=mat(0xcdd5de);
  [[15,16],[12.5,14],[10.5,14],[8.5,14],[7,14],[5.5,12],[4,12],[2.6,10]].reduce((y,[r,h],i)=>{
    add(new T.CylinderGeometry(r*.92,r,h,10), white, 0,y+h/2,0);
    for(let a=0;a<3;a++){ const t=a*Math.PI*2/3+i*.5; add(new T.BoxGeometry(r*.55,h*.8,r*.55), shade, Math.sin(t)*r*.86, y+h*.4, Math.cos(t)*r*.86).rotation.y=t; }
    add(new T.CylinderGeometry(r*1.08,r*1.08,.7,10), shade, 0,y+h,0);
    return y+h; }, 0);
  add(new T.CylinderGeometry(.35,1.4,20,8), white, 0,116,0);
  /* شرفات يقف عليها الأشخاص */
  [[30,26,30,'#6d4a8f'],[62,22,24,'#8f3a46'],[92,15,18,'#c9a13a']].forEach(([y,depth,w,c])=>{
    add(new T.BoxGeometry(w,1,depth), mat(0xdfe4ea), 0,y-.1,depth/2);
    add(new T.BoxGeometry(w-4,.2,depth-6), mat(new T.Color(c)), 0,y+.45,depth/2+2);
    for(let x=-w/2;x<=w/2;x+=w/6) add(new T.BoxGeometry(.3,1.4,.3), shade, x,y+1,depth-.3);
    add(new T.BoxGeometry(w,.25,.3), shade, 0,y+1.7,depth-.3);
  });
  /* المدخل وبيت وينغ */
  add(new T.BoxGeometry(16,6,4), mat(0x3b4f6b), 0,3,15); add(new T.BoxGeometry(20,1,7), white, 0,6.5,16);
  add(new T.BoxGeometry(14,8,9), mat(0xc9a47a), -46,4,28); add(new T.ConeGeometry(11,5,4), mat(0x8a4535), -46,10.5,28).rotation.y=Math.PI/4;
  for(const x of [-50,-46,-42]) add(new T.BoxGeometry(2,2.4,.3), mat(0x2c3c55), x,4.5,32.6);
  const ship=airship(W, 34,70,6, 0x2f8f5b, .8);
  let a=0; return { animate:()=>{ a+=.004; ship.position.set(34*Math.cos(a),70,30*Math.sin(a)+4); ship.rotation.y=-a-Math.PI/2; } };
}
S.arena = {title:'حلبة السماء', entity:'Heavens Arena', pages:['Heavens Arena'],
  intro:'برج القتال حيث تعلّم غون وكيلوا النن، من صالة الدخول إلى الطابق 200.', teaser:'اصعد البرج من صالة الدخول إلى الطابق 200، حيث تعلّم غون وكيلوا النن',
  build:heavens, sky:[0x9fd3ee,0xd98f6a], fog:[260,760], ph:1.3, cam:{th:.12,ph:1.4,r:225,t:[0,50,0]}, up:{lobby:12,ring:11,f200:11,top:11,wing:16},
  spots:{ all:['البرج كله',0,0,225,0], lobby:['المدخل وصالة التسجيل',0,22,55,2,.5,5,3], ring:['حلبات الطوابق',0,17,60,1,30.5,4,3], f200:['الطابق 200',0,12,55,1,62.5,4,3], top:['طوابق أسياد البرج',0,7,55,1,92.5,4,3], wing:['غرفة وينغ (في المدينة)',-46,30,48,3,.5,4,9] },
  about:{ lobby:['مدخل البرج وصالة التسجيل التي يبدأ منها كل مقاتل.','Heavens Arena'], ring:['حلبات النزال: الفائز يصعد طوابق أعلى ويزيد ماله.','Heavens Arena'], f200:['من هنا فصاعداً يقاتل مستخدمو النن، ولا يُنصح بدخوله من دونه.','Heavens Arena'], top:['الطوابق العليا المخصصة لأسياد الطوابق.','Heavens Arena'], wing:['مكان إقامة وينغ حيث يدرّب تلاميذه على أساسيات النن.','Wing'] },
  stages:[
    ['الوصول',45,47,'يصل غون وكيلوا لكسب المال والتدرّب، ويصعدان بسرعة ويتعرّفان على زوشي ووينغ.',[['Gon Freecss','lobby','يبدأ من الطوابق الدنيا.'],['Killua Zoldyck','lobby','سبق أن قاتل هنا وهو طفل.'],['Zushi','ring','تلميذ وينغ يصعد الطوابق معهما.'],['Wing','ring','يلاحظ سرعة تقدّم الصبيين.']]],
    ['عتبة الطابق 200',47,50,'عند الطابق 200 يواجهان ما لا يعرفانه: النن، فيتولى وينغ إيقاظه لديهما.',[['Hisoka Morow','f200','يسدّ الممر بهالته.'],['Gon Freecss','wing','يتعلم النن ليدخل الطابق 200.'],['Killua Zoldyck','wing','يتعلم النن مع غون.'],['Wing','wing','يشرح لهما أساسيات النن.'],['Zushi','wing','يتدرب معهما.']]],
    ['خصوم الطابق 200',50,58,'يخسر غون أمام غيدو، ثم يأتي دور نزال هيسوكا وكاستر.',[['Gon Freecss','f200','يقاتل غيدو ويصاب.'],['Gido','f200','خصم غون الأول هنا.'],['Riehlvelt','f200','من مقاتلي الطابق الذين يتصيدون الجدد.'],['Sadaso','f200','يضغط على كيلوا ثم يتراجع.'],['Killua Zoldyck','f200','يردع ساداسو.'],['Kastro','ring','يواجه هيسوكا.'],['Hisoka Morow','ring','يقاتل كاستر.'],['Machi Komacine','lobby','تعيد وصل ذراع هيسوكا.']]],
    ['غون ضد هيسوكا',60,63,'بعد أن يبني كلٌّ منهما قدرته (هاتسو) يقاتل غون هيسوكا ليعيد إليه بطاقته.',[['Gon Freecss','ring','يقاتل هيسوكا.'],['Hisoka Morow','ring','خصم غون.'],['Killua Zoldyck','lobby','يتابع النزال.'],['Wing','wing','مدرّبهما على الهاتسو.'],['Zushi','wing','يتدرب على النن.']]]
  ]};

/* ---------- يورك نيو ---------- */
function yorknew(W){
  const {T,scene,mat,add,rnd}=W;
  add(new T.PlaneGeometry(600,600), mat(0x1b2033), 0,0,0).rotation.x=-Math.PI/2;
  const road=mat(0x3a3f55); add(new T.BoxGeometry(190,.2,7), road, 0,.1,46); add(new T.BoxGeometry(7,.2,150), road, 22,.1,0);
  const night=[['#232a45','#ffd98a'],['#1c2238','#cfe0ff'],['#2b2440','#ffc46b']].map(([b,l])=>new T.MeshBasicMaterial({map:windows(T,b,l,.28,rnd),color:0xb8b8c8}));
  city(W, night, 130, [[0,-20,32],[-40,34,18],[44,18,20],[42,-42,18],[-62,-30,30],[80,-64,40],[0,40,26]], 30);
  /* مبنى المقبرة: برجان مضيئان كما في الأنمي */
  const gold=new T.MeshBasicMaterial({map:windows(T,'#4a4326','#fff0a8',.7,rnd)});
  for(const x of [-9,9]){ add(new T.BoxGeometry(11,52,11), gold, x,26,-30); add(new T.BoxGeometry(.8,.8,.8), new T.MeshBasicMaterial({color:0xff4040}), x,53,-30); }
  add(new T.BoxGeometry(8,34,8), gold, 0,17,-29); add(new T.BoxGeometry(34,9,14), gold, 0,4.5,-29);
  /* فندق بيتاكل ومقر نوستراد */
  add(new T.BoxGeometry(18,22,12), new T.MeshBasicMaterial({map:windows(T,'#5a2f3a','#ffe2a0',.55,rnd)}), 44,11,10);
  add(new T.BoxGeometry(10,2,5), mat(0xb03a46), 44,4,18);
  add(new T.BoxGeometry(15,14,11), new T.MeshBasicMaterial({map:windows(T,'#3d4a5c','#ffeec0',.4,rnd)}), 42,7,-48);
  /* السوق */
  [0xd9534f,0xf0ad4e,0x5bc0de,0x7bc67b,0xb086d6].forEach((c,i)=>{ const x=-52+i*6, z=28+(i%2)*3; add(new T.BoxGeometry(4,2,3), mat(0x6b5138), x,1,z); add(new T.ConeGeometry(3.6,2,4), mat(c), x,4,z).rotation.y=Math.PI/4; });
  /* مخبأ العناكب: أنقاض */
  for(let i=0;i<16;i++){ const h=3+rnd()*13, b=add(new T.BoxGeometry(4+rnd()*5,h,4+rnd()*4), mat(0x55505c), -62+(rnd()-.5)*36, h/2, -42+(rnd()-.5)*14); b.rotation.y=rnd(); b.rotation.z=(rnd()-.5)*.18; }
  /* صحراء غوردو */
  add(new T.CylinderGeometry(34,34,.3,30), mat(0x8a6f45), 80,.2,-64);
  for(let i=0;i<18;i++){ const a=rnd()*6.28, r=14+rnd()*18, h=2+rnd()*9; add(new T.ConeGeometry(1.5+rnd()*3,h,5), mat(0x6e5536), 80+Math.cos(a)*r, h/2, -64+Math.sin(a)*r); }
  /* المنطاد وسطحه */
  airship(W, -8,61,28, 0xc8cbd6, 1.3);
  add(new T.BoxGeometry(22,.8,11), mat(0x3a3f55), -8,47.9,33);
  add(new T.SphereGeometry(4,14,10), new T.MeshBasicMaterial({color:0xf3f0d8, fog:false}), -110,90,-160);
  const p=[]; for(let i=0;i<300;i++) p.push((rnd()-.5)*600, 90+rnd()*120, -120-rnd()*220);
  const sg=new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(p,3));
  scene.add(new T.Points(sg, new T.PointsMaterial({color:0xffffff,size:1.4,sizeAttenuation:false,fog:false})));
  return {};
}
S.yorknew = {title:'يورك نيو', entity:'Yorknew City', pages:['Yorknew City','Cemetery Building'],
  intro:'مدينة المزادات: مبنى المقبرة، وفندق بيتاكل، ومخبأ العناكب، وصحراء غوردو.', teaser:'تتبّع ليلة المزاد ومطاردة العناكب بين مبنى المقبرة والصحراء',
  build:yorknew, night:true, moon:0xa8c0ff, sky:[0x8fb4d8,0x0d1233], fog:[220,600], cam:{th:.05,ph:1.08,r:190,t:[0,10,-6]}, up:{market:11,cemetery:24,hotel:27,nostrade:20,hideout:18,desert:15,air:11},
  spots:{ all:['المدينة كلها',0,-6,190,0], market:['السوق الشعبي',-40,34,48,2,.4,4,7], cemetery:['مبنى المقبرة',0,-18,90,10,.4,5,3], hotel:['فندق بيتاكل',44,22,52,4,.4,4,4], nostrade:['مقر عائلة نوستراد',42,-36,55,4,.4,4,3], hideout:['مخبأ العناكب',-62,-30,60,3,.4,5,4], desert:['صحراء غوردو',80,-62,60,2,.5,4,3], air:['المنطاد',-8,30,55,1,48.5,4,3] },
  about:{ market:['أسواق المدينة حيث يحاول غون وأصحابه جمع المال.','Yorknew City'], cemetery:['يقام فيه المزاد السري للمافيا كل سبتمبر.','Cemetery Building'], hotel:['فندق في قلب المدينة.','Yorknew City'], nostrade:['مقر إقامة عائلة نوستراد وحرسها خلال المزاد.','Neon Nostrade'], hideout:['مبانٍ مهجورة تتخذها فرقة العناكب مقراً.','Phantom Troupe'], desert:['أرض قاحلة خارج المدينة.','Yorknew City'], air:['منطاد فوق المدينة.','Yorknew City'] },
  stages:[
    ['الوصول وجمع المال',71,80,'يصل غون وكيلوا وليوريو لجمع ما يكفي لشراء لعبة جزيرة الطمع، وكورابيكا يحرس عائلة نوستراد.',[['Gon Freecss','market','يبحث عن المال.'],['Killua Zoldyck','market','يساعد غون.'],['Leorio Paradinight','market','يدير الميزانية.'],['Kurapika','nostrade','حارس جديد لدى العائلة.'],['Neon Nostrade','nostrade','صاحبة النبوءات.'],['Light Nostrade','nostrade','رب العائلة.'],['Melody','nostrade','زميلة كورابيكا.'],['Basho','nostrade','من الحرس.'],['Dalzollene','nostrade','قائد الحرس.'],['Squala','nostrade','من الحرس.']]],
    ['ليلة المزاد السري',73,80,'تقتحم فرقة العناكب المزاد، ثم تلاحقها المافيا إلى الصحراء.',[['Franklin Bordeau','cemetery','في الهجوم على المزاد.'],['Shizuku Murasaki','cemetery','في الهجوم على المزاد.'],['Feitan Portor','cemetery','في الهجوم على المزاد.'],['Uvogin','desert','يواجه وحوش الظل.'],['Kurapika','desert','يترصّد أوفوغين.']]],
    ['كورابيكا ضد أوفوغين',81,83,'يلتقي كورابيكا وأوفوغين وحدهما، فيما يراقب الآخرون شوارع المدينة.',[['Kurapika','desert','يقاتل بسلاسله.'],['Uvogin','desert','خصم كورابيكا.'],['Gon Freecss','market','يراقب بحثاً عن العناكب.'],['Killua Zoldyck','market','في نقطة مراقبة.'],['Leorio Paradinight','market','في نقطة مراقبة.']]],
    ['في مخبأ العناكب',91,94,'يقع غون وكيلوا في يد الفرقة، ويصارع غون نوبوناغا بالأذرع.',[['Gon Freecss','hideout','أسير الفرقة.'],['Killua Zoldyck','hideout','أسير الفرقة.'],['Nobunaga Hazama','hideout','يريد ضم غون.'],['Feitan Portor','hideout','يقيّد غون.'],['Hisoka Morow','hideout','يهدد كيلوا.'],['Kurapika','nostrade','في مقر نوستراد.']]],
    ['ليلة الاغتيال',95,101,'تستأجر المافيا القتلة، ويواجه زينو وسيلفا كروللو داخل المبنى.',[['Chrollo Lucilfer','cemetery','هدف القتلة.'],['Zeno Zoldyck','cemetery','يقاتل كروللو.'],['Silva Zoldyck','cemetery','يقاتل كروللو.'],['Kurapika','cemetery','يرى ما يظنه جثة كروللو.']]],
    ['أسر كروللو',113,115,'ينصب كورابيكا وأصحابه كميناً في الفندق ويختطفون زعيم الفرقة.',[['Gon Freecss','hotel','ينفذ الخطة.'],['Killua Zoldyck','hotel','ينفذ الخطة.'],['Kurapika','hotel','يأسر كروللو.'],['Chrollo Lucilfer','hotel','يقع في السلاسل.'],['Pakunoda','hotel','مع المجموعة التي تواجه الصبيين.'],['Nobunaga Hazama','hotel','يرحّب بالصبيين.']]],
    ['تبادل الرهائن',116,119,'يُتبادل الأسرى بين المنطاد والأرض.',[['Kurapika','air','يحتفظ بكروللو رهينة.'],['Chrollo Lucilfer','air','الرهينة.'],['Hisoka Morow','air','يريد قتال كروللو.'],['Pakunoda','desert','تسلّم الصبيين.'],['Gon Freecss','desert','في التبادل.'],['Killua Zoldyck','desert','في التبادل.'],['Nobunaga Hazama','hideout','ينتظر في المخبأ.'],['Feitan Portor','hideout','ينتظر في المخبأ.'],['Phinks Magcub','hideout','ينتظر في المخبأ.']]]
  ]};

/* ---------- جزيرة الطمع ---------- */
const xz = p => p.map(([x,y])=>[(x-528)*.2,(y-400)*.2]);
const COAST = xz([[80,400],[110,370],[180,340],[230,290],[250,210],[235,100],[290,65],[370,15],[450,40],[540,70],[590,90],[620,140],[700,140],[740,190],[800,240],[795,300],[775,350],[870,350],[940,300],[1010,330],[990,420],[940,450],[960,500],[900,540],[850,530],[880,600],[920,650],[870,690],[800,700],[790,770],[770,735],[740,660],[690,620],[620,640],[610,710],[560,730],[540,680],[470,660],[480,700],[450,650],[400,600],[390,565],[300,525],[220,580],[210,540],[250,475],[180,500],[160,470],[80,450]]);
const LAKES = [[[485,505],[525,485],[600,560],[700,580],[640,600],[600,645],[525,640],[495,600]],[[680,370],[720,365],[762,430],[840,440],[870,500],[800,500],[740,500],[720,430]],[[318,130],[362,115],[352,200],[362,320],[330,330],[308,200]]].map(xz);
const inPoly = (x,z,P) => P.reduce((r,[ax,az],i)=>{ const [bx,bz]=P[(i+P.length-1)%P.length]; return (az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax ? !r : r; }, false);
const isLand = (x,z) => inPoly(x,z,COAST) && !LAKES.some(L=>inPoly(x,z,L));
function greed(W){
  const {T,scene,mat,add,rnd}=W;
  const height = (x,z) => isLand(x,z) ? 2.6 + Math.sin(x*.21)*Math.cos(z*.17)*.7 : -2.5;
  add(new T.PlaneGeometry(800,800), mat(0x1f78c1), 0,0,0).rotation.x=-Math.PI/2;
  const g=new T.PlaneGeometry(220,180,220,180); g.rotateX(-Math.PI/2);
  const pos=g.attributes.position, col=[], c=new T.Color();
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i), land=isLand(x,z); pos.setY(i,height(x,z));
    const coast = land && ![[2.4,0],[-2.4,0],[0,2.4],[0,-2.4]].every(([a,b])=>isLand(x+a,z+b));
    c.set(!land?0x4fd4d8: coast?0xd9c48a: x<-30?0x8aa56a: (x>18&&z<-18)?0x9a7f4e: x>40?0x8d8448:0x4f9a45); c.offsetHSL(0,0,(rnd()-.5)*.05); col.push(c.r,c.g,c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  scene.add(new T.Mesh(g, new T.MeshLambertMaterial({vertexColors:true})));
  const SPOT=S.greed.spots, near=(x,z,d)=>Object.values(SPOT).some(s=>Math.hypot(x-s[1],z-s[2]-3)<d);
  for(let i=0;i<2600;i++){ const x=(rnd()-.5)*200, z=(rnd()-.5)*150; if(!isLand(x,z)||near(x,z,11)) continue;
    if(x>15 && z<-6 && rnd()<.18){ const h=4+rnd()*9; add(new T.ConeGeometry(2+rnd()*3,h,5), mat(0x7a6446), x,2.6+h/2,z); } else if(rnd()<.55) tree(W,x,height(x,z),z,.6+rnd()*.5); }
  const house=(x,z,wall,roof,s)=>{ const y=height(x,z); add(new T.BoxGeometry(3*s,2.4*s,3*s), mat(wall), x,y+1.2*s,z); add(new T.ConeGeometry(2.6*s,2*s,4), mat(roof), x,y+3.4*s,z).rotation.y=Math.PI/4; };
  const town=(k,wall,roof)=>{ const s=SPOT[k]; [[-7,-5],[-2,-8],[4,-7],[8,-3],[-9,1],[1,-4]].forEach(([dx,dz])=>{ if(isLand(s[1]+dx,s[2]+dz)) house(s[1]+dx,s[2]+dz,wall,roof,1); }); };
  town('antokiba',0xe8d9b5,0xb24a3a); town('masadora',0xd8d2ea,0x6a4fb0); town('aiai',0xffd9e4,0xe0678f); town('soufrabi',0xe6e2d5,0x3a6f8f);
  const at=(k,dx,dz)=>{ const s=SPOT[k]; return [s[1]+dx, height(s[1]+dx,s[2]+dz), s[2]+dz]; };
  { const [x,y,z]=at('start',0,-5); add(new T.CylinderGeometry(2,2.6,13,10), mat(0xcfc8bb), x,y+6.5,z); add(new T.ConeGeometry(3,3,10), mat(0x7b5aa6), x,y+14.5,z); }
  { const [x,y,z]=at('masadora',0,-9); add(new T.CylinderGeometry(1.4,1.4,10,8), mat(0xbfb4e0), x,y+5,z); add(new T.SphereGeometry(2.2,10,8), mat(0xffd35a), x,y+12,z); }
  { const [x,y,z]=at('aiai',3,-6); const h=mat(0xff6f9f); add(new T.SphereGeometry(1.7,12,10), h, x-1.3,y+12,z); add(new T.SphereGeometry(1.7,12,10), h, x+1.3,y+12,z); add(new T.ConeGeometry(2.8,3.4,12), h, x,y+9.6,z).rotation.x=Math.PI; }
  { const [x,y,z]=at('soufrabi',-6,8); add(new T.CylinderGeometry(1,1.6,11,8), mat(0xf4f1e8), x,Math.max(y,1)+5.5,z); add(new T.SphereGeometry(1.4,8,6), new T.MeshBasicMaterial({color:0xffe27a}), x,Math.max(y,1)+12,z); }
  { const [x,y,z]=at('castle',0,-7); add(new T.BoxGeometry(11,6,6), mat(0xeee6d4), x,y+3,z); for(const dx of [-6,0,6]){ add(new T.CylinderGeometry(1.5,1.7,10,8), mat(0xeee6d4), x+dx,y+5,z); add(new T.ConeGeometry(2.1,3.6,8), mat(0x3f62a8), x+dx,y+11.8,z); } }
  for(let i=0;i<10;i++){ const [x,y,z]=at('rocks',(rnd()-.5)*22,-5-rnd()*6); add(new T.DodecahedronGeometry(1.4+rnd()*2), mat(0x8c7a62), x,y+1,z); }
  return { height };
}
S.greed = {title:'جزيرة الطمع', entity:'Greed Island', pages:['Greed Island','Masadora','Antokiba','Aiai','Soufrabi','Greed Island Starting Point'],
  intro:'عالم اللعبة: من نقطة البداية إلى مدنها وميادين قتالها. شكل الجزيرة من خريطة الأنمي، ومواضع المدن تقريبية.', teaser:'حلّق فوق الجزيرة: التدريب في الصخور، ومباراة ريزر، والمعركة مع المفجّرين',
  build:greed, sky:[0x8fd0f0,0xe09a70], fog:[280,700], ph:.95, cam:{th:0,ph:.8,r:215,t:[2,0,4]}, up:{start:19,antokiba:11,rocks:12,masadora:18,soufrabi:12,aiai:17,castle:18,final:11},
  spots:{ all:['الجزيرة كلها',2,4,215,0], start:['نقطة البداية',-25.6,-14,52,2], antokiba:['أنتوكيبا',-1,-10,52,2,null,5,4], rocks:['صخور التدريب',27,-29,52,2,null,4,3], masadora:['ماسادورا',20,-47,52,2], soufrabi:['سوفرابي',-23,27,55,2,null,4,1], aiai:['آي آي',-52,4,52,2], castle:['قلعة الختام',45,-22,52,2,null,3,2], final:['ميدان المفجّرين',58,42,52,2,null,3,2] },
  about:{ start:['البرج الذي يدخل منه اللاعبون إلى اللعبة ويخرجون.','Greed Island Starting Point'], antokiba:['مدينة الجوائز، أول مدينة يجدها اللاعبون الجدد.','Antokiba'], rocks:['منطقة صخرية وعرة.','Greed Island'], masadora:['المدينة السحرية، وفيها وحدها تُباع بطاقات التعويذات.','Masadora'], soufrabi:['مدينة الميناء ذات الجروف والفنار.','Soufrabi'], aiai:['مدينة الحب ورمزها القلب الوردي الطافي.','Aiai'], castle:['حيث ينتهي طريق من يكمل اللعبة.','Greed Island'], final:['أرض مفتوحة بعيدة عن المدن.','Greed Island'] },
  stages:[
    ['دخول اللعبة',126,134,'يدخل غون وكيلوا اللعبة ويتعلمان نظام البطاقات في أنتوكيبا.',[['Gon Freecss','antokiba','يبحث عن أثر والده.'],['Killua Zoldyck','antokiba','رفيق غون.']]],
    ['تدريب بيسكيت',135,142,'تلحق بهما بيسكيت وتدرّبهما تدريباً قاسياً في الصخور.',[['Gon Freecss','rocks','يتدرب.'],['Killua Zoldyck','rocks','يتدرب.'],['Biscuit Krueger','rocks','المدرّبة.'],['Binolt','rocks','يتصيد الثلاثة.']]],
    ['تهديد المفجّرين',143,146,'يكشف غينثرو وشريكاه عن أنفسهم ويطالبون بالبطاقات.',[['Genthru','start','زعيم المفجّرين.'],['Sub','start','شريك غينثرو.'],['Bara','start','شريك غينثرو.'],['Gon Freecss','rocks','يواصل التدريب.'],['Killua Zoldyck','rocks','يواصل التدريب.'],['Biscuit Krueger','rocks','المدرّبة.']]],
    ['مباراة ريزر',160,170,'فريق من خمسة عشر لاعباً يتحدى ريزر في لعبة تفادي الكرة.',[['Razor','soufrabi','قائد القراصنة وأحد صانعي اللعبة.'],['Gon Freecss','soufrabi','في الفريق.'],['Killua Zoldyck','soufrabi','في الفريق.'],['Biscuit Krueger','soufrabi','في الفريق.'],['Hisoka Morow','soufrabi','ينضم إلى الفريق.'],['Goreinu','soufrabi','في الفريق.'],['Tsezguerra','soufrabi','قائد فريق منافس.']]],
    ['المعركة مع المفجّرين',175,178,'ينفّذ الثلاثة خطتهم ويقاتل كلٌّ خصمه.',[['Gon Freecss','final','خصمه غينثرو.'],['Genthru','final','يواجه غون.'],['Killua Zoldyck','final','خصمه سوب.'],['Sub','final','يواجه كيلوا.'],['Biscuit Krueger','final','خصمها بارا.'],['Bara','final','يواجه بيسكيت.']]],
    ['إكمال اللعبة',183,185,'يكمل غون مجموعة البطاقات ويختار ثلاثاً يخرج بها.',[['Gon Freecss','castle','الفائز باللعبة.'],['Killua Zoldyck','castle','مع غون.'],['Biscuit Krueger','castle','مع غون.'],['Dwun','castle','من صانعي اللعبة.'],['List','castle','من صانعي اللعبة.']]]
  ]};

/* ---------- الحوت الأسود ---------- */
const TIER = [[54,34],[41,47],[28,54],[15,58],[2,60]]; // [ارتفاع، نصف قطر] للطبقات 1..5
function whale(W){
  const {T,scene,mat,add,rnd}=W;
  add(new T.PlaneGeometry(900,900), mat(0x2a6f9e), 0,0,0).rotation.x=-Math.PI/2;
  const hull=mat(0x17181f,{side:T.DoubleSide, flatShading:false});
  add(new T.SphereGeometry(61,48,24,Math.PI,Math.PI,0,Math.PI/2), hull, 0,0,0).scale.y=1.1;
  TIER.forEach(([y,r],i)=>{
    add(new T.CylinderGeometry(r,r,.8,48,1,false,-Math.PI/2,Math.PI), mat([0xe8dcc0,0xc9bfd9,0xbfd0d6,0xc7c3a8,0xb5a89a][i]), 0,y-.2,0);
    add(new T.TorusGeometry(r,.35,6,64,Math.PI), mat(0xf5c542), 0,y+.3,0).rotation.x=Math.PI/2;
    for(let x=-r+8;x<=r-8;x+=9){ add(new T.BoxGeometry(5,3+rnd()*3,4), mat(0x6d6a78), x,y+2,-Math.sqrt(Math.max(0,r*r-x*x))*.45); }
  });
  /* الفك والعين */
  for(let i=0;i<14;i++){ const a=Math.PI+.06+i*.075; add(new T.BoxGeometry(2.2,9,1), mat(0xf2f2f2), Math.cos(a)*61.6, 6, Math.sin(a)*61.6).rotation.y=-a+Math.PI/2; }
  add(new T.SphereGeometry(3,12,10), new T.MeshBasicMaterial({color:0xffffff}), -50,28,-26); add(new T.SphereGeometry(1.4,10,8), mat(0x101014), -52,28,-26.6);
  /* السفينة العلوية */
  add(new T.CylinderGeometry(20,20,2,32), mat(0xbfc3cc), 0,67,-6); add(new T.BoxGeometry(22,5,9), mat(0xf4f4f8), 0,70.5,-8); add(new T.BoxGeometry(12,4,7), mat(0xf4f4f8), 0,75,-9); add(new T.CylinderGeometry(.5,.8,11,6), mat(0x8a8f9c), 2,82,-9);
  /* الميناء */
  add(new T.BoxGeometry(46,2,30), mat(0x8c8478), -92,1,38); add(new T.BoxGeometry(20,.8,4), mat(0x6b5b45), -62,1.6,42);
  for(let i=0;i<14;i++) add(new T.BoxGeometry(5,3,3), mat([0xb0503c,0x3c6fa8,0x6d8a4e][i%3]), -108+(i%5)*7, 3.6+(i>9?3:0), 27+Math.floor(i/5)*4);
  const boats=[]; for(let i=0;i<6;i++){ const b=new T.Group(); scene.add(b); add(new T.BoxGeometry(7,1.6,2.6), mat(0xe8e4da), 0,.9,0,b); add(new T.BoxGeometry(2.4,1.6,2), mat(0xb0503c), -1,2.4,0,b); boats.push(b); }
  let a=0; const move=()=>boats.forEach((b,i)=>{ const t=a+i*1.05, r=82+(i%3)*12; b.position.set(Math.cos(t)*r,0,Math.sin(t)*r); b.rotation.y=-t-Math.PI/2; }); move();
  return { animate:()=>{ a+=.003; move(); } };
}
const tierSpot = (name,i,per) => [name, 0, TIER[i][1]-12, 70, 2, TIER[i][0]+.6, per, 5];
S.whale = {title:'الحوت الأسود', entity:'Black Whale', pages:['Black Whale'],
  intro:'مقطع مفتوح في السفينة يُظهر طبقاتها الخمس. من يقف في أي طبقة تقريبي في بعض الشخصيات.', teaser:'اقطع السفينة وانظر طبقاتها الخمس: الأمراء، والعناكب، وعائلات العالم السفلي',
  build:whale, sky:[0xa9cfe8,0xc98a76], fog:[320,800], ph:1.3, cam:{th:.1,ph:1.28,r:215,t:[-8,28,10]}, up:{t1:11,t2:11,t3:11,t4:11,t5:11,port:16},
  spots:{ all:['السفينة كلها',-8,10,215,0], t1:tierSpot('الطبقة 1',0,7), t2:tierSpot('الطبقة 2',1,6), t3:tierSpot('الطبقة 3',2,7), t4:tierSpot('الطبقة 4',3,6), t5:tierSpot('الطبقة 5',4,6), port:['ميناء الإبحار',-92,38,60,2,2.2,4,8] },
  about:{ t1:['منازل العائلة الملكية وكبار ساسة V5.','Black Whale'], t2:['الأعلام البارزون والمشاهير والأثرياء. يفصلها عن الثالثة جدار لا يُفتح إلا من جهتها.','Black Whale'], t3:['من هنا إلى الأسفل للعامة والمسافرين العاديين.','Black Whale'], t4:['من الطبقات السفلى.','Black Whale'], t5:['أدنى الطبقات وأكثرها ازدحاماً.','Black Whale'], port:['الميناء الذي تُبحر منه السفينة.','Kakin Empire'] },
  stages:[
    ['يوم الإبحار',358,359,'تبحر السفينة نحو القارة الجديدة في رحلة مدتها شهران.',[['Nasubi Hui Guo Rou','port','يحيّي الجموع قبل الإبحار.'],['Kurapika','t1','حارس للأمير وبل.'],['Oito Hui Guo Rou','t1','أم الأمير وبل.'],['Woble Hui Guo Rou','t1','الأمير الرابع عشر.'],['Bill','t1','حليف كورابيكا.'],['Leorio Paradinight','t3','ضمن الطاقم الطبي.'],['Chrollo Lucilfer','t3','على متن السفينة مع الفرقة.']]],
    ['حرب الخلافة',360,383,'يتضح أن الرحلة حرب بين الأمراء على العرش.',[['Kurapika','t1','يحمي ووبل ويعلّم النن.'],['Oito Hui Guo Rou','t1','تعتمد على كورابيكا.'],['Woble Hui Guo Rou','t1','هدف محتمل.'],['Bill','t1','مع كورابيكا.'],['Benjamin Hui Guo Rou','t1','الأمير الأول.'],['Camilla Hui Guo Rou','t1','الأميرة الثانية.'],['Tserriednich Hui Guo Rou','t1','الأمير الرابع.'],['Halkenburg Hui Guo Rou','t1','الأمير التاسع.'],['Nobunaga Hazama','t3','يبحث عن هيسوكا.'],['Morena Prudo','t4','زعيمة عائلة هيل-لي.']]],
    ['مطاردة هيسوكا',391,400,'العناكب والمافيا يتعقبون هيسوكا وبعضهم بعضاً في الطبقات السفلى.',[['Kurapika','t1','في مقر وبل.'],['Woble Hui Guo Rou','t1','في مقرها.'],['Oito Hui Guo Rou','t1','مع ابنتها.'],['Phinks Magcub','t3','يبحث عن جهاز الإرسال.'],['Feitan Portor','t3','مع فينكس.'],['Hinrigh Biganduffno','t3','يتعقب أعضاء هيل-لي.'],['Morena Prudo','t4','تقود هيل-لي.']]],
    ['الأحكام العرفية',409,420,'تُعلن الأحكام العرفية الخاصة ويتحرك الأمراء.',[['Benjamin Hui Guo Rou','t1','يقود جنوده المسلحين.'],['Camilla Hui Guo Rou','t1','هدف تحرك بنجامين.'],['Tserriednich Hui Guo Rou','t1','يخرج من غرفته دون أن يُلحظ.'],['Kurapika','t1','مع وبل.'],['Woble Hui Guo Rou','t1','خارج المعركة بحسب كورابيكا.'],['Halkenburg Hui Guo Rou','t2','داخل جسد بالساميلكو في وزارة العدل.'],['Morena Prudo','t4','تواجه بوركسن في لعبة تفاوض.']]]
  ]};

/* ---------- أشكال مشتركة ---------- */
const flat=(W,color,size,y)=>{ const {T,add,mat}=W; add(new T.PlaneGeometry(size||600,size||600), mat(color), 0,y||0,0).rotation.x=-Math.PI/2; };
const disc=(W,color,x,z,r,y)=>W.add(new W.T.CylinderGeometry(r,r,.4,36), W.mat(color), x,y||.2,z);
const hut=(W,x,z,wall,roof,s,y)=>{ const {T,add,mat}=W; s=s||1; y=y||0; add(new T.BoxGeometry(6*s,4*s,5*s), mat(wall), x,y+2*s,z); add(new T.ConeGeometry(5*s,3*s,4), mat(roof), x,y+5.5*s,z).rotation.y=Math.PI/4; };
/* غابة مبعثرة داخل دائرة، مع ترك مساحات [x,z,نصف القطر] */
const woods=(W,x,z,r,n,clear,y)=>{ const {T,add,mat,rnd}=W, leaf=[mat(0x2f6b39),mat(0x3d7f45),mat(0x275c36)];
  for(let i=0;i<n;i++){ const a=rnd()*6.283, d=Math.sqrt(rnd())*r, px=x+Math.cos(a)*d, pz=z+Math.sin(a)*d, k=.7+rnd()*.8;
    if((clear||[]).some(c=>Math.hypot(px-c[0],pz-c[1])<c[2])) continue;
    add(new T.ConeGeometry(1.5*k,4.5*k,6), leaf[i%3], px,(y||0)+2.2*k,pz); } };

/* ---------- جزيرة الحوت ---------- */
function whaleIsland(W){
  const {T,add,mat,rnd}=W;
  flat(W,0x2a7fb5,800);
  const land=(x,z,rx,rz,h,c)=>{ const m=add(new T.CylinderGeometry(1,1.12,h,28), mat(c), x,h/2,z); m.scale.set(rx,1,rz); };
  land(0,0,62,40,3,0x5f9a4a); land(-62,-6,18,13,3,0x5f9a4a); land(-84,-6,9,20,2.4,0x578c44); // الذيل
  land(34,-14,24,18,9,0x4f8a43);
  woods(W,34,-14,20,220,[[34,-14,9]],9); woods(W,-18,-14,26,260,[[-18,-14,9],[6,12,20]],3);
  /* شجرة كبيرة في الغابة */
  add(new T.CylinderGeometry(2.4,3.4,14,8), mat(0x6b4a2c), -18,10,-14); add(new T.SphereGeometry(10,10,8), mat(0x2e7038), -18,21,-14);
  /* بيت ميتو والقرية */
  hut(W,14,2,0xf0e0bc,0xb5533c,1.2,3); [[28,12],[36,6],[24,22],[40,18]].forEach(([x,z],i)=>hut(W,x,z,0xe9d7ae,[0x8a4535,0x3f6f8f][i%2],.8,3));
  /* البحيرة والميناء */
  disc(W,0x4fc3d9,-40,12,9,3.2);
  add(new T.BoxGeometry(5,1,22), mat(0x7a5f3f), 44,2,44); add(new T.BoxGeometry(18,1,5), mat(0x7a5f3f), 44,2,53);
  const boat=(x,z,k)=>{ add(new T.BoxGeometry(12*k,3*k,5*k), mat(0x8a3b30), x,1.5*k,z); add(new T.CylinderGeometry(.3,.3,12*k,6), mat(0x4a3a28), x,8*k,z); add(new T.PlaneGeometry(6*k,7*k), mat(0xf4efe2,{side:T.DoubleSide}), x+3*k,9*k,z); };
  boat(60,52,1); boat(28,56,.7);
  for(let i=0;i<14;i++) add(new T.DodecahedronGeometry(2+rnd()*3), mat(0x8c8578), -30+rnd()*50, 1, 38+rnd()*8);
  return { height:()=>3 };
}
S.island = {title:'جزيرة الحوت', entity:'Whale Island', pages:['Whale Island'],
  intro:'مسقط رأس غون: بيت ميتو، والغابة، والبحيرة، والميناء.', teaser:'من حيث بدأت الرحلة: بيت ميتو والغابة والميناء',
  build:whaleIsland, sky:[0x9fd6ef,0xe5a071], cam:{th:.1,ph:1.0,r:180,t:[-4,4,8]}, up:{house:16,port:12,forest:30,pond:10},
  spots:{ all:['الجزيرة كلها',-4,8,180,0], house:['بيت ميتو',14,6,48,2,3.4,4,5], port:['الميناء',44,46,50,2,2.6,3,3], forest:['الغابة',-18,-8,60,6,3.4,4,8], pond:['البحيرة',-40,12,45,2,3.5,3,3] },
  about:{ house:['البيت الذي ربّت فيه ميتو غون.','Mito Freecss'], port:['تقصده السفن، ومنه يغادر غون الجزيرة.','Whale Island'], forest:['حيث تعلّم غون تتبّع الحيوانات.','Whale Island'], pond:['ماء يصطاد فيه غون بصنارة أبيه.','Whale Island'] },
  stages:[
    ['يوم الرحيل',1,2,'يصطاد غون سيد المستنقع ليفي بشرط ميتو، ثم يغادر إلى امتحان الصيادين.',[['Gon Freecss','pond','يصطاد بالصنارة.'],['Mito Freecss','house','تودّعه على مضض.']]],
    ['العودة إلى البيت',64,66,'يعود غون مع كيلوا، ويستمع إلى ما تركه له أبوه.',[['Gon Freecss','house','يعود لأول مرة منذ الامتحان.'],['Killua Zoldyck','house','ضيف ميتو.'],['Mito Freecss','house','تستقبلهما بعتاب.']]]
  ]};

/* ---------- طريق امتحان الصيادين ---------- */
function exam(W){
  const {T,add,mat,rnd,scene}=W;
  flat(W,0x7c8a63);
  /* مدينة زابان */
  disc(W,0xb4a78f,62,-40,24); for(let i=0;i<22;i++){ const x=62+(rnd()-.5)*40, z=-46+(rnd()-.5)*22; if(Math.hypot(x-62,z+34)<9) continue; hut(W,x,z,[0xe7d3a8,0xd8b9a0,0xcfd4dc][i%3],0x8a4535,.6+rnd()*.4); }
  /* المستنقع */
  disc(W,0x55705f,0,-42,26); for(let i=0;i<20;i++){ const a=rnd()*6.283,d=rnd()*24; disc(W,0x47808a,Math.cos(a)*d,-42+Math.sin(a)*d*.8,2+rnd()*3,.45); }
  for(let i=0;i<60;i++) add(new T.ConeGeometry(.4,3+rnd()*3,4), mat(0x8fa36b), (rnd()-.5)*46,1.5,-48+(rnd()-.5)*26);
  /* محمية فيسكا */
  woods(W,-62,-42,25,240,[[-62,-34,9]]); add(new T.ConeGeometry(12,26,7), mat(0x6f6a60), -78,13,-58); add(new T.ConeGeometry(12,22,7), mat(0x6f6a60), -58,11,-62);
  /* برج الخدع */
  add(new T.CylinderGeometry(9,10,44,24), mat(0xc2ab88), 82,22,30); add(new T.CylinderGeometry(9.6,9.6,2,24), mat(0x8f7a5c), 82,45,30);
  for(let y=8;y<44;y+=9) add(new T.TorusGeometry(9.7-(y/44),.35,6,32), mat(0x8f7a5c), 82,y,30).rotation.x=Math.PI/2;
  /* جزيرة زيفيل */
  disc(W,0x2f7fb0,0,36,28,.25); disc(W,0x6f9a4c,0,36,21,.6); woods(W,0,36,20,200,[[0,42,9]],.6);
  /* فندق المرحلة الأخيرة */
  add(new T.BoxGeometry(22,14,12), mat(0xe8e0d0), -62,7,24); add(new T.BoxGeometry(24,2,14), mat(0x8a4535), -62,15,24); for(let x=-70;x<=-54;x+=4) add(new T.BoxGeometry(2,3,.3), mat(0x2c3c55), x,8,30.2);
  /* المنطاد */
  const ship=airship(W,0,40,-6,0xe6e2d8,1.4); add(new T.BoxGeometry(26,.8,10), mat(0x8a6a48), 0,27,0); for(const x of [-12,12]) add(new T.CylinderGeometry(.12,.12,11,5), mat(0x5a4a38), x,32.5,-4);
  let a=0; return { animate:()=>{ a+=.02; ship.position.y=40+Math.sin(a*.6)*.8; } };
}
S.exam = {title:'طريق امتحان الصيادين', entity:'Zaban City', pages:['Zaban City','Milsy Wetlands','Visca Forest Preserve','Trick Tower','Zevil Island','Tsubashi Street','287th Hunter Exam Site Restaurant'],
  intro:'مراحل الامتحان الـ287 على خشبة واحدة: من مدينة زابان إلى النزال الأخير. المسافات بينها ليست حقيقية.', teaser:'سر مع غون ورفاقه: المستنقع، وبرج الخدع، وجزيرة زيفيل',
  build:exam, sky:[0xa7d5ee,0xd9926e], cam:{th:0,ph:.9,r:215,t:[0,6,-6]}, up:{zaban:12,swamp:11,visca:28,ship:16,tower:58,zevil:12,hall:24},
  spots:{ all:['الطريق كله',0,-6,215,0], zaban:['مدينة زابان',62,-36,55,2,.5,4,4], swamp:['مستنقعات ميلسي',0,-40,58,2,.6,5,4], visca:['محمية فيسكا',-62,-36,58,2,.5,4,4], ship:['المنطاد',0,-2,52,2,27.5,4,2], tower:['برج الخدع',82,30,80,16,45.8,4,0], zevil:['جزيرة زيفيل',0,40,58,2,1,4,4], hall:['قاعة النزال الأخير',-62,32,55,3,.5,5,4] },
  about:{ zaban:['موقع التصفيات الأولى، ومدخل الامتحان في مطعم متواضع.','Zaban City'], swamp:['يقطعها المتقدمون خلف الممتحن، وكائناتها تخدع من يضل.','Milsy Wetlands'], visca:['غابة المرحلة الثانية.','Visca Forest Preserve'], ship:['منطاد رابطة الصيادين الذي ينقل الناجين.',''], tower:['ينزل المتقدمون من قمته إلى قاعدته عبر الفخاخ.','Trick Tower'], zevil:['لعبة الصياد والطريدة على الشارات.','Zevil Island'], hall:['بطولة لا يخسر فيها إلا واحد.',''] },
  stages:[
    ['الوصول إلى زابان',5,6,'يصل المتقدمون إلى موقع الامتحان ويأخذون شاراتهم.',[['Gon Freecss','zaban','متقدم جديد.'],['Kurapika','zaban','يسعى لرخصة الصياد.'],['Leorio Paradinight','zaban','يريد أن يصبح طبيباً.'],['Tonpa','zaban','يوزع عصيراً فاسداً.'],['Killua Zoldyck','zaban','يلتقي غون.']]],
    ['ماراثون المستنقع',7,10,'يلحق المتقدمون بالممتحن ساتوتس عبر النفق والمستنقع.',[['Satotz','swamp','ممتحن المرحلة الأولى.'],['Gon Freecss','swamp','يتتبع رائحة ليوريو.'],['Killua Zoldyck','swamp','يركض في المقدمة.'],['Kurapika','swamp','مع غون.'],['Leorio Paradinight','swamp','يواجه هيسوكا.'],['Hisoka Morow','swamp','يلهو بالقتل في الضباب.']]],
    ['مطبخ منتشي',11,13,'المرحلة الثانية اختبار طبخ في غابة فيسكا.',[['Menchi','visca','ممتحنة الطعام.'],['Buhara','visca','يلتهم أطباق الخنازير.'],['Gon Freecss','visca','يطبخ.'],['Killua Zoldyck','visca','يطبخ.'],['Kurapika','visca','يطبخ.'],['Leorio Paradinight','visca','يطبخ.']]],
    ['ليلة على المنطاد',13,14,'يلعب غون وكيلوا الكرة مع رئيس الرابطة.',[['Isaac Netero','ship','رئيس رابطة الصيادين.'],['Gon Freecss','ship','يحاول خطف الكرة.'],['Killua Zoldyck','ship','يحاول خطف الكرة.']]],
    ['برج الخدع',15,22,'ينزل المتقدمون البرج قبل انقضاء 72 ساعة.',[['Lippo','tower','مدير السجن وممتحن المرحلة.'],['Gon Freecss','tower','في فريق من خمسة.'],['Killua Zoldyck','tower','في الفريق.'],['Kurapika','tower','في الفريق.'],['Leorio Paradinight','tower','في الفريق.'],['Tonpa','tower','في الفريق.']]],
    ['صيد الشارات',23,33,'يسحب كل متقدم بطاقة بمن عليه أن يأخذ شارته.',[['Gon Freecss','zevil','هدفه هيسوكا.'],['Hisoka Morow','zevil','صياد وطريدة.'],['Kurapika','zevil','مع ليوريو.'],['Leorio Paradinight','zevil','مع كورابيكا.'],['Killua Zoldyck','zevil','يتخلص من مطارديه.'],['Hanzo','zevil','متخفٍّ.'],['Ponzu','zevil','تنصب الفخاخ.']]],
    ['النزال الأخير',34,37,'مباريات يحدد مصيرها الاستسلام لا القتل.',[['Gon Freecss','hall','يرفض الاستسلام.'],['Hanzo','hall','خصم غون.'],['Killua Zoldyck','hall','يغادر بعد مواجهة أخيه.'],['Illumi Zoldyck','hall','يكشف وجهه.'],['Kurapika','hall','يجتاز.'],['Leorio Paradinight','hall','يغضب لأجل أصحابه.'],['Hisoka Morow','hall','يجتاز.'],['Pokkle','hall','يجتاز.'],['Isaac Netero','hall','يشرف على النزال.']]]
  ]};

/* ---------- إن جي إل ---------- */
function ngl(W){
  const {T,add,mat,rnd}=W;
  flat(W,0x8a8a55);
  woods(W,0,0,120,900,[[0,-40,30],[44,26,17],[4,30,16],[80,-6,16],[-70,20,24]]);
  disc(W,0xa59c66,0,-38,27);
  /* عش النمل */
  const soil=[mat(0x8a5a36),mat(0x734a2d),mat(0x9a6a40)];
  [[0,-42,17,40],[-13,-36,10,24],[13,-38,11,27],[-5,-52,9,30],[9,-54,8,22],[0,-30,8,14]].forEach(([x,z,r,h],i)=>{ add(new T.ConeGeometry(r,h,9), soil[i%3], x,h/2,z); });
  for(let i=0;i<14;i++){ const a=rnd()*3.14; add(new T.SphereGeometry(1.2+rnd(),8,6), mat(0x1c120c), Math.cos(a)*(11+rnd()*5), 3+rnd()*12, -38+Math.sin(a)*(6+rnd()*3)); }
  /* القرية والحدود */
  [[38,22],[47,18],[52,28],[40,33],[32,28]].forEach(([x,z])=>hut(W,x,z,0xcdb88a,0x7a5a33,.8));
  for(let z=-34;z<=22;z+=4) add(new T.BoxGeometry(1,7,1), mat(0x5a4630), 90,3.5,z); add(new T.BoxGeometry(.6,.6,58), mat(0x5a4630), 90,6,-6); add(new T.BoxGeometry(10,8,8), mat(0xb9b2a2), 82,4,-18);
  /* بلدة التدريب */
  disc(W,0xb4a78f,-70,18,22); [[-82,8],[-70,4],[-58,9],[-84,24],[-58,26]].forEach(([x,z],i)=>hut(W,x,z,0xd9cbb0,[0x8a4535,0x3f6f8f][i%2],1));
  return {};
}
S.ngl = {title:'إن جي إل', entity:'NGL', pages:['NGL','Chimera Ant Nest','NGL Border Stop'],
  intro:'البلد المنغلق الذي نشأ فيه عش نمل الكيميرا، وبلدة التدريب على أطرافه.', teaser:'ادخل الغابة إلى عش نمل الكيميرا، ثم تدرّب خارج الحدود',
  build:ngl, sky:[0xb7cfd8,0xb06a55], cam:{th:0,ph:.95,r:210,t:[0,8,-2]}, up:{nest:48,forest:12,village:11,border:13,town:11},
  spots:{ all:['المنطقة كلها',0,-2,210,0], forest:['الغابة',4,28,55,2,.4,5,2], village:['قرية',44,26,50,2,.4,3,12], nest:['عش النمل',0,-28,85,12,.4,5,10], border:['معبر الحدود',80,-6,52,3,.4,3,4], town:['بلدة التدريب',-70,16,58,2,.4,4,4] },
  about:{ forest:['أحراج يتعقب فيها الصيادون النمل.','NGL'], village:['قرى لا تقنية فيها، أول من يقع ضحية.','NGL'], nest:['مقر الملكة ومنبت جنود النمل.','Chimera Ant Nest'], border:['المدخل الوحيد الذي تُسلَّم فيه الأجهزة.','NGL Border Stop'], town:['حيث يتدرب غون وكيلوا خارج الحدود.','NGL'] },
  stages:[
    ['تعقّب النمل',186,193,'يتبع غون وكيلوا كايت إلى إن جي إل فيجدون النمل قد سبقهم.',[['Kite','forest','صياد كان تلميذ جينغ.'],['Gon Freecss','forest','مع كايت.'],['Killua Zoldyck','forest','مع كايت.'],['Pokkle','village','يقود فريقه.'],['Ponzu','village','مع بوكل.']]],
    ['داخل العش',195,199,'تولد حارسة الملكة، وينتهي لقاء كايت بها بفقده.',[['Neferpitou','nest','من حرس الملك.'],['Pokkle','nest','أسير في العش.'],['Kite','forest','يواجه بيتو.'],['Gon Freecss','border','يُحمل خارجاً.'],['Killua Zoldyck','border','يحمل غون.']]],
    ['اختبار العودة',200,210,'على غون وكيلوا أن يهزما ناكل وشوت ليعودا.',[['Gon Freecss','town','يتدرب.'],['Killua Zoldyck','town','يتدرب.'],['Knuckle Bine','town','خصم غون.'],['Shoot McMahon','town','خصم كيلوا.'],['Biscuit Krueger','town','تشرف على التدريب.'],['Morel Mackernasey','border','يقود الفريق.'],['Knov','border','من فريق الإبادة.'],['Isaac Netero','border','يقود الحملة.']]]
  ]};

/* ---------- قصر غورتو الشرقية ---------- */
function palace(W){
  const {T,add,mat,rnd}=W;
  flat(W,0xb39a6c);
  const stone=mat(0xd9ccb0), dark=mat(0xa8977a), roof=mat(0x7d2f2f);
  disc(W,0xc9bc9c,0,6,52);
  /* البناء المركزي وسطحه */
  add(new T.BoxGeometry(44,18,24), stone, 0,9,-14); add(new T.BoxGeometry(47,1,27), dark, 0,18.2,-14);
  add(new T.SphereGeometry(9,20,12,0,Math.PI*2,0,Math.PI/2), roof, 0,19,-22);
  for(let x=-18;x<=18;x+=6) add(new T.BoxGeometry(2.4,6,.4), mat(0x3a2f3a), x,9,-1.8);
  /* الدرج الكبير */
  for(let i=0;i<9;i++) add(new T.BoxGeometry(16,1,2), i%2?dark:stone, 0,8.5-i,-1+i*2);
  /* الأبراج والسور */
  for(const x of [-34,34]){ add(new T.CylinderGeometry(6,7,30,12), stone, x,15,-16); add(new T.ConeGeometry(8,10,12), roof, x,35,-16); }
  for(const x of [-52,52]) add(new T.BoxGeometry(3,7,70), dark, x,3.5,6); add(new T.BoxGeometry(107,7,3), dark, 0,3.5,-30);
  for(const x of [-33,33]) add(new T.BoxGeometry(40,7,3), dark, x,3.5,42);
  /* المدينة والساحة */
  for(let i=0;i<50;i++){ const x=(rnd()-.5)*150, z=62+rnd()*36; if(Math.hypot(x,z-66)<14) continue; hut(W,x,z,0xcdbfa0,0x6d5140,.6); }
  /* القبو: رصيف مكشوف بجانب القصر */
  add(new T.BoxGeometry(24,1.2,18), mat(0x4a3f4f), -72,.6,26); add(new T.BoxGeometry(24,10,1), mat(0x36303e), -72,5,17);
  /* صحراء المعركة والوردة */
  disc(W,0xc2a06a,80,-52,30); for(let i=0;i<20;i++){ const a=rnd()*6.283,d=12+rnd()*18,h=2+rnd()*8; add(new T.ConeGeometry(1.5+rnd()*3,h,5), mat(0x8a6a45), 80+Math.cos(a)*d,h/2,-52+Math.sin(a)*d); }
  /* موقع ابتعاد غون وبيتو */
  hut(W,-82,-50,0xbfae90,0x55483c,1.4); woods(W,-82,-50,24,90,[[-82,-44,14]]);
  return {};
}
S.palace = {title:'قصر غورتو الشرقية', entity:'Royal Palace of East Gorteau', pages:['Royal Palace of East Gorteau','Republic of East Gorteau','Peijin'],
  intro:'قصر ملك النمل: الدرج الكبير، والأبراج، والقبو، وميدان معركة نتيرو.', teaser:'تتبّع اقتحام القصر دقيقة بدقيقة، ثم معركة نتيرو والملك',
  build:palace, sky:[0xc7c3d8,0x3b2a55], moon:0xb9b0ff, cam:{th:0,ph:.95,r:220,t:[0,10,2]}, up:{top:16,tower:32,stairs:14,yard:11,cellar:14,city:11,desert:13,away:18},
  spots:{ all:['القصر وما حوله',0,2,220,0], top:['الطابق العلوي',0,-14,60,2,19,4,6], tower:['البرج',-34,-16,60,8,30,3,9], stairs:['الدرج الكبير',0,6,55,4,6,5,2], yard:['ساحة القصر',30,22,52,2,.4,3,3], cellar:['القبو',-72,24,52,2,1.4,4,3], city:['العاصمة',0,64,55,2,.4,4,3], desert:['ميدان المعركة',80,-52,65,2,.5,3,4], away:['بعيداً عن القصر',-82,-48,55,3,.4,3,6] },
  about:{ top:['حيث يقيم الملك ويلعب الغونغي.','Meruem'], tower:['برج من أبراج القصر.','Royal Palace of East Gorteau'], stairs:['المدخل الذي يندفع منه فريق الإبادة.','Royal Palace of East Gorteau'], yard:['الساحة الخارجية داخل السور.','Royal Palace of East Gorteau'], cellar:['الطوابق السفلية تحت القصر.','Royal Palace of East Gorteau'], city:['المدينة حول القصر.','Peijin'], desert:['ميدان تدريب بعيد اختاره نتيرو ليقاتل الملك وحدهما.','Republic of East Gorteau'], away:['مكان تُبعَد إليه بيتو عن الملك.','Republic of East Gorteau'] },
  stages:[
    ['قبل الاقتحام',244,261,'الملك منشغل بالغونغي مع كومُغي، وفريق الإبادة ينتظر ساعة الصفر.',[['Meruem','top','يلعب الغونغي.'],['Komugi','top','بطلة الغونغي.'],['Neferpitou','tower','تنشر «إن» حول القصر.'],['Shaiapouf','top','يحرس الملك.'],['Menthuthuyoupi','stairs','يحرس الدرج.'],['Gon Freecss','city','ينتظر.'],['Killua Zoldyck','city','ينتظر.'],['Knov','city','أعدّ المدخل بقدرته.']]],
    ['الاقتحام',262,280,'تمطر السماء تنانين، ويندفع الفريق من داخل الدرج.',[['Isaac Netero','top','ينزل على القصر.'],['Zeno Zoldyck','top','يمطر القصر بتنانينه.'],['Neferpitou','top','تحمي وتعالج.'],['Gon Freecss','stairs','يبحث عن بيتو.'],['Killua Zoldyck','stairs','مع غون.'],['Menthuthuyoupi','stairs','يقاتل وحده عدة خصوم.'],['Knuckle Bine','stairs','يراكم الدين على يوبي.'],['Shoot McMahon','stairs','يواجه يوبي.'],['Meleoron','stairs','يخفي ناكل.'],['Morel Mackernasey','yard','يشغل بوف.'],['Shaiapouf','yard','يواجه موريل.'],['Ikalgo','cellar','يتسلل إلى الأسفل.']]],
    ['نتيرو ضد الملك',281,298,'يبتعد نتيرو بالملك إلى ميدان خالٍ.',[['Isaac Netero','desert','يقاتل بكل ما لديه.'],['Meruem','desert','يريد أن يعرف اسمه.'],['Gon Freecss','stairs','ينتظر أن تنهي بيتو العلاج.'],['Neferpitou','stairs','تعالج كومُغي.'],['Komugi','stairs','تُعالَج.'],['Ikalgo','cellar','يواجه بلوستر.']]],
    ['غون وبيتو',299,306,'يطالب غون بيتو بإصلاح كايت.',[['Gon Freecss','away','يفقد كل شيء من أجل القوة.'],['Neferpitou','away','خصم غون.'],['Killua Zoldyck','away','يلحق بهما.'],['Meruem','desert','بعد الانفجار.'],['Shaiapouf','desert','يهرع إلى الملك.'],['Menthuthuyoupi','desert','يهرع إلى الملك.']]],
    ['اللعبة الأخيرة',310,318,'يقضي الملك ساعاته الأخيرة في الظلام مع كومُغي.',[['Meruem','cellar','اختار أن يبقى معها.'],['Komugi','cellar','تواصل اللعب.'],['Palm Siberia','top','تعرف مكانهما.'],['Killua Zoldyck','stairs','يحمل غون بعيداً.']]]
  ]};

/* ---------- سواردني وشجرة العالم ---------- */
function election(W){
  const {T,add,mat,rnd}=W;
  flat(W,0x6f9260);
  disc(W,0xa9adb4,30,0,52);
  const glass=[0x9fb3c8,0x8b99ad,0xc9ced6].map(c=>new T.MeshLambertMaterial({map:windows(T,'#'+c.toString(16),'#e8f1fb',.35,rnd)}));
  city(W, glass, 75, [[38,-18,24],[62,24,20],[20,28,16],[-70,-22,48],[-30,0,30]], 20);
  /* مقر رابطة الصيادين */
  add(new T.CylinderGeometry(10,13,36,8), mat(0xe8e2d2), 38,18,-20); add(new T.CylinderGeometry(13,13,2,8), mat(0x8a2f36), 38,37,-20); add(new T.SphereGeometry(8,16,10,0,Math.PI*2,0,Math.PI/2), mat(0x8a2f36), 38,38,-20);
  /* المستشفى */
  add(new T.BoxGeometry(22,16,12), mat(0xf4f6f8), 62,8,16); add(new T.BoxGeometry(6,2,.4), mat(0xd23b3b), 62,12,22.3); add(new T.BoxGeometry(2,6,.4), mat(0xd23b3b), 62,12,22.4);
  /* الطريق */
  add(new T.BoxGeometry(120,.3,7), mat(0x4a4e58), 10,.4,40);
  for(let x=-45;x<=65;x+=8) add(new T.BoxGeometry(3,.1,.5), mat(0xf2f2f2), x,.65,40);
  /* شجرة العالم */
  const bark=mat(0x7a5232);
  add(new T.CylinderGeometry(9,17,112,14), bark, -70,56,-24);
  for(let i=0;i<8;i++){ const a=i*Math.PI/4; const r=add(new T.ConeGeometry(5,30,6), bark, -70+Math.cos(a)*18,5,-24+Math.sin(a)*18); r.rotation.z=Math.cos(a)*1.25; r.rotation.x=-Math.sin(a)*1.25; }
  const leaf=[mat(0x2f7a3a),mat(0x3f8f45)];
  [[0,118,0,24],[-22,108,6,14],[22,110,-4,15],[4,106,-22,13],[-6,130,2,15]].forEach(([x,y,z,r],i)=>add(new T.SphereGeometry(r,12,9), leaf[i%2], -70+x,y,-24+z));
  add(new T.CylinderGeometry(15,13,1.4,20), mat(0xa07a4f), -70,114,8);
  woods(W,-70,-24,44,220,[[-70,-24,24],[-62,6,14]]);
  return {};
}
S.election = {title:'سواردني وشجرة العالم', entity:'Swardani City', pages:['Swardani City','World Trees'],
  intro:'مقر رابطة الصيادين والمستشفى، ثم شجرة العالم حيث ينتظر جينغ.', teaser:'انتخاب الرئيس، وإنقاذ غون، ثم تسلّق شجرة العالم',
  build:election, sky:[0xa5d4f0,0xd98a6a], fog:[280,800], ph:1.25, cam:{th:0,ph:1.3,r:270,t:[0,48,-6]}, up:{hall:52,hospital:27,road:11,base:14,top:11},
  spots:{ all:['المشهد كله',0,-6,270,0], hall:['مقر رابطة الصيادين',38,-6,70,8,.5,5,6], hospital:['المستشفى',62,26,55,4,.5,4,3], road:['الطريق إلى المدينة',4,40,55,2,.7,4,1], base:['أسفل شجرة العالم',-62,8,55,3,.5,4,3], top:['قمة شجرة العالم',-70,8,70,2,115,3,3] },
  about:{ hall:['حيث يجتمع الأبراج وتُعقد جولات الانتخاب.','Swardani City'], hospital:['يرقد فيه غون بعد عودته من غورتو الشرقية.','Swardani City'], road:['طريق محفوف بالكمائن.',''], base:['أقرب بلدة إلى أعلى شجرة في العالم.','World Trees'], top:['من يصعدها يرى العالم من فوق.','World Trees'] },
  stages:[
    ['مجلس الأبراج',319,321,'بعد رحيل نتيرو يجتمع الأبراج لاختيار خلفه.',[['Cheadle Yorkshire','hall','من الأبراج.'],['Pariston Hill','hall','نائب الرئيس.'],['Ging Freecss','hall','من الأبراج.'],['Mizaistom Nana','hall','من الأبراج.'],['Botobai Gigante','hall','من الأبراج.']]],
    ['انتخاب الرئيس',325,329,'تتوالى جولات التصويت، ويلكم ليوريو جينغ.',[['Leorio Paradinight','hall','مرشح يريد إنقاذ غون.'],['Ging Freecss','hall','يتلقى اللكمة.'],['Pariston Hill','hall','مرشح.'],['Cheadle Yorkshire','hall','مرشحة.'],['Gon Freecss','hospital','في حالة حرجة.']]],
    ['الطريق إلى غون',330,333,'يحاول إيلومي وهيسوكا اعتراض كيلوا وألوكا.',[['Killua Zoldyck','road','يحمي أخته.'],['Alluka Zoldyck','road','تحمل «نانيكا».'],['Illumi Zoldyck','road','يطاردهما.'],['Hisoka Morow','road','حليف إيلومي.'],['Gon Freecss','hospital','ينتظر.']]],
    ['اللقاء فوق الشجرة',334,339,'يعود غون إلى عافيته، ويلتقي أباه أخيراً.',[['Gon Freecss','top','يلتقي أباه.'],['Ging Freecss','top','ينتظر في القمة.'],['Killua Zoldyck','base','يودّع غون.'],['Alluka Zoldyck','base','ترافق كيلوا.'],['Leorio Paradinight','hall','في الانتخاب.']]]
  ]};

/* ---------- مدينة النيازك ---------- */
function meteor(W){
  const {T,add,mat,rnd}=W;
  flat(W,0x8d7d68);
  const junk=[0x7a6a5a,0x9a5f43,0x5f6a70,0xa89068,0x55505a,0x8a3f38,0x4f6f62].map(c=>mat(c));
  for(let i=0;i<850;i++){ const x=(rnd()-.5)*190, z=(rnd()-.5)*140; if([[0,-18,18],[-52,16,20],[50,18,22],[0,30,16]].some(c=>Math.hypot(x-c[0],z-c[1])<c[2])) continue;
    const s=1+rnd()*rnd()*6, g=i%3?new T.BoxGeometry(s,s*.7,s*(.6+rnd())):new T.CylinderGeometry(s*.35,s*.35,s*1.4,7), o=add(g, junk[i%junk.length], x,s*.3,z); o.rotation.set(rnd()-.5, rnd()*3, rnd()-.5); }
  /* الكنيسة */
  add(new T.BoxGeometry(16,11,18), mat(0xd8cdb8), 0,5.5,-24); add(new T.ConeGeometry(13,7,4), mat(0x6a4038), 0,14.5,-24).rotation.y=Math.PI/4;
  add(new T.BoxGeometry(6,22,6), mat(0xd8cdb8), -11,11,-22); add(new T.ConeGeometry(5,9,4), mat(0x6a4038), -11,26.5,-22).rotation.y=Math.PI/4;
  add(new T.BoxGeometry(.7,5,.7), mat(0xf0e6cc), -11,33,-22); add(new T.BoxGeometry(3,.7,.7), mat(0xf0e6cc), -11,34,-22);
  /* وكر زازان */
  for(const [x,z,r,h] of [[52,0,12,28],[42,4,7,16],[63,5,8,20]]) add(new T.ConeGeometry(r,h,8), mat(0x5a3f52), x,h/2,z);
  /* أكواخ الحي */
  [[-64,6],[-52,2],[-40,8],[-66,22],[-38,24]].forEach(([x,z],i)=>hut(W,x,z,[0x9a8a74,0x77808a][i%2],0x5a4038,.8));
  return {};
}
S.meteor = {title:'مدينة النيازك', entity:'Meteor City', pages:['Meteor City'],
  intro:'مدينة الخردة التي خرجت منها فرقة العناكب.', teaser:'أكوام الخردة والكنيسة: موطن العناكب قبل أن يصيروا عناكب',
  build:meteor, sky:[0xcdb89c,0x6d4a63], fog:[180,520], cam:{th:0,ph:1.0,r:180,t:[0,6,0]}, up:{church:40,nest:32,slum:12,dump:11},
  spots:{ all:['المدينة كلها',0,0,180,0], church:['الكنيسة',0,-16,62,6,.4,5,3], nest:['وكر زازان',50,14,55,4,.4,4,4], slum:['الحي القديم',-52,16,52,2,.4,3,3], dump:['ساحة الخردة',0,30,52,2,.4,5,2] },
  about:{ church:['ملتقى أطفال الحي ومكان العروض التي يدبلجونها.','Meteor City'], nest:['وكر ملكة نملية استولت على أطراف المدينة.','Zazan'], slum:['بيوت سكان لا وجود لهم في أي سجل.','Meteor City'], dump:['جبال من كل ما يرميه العالم.','Meteor City'] },
  stages:[
    ['صيد ملكة النمل',224,229,'تعود العناكب إلى موطنها لتطرد النمل.',[['Feitan Portor','nest','يقاتل زازان.'],['Zazan','nest','تعلن نفسها ملكة.'],['Phinks Magcub','nest','مع الفرقة.'],['Shalnark','nest','مع الفرقة.'],['Shizuku Murasaki','dump','تقاتل النمل.'],['Kalluto Zoldyck','dump','عضو جديد.'],['Machi Komacine','dump','مع الفرقة.'],['Bonolenov Ndongo','dump','مع الفرقة.']]],
    ['ذكريات الطفولة',395,397,'استرجاع: كان العناكب أطفالاً يقدّمون العروض، حتى غابت ساراسا.',[['Chrollo Lucilfer','church','طفل يدبلج العروض.'],['Uvogin','church','صديق الطفولة.'],['Pakunoda','church','صديقة الطفولة.'],['Phinks Magcub','church','من أطفال الحي.'],['Shalnark','church','من أطفال الحي.'],['Sarasa','dump','تخرج وحدها ولا تعود.'],['Franklin Bordeau','slum','يتأخر عن العرض.'],['Nobunaga Hazama','slum','يتأخر عن العرض.']]]
  ]};
})();
