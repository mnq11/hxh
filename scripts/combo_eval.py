import json,base64,glob,collections,numpy as np,sys
A='content/ANIME/'
sp=json.load(open(A+'speakers.json'))['episodes']
R=np.load(A+'clip_refs.npz'); RE=R['RE']; refs=[r.split('|')[0] for r in R['refs']]
FE=[];fn=[]
for f in sorted(glob.glob(A+'clip_fr_*.npz'),key=lambda x:int(x.split('_')[-1][:-4])):
    d=np.load(f); FE.append(d['FE']); fn+=list(d['files'])
FE=np.concatenate(FE); fidx={f:i for i,f in enumerate(fn)}
chars=sorted(set(refs)); ci={c:i for i,c in enumerate(chars)}
sim=np.einsum('fcd,rd->fcr',FE,RE).max(1); sc=np.full((len(fn),len(chars)),-1.0)
for j,c in enumerate(refs): sc[:,ci[c]]=np.maximum(sc[:,ci[c]],sim[:,j])
Z=(sc-sc.mean(0))/(sc.std(0)+1e-6)
def loadv(n):
    d=json.load(open(A+'voice2/E%03d.json'%n)); e=np.frombuffer(base64.b64decode(d['e']),dtype=np.uint8).astype(np.float32).reshape(-1,d['dims'])/255*d['scale']
    return d['t'],d['h'],e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9)
X=[];Y=[];EP=[];IZ=[]
for n,m in sp.items():
    n=int(n); t,h,e=loadv(n)
    for i,(ti,hi) in enumerate(zip(t,h)):
        k='%.1f'%ti+('b' if hi==1 else '')
        if k in m and not m[k].startswith('#'):
            fnm='E%03d_%.1f.jpg'%(n,ti)
            if fnm not in fidx: continue
            X.append(e[i]);Y.append(m[k]);EP.append(n);IZ.append(Z[fidx[fnm]])
X=np.array(X);Y=np.array(Y);EP=np.array(EP);IZ=np.array(IZ);N=len(Y)
print('lines',N,'eps',sorted(set(EP)))
S=X@X.T
castep={n:{y for y,e in zip(Y,EP) if e==n} for n in set(EP)}
def vscores(i):
    v={}
    cls=collections.defaultdict(list)
    for j in range(N):
        if j!=i: cls[Y[j]].append(S[i,j])
    for c,l in cls.items(): v[c]=np.mean(sorted(l,reverse=True)[:2])
    return v
V=[vscores(i) for i in range(N)]
def lz(a):
    a=np.array(a,float); return (a-a.mean())/(a.std()+1e-6)
def run(wi,mode,thr=None):
    out=[]
    for i in range(N):
        cand=[c for c in (castep[EP[i]] if mode=='cast' else chars) if c in ci]
        if Y[i] not in cand: continue
        vs=[V[i].get(c,np.nan) for c in cand]; lo=np.nanmin(vs) if not np.all(np.isnan(vs)) else 0
        vs=[lo if np.isnan(x) else x for x in vs]
        ims=[IZ[i][ci[c]] for c in cand]
        s=lz(vs)+wi*lz(ims) if wi<50 else lz(ims)
        o=np.argsort(-s); out.append((cand[o[0]]==Y[i], s[o[0]]-s[o[1]] if len(o)>1 else 9))
    return np.array(out,float)
for mode in ('cast','all'):
    print('\n== candidates:',mode)
    for wi in (0,0.25,0.5,0.75,1,1.5,2,99):
        r=run(wi,mode); name='voice only' if wi==0 else 'image only' if wi==99 else f'combo wi={wi}'
        line=f'{name:14s} n={len(r)} acc={r[:,0].mean():.3f} |'
        for th in (0.5,1,1.5):
            k=r[:,1]>=th; line+=f' m>={th}: cov {k.mean():.2f} prec {r[k,0].mean() if k.sum() else 0:.3f} |'
        print(line)
