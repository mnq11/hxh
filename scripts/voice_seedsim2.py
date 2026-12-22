import json,base64,collections
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    return d['t'],d['h'],e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
rng=np.random.default_rng(3)
for n in (1,2,116):
    t,h,e=load(n);m=sp[str(n)];X=[];Y=[]
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti+('b' if hi==1 else '')
        if k in m and hi==-1: X.append(e[i]);Y.append(m[k])
    X=np.array(X);Y=np.array(Y);main=[c for c,v in collections.Counter(Y).items() if not c.startswith('#') and v>=8]
    def fps(K):
        d=np.ones(len(X));sel=[]
        for _ in range(K):
            j=int(np.argmax(d));sel.append(j);d=np.minimum(d,1-X@X[j])
        return sel
    def fl(K):
        S=X@X.T;best=np.zeros(len(X));sel=[]
        for _ in range(K):
            gain=np.maximum(S-best[None,:],0).sum(1)
            gain[sel]=-1;j=int(np.argmax(gain));sel.append(j);best=np.maximum(best,S[j])
        return sel
    def score(sel):
        sel=list(sel);cov=len({Y[i] for i in sel if Y[i] in main});rest=[i for i in range(len(Y)) if i not in sel and Y[i] in main]
        names=[c for c in main if any(Y[i]==c for i in sel)]
        ok=tot=0
        for i in rest:
            sc={}
            for c in names:
                v=np.sort([X[i]@X[j] for j in sel if Y[j]==c])[::-1][:2];sc[c]=v.mean()
            if sc:
                tot+=1;ok+=max(sc,key=sc.get)==Y[i]
        return cov,ok/max(tot,1)
    for K in (12,20):
        f=score(fps(K));g=score(fl(K)); r=[score(rng.choice(len(Y),K,replace=False)) for _ in range(40)]
        print('   facility-location: covers %d acc=%.2f'%g if False else '',end='');print('E%d K=%d  FL covers %d/%d acc=%.2f | fps: covers %d/%d acc=%.2f | random: covers %.1f acc=%.2f'%(n,K,g[0],len(main),g[1],f[0],len(main),f[1],np.mean([a for a,b in r]),np.mean([b for a,b in r])))
