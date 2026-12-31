/* يفحص بيانات معرض الصور: node scripts/check_gallery.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','site'); global.window={}; eval(fs.readFileSync(path.join(R,'gallery_data.js'),'utf8'));
const E=JSON.parse(fs.readFileSync(path.join(R,'data/entities.json'),'utf8')), G=window.GALLERY, bad=[]; let n=0, p=0;
Object.values(E).forEach(e=>{ const L=e.im||[]; if(!L.length) return; const g=(G[e.id]||'').split(' '); if(g.length!==L.length) return bad.push(e.id+': '+L.length+' صور و'+g.length+' أبعاد'); g.forEach(v=>{ n++; if(!/^\d+[roy\gbpkdwx]$/.test(v)||parseInt(v,10)<5) bad.push(e.id+': '+v); }); if(['2011','Manga'].every(l=>L.some(i=>i.l===l))) p++; });
Object.keys(G).forEach(k=>{ if(!E[k]) bad.push('سجل مجهول '+k); }); console.log(`صور ${n} · أزواج مانغا وأنمي ${p} · مشاكل ${bad.length}`); bad.slice(0,30).forEach(b=>console.log(' - '+b)); process.exit(bad.length?1:0);
