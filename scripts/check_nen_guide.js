/* يفحص بيانات موسوعة النن التفاعلية: node scripts/check_nen_guide.js
   كل مدخل في lore.json له بيانات، ومشهده معرّف، وعبارات الربط موجودة في نصه، والشخصيات والروابط صحيحة. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; global.document={};
const rd=f=>fs.readFileSync(path.join(R,f),'utf8'); eval(rd('nen_guide_data.js')); eval(rd('nen_scenes.js'));
const N=JSON.parse(rd('data/lore.json')).nen, G=window.NEN_GUIDE, S=window.NEN_SCENES, bad=[], ids=new Set(N.entries.map(e=>e.id));
for(const e of N.entries){ const g=G[e.id]; if(!g){ bad.push(e.id+': بلا بيانات'); continue; } if(!g.g) bad.push(e.id+': بلا خلاصة'); if(!S[g.sc]){ bad.push(e.id+': مشهد غير معروف '+g.sc); continue; }
  const sc=S[g.sc](g), keys=new Set([...Object.keys(sc.S),...(g.items||[]).map(i=>i[0])]); if(typeof sc.say(sc.S)!=='string') bad.push(e.id+': say');
  (g.l||[]).forEach(([t,p])=>{ if(!e.text.includes(t)) bad.push(e.id+': عبارة غير موجودة «'+t+'»'); Object.keys(p).forEach(k=>{ if(!keys.has(k)) bad.push(e.id+': مفتاح مجهول '+k); }); });
  (g.mix||[]).forEach(m=>{ if(Array.isArray(m)&&!ids.has(m[0])) bad.push(e.id+': رابط مجهول '+m[0]); }); }
Object.keys(G).forEach(k=>{ if(!ids.has(k)) bad.push('بيانات بلا مدخل: '+k); });
console.log(`مداخل ${N.entries.length} · مشاكل ${bad.length}`); bad.forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
