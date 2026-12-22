import sys
sys.argv=['x']
exec(open('scripts/auto_exp3.py').read().split("for K in [int(a)")[0])
from sklearn.covariance import ledoit_wolf
# قيمة الانكماش التلقائية
Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP])
Xc=Xtr-np.array([Xtr[ytr==c].mean(0) for c in ytr[:0]] or [0]) 
cent=np.zeros_like(Xtr)
for c in set(ytr): cent[ytr==c]=Xtr[ytr==c].mean(0)
R=Xtr-cent; R=R/(R.std(0)+1e-6); print('auto shrinkage (LW) =',round(ledoit_wolf(R)[1],3))
for K in (20,40):
    for shr in (0.7,0.85,0.95):
        r=run(K,mk(shr),['lda','face','wiki','epnamed']); print('K=%d shrinkage=%.2f: acc %.3f cov@90 %.2f @95 %.2f'%((K,shr)+tuple(r)))
