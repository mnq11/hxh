import pickle,json,base64,numpy as np,warnings,sys
warnings.filterwarnings('ignore')
exec(open('scripts/auto_exp2.py').read().split("sets=[")[0])   # يعيد استخدام الدوال والبيانات
A='content/ANIME/'
def b64(e,d,sc):
    x=np.frombuffer(base64.b64decode(e),dtype=np.uint8).astype(np.float32).reshape(-1,d)/255*sc; return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
FEMB={}
for n,d in EP.items():
    f=json.load(open(A+'face/E%03d.json'%n)); FT={round(t,1):i for i,t in enumerate(f['t'])}; FE=b64(f['e'],512,0.8).reshape(len(f['t']),3,512)
    M=np.zeros((len(d['lines']),512))
    for i,l in enumerate(d['lines']):
        j=FT.get(round(l['t'],1)); 
        if j is not None: M[i]=FE[j].mean(0)
    FEMB[n]=M/(np.linalg.norm(M,axis=1,keepdims=True)+1e-9)
def ldascores(Xtr,ytr,Xte,shr):
    ok=[c for c in set(ytr) if (ytr==c).sum()>=2]; m=np.isin(ytr,ok)
    l=LDA(solver='eigen',shrinkage=shr).fit(Xtr[m],ytr[m]); ds=l.decision_function(Xte); S=np.full((len(Xte),C),ds.min()-1)
    for j,c in enumerate(l.classes_): S[:,c]=ds[:,j]
    return zs(S)
def run(K,mkfeat,names,reps=2):
    res=[]
    for rep in range(reps if K else 1):
        FS={};SDd={}
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,min(K,len(named)),replace=False) if K else np.array([],int)
            FS[e]=mkfeat(e,seeds); SDd[e]=np.setdiff1d(named,seeds)
        cor=[];con=[]
        for e in EP:
            tr=[o for o in EP if o!=e]
            Xt=np.concatenate([np.stack([FS[o][k][SDd[o]] for k in names],-1) for o in tr]); Yt=np.concatenate([Y[o][SDd[o]] for o in tr])
            w=fit(Xt,Yt); Xe=np.stack([FS[e][k][SDd[e]] for k in names],-1); s=Xe@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True)
            cor.append(p.argmax(1)==Y[e][SDd[e]]); con.append(p.max(1))
        c=np.concatenate(cor); q=np.concatenate(con); res.append((c.mean(),covat(c,q,0.9),covat(c,q,0.95)))
    return np.mean(res,0)
def mk(shr,use_fl=False,fl_w=1.0,base=None):
    def f(e,seeds):
        F=feats(e,seeds)
        Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][seeds]]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][seeds]])
        F['lda']=ldascores(Xtr,ytr,X[e],shr)
        if use_fl:
            Ftr=np.concatenate([FEMB[o][Y[o]>=0] for o in EP if o!=e]+[FEMB[e][seeds]])
            F['flda']=ldascores(Ftr,ytr,FEMB[e],'auto')
            F['cat']=ldascores(np.hstack([Xtr,fl_w*Ftr]),ytr,np.hstack([X[e],fl_w*FEMB[e]]),shr)
        return F
    return f
for K in [int(a) for a in sys.argv[1:]]:
    print('\n== بذور',K)
    for shr in ('auto',0.05,0.2,0.5):
        r=run(K,mk(shr),['lda','face','wiki','epnamed']); print('LDA shrinkage=%-5s +صورة+ويكي+أسماء: acc %.3f cov@90 %.2f @95 %.2f'%((shr,)+tuple(r)))
    r=run(K,mk('auto',True),['lda','flda','face','wiki','epnamed']); print('+LDA على لقطات الحلقات (مُوسومة): acc %.3f cov@90 %.2f @95 %.2f'%tuple(r))
    r=run(K,mk('auto',True),['cat','face','wiki','epnamed']); print('LDA على صوت+لقطة معاً: acc %.3f cov@90 %.2f @95 %.2f'%tuple(r))
    r=run(K,mk('auto',True),['lda','flda','face','wiki','epnamed','lp']); print('الكل+نشر التسمية: acc %.3f cov@90 %.2f @95 %.2f'%tuple(r))
