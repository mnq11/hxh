import sys
sys.argv=['x']
exec(open('scripts/auto_exp6.py').read().split("rs=np.random")[0])
rs=np.random.RandomState(5); allidx=[(e,i) for e in EP for i in np.where(Y[e]>=0)[0]]; rs.shuffle(allidx); folds=[allidx[k::5] for k in range(5)]
rows=[]  # (e, feats dict, y)
FE={e:[] for e in EP}
for k in range(5):
    test=set(folds[k]); Xtr=np.array([X[e][i] for e in EP for i in np.where(Y[e]>=0)[0] if (e,i) not in test]); ytr=np.array([Y[e][i] for e in EP for i in np.where(Y[e]>=0)[0] if (e,i) not in test])
    for e in EP:
        te=np.array(sorted(i for (ee,i) in folds[k] if ee==e),int)
        if len(te)==0: continue
        N=len(Y[e]); known=np.where(np.array([(e,i) in test for i in range(N)]),-1,Y[e]); d=EP[e]
        S=lda_pooled(Xtr,ytr,X[e][te],0.7)
        cnt=np.bincount(known[known>=0],minlength=C)
        def oh(dd):
            A=np.zeros((len(te),C))
            for r,i in enumerate(te):
                q=i+dd
                if 0<=q<N and known[q]>=0: A[r,known[q]]=1
            return A
        nl=np.zeros((len(te),C));nn=np.zeros((len(te),C))
        for r,i in enumerate(te):
            for c in d['lines'][i]['names']: nl[r,c]=1
            for dd in (-2,-1,1,2):
                q=i+dd
                if 0<=q<N:
                    for c in d['lines'][q]['names']: nn[r,c]+=1
        ef=np.tile(np.log1p(cnt),(len(te),1))
        F=dict(lda=S,face=FZ[e][te],wiki=np.tile(np.log1p(d['wiki']),(len(te),1)),ef=ef,p1=oh(-1),p2=oh(-2),x1=oh(1),x2=oh(2),nl=nl,nn=nn); FE[e].append((te,F))
def cat(e):
    ys=np.concatenate([Y[e][te] for te,F in FE[e]]); Fs={k:np.concatenate([F[k] for te,F in FE[e]]) for k in FE[e][0][1]}; return ys,Fs
DAT={e:cat(e) for e in EP}
for nm,names in [('LDA+صورة+ويكي',['lda','face','wiki']),('+تكرار الحاضرين',['lda','face','wiki','ef']),('+سياق الجيران',['lda','face','wiki','ef','p1','p2','x1','x2']),('+المنادى',['lda','face','wiki','ef','p1','p2','x1','x2','nl','nn'])]:
    cor=[];con=[]
    for e in EP:
        Xt=np.concatenate([np.stack([DAT[o][1][k] for k in names],-1) for o in EP if o!=e]); Yt=np.concatenate([DAT[o][0] for o in EP if o!=e]); w=fit(Xt,Yt)
        Xe=np.stack([DAT[e][1][k] for k in names],-1); s=Xe@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True); cor.append(p.argmax(1)==DAT[e][0]); con.append(p.max(1))
    c=np.concatenate(cor);q=np.concatenate(con); print('%-18s acc %.3f cov@90 %.2f @95 %.2f'%(nm,c.mean(),covat(c,q,.9),covat(c,q,.95)),dict(zip(names,np.round(w,2))) if nm.startswith('+المنادى') else '')
names=['lda','face','wiki']
Xt=np.concatenate([np.stack([DAT[o][1][k] for k in names],-1) for o in EP]); Yt=np.concatenate([DAT[o][0] for o in EP]); print('أوزان نهائية (كل الحلقات):',dict(zip(names,np.round(fit(Xt,Yt),2))))
