import pickle,numpy as np,warnings,sys
warnings.filterwarnings('ignore')
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
from sklearn.linear_model import LogisticRegression
P=pickle.load(open('work/autotest/data.pkl','rb')); D=P['D']; C=len(P['chars'])
rng=np.random.RandomState(0)
def data(d):
    L=[l for l in d['lines']]; X=np.array([l['emb'] for l in L]); y=np.array([l['y'] for l in L]); return X,y
DD={d['n']:data(d) for d in D}
def zs(S): return (S-S.mean(1,keepdims=True))/(S.std(1,keepdims=True)+1e-6)
def class_scores(Xtr,ytr,Xte,mode):
    cls=sorted(set(ytr)); S=np.full((len(Xte),C),np.nan)
    if mode.startswith('top'):
        k=int(mode[3:]); sim=Xte@Xtr.T
        for c in cls:
            s=np.sort(sim[:,ytr==c],axis=1)[:,::-1][:,:k]; S[:,c]=s.mean(1)
    elif mode=='cent':
        for c in cls:
            m=Xtr[ytr==c].mean(0); m/=np.linalg.norm(m); S[:,c]=Xte@m
    elif mode=='knn7':
        sim=Xte@Xtr.T; idx=np.argsort(-sim,1)[:,:7]
        for c in cls: S[:,c]=((ytr[idx]==c)*np.take_along_axis(sim,idx,1)).sum(1)
    elif mode in('lda','lda_top2'):
        ok=[c for c in cls if (ytr==c).sum()>=2]; m=np.isin(ytr,ok)
        l=LDA(solver='eigen',shrinkage='auto').fit(Xtr[m],ytr[m])
        if mode=='lda':
            ds=l.decision_function(Xte)
            for j,c in enumerate(l.classes_): S[:,c]=ds[:,j]
        else:
            A=l.transform(Xtr[m]); B=l.transform(Xte); A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9; B/=np.linalg.norm(B,axis=1,keepdims=True)+1e-9; sim=B@A.T; yy=ytr[m]
            for c in ok: S[:,c]=np.sort(sim[:,yy==c],axis=1)[:,::-1][:,:2].mean(1)
    elif mode=='lr':
        ok=[c for c in cls if (ytr==c).sum()>=2]; m=np.isin(ytr,ok)
        l=LogisticRegression(C=20,max_iter=300).fit(Xtr[m],ytr[m]); ds=l.decision_function(Xte)
        for j,c in enumerate(l.classes_): S[:,c]=ds[:,j]
    lo=np.nanmin(S[np.isfinite(S)]) if np.isfinite(S).any() else 0
    return np.where(np.isnan(S),lo-1,S)
def covat(correct,margin,target=0.9):
    o=np.argsort(-margin); c=np.cumsum(correct[o])/np.arange(1,len(o)+1); k=np.where(c>=target)[0]
    return (k.max()+1)/len(o) if len(k) else 0.0
modes=['top1','top2','top3','cent','knn7','lda','lda_top2','lr']
for K in (0,10,20,40):
    print('\n== بذور في الحلقة المختبَرة: %d سطراً'%K)
    R={m:[] for m in modes}
    for rep in range(3 if K else 1):
        res={m:([],[]) for m in modes}
        for e,(X,y) in DD.items():
            named=np.where(y>=0)[0]; seeds=rng.choice(named,min(K,len(named)),replace=False) if K else np.array([],int)
            te=np.setdiff1d(named,seeds)
            Xtr=np.concatenate([DD[o][0][DD[o][1]>=0] for o in DD if o!=e]+[X[seeds]]); ytr=np.concatenate([DD[o][1][DD[o][1]>=0] for o in DD if o!=e]+[y[seeds]])
            for m in modes:
                S=class_scores(Xtr,ytr,X[te],m); Z=zs(S); o=np.argsort(-Z,1); top=o[:,0]; mar=Z[np.arange(len(te)),top]-Z[np.arange(len(te)),o[:,1]]
                res[m][0].append(top==y[te]); res[m][1].append(mar)
        for m in modes:
            c=np.concatenate(res[m][0]); mar=np.concatenate(res[m][1]); R[m].append((c.mean(),covat(c,mar,0.9),covat(c,mar,0.95)))
    for m in modes:
        a=np.mean(R[m],0); print('%-9s acc %.3f | تغطية عند دقة90 %.2f | عند 95 %.2f'%(m,*a))
