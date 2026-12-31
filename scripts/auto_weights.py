# ضبط أوزان (LDA، الصورة، الويكي) بعد تصحيح فك بصمات الصورة. نظامان: حلقة جديدة (ترك حلقة) ومعايرة الصفحة (5 طيّات)
import pickle,sys,numpy as np,warnings
warnings.filterwarnings('ignore')
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
from scipy.optimize import minimize
zs=lambda S:(S-np.nanmean(S,1,keepdims=True))/(np.nanstd(S,1,keepdims=True)+1e-6)
def load(f):
    P=pickle.load(open(f,'rb')); D=P['D']; C=len(P['chars'])
    X=np.array([l['emb'] for d in D for l in d['lines']]); Y=np.array([l['y'] for d in D for l in d['lines']]); FZ=np.array([l['fz'] for d in D for l in d['lines']])
    E=np.array([d['n'] for d in D for l in d['lines']]); W=np.concatenate([np.tile(np.log1p(d['wiki']),(len(d['lines']),1)) for d in D])
    m=Y>=0; return X[m],Y[m],FZ[m],E[m],W[m],C
def lda(Xt,yt,Xe,C):
    ok=[c for c in set(yt) if (yt==c).sum()>=2]; k=np.isin(yt,ok); l=LDA(solver='eigen',shrinkage=0.7).fit(Xt[k],yt[k]); ds=l.decision_function(Xe); S=np.full((len(Xe),C),np.nan); S[:,l.classes_]=ds; return S
def cov(c,q,t):
    o=np.argsort(-q); a=np.cumsum(c[o])/np.arange(1,len(o)+1); k=np.where(a>=t)[0]; return (k.max()+1)/len(o) if len(k) else 0
def run(f,mode):
    X,Y,FZ,E,W,C=load(f); G=E if mode=='ep' else np.random.RandomState(0).randint(0,5,len(Y))
    F=np.zeros((len(Y),C,3)); mask=np.zeros((len(Y),C),bool)
    for g in np.unique(G):
        te=G==g; S=lda(X[~te],Y[~te],X[te],C); mk=~np.isnan(S); mask[te]=mk
        fz=np.where(mk,FZ[te],np.nan); F[te]=np.stack([np.nan_to_num(zs(S)),np.nan_to_num(zs(fz)),W[te]],-1)
    seen=mask[np.arange(len(Y)),Y]
    def soft(w,i): s=np.where(mask[i],F[i]@w,-1e9); s-=s.max(1,keepdims=True); p=np.exp(s); return p/p.sum(1,keepdims=True)
    def fit(i,use):
        i=i&seen; n=i.sum()
        def nll(v): w=np.zeros(3); w[use]=v; p=soft(w,i); return -np.log(p[np.arange(n),Y[i]]+1e-12).mean()+0.002*(v**2).sum()
        w=np.zeros(3); w[use]=minimize(nll,np.ones(len(use)),method='L-BFGS-B').x; return w
    folds=np.unique(G)
    for nm,use in (('LDA',[0]),('LDA+صورة',[0,1]),('LDA+ويكي',[0,2]),('الثلاثة',[0,1,2])):
        c=np.zeros(len(Y),bool);q=np.zeros(len(Y))
        for g in folds: te=G==g; w=fit(~te,use); p=soft(w,te); c[te]=p.argmax(1)==Y[te]; q[te]=p.max(1)
        print('  %-10s دقة %.3f | تغطية@90 %.2f @95 %.2f | أوزان %s'%(nm,c.mean(),cov(c,q,.9),cov(c,q,.95),np.round(fit(np.ones(len(Y),bool),use),2)))
    p=soft(np.array([5.21,.6,3.2]),np.ones(len(Y),bool)); c=p.argmax(1)==Y; print('  أوزان الصفحة الحالية: دقة %.3f | @90 %.2f @95 %.2f'%(c.mean(),cov(c,p.max(1),.9),cov(c,p.max(1),.95)))
for f,t in (('work/autotest/data.pkl','مصحَّح'),):
    for mode,mn in (('ep','حلقة جديدة'),('cv','5 طيّات')): print(t,mn); run(f,mode)
