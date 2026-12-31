/* يفحص بيانات الفصول والحلقات: node scripts/check_media.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; eval(fs.readFileSync(path.join(R,'media_data.js'),'utf8'));
const E=JSON.parse(fs.readFileSync(path.join(R,'data/entities.json'),'utf8')), M=window.MEDIA, bad=[], ok=(c,m)=>{ if(!c) bad.push(m); }, up=(L,n)=>L.forEach((d,i)=>{ ok(/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d)),n+' تاريخ '+(i+1)+': '+d); if(i&&L[i-1]>d) bad.push(n+' ترتيب '+(i+1)); });
ok(M.c.length===420&&M.pg.length===420,'420 فصلاً'); ok(M.e.length===148,'148 حلقة'); ok(M.v.length===40,'40 مجلداً'); up(M.c,'فصل'); up(M.e,'حلقة'); up(M.v.slice(1),'مجلد'); ok(M.pg.every(p=>p>=5&&p<=60),'صفحات');
const seen=new Set(); for(let n=1;n<=148;n++){ const e=E[`Episode ${n} (2011)`]; ok(e&&e.ar&&e.ar.t,'حلقة '+n); (e.adapted||[]).forEach(c=>{ ok(E['Chapter '+c],'فصل مجهول '+c); seen.add(c); }); }
for(let n=1;n<=420;n++){ const e=E['Chapter '+n]; ok(e&&e.ar&&e.ar.t&&/ — /.test(e.ar.n),'فصل '+n); if(n<=339) ok(seen.has(n),'فصل بلا حلقة '+n); else ok(!seen.has(n),'فصل بعد نهاية الأنمي له حلقة '+n); const v=e.f['volume number']; if(v&&M.v[+v.t]) ok(M.v[+v.t]>=M.c[n-1],`المجلد ${v.t} قبل فصله ${n}`); }
Object.keys(M.sp).forEach(k=>ok(E[k],'خاص '+k)); ok(Object.values(E).filter(e=>e.ty==='chapter').length===420+Object.keys(M.sp).length,'عدد الفصول');
console.log(`فصول ${M.c.length} · حلقات ${M.e.length} · مجلدات ${M.v.length} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
