# دقة كل متحدث بالتدريب على الحلقات الأخرى (ترك حلقة خارجاً): صوت فقط مقابل LDA+صورة+ويكي
import pickle,numpy as np,warnings,collections
warnings.filterwarnings('ignore')
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
P=pickle.load(open('work/autotest/data.pkl','rb')); D=P['D']; chars=P['chars']; C=len(chars)
EP={d['n']:d for d in D}
zs=lambda S:(S-S.mean(1,keepdims=True))/(S.std(1,keepdims=True)+1e-6)
def arr(e):
    d=EP[e]; X=np.array([l['emb'] for l in d['lines']]); Y=np.array([l['y'] for l in d['lines']]); F=np.array([l['fz'] for l in d['lines']])
    mu=np.nanmean(F); F=np.nan_to_num(zs(np.where(np.isnan(F),mu if np.isfinite(mu) else 0,F))); return X,Y,F,np.log1p(d['wiki'])
R={'top2':[], 'lda':[], 'comb':[]}; Ys=[]
for e in EP:
    Xs=[];ys=[]
    for o in EP:
        if o==e: continue
        X,Y,_,_=arr(o); m=Y>=0; Xs.append(X[m]); ys.append(Y[m])
    Xt=np.concatenate(Xs); yt=np.concatenate(ys); X,Y,F,W=arr(e); m=Y>=0
    ok=[c for c in set(yt) if (yt==c).sum()>=2]; k=np.isin(yt,ok)
    l=LDA(solver='eigen',shrinkage=0.7).fit(Xt[k],yt[k]); ds=l.decision_function(X); LD=np.full((len(X),C),ds.min()-1)
    for j,c in enumerate(l.classes_): LD[:,c]=ds[:,j]
    sim=X@Xt.T; T2=np.full((len(X),C),sim.min())
    for c in set(yt): T2[:,c]=np.sort(sim[:,yt==c],axis=1)[:,::-1][:,:2].mean(1)
    R['top2'].append(T2.argmax(1)[m]); R['lda'].append(LD.argmax(1)[m]); R['comb'].append((5.21*zs(LD)+0.6*F+3.2*W[None,:]).argmax(1)[m]); Ys.append(Y[m])
Y=np.concatenate(Ys); P_={k:np.concatenate(v) for k,v in R.items()}
cnt=collections.Counter(Y)
print('الصنف | n | صوت قريب | LDA | LDA+صورة+ويكي')
for c,n in cnt.most_common(14):
    print('%-22s %4d  %3.0f%%  %3.0f%%  %3.0f%%'%(chars[c],n,*[100*(P_[k][Y==c]==c).mean() for k in ('top2','lda','comb')]))
print('الكل %d: %.3f %.3f %.3f'%(len(Y),*[(P_[k]==Y).mean() for k in ('top2','lda','comb')]))
for a,b in (('Killua Zoldyck','Gon Freecss'),('Gon Freecss','Killua Zoldyck')):
    i,j=chars.index(a),chars.index(b)
    print('%s -> خطأ بـ%s: صوت %d / مركّب %d من %d'%(a,b,((P_['top2']==j)&(Y==i)).sum(),((P_['comb']==j)&(Y==i)).sum(),(Y==i).sum()))
