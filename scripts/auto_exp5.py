import sys
sys.argv=['x']
exec(open('scripts/auto_exp3.py').read().split("for K in [int(a)")[0])
def lda_pooled(Xtr,ytr,Xte,shr,prior=True):
    cls=[c for c in sorted(set(ytr)) if (ytr==c).sum()>=2]; m=np.isin(ytr,cls); Xt=Xtr[m]; yt=ytr[m]
    mu={c:Xt[yt==c].mean(0) for c in cls}; Rr=np.stack([Xt[i]-mu[yt[i]] for i in range(len(Xt))]); sd=Rr.std(0)+1e-6
    Z=Rr/sd; Sw=Z.T@Z/len(Z); Sig=(1-shr)*Sw+shr*np.eye(Sw.shape[0])
    Sinv=np.linalg.inv(Sig); S=np.full((len(Xte),C),-1e9)
    sc={}
    for c in cls:
        mz=mu[c]/sd; a=Sinv@mz; b=-0.5*mz@a+(np.log((yt==c).mean()) if prior else 0); sc[c]=(a,b)
    Xz=Xte/sd; out=np.full((len(Xte),C),np.nan)
    for c,(a,b) in sc.items(): out[:,c]=Xz@a+b
    lo=np.nanmin(out); out=np.where(np.isnan(out),lo-1,out); return zs(out)
def mkp(shr,prior=True):
    def f(e,seeds):
        F=feats(e,seeds)
        Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][seeds]]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][seeds]])
        F['lda']=lda_pooled(Xtr,ytr,X[e],shr,prior); return F
    return f
for K in ():
    for shr in (0.3,0.5,0.7,0.85):
        for pr in (True,False):
            r=run(K,mkp(shr,pr),['lda','face','wiki'],reps=2); print('pooled-LDA shr=%.2f prior=%s K=%d: acc %.3f cov@90 %.2f @95 %.2f'%((shr,pr,K)+tuple(r)))
names=['lda','face','wiki']; W=[]
for K in (20,40):
    for rep in range(3):
        FS={};SDd={}
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,K,replace=False); FS[e]=mkp(0.7)(e,seeds); SDd[e]=np.setdiff1d(named,seeds)
        Xt=np.concatenate([np.stack([FS[o][k][SDd[o]] for k in names],-1) for o in EP]); Yt=np.concatenate([Y[o][SDd[o]] for o in EP]); W.append(fit(Xt,Yt))
W=np.array(W); w=W.mean(0); print('أوزان',dict(zip(names,np.round(w,2))),'sd',np.round(W.std(0),2))
for K in (0,20,40):
    cor=[];con=[]
    for rep in range(3 if K else 1):
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,min(K,len(named)),replace=False) if K else np.array([],int); te=np.setdiff1d(named,seeds)
            F=mkp(0.7)(e,seeds); Xe=np.stack([F[k][te] for k in names],-1); s=Xe@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True); cor.append(p.argmax(1)==Y[e][te]); con.append(p.max(1))
    c=np.concatenate(cor);q=np.concatenate(con); print('K=%d أوزان ثابتة: acc %.3f cov@90 %.2f @95 %.2f'%(K,c.mean(),covat(c,q,.9),covat(c,q,.95)))
