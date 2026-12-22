import json,base64,re,collections,numpy as np,sys
A='content/ANIME/'
sp=json.load(open(A+'speakers.json'))['episodes']
def ts(s):
    p=s.replace(',','.').split(':'); p=[float(x) for x in p]; 
    return p[0]*3600+p[1]*60+p[2] if len(p)==3 else p[0]*60+p[1]
def vtt(path):
    out=[];L=open(path,encoding='utf-8').read().split('\n');i=0
    while i<len(L):
        if '-->' in L[i]:
            a,b=L[i].split('-->');t=[];i+=1
            while i<len(L) and L[i].strip(): t.append(L[i].strip());i+=1
            out.append((ts(a.strip()),ts(b.strip().split()[0]),' '.join(t)))
        i+=1
    return out
def b64(e,d,sc): 
    x=np.frombuffer(base64.b64decode(e),dtype=np.uint8).astype(np.float32).reshape(-1,d)/255*sc
    return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
refs=json.load(open(A+'face/refs.json')); RE=b64(refs['e'],512,0.8); RID=refs['ids']; OW=np.array(refs['owner']); MU=np.array(refs['mu']); SD=np.array(refs['sd'])
chars=sorted({y for m in sp.values() for y in m.values() if not y.startswith('#')}); ci={c:i for i,c in enumerate(chars)}; C=len(chars)
cid2idx={c:RID.index(c) for c in chars if c in RID}
def alias(c):
    toks=[t for t in re.split(r"[\s]+",c) if len(t)>=3]
    al={toks[0].lower()} if toks else set()
    return al
AL={c:alias(c) for c in chars}
AL['Gon Freecss']={'gon'}; AL['Killua Zoldyck']={'killua'}; AL['Kurapika']={'kurapika'}; AL['Leorio Paradinight']={'leorio'}; AL['Hisoka Morow']={'hisoka'}
def named(text):
    w=set(re.findall(r"[a-z']+",text.lower())); w|={x[:-2] for x in w if x.endswith("'s")}
    return [ci[c] for c in chars if AL[c]&w]
rows=[]  # per labeled line
for n,m in sp.items():
    n=int(n)
    v=json.load(open(A+'voice2/E%03d.json'%n)); T=v['t'];H=v['h'];VE=b64(v['e'],v['dims'],v['scale'])
    f=json.load(open(A+'face/E%03d.json'%n)); FT={round(t,1):i for i,t in enumerate(f['t'])}; FE=b64(f['e'],512,0.8).reshape(len(f['t']),3,512)
    ar=vtt(A+'subs/E%03d.ar.vtt'%n); en=vtt(A+'subs_en/E%03d.en.vtt'%n)
    def entext(t0):
        ca=[c for c in ar if abs(c[0]-t0)<0.15]; 
        if not ca: return ''
        a0,a1=ca[0][0],ca[0][1]; best=''; bo=0
        for e in en:
            o=min(a1,e[1])-max(a0,e[0])
            if o>bo: bo=o;best=e[2]
        return best
    seq=[]  # all cues in order
    for i,(t,h) in enumerate(zip(T,H)):
        k='%.1f'%t+('b' if h==1 else '')
        lab=m.get(k)
        seq.append((i,t,h,k,lab,entext(t)))
    for j,(i,t,h,k,lab,tx) in enumerate(seq):
        if lab is None or lab.startswith('#') or lab not in ci: continue
        fi=FT.get(round(t,1))
        if fi is None: continue
        # face
        sim=np.einsum('cd,rd->cr',FE[fi],RE).max(0)
        fz=np.zeros(C)
        for c,ri in cid2idx.items():
            mk=OW==ri; fz[ci[c]]=(sim[mk].max()-MU[ri])/(SD[ri]+1e-6)
        nb=lambda d: [x for x in (seq[j+d] if 0<=j+d<len(seq) else None,) if x]
        def labof(d):
            if not (0<=j+d<len(seq)): return -1
            l=seq[j+d][4]; return ci[l] if l in ci else -1
        nl=np.zeros(C);nn=np.zeros(C);p1=np.zeros(C);p2=np.zeros(C);x1=np.zeros(C);x2=np.zeros(C)
        for c in named(tx): nl[c]=1
        npv=np.zeros(C);nnx=np.zeros(C)
        if j>0:
            for c in named(seq[j-1][5]): npv[c]=1
        if j+1<len(seq):
            for c in named(seq[j+1][5]): nnx[c]=1
        for d in (-2,-1,1,2):
            if 0<=j+d<len(seq):
                for c in named(seq[j+d][5]): nn[c]+=1
        if labof(-1)>=0:p1[labof(-1)]=1
        if labof(-2)>=0:p2[labof(-2)]=1
        if labof(1)>=0:x1[labof(1)]=1
        if labof(2)>=0:x2[labof(2)]=1
        rows.append(dict(txt=tx,npv=npv,nnx=nnx,n=n,i=i,y=ci[lab],emb=VE[i],fz=fz,nl=nl,nn=nn,p1=p1,p2=p2,x1=x1,x2=x2,key=(n,k)))
