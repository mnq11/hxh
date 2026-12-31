/* يفحص ألواح أنواع النن والمعارك: node scripts/check_nen_types.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); ['nen_scenes.js','ability_scenes.js','nen_types.js'].forEach(f=>eval(rd(f)));
const L=JSON.parse(rd('data/lore.json')),E=JSON.parse(rd('data/entities.json')),{BOARD,TASK}=window.NEN_TYPE,X=window.ABILITY_SCENE,V=new Set(X.VERBS),bad=[],ab=new Map(L.abilities.map(a=>[a.u+'|'+a.n,a]));
const fx=(w,s)=>X.parse(s).forEach(([v,a])=>{ if(!V.has(v)) bad.push(w+': فعل مجهول '+v); if((v==='face'||v==='tface')&&!E[a[0]]) bad.push(w+': شخصية مجهولة '+a[0]); });
for(const t in BOARD){ const T=L.type_pages[t], txt=[T.lead,...T.paras,T.tip], B=BOARD[t], S=[...B.s,...(B.alt?B.alt.o.flatMap(o=>o[1]):[])]; S.forEach(s=>{ const p=s.split('§'); if(p.length!==3) bad.push(t+': '+s); if(p[0]&&!txt.some(x=>x.includes(p[0]))) bad.push(t+': عبارة غير موجودة «'+p[0]+'»'); fx(t,p[2]); }); if(B.r) for(let r=B.r.min;r<=B.r.max;r++) fx(t,B.r.f(r)[1]); }
TASK.forEach(([n,m])=>Object.entries(m).forEach(([t,c])=>{ const a=ab.get(c[0]+'|'+c[1]); if(!a) bad.push(n+': قدرة مجهولة '+c); else if(!a.ty.includes(t)) bad.push(`${n}: ${c[1]} ليست من ${t}`); fx(n,c[3]); }));
console.log('أنواع '+Object.keys(BOARD).length+' · مهام '+TASK.length+' · مشاكل '+bad.length); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
