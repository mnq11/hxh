import sys,pickle,numpy as np,warnings
warnings.filterwarnings('ignore')
ARGS=sys.argv[1:]; sys.argv=['x']
exec(open('scripts/auto_exp5.py').read().split("def mkp")[0])
def lda_pooled(Xtr,ytr,Xte,shr,prior=True):
    cls=[c for c in sorted(set(ytr)) if (ytr==c).sum()>=2]; m=np.isin(ytr,cls); Xt=Xtr[m].astype(np.float32); yt=ytr[m]
    MU=np.zeros((C,Xt.shape[1]),np.float32); cnt=np.bincount(yt,minlength=C)
    for c in cls: MU[c]=Xt[yt==c].mean(0)
    Rr=Xt-MU[yt]; sd=Rr.std(0)+1e-6; Z=Rr/sd; Sw=(Z.T@Z)/len(Z); Sig=(1-shr)*Sw+shr*np.eye(Sw.shape[0],dtype=np.float32)
    Sinv=np.linalg.inv(Sig.astype(np.float64)); out=np.full((len(Xte),C),np.nan,dtype=np.float32); Xz=(Xte/sd).astype(np.float32)
    for c in cls:
        mz=(MU[c]/sd).astype(np.float64); a=Sinv@mz; b=-0.5*mz@a+(np.log(cnt[c]/len(yt)) if prior else 0); out[:,c]=Xz@a.astype(np.float32)+b
    lo=np.nanmin(out); out=np.where(np.isnan(out),lo-1,out); return zs(out)
ALL=pickle.load(open('work/autotest/all.pkl','rb'))
W=np.array([5.21,0.6,3.2])
lab=set(EP)
PE=[n for n in ALL if n not in lab]
PX=np.concatenate([ALL[n]['emb'] for n in PE]); PF=np.concatenate([np.nan_to_num(zs(np.where(np.isnan(ALL[n]['fz']),np.nanmean(ALL[n]['fz']) if np.isfinite(ALL[n]['fz']).any() else 0,ALL[n]['fz']))) for n in PE]); PW=np.concatenate([np.tile(np.log1p(ALL[n]['wiki']),(len(ALL[n]['emb']),1)) for n in PE])
print('pool lines',len(PX))
def fuse(L,F,Wk): 
    s=W[0]*L+W[1]*F+W[2]*Wk; s=s-s.max(1,keepdims=True); p=np.exp(s); return p/p.sum(1,keepdims=True)
def selftrain(e,K,rounds,tau,cap,seed):
    rs=np.random.RandomState(seed); named=np.where(Y[e]>=0)[0]; seeds=rs.choice(named,min(K,len(named)),replace=False) if K else np.array([],int); te=np.setdiff1d(named,seeds)
    Xtr=np.concatenate([X[o][Y[o]>=0] for o in EP if o!=e]+[X[e][seeds]]); ytr=np.concatenate([Y[o][Y[o]>=0] for o in EP if o!=e]+[Y[e][seeds]])
    # الحلقة المختبَرة نفسها تدخل الحوض (تحويلي) بلا تسمياتها
    Fe=FZ[e]; We=np.tile(np.log1p(EP[e]['wiki']),(len(X[e]),1))
    allX=np.concatenate([PX,X[e]]); allF=np.concatenate([PF,Fe]); allW=np.concatenate([PW,We]); res=[]
    ex_x=np.zeros((0,X[e].shape[1]),dtype=np.float32); ex_y=np.zeros(0,int)
    for r in range(rounds+1):
        Xt=np.concatenate([Xtr,ex_x]); yt=np.concatenate([ytr,ex_y])
        L=lda_pooled(Xt,yt,allX,0.7); Pp=fuse(L,allF,allW)
        pe=Pp[len(PX):][te]; res.append((pe.argmax(1)==Y[e][te],pe.max(1),len(ex_y)))
        if r==rounds: break
        conf=Pp.max(1); top=Pp.argmax(1); sel=[]
        for c in range(C):
            idx=np.where((top==c)&(conf>=tau))[0]
            if len(idx)>cap: idx=idx[np.argsort(-conf[idx])[:cap]]
            sel+=list(idx)
        sel=np.array(sel,int); ex_x=allX[sel]; ex_y=top[sel]
    return res

POOLMODE=None
def run_cfg(K,tau,cap,rounds=2,seeds=(0,1),pool='all'):
    global PX,PF,PW
    agg=[[] for _ in range(rounds+1)]; extra=[]
    PX0,PF0,PW0=PX,PF,PW
    if pool=='none': PX,PF,PW=PX0[:0],PF0[:0],PW0[:0]
    for seed in seeds:
        for e in EP:
            rs_=selftrain(e,K,rounds,tau,cap,seed)
            for r,(c,q,ne) in enumerate(rs_): agg[r].append((c,q))
            extra.append(rs_[-1][2])
    PX,PF,PW=PX0,PF0,PW0
    out=[]
    for r in range(rounds+1):
        c=np.concatenate([a for a,_ in agg[r]]); q=np.concatenate([b for _,b in agg[r]]); out.append((c.mean(),covat(c,q,.9),covat(c,q,.95)))
    return out,np.mean(extra)
for K in [int(a) for a in ARGS] or [0]:
    for pool,tau,cap in (('all',0.95,100),('all',0.98,50),('all',0.99,300),('none',0.9,100),('none',0.95,100)):
        o,ex=run_cfg(K,tau,cap,pool=pool); print('K=%d حوض=%s tau=%.2f cap=%d مضاف=%d | '%(K,pool,tau,cap,ex)+' | '.join('ج%d: %.3f/%.2f/%.2f'%((r,)+x) for r,x in enumerate(o)))
