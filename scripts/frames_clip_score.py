import csv,json,re,glob,os,numpy as np
im=json.load(open('data/images.json')); man=json.load(open('assets/images/manifest.json'))
S=json.load(open('content/ANIME/speakers.json'))['episodes']
rows=list(csv.DictReader(open('content/ANIME/unconfirmed_characters.csv',encoding='utf-8-sig')))
import cv2,onnxruntime as ort
def key(u):
    m=re.search(r'/images/([^/]+/[^/]+/[^/?]+)',u); return m.group(1) if m else None
sess=ort.InferenceSession('content/ANIME/clip_cache/model.onnx',providers=['CPUExecutionProvider'])
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32)
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def pad(a):
    h,w=a.shape[:2]; s=max(h,w); c=np.full((s,s,3),200,np.uint8); c[(s-h)//2:(s-h)//2+h,(s-w)//2:(s-w)//2+w]=a; return c
def portrait_embs(cid):
    out=[]
    for x in im.get(cid,[]):
        k=key(x['o'])
        if k in man:
            a=cv2.imread('assets/images/o/'+man[k][0],cv2.IMREAD_UNCHANGED)
            if a is None: continue
            if a.ndim==3 and a.shape[2]==4:
                al=a[:,:,3:4]/255.0; a=(a[:,:,:3]*al+200*(1-al)).astype(np.uint8)
            elif a.ndim==2: a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
            out.append(prep(pad(a)))
    if not out: return None
    o=sess.run(None,{'pixel_values':np.stack(out)})[0]; return o/np.linalg.norm(o,axis=1,keepdims=True)
ids=sorted({r['id'] for r in rows})
P={i:portrait_embs(i) for i in ids}
scan={}
for f in glob.glob('content/ANIME/clip_scan/E*.npz'):
    d=np.load(f); scan[int(os.path.basename(f)[1:4])]=(d['T'],d['FE'].astype(np.float32))
print('scanned',len(scan),'ids',len(ids),'with portrait',sum(v is not None for v in P.values()))
# per (episode,char): max sim over frames/crops
best={}
for i in ids:
    if P[i] is None: continue
    for e,(T,FE) in scan.items():
        s=np.einsum('fcd,rd->fcr',FE,P[i]).max(2)   # f x crops
        fi,ci_=np.unravel_index(s.argmax(),s.shape)
        best[(e,i)]=(float(s.max()),float(T[fi]),int(ci_))
# per-character reference distribution across scanned episodes
dist={}
for i in ids:
    v=[best[(e,i)][0] for e in scan if (e,i) in best]
    if v: dist[i]=(np.mean(v),np.std(v)+1e-6)
out=[]
for r in rows:
    e=int(r['episode']); i=r['id']; b=best.get((e,i))
    if not b: out.append({**r,'clip_score':'','clip_z':'','best_time':'','best_crop':''}); continue
    z=(b[0]-dist[i][0])/dist[i][1]
    out.append({**r,'clip_score':round(b[0],3),'clip_z':round(z,2),'best_time':round(b[1],1),'best_crop':b[2]})
json.dump(out,open('content/ANIME/clip_scores.json','w'),ensure_ascii=False)
zs=np.array([o['clip_z'] for o in out if o['clip_z']!=''])
print(len(zs),'z quantiles',np.quantile(zs,[.1,.25,.5,.75,.9]).round(2))
# validation on labeled episodes present in scan
chars=sorted({v for d in S.values() for v in d.values() if not v.startswith('#')})
PE={c:portrait_embs(c) for c in chars}
pos=[];neg=[]
for e in (1,3,4,116):
    if e not in scan: continue
    T,FE=scan[e]; spk={v for v in S[str(e)].values() if not v.startswith('#')}
    for c in chars:
        if PE[c] is None: continue
        s=np.einsum('fcd,rd->fcr',FE,PE[c]).max()
        (pos if c in spk else neg).append(float(s))
pos=np.array(pos);neg=np.array(neg)
auc=np.mean([(p>q)+0.5*(p==q) for p in pos for q in neg])
print('dense-scan presence AUC (E1,3,4,116):',round(auc,3),len(pos),len(neg),'medians',np.median(pos).round(3),np.median(neg).round(3))
