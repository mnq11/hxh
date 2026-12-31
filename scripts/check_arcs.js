/* يفحص بيانات صفحات الأركات: node scripts/check_arcs.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); ['nen_scenes.js','ability_scenes.js','arcs_data.js','story_data.js'].forEach(f=>eval(rd(f)));
const E=JSON.parse(rd('data/entities.json')), C=JSON.parse(rd('data/content.json')), A=window.ARCS, X=window.ABILITY_SCENE, V=new Set(X.VERBS), bad=[]; let sc=0;
const RG=[[1,43],[44,63],[64,119],[120,185],[186,318],[319,339],[340,420]], O=Object.keys(C.arcs).sort((a,b)=>C.arcs[a].n-C.arcs[b].n);
const fx=(b,s)=>{ sc++; X.parse(s.replace(/(^| )\+t( |$)/,' ')).forEach(f=>{ if(!V.has(f[0])) b('فعل مجهول '+f[0]); if(/^t?face$/.test(f[0])&&!E[f[1][0]]) b('وجه مجهول '+f[1]); }); };
O.forEach((id,i)=>{ const a=A[id], b=m=>bad.push(id+': '+m), who=u=>{ if(!E[u]) b('لا كيان '+u); }, ch=c=>{ [].concat(c).forEach(n=>{ if(n<RG[i][0]||n>RG[i][1]) b('فصل خارج الأرك '+n); }); }; if(!a) return b('لا بيانات');
  if(C.arcs[id].summary!==a.x) b('الملخص في content.json مختلف'); const at=[];
  a.s.forEach(q=>{ const p=q.split('§'); if(p.length!==3||p.some(z=>!z)) return b('خطوة ناقصة '+q.slice(0,30)); const k=a.x.indexOf(p[0]); if(k<0) b('عبارة غير موجودة «'+p[0]+'»'); if(at.some(z=>k<z[1]&&k+p[0].length>z[0])) b('عبارتان متداخلتان'); at.push([k,k+p[0].length]); fx(b,p[2]); });
  if(a.io.length!==4) b('أربع شخصيات'); a.io.forEach(q=>{ const p=q.split('§'); if(p.length!==5||p.some(z=>!z)) return b('قبل/بعد ناقص '+p[0]); who(p[0]); fx(b,p[2]); fx(b,p[4]); });
  const p=a.p, up=(L,n)=>L.forEach((d,j)=>{ if(j&&Object.keys(L[j-1].x).some(k=>!d.x[k])) b('حالة ضاعت في '+d.t); if(Object.keys(d.x).some(k=>!n[k]&&!n[k-1])) b('عضو مجهول'); });
  if(p.k==='funnel'){ p.who.forEach(who); p.st.forEach(s=>{ ch(s.c); if(s.e) who(s.e); }); }
  if(p.k==='spider'){ if(p.m.length!==13) b('13 عضواً'); p.m.forEach(m=>who(m[0])); p.day.forEach(d=>{ ch(d.c); if(13-Object.keys(d.x).length!==d.n) b('عدد '+d.t); Object.keys(d.x).forEach(k=>{ if(!p.m[k][2]) b('لا مصير '+k); }); }); up(p.day,p.m); }
  if(p.k==='binder'){ const c=Object.values(E).filter(e=>e.ty==='card'); if(c.length!==100) b('100 بطاقة'); Object.keys(p.key).forEach(n=>{ if(!c.some(e=>+e.f.number.t.slice(1)===+n)) b('بطاقة '+n); }); }
  if(p.k==='duel') p.v.forEach((v,j)=>{ who(v.a); who(v.b); ch(v.c); fx(b,v.f); if(!/^[ab-]$/.test(v.w)||!v.r||!v.x) b('مواجهة '+j); });
  if(p.k==='ballot'){ Object.values(p.nm).forEach(who); p.r.forEach((r,j)=>{ if(r.v+r.b+r.a!==r.e) b(`جولة ${j+1}: ${r.v}+${r.b}+${r.a}≠${r.e}`); const s=Object.values(r.o).reduce((x,y)=>x+y,0); if(s>r.v) b('أصوات أكثر من الناخبين '+(j+1)); if(j>6&&s!==r.v) b('مجموع '+(j+1)); }); }
  if(p.k==='prince'){ if(p.m.length!==14) b('14 أميراً'); p.m.forEach(m=>{ who(m.u); who(m.q); if(m.g) who(m.g); if(!p.q[m.q]) b('ملكة '+m.q); fx(b,m.f); }); p.day.forEach(d=>{ ch(d.c); Object.keys(d.x).forEach(k=>{ if(!p.m[k-1].z) b('لا مصير '+k); }); }); up(p.day,p.m); }
});
for(let n=1;n<=420;n++) if(!(E['Chapter '+n]||{}).ar||!E['Chapter '+n].ar.t) bad.push('فصل بلا ملخص '+n);
console.log(`أركات ${O.length} · مشاهد ${sc} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
