# يربط مجموعات الحلقات كلها ببعضها: content/ANIME/pidx/global.json = {g:{حلقة:[رقم المجموعة الشاملة لكل مجموعة]}, c:[تماسك كل مجموعة شاملة]}. يُشغَّل آلياً في نهاية person_index.py
import json,base64,os,sys,time,numpy as np
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
A='content/ANIME/'; TH=float(os.environ.get('PG_TH','0.45'))
def load():
    C=[];K=[];FR=[];N=[]
    for e in json.load(open(A+'pidx/index.json'))['eps']:
        n=e['n']; D=json.load(open(A+'pidx/E%03d.json'%n)); X=np.frombuffer(base64.b64decode(D['e']),np.int8).astype(np.float32).reshape(-1,D['d']); X/=np.linalg.norm(X,axis=1,keepdims=True)+1e-9; k=np.array(D['k']); f=np.array(D['f'])
        for c in range(k.max()+1):
            m=k==c   # المتوسط الخام: جداؤه = متوسط تشابه اللقطات زوجياً، فالمجموعة المختلطة لا تجذب غيرها
            C.append(X[m].mean(0)); K.append((n,c)); FR.append(set(f[m].tolist())); N.append(int(m.sum()))
    return np.array(C,np.float32),K,FR,np.array(N)
def link(C,K,FR,N,th):
    n=len(C); S=C@C.T; ep=np.array([k[0] for k in K]); np.fill_diagonal(S,-99)
    for e in np.unique(ep):                                  # مجموعتان ظهرتا في لقطة واحدة = شخصان مختلفان
        ix=np.where(ep==e)[0]
        for a in range(len(ix)):
            for b in range(a+1,len(ix)):
                if FR[ix[a]]&FR[ix[b]]: S[ix[a],ix[b]]=S[ix[b],ix[a]]=-9
    w=np.minimum(N,12).astype(np.float32); lab=np.arange(n); live=np.ones(n,bool); best=S.argmax(1); bv=S[np.arange(n),best].copy()
    while True:
        i=int(bv.argmax())
        if bv[i]<th: break
        j=int(best[i]); s=(S[i]*w[i]+S[j]*w[j])/(w[i]+w[j]); s[(S[i]<=-9)|(S[j]<=-9)]=-9; s[i]=s[j]=-99; s[~live]=-99
        S[i]=s; S[:,i]=s; S[j]=-99; S[:,j]=-99; w[i]+=w[j]; live[j]=False; lab[lab==j]=i; bv[j]=-99; best[i]=int(s.argmax()); bv[i]=s[best[i]]
        for k in np.where(live&((best==j)|(best==i)))[0]:
            if k!=i: best[k]=int(S[k].argmax()); bv[k]=S[k][best[k]]
        up=live&(s>bv); up[i]=False; best[up]=i; bv[up]=s[up]
    return np.unique(lab,return_inverse=True)[1]
def main():
    t=time.time(); C,K,FR,N=load(); g=link(C,K,FR,N,TH); size=np.bincount(g,weights=N); rk=np.empty(len(size),int); rk[np.argsort(-size)]=np.arange(len(size)); out={}
    co=[0]*len(size)
    for a in range(len(size)):
        m=g==a; w=N[m][:,None]; co[int(rk[a])]=round(float(np.linalg.norm((C[m]*w).sum(0)/w.sum())),3)   # 1 = لقطات متطابقة، والمختلطة دون 0.65
    for (n,c),x in zip(K,g): out.setdefault(str(n),[]).append(int(rk[x]))
    json.dump(dict(g=out,c=co),open(A+'pidx/global.json','w')); print('ربط %d مجموعة في %d شخصاً عبر الحلقات (%.0f ث)'%(len(K),len(size),time.time()-t))
if __name__=='__main__': main()
