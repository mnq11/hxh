import json,re,base64,cv2,csv,numpy as np,html
im=json.load(open('data/images.json')); man=json.load(open('assets/images/manifest.json'))
R=json.load(open('content/ANIME/clip_scores.json'))
def key(u):
    m=re.search(r'/images/([^/]+/[^/]+/[^/?]+)',u); return m.group(1) if m else None
def b64(img,q=70):
    ok,b=cv2.imencode('.jpg',img,[cv2.IMWRITE_JPEG_QUALITY,q]); return 'data:image/jpeg;base64,'+base64.b64encode(b).decode()
def portrait(cid):
    best=None
    for x in im.get(cid,[]):
        k=key(x['o'])
        if k in man:
            if best is None or x['l']=='2011': best=(x,k)
    if not best: return ''
    a=cv2.imread('assets/images/o/'+man[best[1]][0],cv2.IMREAD_UNCHANGED)
    if a is None: return ''
    if a.ndim==3 and a.shape[2]==4:
        al=a[:,:,3:4]/255.0; a=(a[:,:,:3]*al+235*(1-al)).astype(np.uint8)
    elif a.ndim==2: a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
    h,w=a.shape[:2]; s=160/max(h,w); return b64(cv2.resize(a,(max(1,int(w*s)),max(1,int(h*s)))))
