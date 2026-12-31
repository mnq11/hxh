/* يفحص محطات القصة: node scripts/check_story.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); ['nen_scenes.js','ability_scenes.js','story_data.js'].forEach(f=>eval(rd(f)));
const E=JSON.parse(rd('data/entities.json')), D=window.STORY, X=window.ABILITY_SCENE, V=new Set(X.VERBS), bad=[], ids=new Set(), cov=new Set(), A=[[1,43],[44,63],[64,119],[120,185],[186,318],[319,339],[340,420]]; let ns=0, prev=[0,0];
const names=new Set(Object.keys(E).map(k=>k.replace(/ /g,'_')));
D.st.forEach(s=>{ const b=m=>bad.push(s.i+': '+m); if(ids.has(s.i)) b('معرّف مكرر'); ids.add(s.i);
  if(s.a<prev[0]||s.a===prev[0]&&s.c[0]<prev[1]) b('ترتيب الفصول'); prev=[s.a,s.c[0]]; if(s.c[0]<A[s.a][0]||s.c[1]>A[s.a][1]||s.c[0]>s.c[1]) b('فصول خارج الأرك'); for(let n=s.c[0];n<=s.c[1];n++) cov.add(n);
  if(!s.p||!s.t||!s.x) b('خانة فارغة'); const at=[];
  s.s.forEach(q=>{ ns++; const p=q.split('§'); if(p.length!==3||p.some(z=>!z)) return b('خطوة ناقصة '+q.slice(0,30)); const i=s.x.indexOf(p[0]); if(i<0) b('عبارة غير موجودة «'+p[0]+'»'); if(at.some(z=>i<z[1]&&i+p[0].length>z[0])) b('عبارتان متداخلتان'); at.push([i,i+p[0].length]);
    X.parse(p[2]).forEach(f=>{ if(!V.has(f[0])) b('فعل مجهول '+f[0]); if(/^t?face$/.test(f[0])&&!E[f[1][0]]) b('وجه مجهول '+f[1]); }); });
  const seen=new Set(); s.g.split('/').forEach(g=>{ const m=g.match(/^([a-z]+) (.+)$/); if(!m) return b('مجموعة '+g); [...m[1]].forEach(c=>{ if(!D.who[c]) b('رمز '+c); if(seen.has(c)) b('مكرر '+c); seen.add(c); }); });
  Object.keys(s.w).forEach(k=>{ if(!D.ideas[k]) b('فكرة '+k); }); });
Object.values(D.who).forEach(w=>{ if(!E[w[0]]) bad.push('شخصية '+w[0]); }); const miss=[]; for(let n=1;n<=420;n++) if(!cov.has(n)) miss.push(n); if(miss.length) bad.push('فصول بلا محطة: '+miss);
console.log(`محطات ${D.st.length} · خطوات ${ns} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
