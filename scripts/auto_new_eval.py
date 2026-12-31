# يقيس الاقتراحات على حلقات جديدة وُسمت بعد آخر قياس: التدريب على الحلقات الأصلية السبع فقط، والاختبار على كل حلقة جديدة وحدها
import pickle,numpy as np,warnings
warnings.filterwarnings('ignore')
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
P=pickle.load(open('work/autotest/data.pkl','rb')); D=P['D']; C=len(P['chars'])
OLD=[1,2,3,4,86,116,121]
EP={d['n']:d for d in D}
def zs(S): return (S-S.mean(1,keepdims=True))/(S.std(1,keepdims=True)+1e-6)
def arr(e):
    d=EP[e]; X=np.array([l['emb'] for l in d['lines']]); Y=np.array([l['y'] for l in d['lines']])
    F=np.array([l['fz'] for l in d['lines']]); F=np.where(np.isnan(F),np.nanmean(F) if np.isfinite(np.nanmean(F)) else 0,F); F=np.nan_to_num(zs(F))
    return X,Y,F,np.log1p(d['wiki'])
def covat(cor,conf,t):
    o=np.argsort(-conf); c=np.cumsum(cor[o])/np.arange(1,len(o)+1); k=np.where(c>=t)[0]; return (k.max()+1)/len(o) if len(k) else 0.0
def predict(train_eps,e,seeds=None):
    Xs=[];Ys=[]
    for o in train_eps:
        X,Y,_,_=arr(o); m=Y>=0; Xs.append(X[m]); Ys.append(Y[m])
    X,Y,F,W=arr(e)
    if seeds is not None and len(seeds): Xs.append(X[seeds]); Ys.append(Y[seeds])
    Xt=np.concatenate(Xs); yt=np.concatenate(Ys); ok=[c for c in set(yt) if (yt==c).sum()>=2]; m=np.isin(yt,ok)
    l=LDA(solver='eigen',shrinkage=0.7).fit(Xt[m],yt[m]); ds=l.decision_function(X); LD=np.full((len(X),C),ds.min()-1)
    for j,c in enumerate(l.classes_): LD[:,c]=ds[:,j]
    sim=X@Xt.T; T2=np.full((len(X),C),sim.min())
    for c in set(yt): T2[:,c]=np.sort(sim[:,yt==c],axis=1)[:,::-1][:,:2].mean(1)
    S=5.21*zs(LD)+0.6*F+3.2*W[None,:]
    S0=zs(T2)
    return S,S0,Y
def soft(S): S=S-S.max(1,keepdims=True); p=np.exp(S); return p/p.sum(1,keepdims=True)
print('الحلقة | أسطر مسماة | أقرب مرجعين | LDA+صورة+ويكي | تغطية@90 | الأصناف خارج التدريب')
tot=[];tot0=[];allc=[];allq=[]
for e in [n for n in EP if n not in OLD]:
    S,S0,Y=predict(OLD,e); m=Y>=0
    if m.sum()<10: print(e,'قليلة',m.sum()); continue
    p=soft(S); a=(p.argmax(1)==Y)[m]; a0=(S0.argmax(1)==Y)[m]
    seen=set(np.concatenate([arr(o)[1][arr(o)[1]>=0] for o in OLD])); unseen=np.mean([y not in seen for y in Y[m]])
    print('%3d | %3d | %.2f | %.2f | %.2f | %.2f'%(e,m.sum(),a0.mean(),a.mean(),covat(a,p.max(1)[m],0.9),unseen))
    tot.append(a); tot0.append(a0); allq.append(p.max(1)[m])
A=np.concatenate(tot);A0=np.concatenate(tot0);Q=np.concatenate(allq)
print('المجموع: %d سطراً | أقرب مرجعين %.3f | LDA+صورة+ويكي %.3f | تغطية@90 %.2f @95 %.2f'%(len(A),A0.mean(),A.mean(),covat(A,Q,0.9),covat(A,Q,0.95)))
# دقة الاقتراحات التي تتجاوز عتبة الثقة 0.9 المعتمدة في الصفحة (عتبة ثابتة)
for th in (0.5,0.7,0.9): s=Q>=th; print('ثقة>=%.1f: %.2f من الأسطر، دقتها %.3f'%(th,s.mean(),A[s].mean() if s.any() else 0))

# محاكاة الوسم النشط على الحلقات الجديدة: دفعات من 10 أسطر بالأغمض مقابل عشوائي
print('\nالوسم النشط (تدريب على الحلقات الأصلية + أسطر الحلقة الموسومة)')
rng=np.random.RandomState(0)
def run(e,mode,steps=(0,20,40,60)):
    X,Y,F,W=arr(e); named=np.where(Y>=0)[0]; seeds=[]; out={}
    while True:
        k=len(seeds)
        if k in steps:
            S,_,_=predict(OLD,e,np.array(seeds,int)); rest=np.setdiff1d(named,seeds); p=soft(S)
            a=(p.argmax(1)==Y)[rest]; out[k]=(a.mean(),covat(a,p.max(1)[rest],0.9))
        if k>=max(steps): break
        S,_,_=predict(OLD,e,np.array(seeds,int)); p=soft(S); ps=np.sort(p,1); mg=ps[:,-1]-ps[:,-2]
        pool=[i for i in named if i not in seeds]
        if mode=='margin': pick=sorted(pool,key=lambda i:mg[i])[:10]
        else: pick=list(rng.choice(pool,10,replace=False))
        seeds+=pick
    return out
for e in (93,64,11,7):
    r1=run(e,'margin'); r2=np.mean([[run(e,'rand')[s][0] for s in (0,20,40,60)] for _ in range(3)],0)
    print(e,' | '.join('%d: أغمض %.2f / عشوائي %.2f'%(s,r1[s][0],r2[i]) for i,s in enumerate((0,20,40,60))))
