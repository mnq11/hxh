import json,base64,collections
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    return d['t'],d['h'],e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
D={}
for n in (1,2,116):
    t,h,e=load(n);m=sp[str(n)];rows=[]
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti+('b' if hi==1 else '')
        if k in m and not m[k].startswith('#'): rows.append((e[i],m[k]))
    D[n]=rows
rng=np.random.default_rng(0)
def run(n,k,use_other,reps=30,th=(0.04,0.06,0.1)):
    rows=D[n];Y=np.array([r[1] for r in rows]);X=np.array([r[0] for r in rows])
    other=[(r[0],r[1]) for m,rs in D.items() if m!=n for r in rs] if use_other else []
    acc=[];stat={t:[0,0,0] for t in th}
    for _ in range(reps):
        ref=[];test=[]
        by=collections.defaultdict(list)
        for i,y in enumerate(Y): by[y].append(i)
        for y,ix in by.items():
            if len(ix)<k+3: 
                continue
            ix=list(rng.permutation(ix)); ref+=ix[:k]; test+=ix[k:]
        if not ref: continue
        refs=[(X[i],Y[i]) for i in ref]
        names={Y[i] for i in ref}
        refs+= [o for o in other if o[1] in names]
        R=np.array([r[0] for r in refs]);RY=np.array([r[1] for r in refs])
        for i in test:
            s=R@X[i];sc={}
            for c in names:
                v=np.sort(s[RY==c])[::-1][:2]; sc[c]=v.mean()
            r=sorted(sc.items(),key=lambda x:-x[1]);mg=r[0][1]-(r[1][1] if len(r)>1 else 0)
            ok=r[0][0]==Y[i]; acc.append(ok)
            for t in th:
                if mg>=t: stat[t][0]+=1; stat[t][1]+=ok
                stat[t][2]+=1
    return np.mean(acc),{t:(v[0]/max(v[2],1),v[1]/max(v[0],1)) for t,v in stat.items()}
for n in (1,2,116):
    cls=collections.Counter(r[1] for r in D[n])
    print('E',n,{c:v for c,v in cls.items() if v>=8})
    for use in (False,True):
        if use and n==116: pass
        for k in (3,5,10,20):
            a,s=run(n,k,use)
            print('  other=%s k=%2d acc=%.2f '%(use,k,a)+'  '.join('m>=%.2f cov=%.2f prec=%.3f'%(t,c,p) for t,(c,p) in s.items()))
