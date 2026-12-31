/* يفحص اللوح القصصي للقدرات: node scripts/check_abilities.js
   كل قدرة لها لوح، وعبارات الربط موجودة في النص، والأفعال معرّفة، ودوال الأشرطة تعمل على كل قيمها. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); ['nen_scenes.js','ability_scenes.js','abilities_data1.js','abilities_data2.js'].forEach(f=>eval(rd(f)));
const A=JSON.parse(rd('data/lore.json')).abilities, B=window.ABILITY_BOARD, X=window.ABILITY_SCENE, V=new Set(X.VERBS), bad=[], used=new Set(); let nl=0,ns=0;
for(const a of A){ const id=a.u+'|'+a.n, k=B[id]?id:a.n, D=B[k], sh=k===a.n; if(!D){ bad.push(id+': بلا لوح'); continue; } used.add(k); const L=[...D.s,...(D.alt?D.alt.o.flatMap(o=>o[1]):[])]; let n=0;
  L.forEach(s=>{ const p=s.split('§'); ns++; if(p.length!==3||!p[1]||!p[2]) bad.push(id+': خطوة ناقصة «'+s.slice(0,40)+'»'); if(p[0]){ if(a.note.includes(p[0])) n++; else if(!sh) bad.push(id+': عبارة غير موجودة «'+p[0]+'»'); } chk(p[2]||''); });
  function chk(fx){ X.parse(fx).forEach(f=>{ if(!V.has(f[0])) bad.push(id+': فعل مجهول '+f[0]); if(f[1].some(x=>/undefined|NaN/.test(x))) bad.push(id+': قيمة فاسدة '+f); }); }
  if(D.r){ for(let r=D.r.min;r<=D.r.max;r+=D.r.st||1){ const f=D.r.f(r); if(!f[0]||/undefined|NaN/.test(f[0])) bad.push(id+': شريط '+r); chk(f[1]); } }
  if(!n) bad.push(id+': لا جملة مربوطة'); nl+=n; }
Object.keys(B).forEach(k=>{ if(!used.has(k)) bad.push('لوح بلا قدرة: '+k); });
console.log(`قدرات ${A.length} · ألواح ${Object.keys(B).length} · خطوات ${ns} · عبارات مربوطة ${nl} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
