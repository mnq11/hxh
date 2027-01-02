/* عرض تفاعلي لأقسام صفحة الشخصية: ملف النن، بيانات السجل، الأقارب، العلاقات، ذات الصلة.
   يعيد ترتيب ما رسمه app.js وlore.js دون تغيير بياناته. يستدعيه charpage.js. */
(function(){
'use strict';
const HEX = ['Enhancement','Transmutation','Conjuration','Specialization','Manipulation','Emission'];
const veiled = n => !!n.closest('.ux-veil,.ux-veil-in');
const el = (tag, cls, html) => { const n = document.createElement(tag); if(cls) n.className = cls; if(html!=null) n.innerHTML = html; return n; };
const idOf = a => { const m = /#\/e\/([^?]+)/.exec(a.getAttribute('href')||''); try{ return m && decodeURIComponent(m[1]); }catch(_){ return null; } };
const face = id => { const X = window.HXH_CTX, x = X.E[id]; return x ? `<span class="cs-face" aria-hidden="true">${X.avatar(x)}</span>` : ''; };

/* شرائح تصفية: تُظهر مجموعة واحدة أو الكل */
function filterBar(names, onPick, label){
  const bar = el('div','cs-filters'); bar.setAttribute('role','group'); bar.setAttribute('aria-label',label);
  [['',"الكل"]].concat(names.map(n=>[n,n])).forEach(([v,t],i)=>{
    const b = el('button','chip'+(i?'':' on')); b.type='button'; b.textContent=t; b.setAttribute('aria-pressed',!i);
    b.onclick = ()=>{ bar.querySelectorAll('button').forEach(o=>{ o.classList.toggle('on',o===b); o.setAttribute('aria-pressed',o===b); }); onPick(v); };
    bar.append(b);
  });
  return bar;
}

/* ───── ملف النن: سداسي الأنواع وبطاقات القدرات ───── */
const efficiency = (own, other) => {
  const s = HEX.indexOf('Specialization'), j = HEX.indexOf(other), i = HEX.indexOf(own);
  if(j===s && i!==s) return 0;
  const d = Math.abs(i-j); return 100 - 20*Math.min(d, 6-d);
};
function hexagon(own){
  const X = window.HXH_CTX, C = 150, R = 96;
  const pt = (k, r) => { const a = (k*60-90)*Math.PI/180; return [C+Math.cos(a)*r, C+Math.sin(a)*r]; };
  const poly = f => HEX.map((t,k)=>pt(k, f(t,k)).map(v=>v.toFixed(1)).join(',')).join(' ');
  const wrap = el('div','cs-hex', `<svg viewBox="0 0 300 300" role="group" aria-label="سداسي أنواع النن">
    ${[1,.66,.33].map(f=>`<polygon class="cs-grid" points="${poly(()=>R*f)}"/>`).join('')}
    <polygon class="cs-area" points="${poly(t=>R*efficiency(own,t)/100)}"/>
    ${HEX.map((t,k)=>{ const [x,y]=pt(k,R), [lx,ly]=pt(k,R+30); return `<g class="cs-v" tabindex="0" role="button" data-t="${t}" aria-label="${X.NEN_AR[t]} ${efficiency(own,t)}%" style="--v:${X.NEN_COLOR[t]}"><circle cx="${x}" cy="${y}" r="${t===own?11:7}"/><text x="${lx}" y="${ly}">${X.NEN_AR[t]}</text><text class="cs-pc" x="${lx}" y="${ly+16}">${efficiency(own,t)}%</text></g>`; }).join('')}
  </svg><p class="cs-say" aria-live="polite"></p>`);
  const say = wrap.querySelector('.cs-say');
  const pick = t => {
    const info = (X.C.nen_types||{})[t], v = efficiency(own,t);
    wrap.querySelectorAll('.cs-v').forEach(g=>g.classList.toggle('on',g.dataset.t===t));
    say.innerHTML = `<b style="--v:${X.NEN_COLOR[t]}">${X.NEN_AR[t]}</b> ${t===own?'نوعه الأصلي':v?`أقصى إتقان له ${v}%`:'لا يمكنه تعلّمه'}${info?`<br><span class="muted">${X.esc(info.desc)}</span>`:''}`;
  };
  wrap.querySelectorAll('.cs-v').forEach(g=>{ g.onclick=()=>pick(g.dataset.t); g.onkeydown=ev=>{ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pick(g.dataset.t); } }; });
  pick(own);
  return wrap;
}
function nen(root, e){
  const box = root.querySelector('#nen .nenprof'); if(!box || box.dataset.cs || veiled(box)) return;
  box.dataset.cs = 1;
  if(HEX.includes(e.nen)){
    const first = box.firstElementChild, top = el('div','cs-nentop');
    box.prepend(top); const about = el('div','cs-about'); if(first) about.append(first);
    about.append(el('p','muted relnote','الأرقام قاعدة سداسي النن في القصة: أقصى ما يبلغه صاحب النوع في كل نوع آخر. اضغط رأساً لشرحه.'));
    top.append(about, hexagon(e.nen));
  }
  const cards = [...box.querySelectorAll(':scope > .abil')]; if(!cards.length) return;
  const grid = el('div','cs-abils'); cards[0].before(grid); grid.append(...cards);
  const types = c => [...c.querySelectorAll('.tag.nen')].map(t=>t.textContent.trim());
  const all = [...new Set(cards.flatMap(types))];
  if(all.length>1) grid.before(filterBar(all, v=>cards.forEach(c=>c.hidden = v && !types(c).includes(v)), 'تصفية القدرات حسب النوع'));
  cards.forEach(c=>{ const t = c.querySelector('.tag.nen'); if(t && t.style.background) c.style.setProperty('--v', t.style.background);
    const p = c.querySelector(':scope > p'); if(!p || p.textContent.length<170) return;
    p.classList.add('cs-clamp'); const b = el('button','cs-more','المزيد'); b.type='button'; b.setAttribute('aria-expanded','false');
    b.onclick = ()=>{ const open = !p.classList.toggle('cs-clamp'); b.textContent = open?'أقل':'المزيد'; b.setAttribute('aria-expanded',open); }; p.after(b); });
}

/* ───── بيانات السجل: بطاقة هوية ثم مجموعات ───── */
const IDENT = ['الجنس','العمر','الطول','الوزن','تاريخ الميلاد','فصيلة الدم','العينان','الشعر','الحالة','نوع النن'];
const GROUPS = [['الانتماء والمهنة', /انتماء|مهنة|قائد|أعضاء/], ['الظهور والقدرات', /ظهور|قدرات|صوت|مؤد/], ['معلومات أخرى', /./]];
function data(root){
  const table = root.querySelector('#data > table.kv'); if(!table || veiled(table)) return;
  const rows = [...table.rows].map(r=>({k:r.cells[0].textContent.trim(), td:r.cells[1]})).filter(r=>r.td);
  const wrap = el('div','cs-data');
  const list = (items, cls) => { const dl = el('dl', cls); items.forEach(r=>{ const d=el('div'), dd=el('dd'); d.append(el('dt',null,window.HXH_CTX.esc(r.k))); dd.append(...r.td.childNodes); d.append(dd); dl.append(d); }); return dl; };
  const ident = rows.filter(r=>IDENT.includes(r.k)); let rest = rows.filter(r=>!IDENT.includes(r.k));
  if(ident.length) wrap.append(list(ident,'cs-ident'));
  const cols = el('div','cs-cols');
  GROUPS.forEach(([name,re])=>{ const mine = rest.filter(r=>re.test(r.k)); rest = rest.filter(r=>!re.test(r.k));
    if(mine.length){ const s = el('div','cs-group', `<h3>${name}</h3>`); s.append(list(mine,'cs-list')); cols.append(s); } });
  wrap.append(cols); table.replaceWith(wrap);
}

/* ───── الأقارب: شجرة من ثلاثة أجيال ───── */
/* 0 أكبر · 1 الجيل نفسه · 2 أصغر · 3 غير محدد. تسميات KIN_AR العربية، وبعضها يبقى بالإنجليزية */
const gen = l => /^(قريب$|قرابة غير|الحالة غير|متوفّى)/.test(l) ? 3
  : /^(الأب|الأم|الجد|جد|عم|خال)|grand(father|mother|parent)|^(great(?!.*(son|daughter|child))|uncle|aunt)/i.test(l) ? 0
  : /^ابن\/ابنة عم/.test(l) ? 1 : /^(ابن|ابنة|حفيد)|grand(son|daughter|child)/i.test(l) ? 2 : 1;
function kin(root, e){
  const table = root.querySelector('#kin > table.kv'); if(!table || veiled(table)) return;
  const people = []; [...table.rows].forEach(r=>{ const label = r.cells[0].textContent.trim();
    r.cells[1] && r.cells[1].querySelectorAll('a[href^="#/e/"]').forEach(a=>{ const id=idOf(a); if(id) people.push({id,label,name:a.textContent.trim(),href:a.getAttribute('href'),g:gen(label)}); }); });
  if(!people.length || people.length < table.rows.length) return;   // قريب بلا سجل: يبقى الجدول كاملاً
  const X = window.HXH_CTX, node = p => `<li><a href="${p.href}">${face(p.id)}<b>${X.esc(p.name)}</b><small>${X.esc(p.label)}</small></a></li>`;
  const row = (g, title) => { const list = people.filter(p=>p.g===g); return list.length||g===1 ? `<div class="cs-gen"><span>${title}</span><ul>${g===1?`<li class="cs-me">${face(e.id)}<b>${X.esc(X.title(e))}</b></li>`:''}${list.map(node).join('')}</ul></div>` : ''; };
  table.replaceWith(el('div','cs-tree', row(0,'الجيل الأكبر')+row(1,'الجيل نفسه')+row(2,'الجيل الأصغر')+row(3,'أقارب آخرون')));
}

/* ───── العلاقات: تصفية حسب النوع وبطاقات بصور ───── */
function rel(root){
  const sec = root.querySelector('#rel'); if(!sec || sec.dataset.cs || veiled(sec)) return;
  sec.dataset.cs = 1;
  const acts = [...sec.querySelectorAll(':scope > .rel-act')];
  if(acts.length){ const bar = el('div','cs-acts'); acts[0].before(bar); bar.append(...acts); }
  const groups = [...sec.querySelectorAll(':scope > h3')].map(h=>{ const chips = h.nextElementSibling, g = el('div','cs-rgroup'); h.before(g); g.append(h, chips); g.dataset.n = h.firstChild.textContent.trim(); return g; });
  if(!groups.length) return;
  const wrap = el('div','cs-rels'); groups[0].before(wrap); wrap.append(...groups);
  const names = [...new Set(groups.map(g=>g.dataset.n))];
  if(names.length>1) wrap.before(filterBar(names, v=>groups.forEach(g=>g.hidden = !!v && g.dataset.n!==v), 'تصفية العلاقات حسب النوع'));
  // صور للروابط التي لم يضف إليها الموقع صورة
  setTimeout(()=>wrap.querySelectorAll('a.chip').forEach(a=>{ const id=idOf(a); if(id && !a.querySelector('img,.th,.cs-face')) a.insertAdjacentHTML('afterbegin', face(id)); }), 400);
}

/* ───── شخصيات ذات صلة ───── */
function related(root){
  const grid = root.querySelector('#related .relgrid'); if(!grid || grid.classList.contains('cs-related') || veiled(grid)) return;
  grid.classList.add('cs-related');
  grid.querySelectorAll('a').forEach(a=>{ const id=idOf(a); if(!id) return; const t = el('span','cs-txt'); t.append(...a.childNodes); a.insertAdjacentHTML('afterbegin', face(id)); a.append(t); });
}

window.HXH_CHARSECTIONS = Object.assign(function(root, e){
  [data, kin, rel, related].forEach(f=>{ try{ f(root, e); }catch(err){ console.error(err); } });
  // ملف النن يصل لاحقاً (lore.js يحمّل بياناته)
  const slot = root.querySelector('#nenprof'); if(!slot) return;
  const run = ()=>{ if(!slot.querySelector('.nenprof')) return false; try{ nen(root, e); }catch(err){ console.error(err); } return true; };
  if(!run()){ const mo = new MutationObserver(()=>{ if(run()) mo.disconnect(); }); mo.observe(slot, {childList:true}); }
}, {data});
})();
