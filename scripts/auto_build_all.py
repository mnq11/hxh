# بيانات كل الحلقات (بلا تسميات): الصوت، الصورة z لكل صنف من الأصناف الـ34، ممثلو الويكي، الأسماء المذكورة في النص
import json,base64,re,pickle,glob,numpy as np
A='content/ANIME/'
P=pickle.load(open('work/autotest/data.pkl','rb')); chars=P['chars']; ci={c:i for i,c in enumerate(chars)}; C=len(chars)
wiki=json.load(open('site/data/ep_chars_wiki.json'))
def b64(e,d,sc):
    x=np.frombuffer(base64.b64decode(e),dtype=np.uint8).astype(np.float32).reshape(-1,d)/255*sc
    return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
def i8(e,d,sc):   # بصمات الصورة int8 (بخلاف الصوت uint8)
    x=np.frombuffer(base64.b64decode(e),dtype=np.int8).astype(np.float32).reshape(-1,d)/127*sc
    return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
refs=json.load(open(A+'face/refs.json')); RE=i8(refs['e'],512,0.8); RID=refs['ids']; OW=np.array(refs['owner']); MU=np.array(refs['mu']); SD=np.array(refs['sd'])
cid={c:RID.index(c) for c in chars if c in RID}
own={c:np.where(OW==cid[c])[0] for c in cid}
labeled={d['n'] for d in P['D']}
out={}
for f in sorted(glob.glob(A+'voice2/E*.json')):
    n=int(f[-8:-5]); v=json.load(open(f)); VE=b64(v['e'],v['dims'],v['scale']); T=np.array(v['t']); H=np.array(v['h'])
    try: fj=json.load(open(A+'face/E%03d.json'%n))
    except Exception: continue
    FT={round(t,1):i for i,t in enumerate(fj['t'])}; FE=i8(fj['e'],512,0.8).reshape(len(fj['t']),3,512)
    fz=np.full((len(T),C),np.nan)
    for i,t in enumerate(T):
        j=FT.get(round(float(t),1))
        if j is None: continue
        sim=(FE[j]@RE.T).max(0)
        for c,ri in cid.items(): fz[i,ci[c]]=(sim[own[c]].max()-MU[cid[c]])/(SD[cid[c]]+1e-6)
    wk=np.zeros(C)
    for c,cnt in wiki.get(str(n),{}).items():
        if c in ci: wk[ci[c]]=cnt
    out[n]=dict(emb=VE,fz=fz,wiki=wk,t=T,h=H)
pickle.dump(out,open('work/autotest/all.pkl','wb'),protocol=4)
print('episodes',len(out),'lines',sum(len(d['t']) for d in out.values()),'unlabeled eps',len([n for n in out if n not in labeled]))
