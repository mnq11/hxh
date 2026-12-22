import json,base64,collections
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    return d['t'],d['h'],e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
rng=np.random.default_rng(1)
def pred(q,R,RY,names,skipi=None):
    sc={}
    s=R@q
    for c in names:
        m=(RY==c)
        if skipi is not None: m=m&(np.arange(len(RY))!=skipi)
        v=np.sort(s[m])[::-1][:2]
        if len(v): sc[c]=v.mean()
    r=sorted(sc.items(),key=lambda x:-x[1])
    return r[0][0],r[0][1],r[0][1]-(r[1][1] if len(r)>1 else 0)
def sim(n,frac,percls,reps=20):
    t,h,e=load(n);m=sp[str(n)]
    L=[];Y=[]
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti+('b' if hi==1 else '')
        if k in m: L.append(e[i]);Y.append(m[k])
    L=np.array(L);Y=np.array(Y)
    main=[c for c,v in collections.Counter(Y).items() if not c.startswith('#') and v>=8]
    out=collections.Counter()
    for _ in range(reps):
        ref=[];test=[]
        for i,y in enumerate(Y):
            (ref if (y in main and rng.random()<frac) else test).append(i)
        R=L[ref];RY=Y[ref]
        names=[c for c in main if (RY==c).sum()>=3]
        # calibrate thr by LOO on refs
        loo=[]
        for a,i in enumerate(ref):
            p,s,mg=pred(L[i],R,RY,names,skipi=a); loo.append((mg,s,p==Y[i],Y[i]))
        loo.sort(key=lambda x:-x[0]);hit=0;thr=None
        for k,x in enumerate(loo):
            hit+=x[2]
            if k+1>=8 and hit/(k+1)>=0.9: thr=x[0]
        if thr is None: out['nothr']+=1; continue
        sh=sorted(x[1] for x in loo if x[2]); smin=sh[int(len(sh)*0.1)]
        # per-class smin
        smc={}
        for c in names:
            v=sorted(x[1] for x in loo if x[2] and x[3]==c)
            smc[c]=v[int(len(v)*0.1)] if v else 1
        for i in test:
            p,s,mg=pred(L[i],R,RY,names)
            ok_page= mg>=thr and s>=smin
            ok_cls = mg>=thr and s>=smc[p]
            cat='main' if Y[i] in names else ('special' if Y[i].startswith('#') else 'minor')
            if Y[i]=='#n': cat='narrator'
            out[(cat,'n')]+=1
            for nm,ok in (('page',ok_page),('perclass',ok_cls)):
                if ok:
                    out[(cat,nm,'acc')]+=1
                    if cat=='main' and p==Y[i]: out[(cat,nm,'right')]+=1
    print('E%d frac=%.2f'%(n,frac))
    for cat in ('main','minor','narrator','special'):
        N=out[(cat,'n')]
        if not N: continue
        s='  %-9s n=%4d'%(cat,N)
        for nm in ('page','perclass'):
            a=out[(cat,nm,'acc')]
            s+='  %s accepted=%.2f'%(nm,a/N)
            if cat=='main' and a: s+=' (correct %.3f)'%(out[(cat,nm,'right')]/a)
        print(s)
for n in (1,2,116):
    for f in (0.3,0.6):
        sim(n,f,False)
