import sys
sys.argv=['x']
exec(open('scripts/auto_exp5.py').read().split("names=['lda','face','wiki']; W=[]")[0])
w=np.array([2.47,0.72,3.74])
# معايرة الصفحة الفعلية: 5 طيّات عشوائية على كل الأسطر الموسومة (مراجع من كل الحلقات بما فيها الحلقة نفسها)
rs=np.random.RandomState(5); allidx=[(e,i) for e in EP for i in np.where(Y[e]>=0)[0]]; rs.shuffle(allidx); folds=[allidx[k::5] for k in range(5)]
cor=[];con=[]
for k in range(5):
    test=set(folds[k]); 
    Xtr=np.array([X[e][i] for e in EP for i in np.where(Y[e]>=0)[0] if (e,i) not in test]); ytr=np.array([Y[e][i] for e in EP for i in np.where(Y[e]>=0)[0] if (e,i) not in test])
    for e in EP:
        te=[i for (ee,i) in folds[k] if ee==e]
        if not te: continue
        S=lda_pooled(Xtr,ytr,X[e][te],0.7); fz=FZ[e][te]; wk=np.tile(np.log1p(EP[e]['wiki']),(len(te),1))
        s=w[0]*S+w[1]*fz+w[2]*wk; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True); cor.append(p.argmax(1)==Y[e][te]); con.append(p.max(1))
c=np.concatenate(cor);q=np.concatenate(con); print('L (LDA+صورة+ويكي) بطيّات عشوائية: acc %.3f cov@90 %.2f @95 %.2f'%(c.mean(),covat(c,q,.9),covat(c,q,.95)))
