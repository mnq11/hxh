import sys,pickle,numpy as np,warnings
warnings.filterwarnings('ignore')
ARGS=sys.argv[1:]; sys.argv=['x']
exec(open('scripts/auto_exp8.py').read().split("POOLMODE=None")[0])
Xorig={e:X[e].copy() for e in EP}
def nrm(a): return a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-9)
# إحصاءات من كل الحلقات الـ146 (بلا تسميات)
allv=np.concatenate([ALL[n]['emb'] for n in ALL]); gm=allv.mean(0)
cov=np.cov((allv-gm).T); ev,evec=np.linalg.eigh(cov); order=np.argsort(-ev); ev=ev[order]; evec=evec[:,order]
def variant(name):
    for e in EP:
        x=Xorig[e]
        if name=='orig': X[e]=x
        elif name=='epmean': X[e]=nrm(x-ALL[e]['emb'].mean(0))
        elif name=='gmean': X[e]=nrm(x-gm)
        elif name.startswith('pca'):
            k=int(name[3:]); z=(x-gm)@evec[:,:k]/np.sqrt(ev[:k]); X[e]=nrm(z)
        elif name.startswith('epmean+pca'):
            k=int(name[10:]); em=ALL[e]['emb'].mean(0); z=((x-em))@evec[:,:k]/np.sqrt(ev[:k]); X[e]=nrm(z)
        elif name=='epz':   # توحيد كل حلقة: طرح متوسطها وقسمة انحرافها
            a=ALL[e]['emb']; X[e]=nrm((x-a.mean(0))/(a.std(0)+1e-6))
for name in ['orig','gmean','epmean','epz','pca64','pca128','epmean+pca64','epmean+pca128']:
    variant(name); out=[]
    for K in (0,20):
        cor=[];con=[]
        for seed in (0,1):
            rs=np.random.RandomState(seed)
            for e in EP:
                named=np.where(Y[e]>=0)[0]; seeds=rs.choice(named,min(K,len(named)),replace=False) if K else np.array([],int); te=np.setdiff1d(named,seeds)
                Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][seeds]]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][seeds]])
                Ls=lda_pooled(Xtr,ytr,X[e][te],0.7); wk=np.tile(np.log1p(EP[e]['wiki']),(len(te),1)); p=fuse(Ls,FZ[e][te],wk); cor.append(p.argmax(1)==Y[e][te]); con.append(p.max(1))
                # صوت وحده
        c=np.concatenate(cor);q=np.concatenate(con); out.append((c.mean(),covat(c,q,.9),covat(c,q,.95)))
    print('%-14s K=0: acc %.3f cov@90 %.2f @95 %.2f | K=20: acc %.3f cov@90 %.2f @95 %.2f'%((name,)+out[0]+out[1]))
