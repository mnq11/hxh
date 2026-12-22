import sys
sys.argv=['x']
exec(open('scripts/auto_exp3.py').read().split("for K in [int(a)")[0])
names=['lda','face','wiki','epnamed']
W=[]
for K in (20,40):
    for rep in range(3):
        FS={};SDd={}
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,K,replace=False); FS[e]=mk(0.7)(e,seeds); SDd[e]=np.setdiff1d(named,seeds)
        Xt=np.concatenate([np.stack([FS[o][k][SDd[o]] for k in names],-1) for o in EP]); Yt=np.concatenate([Y[o][SDd[o]] for o in EP])
        W.append(fit(Xt,Yt))
W=np.array(W); print('أوزان',dict(zip(names,np.round(W.mean(0),2))),'sd',np.round(W.std(0),2))
# اختبار ثابت الأوزان: ترك حلقة خارجاً + أوزان ثابتة
w=W.mean(0)
for K in (0,20,40):
    cor=[];con=[]
    for rep in range(3 if K else 1):
        for e in EP:
            named=np.where(Y[e]>=0)[0]; seeds=rng.choice(named,min(K,len(named)),replace=False) if K else np.array([],int); te=np.setdiff1d(named,seeds)
            F=mk(0.7)(e,seeds); Xe=np.stack([F[k][te] for k in names],-1); s=Xe@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True); cor.append(p.argmax(1)==Y[e][te]); con.append(p.max(1))
    c=np.concatenate(cor);q=np.concatenate(con); print('K=%d أوزان ثابتة: acc %.3f cov@90 %.2f @95 %.2f'%(K,c.mean(),covat(c,q,.9),covat(c,q,.95)))
