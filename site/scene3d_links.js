/* علاقات الأماكن وانعكاسها في المشاهد: ما يضمّ المكان، وما فيه، وجيرانه بالاتجاه، ورحلات القصة التي تمرّ به.
   المصدر بيانات خريطة العالم (map_data.js): المواقع النسبية، والاحتواء، والرحلات. المواقع تقريبية. */
(function(){
'use strict';
const LAST = [43,63,119,185,318,339,9999];
const M = () => window.HXH_MAP || {P:{}, TRIPS:[], LOST:[]};
const X = () => window.HXH_CTX;
const known = id => id && id[0]!=='@' && M().P[id] && X().E[id];
const name = id => X().title(X().E[id]);
const lost = id => (M().LOST||[]).includes(id);
const keyFor = id => window.HXH_SCENE3D.keyFor(id);
const href = id => { const k=keyFor(id); return k ? '#/places/'+k : '#/e/'+X().enc(id); };
const debut = id => { const e=X().E[id], m=/Chapter (\d+)/.exec((e&&e.f&&e.f['manga debut']&&e.f['manga debut'].t)||''); return m?+m[1]:0; };

/* ما تقوله صفحات المانغا نفسها عن موقع المكان أو مسافته: [النص، الفصل]. المانغا لا تعطي مقياس رسم، فالمسافات بالزمن كما ترد. */
const ORDER = 'خريطة الاتحاد من الغرب إلى الشرق: NGL، ثم روكاريو، ثم هاس في الشمال، ثم غورتو الغربية، ثم غورتو الشرقية.';
const MANGA = {
  'Whale Island':[['جزيرة الحوت: شكلها من البحر كحوت، بقمة صخرية وغابات وبحيرة وقرية ساحلية وميناء تغادر منه السفن.',1]],
  'Zaban City':[['زابان: أقرب ميناء إليها «دولي»، وطريقها الصحيح يمر بشجرة وحيدة فوق جبل في الاتجاه المعاكس.',3],
    ['مقر الاختبار تحت مطعم صغير في زابان، وينزل إليه بمصعد إلى الطابق B100.',5],
    ['المرحلة الأولى: ركض في نفق تحت الأرض لأكثر من ٦٠ كيلومتراً.',6]],
  'Milsy Wetlands':[['بعد النفق ودرج طويل تمتد مستنقعات نوميري «مستنقعات المحتالين»، بضباب ومخلوقات تخدع البشر.',8]],
  'Visca Forest Preserve':[['مقر المرحلة الثانية: قاعة بساعة وسط غابات بيسكا.',10], ['في الغابة خنازير عملاقة الحوافر، وفي واديها نهر يُصاد منه السمك.',11]],
  'Mitene Union':[[ORDER,188]],
  'NGL':[['خلف وجهها الرافض للتقنية مصنع مخدرات مسلح.',192],
    ['سكانها نحو ٢٫٧ مليون يرفضون التقنية، وأسرع وسائل اتصالهم رسائل على ظهور الخيل.',188],
    ['في الطرف الغربي من اتحاد ميتيني.',188], [ORDER,188]],
  'Republic of Rokario':[['بين NGL وجمهورية هاس.',188], [ORDER,188]],
  'Republic of Hass':[['في شمال اتحاد ميتيني.',188], [ORDER,188]],
  'Republic of West Gorteau':[['بين هاس وغورتو الشرقية.',188], [ORDER,188]],
  'Republic of East Gorteau':[['في أقصى شرق اتحاد ميتيني.',188], [ORDER,188]],
  'Republic of Padokea':[['تستغرق الرحلة إليها بالقارب ثلاثة أيام من موقع اختبار الصيادين.',38]],
  'Kukuroo Mountain':[['يُبلغ إلى البلدة القريبة بالمنطاد والقطار، وتمر حافلة سياحية يومية بالجبل.',39], ['الجبل والغابة المحيطة به كلها من أملاك عائلة زولديك.',39],
    ['بركان خامد تحيط به غابة كثيفة، وقصر زولديك في مكان ما عليه.',39]],
  'Lake Mobius':[['سُجلت ١٤٩ رحلة لعبورها نحو القارة المظلمة، ولم يتأكد نجاة أكثر من ٢٨ شخصاً من خمس رحلات.',342], ['قبل ثلاثمئة عام استكشف دون فريكس ضفافها وحده وكتب عن ذلك.',344],
    ['العالم المعروف يقع في وسط هذه البحيرة، وحولها القارة المظلمة.',342]],
  'Black Whale':[['خمس طبقات: الأولى للعائلة الملكية وكبار ساسة V5، والثانية للمشاهير والأثرياء، ومن الثالثة فما تحت للعامة.',358],
    ['الثانية والثالثة يفصلهما جدار ضخم لا يُفتح إلا من جهة الثانية، وقوات الملك تحرس الممرات بين الطبقات.',358],
    ['المعلن للركاب: ثلاثة أسابيع في المياه التي يعرفها البشر، ثم تزوّد بالوقود، ثم خمسة أسابيع أخرى.',359]],
  'New Continent':[['جزيرة في الطريق قبل المياه الحدودية، وهي مستقر الركاب العاديين.',359]],
  'Testing Gate':[['البوابة الأمامية المعروفة بـ«باب الجحيم» سبعة أبواب: يزن الأول طنين ويتضاعف الوزن بعده، وفتح كيلوا ثلاثة منها.',39], ['بجوار كشك الحارس باب خدمة مزيف للدخلاء، ووراءه كلب الحراسة مايك.',39]],
  'Heavens Arena':[['رابع أعلى ناطحة سحاب: ٢٥١ طابقاً بارتفاع ٩٩١ متراً، وفي قاعتها الأرضية حلبات كثيرة.',44]],
  'Zevil Island':[['تبعد ساعتين بالسفينة عن موقع المرحلة الثالثة، وهي جزيرة تكسوها الغابات، ومدة المرحلة فيها أسبوع.',23]],
  'Yorknew City':[['يقام فيها أكبر مزاد في العالم، ويمتد عشرة أيام من أول سبتمبر.',44], ['على شاطئ إلى جنوبها غابة ضخمة عُثر عنده على مخلب مخلوق مجهول.',187]],
  'NGL Border Stop':[['منفذ العبور والسفارة داخل شجرة ضخمة جذورها ظاهرة.',188]],
  'Meteor City':[['مكبّ نفايات شاسع، وفيه أقامت ملكة النمل «زازان» قلعتها.',224], ['تكررت فيها حوادث اختطاف الأطفال واختفائهم.',397]],
  'Dark Continent':[['من أخطارها الخمسة المعروفة: بريون وآي وباب وهيلبيل ومرض زوباي.',341], ['على سواحل شمال شرق البحيرة أرض «باب»، وفيها معدن يولّد الطاقة إذا غُمر بالماء.',344], ['شمالاً غابة مترامية، وعلى بعد ٤٠٠ كيلومتر داخلها أنقاض مدينة متاهة فيها عشب يشفي الأمراض.',344]],
  'Begerossé Union':[['لها علاقات وثيقة بمملكة كاكين.',346],
    ['أرسل الاتحاد ألف شخص إلى أرض «باب» فلم يعد منهم سوى سبعة.',344]],
  'United States of Saherta':[['لها علاقات وثيقة بمملكة كاكين.',346],
    ['أرسلت قوات خاصة إلى مدينة المتاهة في القارة المظلمة فلم ينج منها سوى اثنين.',344]],
  'Federation of Ochima':[['أرسلت بعثة إلى جنوب شرق بحيرة موبيوس طلباً لأرز النيترو، فوقع معظمها ضحية هيلبيل.',344]],
  'Mimbo Republic':[['طلبت عون جمعية الصيادين للحصول على «محلول الثالوث»، وعاد ثلاثة فقط خالي الوفاض فاقدي العقل.',344]],
  'World Trees':[['طولها ١٧٨٤ متراً، ويصل المصعد أو السلالم إلى أول ٥٠٠ متر بعد رسوم وإقرار، ويبلغ قمتها نحو ٣٠ من قرابة ٣٠٠٠ متسلق سنوياً.',338]],
  'Trick Tower':[['برج شاهق على حافة جرف لا أحياء حوله، والمطلوب بلوغ أسفله حياً خلال ٧٢ ساعة.',14]],
  'Chimera Ant Nest':[['ليس كومة طين كأعشاش النمل، بل أنفاق محفورة في جدران وادٍ صخري.',192]],
  'D² Manufacturing Plant':[['مصنع لمخدر D2 مخفي في NGL، ويُرجَّح أن حقل مادته الأساسية بقربه.',192]],
  'Pata City':[['تبعد نحو ٤٠ كيلومتراً عن الموضع الذي وقف فيه كيلوا في الغابة.',234]],
  'Luonton City':[['يُتوجَّه إليها شمالاً عبر الغابة الوطنية، وفيها وحدات من المشاة.',235]],
  'Underground Lake':[['بحيرة تحت الأرض تقوم فيها أعمدة صخرية.',237]],
  'Peijin':[['وضعها الملك تحت الحصار.',243]],
  'Mandai City':[['اختيرت ملتقى في منتصف الطريق بين موقعين.',243]],
  'Underground Clinic':[['مركز طبي سري لمن يعملون في الخفاء، ومنهم المرتبطون بالجريمة المنظمة ومعارضو الحكومة.',255], ['أسعاره باهظة: ١٫٨ مليون جيني للعلاج.',255]],
  'Royal Palace of East Gorteau':[['يُرجَّح وجود ممر تحته طوله ٥ كيلومترات يتجاوز مدى بيتو، لكن مداخله ومخارجه كلها داخل القصر.',255]],
  'Swardani City':[['فيها مقر جمعية الصيادين، والمستشفى المقصود قربها.',328]],
  'Miwal University':[['أكبر جامعة، التحق بها الأمير هالكنبرغ في الخامسة عشرة.',350]],
  'Hoihoi Hotel':[['فندق تابع لعائلة هويغورو، وحُدد فيه موعد عند الساعة السابعة مساءً.',350]]
};

/* الاتجاه على الخريطة: الشرق يمين، والشمال أعلى */
function bearing(a,b){ const P=M().P, dx=P[b][0]-P[a][0], dy=P[b][1]-P[a][1], d=Math.hypot(dx,dy)||1;
  const ns = Math.abs(dy)/d>.38 ? (dy<0?'شمال':'جنوب') : '', ew = Math.abs(dx)/d>.38 ? (dx>0?'شرق':'غرب') : '';
  const word = ns && ew ? ns+' '+(dy<0?(dx>0?'الشرق':'الغرب'):(dx>0?'الشرق':'الغرب')) : ns||ew;
  return {x:dx/d, z:dy/d, d, word}; }

function of(def){
  const P=M().P, own=(def.pages||[]).filter(id=>P[id]), main = P[def.entity] ? def.entity : own[0];
  const set=new Set(own.concat(main?[main]:[])), self = id => set.has(id) || (keyFor(id) && window.HXH_SCENES[keyFor(id)]===def);
  if(!main) return {main:null, chain:[], kids:[], near:[], routes:[]};
  const chain=[]; for(let p=P[main][6], n=0; p && n<6; p=P[p]&&P[p][6], n++) if(known(p)&&!self(p)) chain.unshift(p);
  const kids = Object.keys(P).filter(id=>set.has(P[id][6]) && known(id) && !self(id));
  const parent = P[main][6] || '';
  const near = lost(main) ? [] : Object.keys(P).filter(id=>known(id) && !self(id) && (P[id][6]||'')===parent && !lost(id) && !'rwx'.includes(P[id][5]) && id!==parent)
    .map(id=>({id, ...bearing(main,id)})).filter(o=>parent || o.d<260).sort((a,b)=>a.d-b.d).slice(0,4);
  const max = window.HXH_TIMELINE ? window.HXH_TIMELINE.level() : 6, routes=[];
  M().TRIPS.forEach(t=>{ const s=t.s.filter(q=>known(q.p) && (q.c||debut(q.p)||0)<=LAST[max]);
    const i=s.findIndex(q=>set.has(q.p)); if(i<0) return; let j=i; while(s[j+1]&&set.has(s[j+1].p)) j++;
    routes.push({trip:t.t, text:s[i].t, from:s[i-1]&&s[i-1].p, here:s[i].p, to:s[j+1]&&s[j+1].p}); });
  return {main, chain, kids, near, routes};
}

const chip = (id, extra) => `<a class="chip" href="${href(id)}">${X().esc(name(id))}${extra?` <small>${extra}</small>`:''}${keyFor(id)?' <i>3D</i>':''}</a>`;
function panel(def){
  const r=of(def), max = window.HXH_TIMELINE ? window.HXH_TIMELINE.level() : 6;
  const seen = new Set(), facts = [r.main, def.entity].concat(def.pages||[]).flatMap(id=>MANGA[id]||[]).filter(f=>f[1]<=LAST[max] && !seen.has(f[0]) && seen.add(f[0]));
  if(!r.main && !facts.length) return '';
  const row=(t,h)=>h?`<div class="k3-rel"><h3>${t}</h3><div>${h}</div></div>`:'';
  const body = row('ضمن', r.chain.map(id=>chip(id)).join('<span aria-hidden="true">‹</span>'))
    + row('فيه', r.kids.map(id=>chip(id)).join(''))
    + row('بجواره', r.near.map(o=>chip(o.id,o.word)).join(''))
    + row('من المانغا', facts.map(f=>`<p class="k3-fact">${X().esc(f[0])} <a href="#/read/${f[1]}">ف${f[1]}</a></p>`).join(''))
    + row('في رحلات القصة', r.routes.map(t=>`<p class="k3-route"><b>${t.trip}</b> ${t.from?chip(t.from)+'<span aria-hidden="true">←</span>':''}<span class="chip" aria-current="true">${X().esc(name(t.here))}</span>${t.to?'<span aria-hidden="true">←</span>'+chip(t.to):''}<small>${t.text}</small></p>`).join(''));
  return body ? `<section class="k3-links" aria-label="علاقات المكان"><h2>علاقات المكان</h2>${body}</section>` : '';
}

/* ما يظهر داخل المشهد: لافتات للأعلى والأسفل، وطرق ومعالم صغيرة نحو الجيران */
function scene3d({T, scene, mat, def, height, area}){
  const A = area || [-30,30,-26,14];
  const r=of(def), group=new T.Group(), signs=[]; scene.add(group);
  if(!r.main) return {group, signs};
  const isMap = !!(def.map), P=M().P;
  const put=(geo,c,x,y,z,o)=>{ const m=new T.Mesh(geo, mat(c,o)); m.position.set(x,y,z); group.add(m); return m; };
  function sign(text, colour, x, y, z, data, big){
    const c=document.createElement('canvas'); c.width=384; c.height=72; const q=c.getContext('2d'), tex=new T.CanvasTexture(c);
    const draw=()=>{ q.clearRect(0,0,384,72); q.fillStyle='rgba(16,14,24,.9)'; q.fillRect(0,0,384,64); q.strokeStyle=colour; q.lineWidth=6; q.strokeRect(3,3,378,58); q.fillStyle='#fff'; q.font='bold 30px "IBM Plex Sans Arabic",sans-serif'; q.textAlign='center'; q.direction='rtl'; q.fillText(text,192,43,356); tex.needsUpdate=true; };
    draw(); if(document.fonts) document.fonts.ready.then(draw);
    const sp=new T.Sprite(new T.SpriteMaterial({map:tex, depthTest:false, fog:false})); sp.renderOrder=3; sp.center.set(.5,0); sp.position.set(x,y,z); sp.userData={link:data, k:big||1}; group.add(sp); signs.push(sp); return sp;
  }
  /* معلم صغير يشبه الجار، عند طرف المشهد في اتجاهه */
  function mini(id,x,z){ const y=height(x,z), kind=P[id][5], key=keyFor(id), d=key&&window.HXH_SCENES[key], arch=d&&d.arch||'';
    const box=(w,h,dp,c,dx,dz)=>put(new T.BoxGeometry(w,h,dp),c,x+dx,y+h/2,z+dz);
    const cone=(rad,h,c,dx,dz,n)=>put(new T.ConeGeometry(rad,h,n||7),c,x+dx,y+h/2,z+dz);
    put(new T.CylinderGeometry(7,7.6,.8,24), kind==='i'?0x2a74a4:0x8c7f66, x,y+.4,z);
    if(/mountains|peak|mesa|mine/.test(arch)||/Mountain|Miera|Roto/.test(id)){ cone(3.6,8,0x7b7460,-1.5,0); cone(2.6,5.5,0x6d6458,2.5,1); }
    else if(/desert|badlands|tombs/.test(arch)){ cone(4,2.4,0xd8b271,-2,0); cone(3,1.8,0xcfa561,2.4,1.5); box(.5,3,.5,0x5f7a3a,1,-2); }
    else if(/forest|park|valley|island/.test(arch)||kind==='n'||kind==='i'){ [[-2.5,0],[1,-2],[2.5,1.5],[-.5,2.5]].forEach(([dx,dz])=>{ box(.5,1.6,.5,0x6a4a30,dx,dz); cone(1.4,3.4,0x2f6b48,dx,dz); }); }
    else if(kind==='b'){ box(3.6,8,3.2,0x8a7a66,0,0); cone(2.8,2.6,0x5a4a6a,0,0,4).position.y=y+9.3; }
    else { [[-3,0,3],[0,-2,5],[3,1,3.4],[-1,2.5,2.4],[1.5,3,2]].forEach(([dx,dz,h])=>{ box(2,h,2,0xe8d9b8,dx,dz); cone(1.6,1.4,0xa8503a,dx,dz,4).position.y=y+h+.7; }); }
  }
  const road=(x1,z1,x2,z2,c,w)=>{ const n=14; for(let i=0;i<n;i+=1){ const t=(i+.5)/n, x=x1+(x2-x1)*t, z=z1+(z2-z1)*t; const m=put(new T.BoxGeometry(w,.3,Math.hypot(x2-x1,z2-z1)/n*.65), c, x, height(x,z)+.35, z); m.rotation.y=Math.atan2(x2-x1,z2-z1); } };

  const routeTo = new Set(); r.routes.forEach(t=>{ if(t.from) routeTo.add(t.from); if(t.to) routeTo.add(t.to); });
  const R = isMap?58:54;
  const used=[];
  r.near.forEach(o=>{ let a=Math.atan2(o.z,o.x); while(used.some(u=>Math.abs(Math.atan2(Math.sin(a-u),Math.cos(a-u)))<.5)) a+=.5; used.push(a);
    const x=Math.cos(a)*R, z=Math.sin(a)*R*.8-8;
    if(!isMap){ road(Math.cos(a)*22, Math.sin(a)*18-4, x*.86, (z+8)*.86-8, routeTo.has(o.id)?0xf5c542:0xd9cfb4, routeTo.has(o.id)?1.8:1.2); mini(o.id,x,z); }
    sign(name(o.id)+' · '+o.word, routeTo.has(o.id)?'#f5c542':'#6fb7ff', x, height(x,z)+(isMap?8:17), z, {id:o.id, rel:'يجاوره من جهة '+o.word}, 1.3); });
  const up = r.chain[r.chain.length-1];
  if(up) sign('⬆ ضمن '+name(up), '#c79bff', isMap?0:-34, isMap?22:44, isMap?-30:-44, {id:up, rel:'يضمّ هذا المكان'}, 1.4);
  const kids=r.kids.slice(0,8);
  if(kids.length){
    const xs=kids.map(id=>P[id][0]), ys=kids.map(id=>P[id][1]), span=(a,v,lo,hi)=>{ const m=Math.min(...a), M2=Math.max(...a); return M2-m<.01 ? (lo+hi)/2 : lo+(v-m)/(M2-m)*(hi-lo); };
    kids.forEach((id,i)=>{ let x,y,z;
      if(isMap){ x=span(xs,P[id][0],A[0]+(A[1]-A[0])*.12,A[1]-(A[1]-A[0])*.12); z=span(ys,P[id][1],A[2]+(A[3]-A[2])*.12,A[3]-(A[3]-A[2])*.12); y=7+(i%3)*2.6; put(new T.CylinderGeometry(.25,.25,y-3,6),0x16131f,x,3+(y-3)/2,z); put(new T.SphereGeometry(1,10,8),0x62d08a,x,3.6,z); }
      else { const row=Math.floor(i/3), n=Math.min(3,kids.length-row*3); x=0; z=-30-row*6; y=14+row*8; const s=sign(name(id), '#62d08a', x, y, z, {id, rel:'داخل هذا المكان'}, 1.1); s.userData.col=i%3-(n-1)/2; return; }
      sign(name(id), '#62d08a', x, y, z, {id, rel:'داخل هذا المكان'}, 1.15); });
  }
  return {group, signs};
}
window.HXH_LINKS = {of, panel, scene3d, href};
})();