PC={}
cards=[]
for r in R:
    e=int(r['episode']); cid=r['id']
    if cid not in PC: PC[cid]=portrait(cid)
    fr=''
    if r['best_time']!='':
        img=cv2.imread(f"content/ANIME/clip_review_frames/E{e:03d}_{r['best_time']}.jpg")
        if img is not None:
            h,w=img.shape[:2]; x0=(0,(w-h)//2,w-h)[int(r['best_crop'])]
            cv2.rectangle(img,(x0,0),(x0+h-1,h-1),(0,200,255),3); fr=b64(img,68)
    cards.append(dict(e=e,id=cid,n=r['arabic_name'],note=r['note'],z=r['clip_z'],s=r['clip_score'],t=r['best_time'],p=PC[cid],f=fr))
data=json.dumps(cards,ensure_ascii=False)
page='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>مراجعة ظهور الشخصيات بالإطارات</title>
<style>body{font:15px/1.6 system-ui,Tahoma,sans-serif;margin:0;background:#14161c;color:#e8eaf0}
header{position:sticky;top:0;background:#1d2029;padding:10px 16px;z-index:5;display:flex;gap:12px;flex-wrap:wrap;align-items:center;border-bottom:1px solid #333}
button,select{font:inherit;padding:4px 10px;border-radius:6px;border:1px solid #556;background:#262a36;color:#e8eaf0;cursor:pointer}
h2{margin:18px 16px 6px;font-size:17px;color:#9ab}
.card{display:flex;gap:14px;align-items:center;margin:6px 16px;padding:8px;background:#1d2029;border-radius:8px;border-right:5px solid #444}
.card.y{border-right-color:#3c9d5d}.card.n{border-right-color:#c4504d}.card.u{border-right-color:#c9a13c}
.card img{height:150px;border-radius:6px;background:#fff}.card .ph{height:150px;width:110px;display:flex;align-items:center;justify-content:center;color:#778;background:#262a36;border-radius:6px;font-size:12px}
.m{flex:1;min-width:190px}.nm{font-size:17px;font-weight:600}.sub{color:#9aa;font-size:13px}.sc{direction:ltr;display:inline-block;margin-top:4px;font-size:13px;color:#cde}
a{color:#7cb7ff}</style>
<header><b>مراجعة الأسماء غير المؤكَّدة بالإطارات</b><select id=f><option value=all>كل الأسماء</option><option value=todo>بلا حكم بعد</option><option value=hi>الدرجة العالية (z ≥ 1)</option></select>
<select id=o><option value=ep>ترتيب الحلقات</option><option value=z>الأعلى درجة أولاً</option></select><span id=cnt></span><button id=ex>تصدير الأحكام CSV</button><span style="color:#9aa;font-size:13px">الإطار الأصفر يبيّن المنطقة التي طابقت صورة الشخصية. الدرجة إشارة ترتيب لا حكم.</span></header>
<main id=m></main>
<script>
const D=__DATA__;let V={};try{V=JSON.parse(localStorage.getItem('hxh_clip_v')||'{}')}catch(e){}
const K=d=>d.e+'|'+d.id;
function save(){try{localStorage.setItem('hxh_clip_v',JSON.stringify(V))}catch(e){}}
function draw(){const f=document.getElementById('f').value,o=document.getElementById('o').value;
let L=D.filter(d=>f=='all'||(f=='todo'&&!V[K(d)])||(f=='hi'&&d.z!==''&&d.z>=1));
if(o=='z')L=L.slice().sort((a,b)=>(b.z===''?-9:b.z)-(a.z===''?-9:a.z));
let h='',last=-1;L.forEach(d=>{if(o=='ep'&&d.e!==last){h+=`<h2>الحلقة ${d.e}</h2>`;last=d.e}
const v=V[K(d)]||'';h+=`<div class="card ${v=='نعم'?'y':v=='لا'?'n':v?'u':''}" data-k="${K(d)}"><div class=m><div class=nm>${d.n}</div><div class=sub>${d.id}${o=='z'?' · حلقة '+d.e:''}${d.note?'<br>'+d.note:''}</div>
<div class=sc>${d.s!==''?'score '+d.s+' · z '+d.z+' · @'+Math.floor(d.t/60)+':'+String(Math.floor(d.t%60)).padStart(2,'0'):'لا توجد صورة مرجعية'}</div><br>
${d.t!==''?`<a target=_blank href="http://localhost:8000/site/#/watch/${d.e}/${Math.floor(d.t)}">افتح اللحظة في المشغل</a>`:''}<br>
<select>${['','نعم','لا','غير متأكد'].map(x=>`<option ${x==v?'selected':''}>${x}</option>`).join('')}</select></div>
${d.p?`<img src="${d.p}" title="صورة الويكي">`:'<div class=ph>بلا صورة</div>'}${d.f?`<img src="${d.f}" title="أفضل إطار">`:'<div class=ph>بلا إطار</div>'}</div>`});
document.getElementById('m').innerHTML=h;document.getElementById('cnt').textContent=L.length+' / '+D.length+' · حُكم عليها: '+Object.values(V).filter(x=>x).length}
document.addEventListener('change',e=>{const c=e.target.closest('.card');if(c&&e.target.tagName=='SELECT'){V[c.dataset.k]=e.target.value;save();c.className='card '+(e.target.value=='نعم'?'y':e.target.value=='لا'?'n':e.target.value?'u':'')}else if(e.target.id=='f'||e.target.id=='o')draw()});
document.getElementById('ex').onclick=()=>{let s='\\ufeffepisode,id,arabic_name,note,verdict_yes_no_unsure\\n';D.forEach(d=>{s+=[d.e,d.id,d.n,d.note||'',V[K(d)]||''].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')+'\\n'});
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/csv'}));a.download='unconfirmed_characters_reviewed.csv';a.click()};
draw();
</script></html>'''
open('content/ANIME/clip_review.html','w',encoding='utf-8').write(page.replace('__DATA__',data))
# also update CSV with extra columns (new file; original untouched)
with open('content/ANIME/unconfirmed_characters_scored.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f); w.writerow(['episode','id','arabic_name','note','clip_score','clip_z','best_time_sec','verdict_yes_no_unsure'])
    for r in R: w.writerow([r['episode'],r['id'],r['arabic_name'],r['note'],r['clip_score'],r['clip_z'],r['best_time'],''])
import os; print(len(cards),os.path.getsize('content/ANIME/clip_review.html')//1024,'KB')
