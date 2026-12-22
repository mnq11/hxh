import json,base64,collections,sys
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    e/= (np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
    return d['t'],d['h'],e
EPS={int(n):load(int(n)) for n in sp}
def build(mode,npc=0):
    X=[];Y=[];EP=[];H=[]
    allc={}
    for n,(t,h,e) in EPS.items():
        allc[n]=e-e.mean(0) if mode>=1 else e
    if mode>=2:
        # remove top PCs of pooled (within-episode-centered) embeddings
        P=np.vstack(list(allc.values()))
        u,s,vt=np.linalg.svd(P-P.mean(0),full_matrices=False)
        V=vt[:npc]
        for n in allc: allc[n]=allc[n]-(allc[n]@V.T)@V
    for n,(t,h,e0) in EPS.items():
        e=allc[n]; e=e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
        m=sp[str(n)]
        for i,(ti,hi) in enumerate(zip(t,h)):
            k='%.1f'%ti+('b' if hi==1 else '')
            if k in m and not m[k].startswith('#'):
                X.append(e[i]);Y.append(m[k]);EP.append(n);H.append(hi)
    return np.array(X),np.array(Y),np.array(EP),np.array(H)
def evalm(X,Y,EP,maskf,topk=2):
    S=X@X.T;N=len(Y);out=[]
    for i in range(N):
        mk=maskf(i,EP,N)
        cls=collections.defaultdict(list)
        for j in np.where(mk)[0]: cls[Y[j]].append(S[i,j])
        if not cls: continue
        sc={c:np.mean(sorted(v,reverse=True)[:topk]) for c,v in cls.items()}
        r=sorted(sc.items(),key=lambda x:-x[1]); mg=r[0][1]-(r[1][1] if len(r)>1 else 0)
        out.append((r[0][0]==Y[i],mg,Y[i]))
    return out
def summ(name,out):
    a=np.array([o[0] for o in out],float);m=np.array([o[1] for o in out])
    s='%-34s acc=%.3f'%(name,a.mean())
    for th in (0.03,0.06,0.1):
        k=m>=th
        s+='  m>=%.2f cov=%.2f prec=%.3f'%(th,k.mean(),a[k].mean() if k.any() else float('nan'))
    print(s)
cross=lambda i,EP,N:(EP!=EP[i])
within=lambda i,EP,N:(EP==EP[i])&(np.arange(N)!=i)
for name,(mode,npc) in {'raw':(0,0),'ep-centered':(1,0),'ep-center+rm3PC':(2,3),'ep-center+rm8PC':(2,8),'ep-center+rm16PC':(2,16),'ep-center+rm32PC':(2,32)}.items():
    X,Y,EP,H=build(mode,npc)
    summ(name+' within',evalm(X,Y,EP,within))
    o=evalm(X,Y,EP,cross)
    summ(name+' cross',o)
    # cross restricted to speakers present in >=2 episodes
    cnt=collections.defaultdict(set)
    for y,e in zip(Y,EP): cnt[y].add(e)
    multi={y for y,s in cnt.items() if len(s)>=2}
    print('   multi-episode speakers:',sorted(multi))
    X2=[i for i in range(len(Y)) if Y[i] in multi]
    sub=lambda i,EP_,N:(EP_!=EP_[i])&np.array([y in multi for y in Y])
    o2=[evalm(X,Y,EP,sub)[k] for k in range(0)]
    # evaluate only on multi speakers, refs only multi speakers
    res=[]
    S=X@X.T
    for i in X2:
        mk=(EP!=EP[i])&np.array([y in multi for y in Y])
        cls=collections.defaultdict(list)
        for j in np.where(mk)[0]: cls[Y[j]].append(S[i,j])
        sc={c:np.mean(sorted(v,reverse=True)[:2]) for c,v in cls.items()}
        r=sorted(sc.items(),key=lambda x:-x[1]);mg=r[0][1]-(r[1][1] if len(r)>1 else 0)
        res.append((r[0][0]==Y[i],mg,Y[i]))
    summ(name+' cross(multi-only)',res)
    if name=='ep-center+rm8PC':
        per=collections.defaultdict(list)
        for ok,mg,y in res: per[y].append(ok)
        print('   per:',{y:'%.2f(n=%d)'%(np.mean(v),len(v)) for y,v in per.items()})
