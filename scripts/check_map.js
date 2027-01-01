/* فحص خريطة العالم: node scripts/check_map.js
   كل مكان في entities.json موجود على الخريطة مرة واحدة، وكل مرجع في map_data.js صحيح، وفصول الرحلات مرتبة. */
'use strict';
const fs=require('fs'), path=require('path'), root=path.join(__dirname,'..'); global.window={};
const M=require(path.join(root,'site/map_data.js')), E=JSON.parse(fs.readFileSync(path.join(root,'site/data/entities.json'),'utf8')), P=M.P;
let bad=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗',m); } };
const L=Object.values(E).filter(e=>e.ty==='location').map(e=>e.id);
L.forEach(id=>ok(P[id],'مكان ليس على الخريطة: '+id));
Object.entries(P).forEach(([id,p])=>{ ok(E[id]||M.NAMES[id],'معرّف غير معروف: '+id); ok(p.length===7&&[0,1,2,3].every(i=>Number.isFinite(p[i])),'صف ناقص: '+id); ok([0,1,2].includes(p[4]),'دقة غير صحيحة: '+id); ok('r c c0 t i n b w x'.split(' ').includes(p[5]),'نوع غير معروف: '+id); if(p[6]) ok(P[p[6]],`الأصل غير موجود: ${id} ← ${p[6]}`);
  const s=new Set(); let q=id; while(q&&P[q]){ ok(!s.has(q),'دائرة في الأصول: '+id); if(s.has(q)) break; s.add(q); q=P[q][6]; } });
/* كل مكان داخل فهرس واحد على الأقل */
const inIx=new Set(), walk=id=>{ inIx.add(id); L.filter(k=>P[k]&&P[k][6]===id).forEach(walk); }; M.REGIONS.forEach(r=>r[1].forEach(id=>{ ok(E[id],'منطقة فيها معرّف غير معروف: '+id); walk(id); })); L.forEach(id=>ok(inIx.has(id),'مكان خارج الفهرس: '+id));
/* اليابسة: كل رأس مستعمل، وكل ضلع لا يتكرر أكثر من مرتين */
M.LAND.forEach((l,n)=>{ const use=new Set(), ed={}; l.f.forEach(([ix])=>ix.forEach((a,i)=>{ ok(l.v[a],`رأس غير موجود في الكتلة ${n}: ${a}`); use.add(a); const b=ix[(i+1)%ix.length], k=a<b?a+'-'+b:b+'-'+a; ed[k]=(ed[k]||0)+1; })); ok(use.size===l.v.length,`رؤوس غير مستعملة في الكتلة ${n}`); Object.entries(ed).forEach(([k,c])=>ok(c<=2,`ضلع مكرر في الكتلة ${n}: ${k}`)); });
M.LEVELS.forEach(l=>ok(l.b[2]>l.b[0]&&l.b[3]>l.b[1],'مشهد غير صحيح: '+l.k));
Object.keys(M.SHORT).concat(Object.keys(M.SIDE)).forEach(id=>ok(P[id],'اسم قصير أو جهة لمكان غير موجود: '+id));
const deb=id=>{ const f=E[id]&&E[id].f&&E[id].f['manga debut'], m=f&&/Chapter (\d+)/.exec(f.t||''); return m?+m[1]:0; }; let st=0;
M.TRIPS.forEach(t=>{ ok(E[t.who]&&E[t.who].ty==='character','صاحب رحلة غير معروف: '+t.who); let last=0; t.s.forEach((s,i)=>{ st++; ok(P[s.p]||M.NAMES[s.p],`محطة غير معروفة: ${t.k} ${s.p}`); if(s.f) ok(P[s.f],`انطلاق غير معروف: ${t.k} ${s.f}`); ok(s.t&&s.t.length>15,`محطة بلا نص: ${t.k} ${i+1}`); const c=s.c||deb(s.p); if(c){ ok(E['Chapter '+c],`فصل غير موجود: ${c}`); if(s.c) { ok(c>=last,`ترتيب الفصول: ${t.k} ${i+1} (${c} بعد ${last})`); last=c; } } }); });
console.log(`${L.length} مكاناً · ${M.LAND.length} كتلة يابسة · ${M.TRIPS.length} رحلات · ${st} محطة · ${bad} أخطاء`); process.exit(bad?1:0);
