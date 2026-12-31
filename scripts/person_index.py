# يبني بيانات صفحة #/persons من content/ANIME/person/E###.json:
#  content/ANIME/pidx/E###.json  لكل حلقة: صندوق كل شخص ولقطته، بصمة مضغوطة (PCA 128 بُعداً int8)، ومجموعته، ومرشحو كل مجموعة من صور الويكي
#  content/ANIME/pidx/index.json قائمة الحلقات الجاهزة. الاستخدام: python scripts/person_index.py
import json,base64,os,sys,glob,time,numpy as np,cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from person_feats import color_feat
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
A='content/ANIME/'; DIM=128; CW=2.0**0.5; TH=float(os.environ.get('PI_TH','0.45'))
def i8(e,sh,sc=1.0):
    x=np.frombuffer(base64.b64decode(e),np.int8).astype(np.float32).reshape(sh)*sc/127; return x/(np.linalg.norm(x,axis=-1,keepdims=True)+1e-9)
nz=lambda v:v/(np.linalg.norm(v,axis=1,keepdims=True)+1e-9)
os.makedirs(A+'pidx',exist_ok=True)
EP={}
for f in sorted(glob.glob(A+'person/E[0-9][0-9][0-9].json')):
    n=int(os.path.basename(f)[1:4]); P=json.load(open(f)); T=json.load(open(A+'kf/E%03d/done.json'%n))['t']; ix={}
    if not P['t']: continue
    for i,t in enumerate(T): ix.setdefault(t,i+1)
    fr=[ix[t] for t in P['t']]; cf=A+'pidx/col%03d.npy'%n
    C=np.load(cf) if os.path.exists(cf) else None
    if C is None or len(C)!=len(fr):
        C=[];last=(0,None)
        for k,b in zip(fr,P['b']):
            if last[0]!=k: last=(k,cv2.imread(A+'kf/E%03d/%05d.jpg'%(n,k)))
            C.append(color_feat(last[1],b))
        C=np.array(C,np.float32); np.save(cf,C)
    EP[n]=dict(P=P,fr=fr,q=i8(P['e'],(-1,3,512)),C=C)
assert EP,'لا توجد ملفات person/ بعد'
# متوسطات مشتركة ثم PCA على كل الحلقات
mq=np.mean([d['q'].mean(0) for d in EP.values()],0); mc=np.mean([d['C'].mean(0) for d in EP.values()],0)
def feat(d): return np.concatenate([nz(d['q'][:,k]-mq[k]) for k in range(3)]+[CW*nz(d['C']-mc)],1)/5**.5
F={n:feat(d) for n,d in EP.items()}; rng=np.random.RandomState(0)
Z=np.concatenate([v if len(v)<=400 else v[rng.choice(len(v),400,False)] for v in F.values()]); w,V=np.linalg.eigh(Z.T@Z/len(Z)); V=V[:,::-1][:,:DIM]
def cluster(X,fr,th):                       # تجميع هرمي بمتوسط الارتباط، ولا يجتمع شخصان من اللقطة نفسها
    n=len(X); S=X@X.T; fr=np.array(fr); S[fr[:,None]==fr[None]]=-9; np.fill_diagonal(S,-99); sz=np.ones(n); lab=np.arange(n); live=np.ones(n,bool)
    best=S.argmax(1); bv=S[np.arange(n),best]
    while True:
        i=int(np.where(live,bv,-99).argmax()); 
        if bv[i]<th: break
        j=int(best[i]); s=(S[i]*sz[i]+S[j]*sz[j])/(sz[i]+sz[j]); s[(S[i]<=-9)|(S[j]<=-9)]=-9; s[i]=s[j]=-99; s[~live]=-99
        S[i]=s; S[:,i]=s; S[j]=-99; S[:,j]=-99; sz[i]+=sz[j]; live[j]=False; lab[lab==j]=i; bv[j]=-99
        best[i]=S[i].argmax(); bv[i]=S[i][best[i]]
        for k in np.where(live&((best==j)|(best==i)))[0]: best[k]=S[k].argmax(); bv[k]=S[k][best[k]]
        up=live&(S[:,i]>bv); best[up]=i; bv[up]=S[up,i]
    _,o=np.unique(lab,return_inverse=True); return o
R=json.load(open(A+'face/refs.json')); RE=i8(R['e'],(-1,512)); OW=np.array(R['owner']); RID=R['ids']; wiki=json.load(open('site/data/ep_chars_wiki.json')); RC=nz(RE-RE.mean(0))
out=[]
for n,d in EP.items():
    X=nz(F[n]@V); lab=cluster(X,d['fr'],TH); K=lab.max()+1; order=np.argsort(-np.bincount(lab)); rk=np.empty(K,int); rk[order]=np.arange(K); lab=rk[lab]
    cast=[c for c in wiki.get(str(n),{}) if c in RID]; cand=[]
    if cast:
        q=nz(d['q'][:,0]-mq[0]); S=np.stack([(q@RC[OW==RID.index(c)].T).max(1) for c in cast],1); S=(S-S.mean(0))/(S.std(0)+1e-6)
        for k in range(K): o=np.argsort(-S[lab==k].mean(0))[:5]; cand.append([cast[a] for a in o])
    e=np.clip(np.round(X/0.6*127),-127,127).astype(np.int8)
    json.dump(dict(n=n,t=d['P']['t'],f=d['fr'],b=d['P']['b'],s=d['P']['s'],k=lab.tolist(),cand=cand,e=base64.b64encode(e.tobytes()).decode(),d=DIM),open(A+'pidx/E%03d.json'%n,'w'),ensure_ascii=False)
    out.append(dict(n=n,p=len(X),k=int(K))); print('E%03d: %d شخصاً في %d مجموعة (%d منها ≥3)'%(n,len(X),K,(np.bincount(lab)>=3).sum()))
json.dump(dict(eps=out,dim=DIM,th=TH),open(A+'pidx/index.json','w'))
print('محفوظ من التباين %.0f٪'%(100*w[::-1][:DIM].sum()/w.sum()))
import person_global; person_global.main()
