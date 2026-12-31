// دقة حقيقية بترك حلقة خارجاً على تسميات الفريق. الاستخدام: node scripts/person_loo.js
const log=console.log; console.log=()=>{}; const {M,EP,get,wk,L}=require('./person_team_eval.js'); console.log=log;
const all=M.buildRefs(L,get), T=[]; 
for(const E of L){ const R=all.filter(r=>r.E!==E), seen=new Set(R.map(r=>r.id)), g={}; for(let i=0;i<E.N;i++) if(get(E,i))(g[E.k[i]]=g[E.k[i]]||[]).push(i);
  const P=Object.keys(g).map(k=>{ const c={}; g[k].forEach(i=>{const y=get(E,i);c[y]=(c[y]||0)+1;}); const y=Object.keys(c).sort((a,b)=>c[b]-c[a])[0]; return {n:g[k].length,pure:c[y],y,known:seen.has(y),p:M.score(E,g[k],R,wk(E.n),null)}; }); T.push(...P);
  const kn=P.filter(o=>o.known&&o.y[0]!=='#'), nw=P.filter(o=>!o.known); log('ح'+E.n,'مجموعات',P.length,'نقاء',(P.reduce((a,o)=>a+o.pure,0)/P.reduce((a,o)=>a+o.n,0)).toFixed(2),'| شخصيات معروفة',kn.filter(o=>o.p.id===o.y).length+'/'+kn.length,'(لقطات',(kn.filter(o=>o.p.id===o.y).reduce((a,o)=>a+o.n,0)/Math.max(1,kn.reduce((a,o)=>a+o.n,0))).toFixed(2)+')','| جديدة وُسمت جديدة',nw.filter(o=>o.p.novel).length+'/'+nw.length); }
for(const th of [.4,.5,.6,.7,.8,.9]){ const s=T.filter(o=>o.p.id[0]!=='#'&&o.p.c>=th), h=s.filter(o=>o.p.id===o.y); log('ترجيح ≥'+th,h.length+'/'+s.length,(h.length/s.length).toFixed(2),'لقطات',(h.reduce((a,o)=>a+o.n,0)/s.reduce((a,o)=>a+o.n,0)).toFixed(2)); }
const t0=Date.now(), c=M.calibrate(L,M.capRefs(all),wk); log('زمن',Date.now()-t0,'مللي ث'); log('معايرة الصفحة',c.n,c.acc.toFixed(2),'عتبة',c.thr&&c.thr.toFixed(2),'عدد',c.cnt);
