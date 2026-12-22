import json,base64,collections
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    return d['t'],d['h'],e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
rng=np.random.default_rng(2)
def pred(q,R,RY,names,skipi=None):
    s=R@q;sc={}
    for c in names:
        m=(RY==c)
        if skipi is not None: m=m&(np.arange(len(RY))!=skipi)
        v=np.sort(s[m])[::-1][:2]
        if len(v): sc[c]=v.mean()
    r=sorted(sc.items(),key=lambda x:-x[1])
    return r[0][0],r[0][1],r[0][1]-(r[1][1] if len(r)>1 else 0)
def sim(n,frac,reps=20):
    t,h,e=load(n);m=sp[str(n)]
    L=[];Y=[]
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti+('b' if hi==1 else '')
        if k in m: L.append(e[i]);Y.append(m[k])
    L=np.array(L);Y=np.array(Y)
    main=[c for c,v in collections.Counter(Y).items() if not c.startswith('#') and v>=8]
    Y2=np.array([y if y in main else 'OTHER' for y in Y])   # everything else = OTHER
    res=collections.defaultdict(lambda:[0,0,0]) # variant -> accepted, correct(main right), main_total
    tot_main=0
    for _ in range(reps):
        ref=[];test=[]
        for i,y in enumerate(Y2):
            (ref if rng.random()<frac else test).append(i)
        R=L[ref];RY=Y2[ref]
        for variant in ('baseline','other_class','other+q25','other+margin'):
            names=[c for c in main if (RY==c).sum()>=3]
            if variant!='baseline' and (RY=='OTHER').sum()>=3: names=names+['OTHER']
            loo=[]
            for a,i in enumerate(ref):
                if Y2[i] not in names: continue
                p,s,mg=pred(L[i],R,RY,names,skipi=a); loo.append((mg,s,p==Y2[i],Y2[i]))
            loo.sort(key=lambda x:-x[0]);hit=0;thr=None
            for k,x in enumerate(loo):
                hit+=x[2]
                if k+1>=8 and hit/(k+1)>=0.9: thr=x[0]
            if thr is None: continue
            sh=sorted(x[1] for x in loo if x[2] and x[3]!='OTHER')
            q=0.25 if variant.endswith('q25') else 0.10
            smin=sh[int(len(sh)*q)] if sh else 0
            if variant=='other+margin': thr=thr*1.5
            for i in test:
                p,s,mg=pred(L[i],R,RY,names)
                acc= p!='OTHER' and mg>=thr and s>=smin
                r=res[variant]
                if variant=='baseline': pass
                r[2]+=1
                if acc:
                    r[0]+=1
                    if p==Y2[i]: r[1]+=1
    print('E%d frac=%.1f test-lines/rep=%d'%(n,frac,len(test)))
    for v,(a,c,tt) in res.items():
        mainfrac=sum(1 for y in Y2 if y!='OTHER')/len(Y2)
        print('   %-13s accepted=%.2f precision=%.3f  (of test lines)'%(v,a/tt,c/a if a else 0))
for n in (1,2,116):
    for f in (0.3,0.6): sim(n,f)
