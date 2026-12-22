/* علامات التقدّم داخل القوائم: «✓» على الفصل المقروء و«▶» على الحلقة المشاهَدة، وزر لتعليم السجل يدوياً. */
(function(){
'use strict';
const D=document, X=()=>window.HXH_CTX, LS=window.localStorage;
const get=(k,d)=>{ try{ const v=LS.getItem(k); return v==null?d:JSON.parse(v); }catch(_){ return d; } };
const set=(k,v)=>{ try{ LS.setItem(k,JSON.stringify(v)); }catch(_){} };
const RCH=/^#\/e\/Chapter(?:%20|\s)(\d+)$/, REP=/^#\/e\/Episode(?:%20|\s)(\d+)(?:%20|\s)\(2011\)$/;
let busy=false, tmr=0;
const kind=h=>{ let m=RCH.exec(h); if(m) return ['ch',+m[1]]; m=REP.exec(h); return m?['ep',+m[1]]:null; };

async function decorate(){
  if(busy||!window.HXH_PROGRESS) return; busy=true;
  try{
    const S=await window.HXH_PROGRESS.sets(); const root=D.getElementById('app')||D.querySelector('main'); if(!root) return;
    root.querySelectorAll('a[href^="#/e/Chapter"],a[href^="#/e/Episode"]').forEach(a=>{
      const k=kind(a.getAttribute('href')||''); if(!k) return;
      const on=k[0]==='ch'?S.read.has(k[1]):S.watched.has(k[1]);
      const mk=a.querySelector(':scope>.mk');
      if(on&&!mk){ const i=D.createElement('i'); i.className='mk'; i.textContent=k[0]==='ch'?'✓':'▶'; i.title=k[0]==='ch'?'مقروء':'مشاهَدة'; i.setAttribute('role','img'); i.setAttribute('aria-label',i.title); a.appendChild(i); }
      else if(!on&&mk) mk.remove();
    });
    toggle(S);
  }finally{ busy=false; }
}

/* زر التعليم اليدوي في صفحة الفصل أو الحلقة (لمن قرأ أو شاهد خارج الموقع) */
function toggle(S){
  const k=kind(location.hash.split('?')[0]); if(!k) return;
  const row=D.querySelector('#app .ux-acts'); if(!row){ clearTimeout(tmr); tmr=setTimeout(()=>decorate(),400); return; }
  const isCh=k[0]==='ch', n=k[1], on=isCh?S.read.has(n):S.watched.has(n);
  let b=row.querySelector('.mk-tg');
  const txt=on?(isCh?'مقروء ✓':'مشاهَدة ✓'):(isCh?'علّمه مقروءاً':'علّمها مشاهَدة');
  if(!b){
    b=D.createElement('button'); b.type='button'; b.className='ux-btn mk-tg'; row.appendChild(b); b.appendChild(D.createElement('span'));
    b.addEventListener('click',()=>{
      const dk=isCh?'hxh_rd_done':'hxh_w_done', d=get(dk,{}); const cur=b.getAttribute('aria-pressed')==='true';
      if(cur){ delete d[n]; if(isCh){ set('hxh_rd_max_'+n,0); set('hxh_rd_p_'+n,0); } else set('hxh_w_p_'+n,0); } else d[n]=1;
      set(dk,d); decorate();
    });
  }
  b.setAttribute('aria-pressed',on); b.title=on?'اضغط لإلغاء العلامة':'يُحفظ في هذا المتصفح ويظهر في صفحة «تقدّمنا»'; b.firstChild.textContent=txt;
}

D.addEventListener('hxh:render',()=>{ clearTimeout(tmr); tmr=setTimeout(()=>decorate().catch(()=>{}),120); });
D.addEventListener('click',ev=>{ if(ev.target.closest&&ev.target.closest('button,summary')){ clearTimeout(tmr); tmr=setTimeout(()=>decorate().catch(()=>{}),400); } },true);
window.addEventListener('storage',()=>decorate().catch(()=>{}));
})();