N=len(rows);print('lines',N,'classes',C)
EMB=np.array([r['emb'] for r in rows]);Y=np.array([r['y'] for r in rows]);EP=np.array([r['n'] for r in rows])
S=EMB@EMB.T
# voice top2 mean per class (LOO line)
VS=np.full((N,C),np.nan)
for i in range(N):
    for c in range(C):
        idx=np.where((Y==c)&(np.arange(N)!=i))[0]
        if len(idx): s=np.sort(S[i,idx])[::-1][:2]; VS[i,c]=s.mean()
lo=np.nanmin(VS); VS=np.where(np.isnan(VS),lo,VS)
def zs(a): return (a-a.mean(1,keepdims=True))/(a.std(1,keepdims=True)+1e-6)
fv=zs(VS); ff=zs(np.array([r['fz'] for r in rows]))
# episode frequency (other lines)
EF=np.zeros((N,C))
for i in range(N):
    m=(EP==EP[i])&(np.arange(N)!=i); EF[i]=np.log1p(np.bincount(Y[m],minlength=C))
# bag of words class affinity (leave-one-episode-out)
import math
tok=lambda t:[w for w in re.findall(r"[a-z']+",t.lower()) if len(w)>=3]
TK=[tok(r['txt']) for r in rows]
BW=np.zeros((N,C))
for e in set(EP):
    cnt=[collections.Counter() for _ in range(C)]; tot=np.zeros(C); df=collections.Counter()
    for i in range(N):
        if EP[i]!=e:
            cnt[Y[i]].update(TK[i]); tot[Y[i]]+=len(TK[i]); df.update(set(TK[i]))
    V=len(df)+1
    for i in np.where(EP==e)[0]:
        for c in range(C):
            BW[i,c]=sum(math.log((cnt[c][w]+0.5)/(tot[c]+0.5*V))-math.log((sum(cc[w] for cc in cnt)+0.5)/(tot.sum()+0.5*V)) for w in TK[i])
BW=zs(BW)
F={'bow':BW,'named_prev':np.array([r['npv'] for r in rows]),'named_next':np.array([r['nnx'] for r in rows]),'voice':fv,'face':ff,'named_in_line':np.array([r['nl'] for r in rows]),'named_nearby':np.array([r['nn'] for r in rows]),
   'prev1':np.array([r['p1'] for r in rows]),'prev2':np.array([r['p2'] for r in rows]),'next1':np.array([r['x1'] for r in rows]),'next2':np.array([r['x2'] for r in rows]),'ep_freq':EF}
def fit(names,tr,l2=1.0,it=300):
    X=np.stack([F[k] for k in names],-1); w=np.zeros(len(names)); w[0]=1
    for _ in range(it):
        s=X[tr]@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True)
        g=-(X[tr][np.arange(len(tr)),Y[tr]]-np.einsum('nc,ncf->nf',p,X[tr])).mean(0)+l2*w/len(tr)
        w-=0.5*g
    return w
def evalset(names):
    X=np.stack([F[k] for k in names],-1); P=np.zeros((N,C)); W=[]
    for e in sorted(set(EP)):
        tr=np.where(EP!=e)[0]; te=np.where(EP==e)[0]; w=fit(names,tr); W.append(w)
        s=X[te]@w; s-=s.max(1,keepdims=True); p=np.exp(s); p/=p.sum(1,keepdims=True); P[te]=p
    top=P.argmax(1); acc=(top==Y).mean(); conf=P.max(1)
    res=[acc]
    for th in (0.9,0.95,0.98):
        k=conf>=th; res+= [k.mean(), (top[k]==Y[k]).mean() if k.sum() else 0]
    return res,np.mean(W,0)
sets0=[('الصوت',['voice']),('الصوت+الصورة',['voice','face']),('+المنادى',['voice','face','named_in_line','named_nearby']),
 ('+تبادل الأدوار(السابق)',['voice','face','named_in_line','named_nearby','prev1','prev2']),
 ('+ذكر في الحلقة',['voice','face','named_in_line','named_nearby','prev1','prev2','ep_freq']),
 ('+السابق واللاحق',['voice','face','named_in_line','named_nearby','prev1','prev2','next1','next2','ep_freq']),
 ('بلا صورة+نص',['voice','named_in_line','named_nearby','prev1','prev2','ep_freq'])]
sets=[('الأساس: صوت+صورة+سياق',['voice','face','named_in_line','named_nearby','prev1','prev2','next1','next2','ep_freq']),
 ('+مفردات المتحدث',['voice','face','named_in_line','named_nearby','prev1','prev2','next1','next2','ep_freq','bow']),
 ('+منادى السابق/اللاحق',['voice','face','named_in_line','named_prev','named_next','prev1','prev2','next1','next2','ep_freq']),
 ('الكل',['voice','face','named_in_line','named_prev','named_next','prev1','prev2','next1','next2','ep_freq','bow'])]
print('%-26s %6s | p>=.90 cov prec | p>=.95 cov prec | p>=.98 cov prec'%('set','acc'))
for nm,ns in sets:
    r,w=evalset(ns); print('%-26s %.3f | %.2f %.3f | %.2f %.3f | %.2f %.3f'%((nm,)+tuple(r)), dict(zip(ns,np.round(w,2))))
