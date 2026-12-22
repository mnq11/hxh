import sys,pickle,numpy as np,warnings
warnings.filterwarnings('ignore')
ARGS=sys.argv[1:]; sys.argv=['x']
exec(open('scripts/auto_exp8.py').read().split("POOLMODE=None")[0])
def probs(e,S):
    Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][S]]) if len(S) else np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e])
    ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][S]]) if len(S) else np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e])
    L=lda_pooled(Xtr,ytr,X[e],0.7); wk=np.tile(np.log1p(EP[e]['wiki']),(len(X[e]),1)); return fuse(L,FZ[e],wk)
def pick(e,S,cand,strategy,rs,B=10):
    if strategy=='random': return list(rs.choice(cand,min(B,len(cand)),replace=False))
    P=probs(e,S); conf=P.max(1)
    if strategy=='uncert': return list(cand[np.argsort(conf[cand])[:B]])
    if strategy=='margin':
        ps=np.sort(P,1); m=ps[:,-1]-ps[:,-2]; return list(cand[np.argsort(m[cand])[:B]])
    if strategy=='uncert+div':
        pool=list(cand[np.argsort(conf[cand])[:max(B*4,40)]]); out=[]; 
        while pool and len(out)<B:
            if not out: out.append(pool.pop(0)); continue
            d=[max(X[e][c]@X[e][o] for o in out) for c in pool]; j=int(np.argmin(d)); out.append(pool.pop(j))
        return out
    if strategy=='cover':
        Sm=X[e]@X[e].T; best=np.zeros(len(X[e]))
        for s in S: best=np.maximum(best,Sm[s])
        out=[]; cand=list(cand)
        for _ in range(B):
            gains=[np.maximum(Sm[c]-best,0).sum() for c in cand]; j=int(np.argmax(gains)); c=cand.pop(j); out.append(c); best=np.maximum(best,Sm[c])
        return out
for strat in ['random','cover','uncert','margin','uncert+div']:
    acc={20:[],40:[],60:[]}; cov={20:[],40:[],60:[]}
    for seed in (0,1):
        rs=np.random.RandomState(seed)
        for e in EP:
            named=np.where(Y[e]>=0)[0]; S=[]
            for step in range(6):
                cand=np.setdiff1d(np.arange(len(Y[e])),S) if strat in('cover',) else np.setdiff1d(named,S)
                if strat=='cover': cand=np.array([c for c in np.setdiff1d(named,S)])
                S+=pick(e,S,cand,strat,rs)
                if len(S) in (20,40,60):
                    te=np.setdiff1d(named,S); P=probs(e,np.array(S)); c=P.argmax(1)[te]==Y[e][te]; acc[len(S)].append(c); cov[len(S)].append(P.max(1)[te])
    print('%-11s '%strat+' | '.join('%d سطراً: acc %.3f cov@90 %.2f'%(k,np.concatenate(acc[k]).mean(),covat(np.concatenate(acc[k]),np.concatenate(cov[k]),.9)) for k in (20,40,60)))
