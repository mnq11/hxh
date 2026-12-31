/* يفحص ألواح الشروط والقيود: node scripts/check_vows.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); ['nen_scenes.js','ability_scenes.js','vows_data.js'].forEach(f=>eval(rd(f)));
const L=JSON.parse(rd('data/lore.json')),B=window.VOW_BOARD,X=window.ABILITY_SCENE,V=new Set(X.VERBS),bad=[],used=new Set(); let q=0;
for(const x of L.vows.items){ const k=x.us[0]+'|'+x.n, s=B[k]; if(!s){ bad.push('بلا لوح: '+k); continue; } used.add(k); const p=s.split('§'); if(p.length!==9){ bad.push(k+': '+p.length+' خانات بدل 9'); continue; } if(s[0]==='!') q++; [3,6].forEach(i=>X.parse(p[i]).forEach(f=>{ if(!V.has(f[0])) bad.push(k+': فعل مجهول '+f[0]); })); [7,8].forEach(i=>{ if(!p[i]||!x.t.includes(p[i])) bad.push(k+': عبارة غير موجودة «'+p[i]+'»'); }); const a=x.t.indexOf(p[7]),b=x.t.indexOf(p[8]); if(a>=0&&b>=0&&a<b+p[8].length&&b<a+p[7].length) bad.push(k+': عبارتان متداخلتان'); if([0,1,2,4,5].some(i=>!p[i])) bad.push(k+': خانة فارغة'); }
Object.keys(B).forEach(k=>{ if(!used.has(k)) bad.push('لوح بلا شرط: '+k); });
console.log(`شروط ${L.vows.items.length} · أسئلة ${q} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
