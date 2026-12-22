import pickle,numpy as np,warnings,sys,itertools
warnings.filterwarnings('ignore')
sys.path.insert(0,'scripts')
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
P=pickle.load(open('work/autotest/data.pkl','rb')); D=P['D']; C=len(P['chars'])
rng=np.random.RandomState(1)
def zs(S): return (S-S.mean(1,keepdims=True))/(S.std(1,keepdims=True)+1e-6)
EP={d['n']:d for d in D}
X={n:np.array([l['emb'] for l in d['lines']]) for n,d in EP.items()}
Y={n:np.array([l['y'] for l in d['lines']]) for n,d in EP.items()}
FZ={n:np.nan_to_num(zs(np.where(np.isnan(np.array([l['fz'] for l in d['lines']])),np.nanmean(np.array([l['fz'] for l in d['lines']])),np.array([l['fz'] for l in d['lines']]))),nan=0) for n,d in EP.items()}
def feats(e,seeds):
    d=EP[e]; N=len(d['lines']); known=np.full(N,-1); known[seeds]=Y[e][seeds]
    Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][seeds]]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][seeds]])
    ok=[c for c in set(ytr) if (ytr==c).sum()>=2]; m=np.isin(ytr,ok)
    l=LDA(solver='eigen',shrinkage='auto').fit(Xtr[m],ytr[m]); ds=l.decision_function(X[e]); LD=np.full((N,C),ds.min()-1)
    for j,c in enumerate(l.classes_): LD[:,c]=ds[:,j]
    sim=X[e]@Xtr.T; T2=np.full((N,C),sim.min())
    for c in set(ytr): T2[:,c]=np.sort(sim[:,ytr==c],axis=1)[:,::-1][:,:2].mean(1)
    F={'lda':zs(LD),'top2':zs(T2),'face':FZ[e]}
    F['wiki']=np.tile(np.log1p(d['wiki']),(N,1)); F['epnamed']=np.tile(np.log1p(d['epnamed']),(N,1))
    cnt=np.bincount(known[known>=0],minlength=C); ef=np.tile(np.log1p(cnt),(N,1))
    for i in seeds: ef[i,Y[e][i]]=np.log1p(max(0,cnt[Y[e][i]]-1))
    F['ef']=ef
    def oh(d_):
        A=np.zeros((N,C))
        for i in range(N):
            q=i+d_
            if 0<=q<N and known[q]>=0: A[i,known[q]]=1
        return A
    F['p1'],F['p2'],F['x1'],F['x2']=oh(-1),oh(-2),oh(1),oh(2)
    nl=np.zeros((N,C)); nn=np.zeros((N,C))
    for i,L in enumerate(d['lines']):
        for c in L['names']: nl[i,c]=1
        for dd in (-2,-1,1,2):
            q=i+dd
            if 0<=q<N:
                for c in d['lines'][q]['names']: nn[i,c]+=1
    F['nl'],F['nn']=nl,nn
    # نشر التسمية داخل الحلقة: رسم أقرب الجيران، الأصل = البذور + تنبؤ أساسي
    S=X[e]@X[e].T; np.fill_diagonal(S,-1); K=8; W=np.zeros((N,N)); nb=np.argsort(-S,1)[:,:K]
    for i in range(N):
        for j in nb[i]:
            w=max(0,S[i,j]-0.5); W[i,j]=w; W[j,i]=max(W[j,i],w)
    W=W/(W.sum(1,keepdims=True)+1e-9)
    base=zs(F['lda']+0.5*F['face']); Pb=np.exp(base-base.max(1,keepdims=True)); Pb/=Pb.sum(1,keepdims=True)
    Y0=Pb*0.5; 
    for i in seeds: Y0[i]=0; Y0[i,Y[e][i]]=1.0
    Fp=Y0.copy()
    for _ in range(6): Fp=0.7*W@Fp+0.3*Y0
    Fp=Fp/(Fp.sum(1,keepdims=True)+1e-9); F['lp']=np.log(Fp+0.02)
    return F
def fit(Xf,Yf,l2=1.0,it=400):
    from scipy.optimize import minimize
    n,c,f=Xf.shape
    def fg(w):
        s=Xf@w; s=s-s.max(1,keepdims=True); e=np.exp(s); p=e/e.sum(1,keepdims=True)
        nll=-np.log(p[np.arange(n),Yf]+1e-12).mean()+0.5*l2*np.sum((w-w0)**2)/n
        g=-(Xf[np.arange(n),Yf]-np.einsum('nc,ncf->nf',p,Xf)).mean(0)+l2*(w-w0)/n
        return nll,g
    w0=np.zeros(f); w0[0]=1.0
    return minimize(fg,w0,jac=True,method='L-BFGS-B',options={'maxiter':it}).x
def covat(correct,conf,t):
    o=np.argsort(-conf); c=np.cumsum(correct[o])/np.arange(1,len(o)+1); k=np.where(c>=t)[0]; return (k.max()+1)/len(o) if len(k) else 0.0
sets=[('LDA',['lda']),('top2 (الحالي)',['top2']),('LDA+top2',['lda','top2']),('LDA+صورة',['lda','face']),
 ('+ممثلو الويكي',['lda','face','wiki']),('+أسماء الحلقة',['lda','face','wiki','epnamed']),('+تكرار الحاضرين',['lda','face','wiki','epnamed','ef']),
 ('+سياق البذور',['lda','face','wiki','epnamed','ef','p1','p2','x1','x2']),('+المنادى',['lda','face','wiki','epnamed','ef','p1','p2','x1','x2','nl','nn']),
 ('+نشر التسمية',['lda','face','wiki','epnamed','ef','p1','p2','x1','x2','nl','nn','lp']),('بلا ويكي/أسماء',['lda','face','ef','p1','p2','x1','x2','nl','nn','lp'])]
for K in [int(a) for a in sys.argv[1:]]:
    res={nm:[] for nm,_ in sets}
    for rep in range(2 if K else 1):
        FS={};SD={}
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,min(K,len(named)),replace=False) if K else np.array([],int)
            FS[e]=feats(e,seeds); SD[e]=np.setdiff1d(named,seeds)
        for nm,ns in sets:
            cor=[];con=[]
            for e in EP:
                tr=[o for o in EP if o!=e]
                Xt=np.concatenate([np.stack([FS[o][k][SD[o]] for k in ns],-1) for o in tr]); Yt=np.concatenate([Y[o][SD[o]] for o in tr])
                w=fit(Xt,Yt); Xe=np.stack([FS[e][k][SD[e]] for k in ns],-1); s=Xe@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True)
                cor.append(p.argmax(1)==Y[e][SD[e]]); con.append(p.max(1))
            c=np.concatenate(cor); q=np.concatenate(con); res[nm].append((c.mean(),covat(c,q,0.9),covat(c,q,0.95)))
    print('\n== بذور %d سطراً في الحلقة'%K)
    for nm,_ in sets: a=np.mean(res[nm],0); print('%-18s acc %.3f | تغطية@90 %.2f | @95 %.2f'%(nm,*a))
