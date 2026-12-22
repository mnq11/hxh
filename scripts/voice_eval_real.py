import json,base64,sys,collections
import numpy as np
A='/sessions/rcw-01jfgxcmjigne4esg3eqequu/mnt/hxh/content/ANIME/'
sp=json.load(open(A+'speakers.json',encoding='utf-8'))['episodes']
def load(n):
    d=json.load(open(A+'voice2/E%03d.json'%n,encoding='utf-8'))
    e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    e/= (np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
    return d['t'],d['h'],e
X=[];Y=[];EP=[];H=[]
for n,m in sp.items():
    n=int(n);t,h,e=load(n)
    miss=0
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti + ('b' if hi==1 else '')
        if k in m:
            X.append(e[i]);Y.append(m[k]);EP.append(n);H.append(hi)
    print('E',n,'labeled',len(m),'matched',sum(1 for x in EP if x==n))
X=np.array(X);Y=np.array(Y);EP=np.array(EP);H=np.array(H)
S=X@X.T
def predict(i,mask,topk=2):
    # mask: allowed reference indices
    cls=collections.defaultdict(list)
    for j in np.where(mask)[0]:
        cls[Y[j]].append(S[i,j])
    sc={}
    for c,v in cls.items():
        v=sorted(v,reverse=True)[:topk]
        sc[c]=np.mean(v)
    r=sorted(sc.items(),key=lambda x:-x[1])
    if not r: return None,0,0
    best=r[0]; sec=r[1][1] if len(r)>1 else 0
    return best[0],best[1],best[1]-sec
def report(title,idx,maskf,real_only=True):
    res=[]
    for i in idx:
        if real_only and Y[i].startswith('#'): continue
        mk=maskf(i)
        # exclude special labels from refs
        mk=mk&np.array([not y.startswith('#') for y in Y])
        p,s,mg=predict(i,mk)
        if p is None: continue
        res.append((p==Y[i],s,mg,H[i]))
    r=np.array([(a,b,c,d) for a,b,c,d in res],dtype=float)
    print('\n==',title,'n=',len(r),'acc=%.3f'%r[:,0].mean())
    for th in (0,0.02,0.05,0.08,0.12,0.2):
        k=r[:,2]>=th
        if k.sum(): print('  margin>=%.2f cov=%.2f prec=%.3f'%(th,k.mean(),r[k,0].mean()))
    # halves vs single
    for hh,name in ((-1,'single'),(0,'half0'),(1,'half1')):
        k=r[:,3]==hh
        if k.sum()>5: print('  ',name,k.sum(),'acc=%.3f'%r[k,0].mean())
    return r
N=len(Y)
allidx=range(N)
# 1 LOO pooled
report('LOO pooled (all eps)',allidx,lambda i:(np.arange(N)!=i))
# 2 within-episode LOO
report('LOO within-episode only',allidx,lambda i:(EP==EP[i])&(np.arange(N)!=i))
# 3 cross-episode only
report('cross-episode only (refs from other eps)',allidx,lambda i:(EP!=EP[i]))
# 4 train E1+E2 -> E116 ; train E116 -> E1,E2
report('train E1+E2 -> test E116',[i for i in allidx if EP[i]==116],lambda i:(EP!=116))
report('train E116+E2 -> test E1',[i for i in allidx if EP[i]==1],lambda i:(EP!=1))
report('train E1+E116 -> test E2',[i for i in allidx if EP[i]==2],lambda i:(EP!=2))
# per-speaker accuracy in cross-episode
mk=lambda i:(EP!=EP[i])
per=collections.defaultdict(list)
for i in allidx:
    if Y[i].startswith('#'): continue
    m=mk(i)&np.array([not y.startswith('#') for y in Y])
    p,s,mg=predict(i,m)
    if p is None: continue
    per[Y[i]].append(p==Y[i])
print('\nper-speaker cross-episode accuracy')
for c,v in sorted(per.items(),key=lambda x:-len(x[1])):
    if len(v)>=4: print('  %-28s n=%3d acc=%.2f'%(c,len(v),np.mean(v)))
# class mean cosine matrix for main speakers
main=[c for c,k in collections.Counter(Y).most_common(12) if not c.startswith('#')]
print('\nmean cos between class centroids (per-class)')
cent={c:(lambda v:v/np.linalg.norm(v))(X[Y==c].mean(0)) for c in main}
print(' '*14+' '.join('%5s'%c[:5] for c in main))
for a in main: print('%-14s'%a[:13]+' '.join('%5.2f'%(cent[a]@cent[b]) for b in main))
# narrator
nm=Y=='#n'
print('\nnarrator lines',nm.sum(),'by ep',collections.Counter(EP[nm]))
