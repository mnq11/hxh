# يبني مجموعة بيانات الاختبار: كل أسطر الحلقات الموسومة (الصوت، الصورة، النص، الأسماء، ممثلو الويكي)
import json,base64,re,pickle,numpy as np
A='content/ANIME/'
sp=json.load(open(A+'speakers.json'))['episodes']
wiki=json.load(open('site/data/ep_chars_wiki.json'))
def ts(s):
    p=[float(x) for x in s.replace(',','.').split(':')]; return p[0]*3600+p[1]*60+p[2] if len(p)==3 else p[0]*60+p[1]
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
def i8(e,d,sc):   # بصمات الصورة int8 (بخلاف الصوت uint8)
    x=np.frombuffer(base64.b64decode(e),dtype=np.int8).astype(np.float32).reshape(-1,d)/127*sc
    return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
refs=json.load(open(A+'face/refs.json')); RE=i8(refs['e'],512,0.8); RID=refs['ids']; OW=np.array(refs['owner']); MU=np.array(refs['mu']); SD=np.array(refs['sd'])
chars=sorted({y for m in sp.values() for y in m.values() if not y.startswith('#')}); ci={c:i for i,c in enumerate(chars)}; C=len(chars)
cid2idx={c:RID.index(c) for c in chars if c in RID}
AL={}
for c in chars:
    toks=[t for t in c.split() if len(t)>=3]; AL[c]={toks[0].lower()} if toks else set()
for c,a in {'Gon Freecss':'gon','Killua Zoldyck':'killua','Kurapika':'kurapika','Leorio Paradinight':'leorio','Hisoka Morow':'hisoka'}.items():
    if c in AL: AL[c]={a}
def named(text):
    w=set(re.findall(r"[a-z']+",text.lower())); w|={x[:-2] for x in w if x.endswith("'s")}
    return [ci[c] for c in chars if AL[c]&w]
D=[]
for n,m in sorted(sp.items(),key=lambda x:int(x[0])):
    n=int(n)
    v=json.load(open(A+'voice2/E%03d.json'%n)); T=v['t'];H=v['h'];VE=b64(v['e'],v['dims'],v['scale'])
    f=json.load(open(A+'face/E%03d.json'%n)); FT={round(t,1):i for i,t in enumerate(f['t'])}; FE=i8(f['e'],512,0.8).reshape(len(f['t']),3,512)
    ar=vtt(A+'subs/E%03d.ar.vtt'%n); en=vtt(A+'subs_en/E%03d.en.vtt'%n)
    def entext(t0):
        ca=[c for c in ar if abs(c[0]-t0)<0.15]
        if not ca: return ''
        a0,a1=ca[0][0],ca[0][1]; best='';bo=0
        for e in en:
            o=min(a1,e[1])-max(a0,e[0])
            if o>bo: bo=o;best=e[2]
        return best
    lines=[]
    for i,(t,h) in enumerate(zip(T,H)):
        k='%.1f'%t+('b' if h==1 else ''); lab=m.get(k); tx=entext(t)
        fi=FT.get(round(t,1)); fz=np.full(C,np.nan)
        if fi is not None:
            sim=np.einsum('cd,rd->cr',FE[fi],RE).max(0)
            for c,ri in cid2idx.items(): fz[ci[c]]=(sim[OW==ri].max()-MU[ri])/(SD[ri]+1e-6)
        y=ci[lab] if (lab in ci) else (-1 if lab is None else -2)   # -1 بلا تسمية، -2 خاص (#n/#unk/#crowd)
        lines.append(dict(t=t,h=h,y=y,raw=lab,emb=VE[i],fz=fz,names=named(tx),tx=tx))
    wk=np.zeros(C)
    for c,cnt in wiki.get(str(n),{}).items():
        if c in ci: wk[ci[c]]=cnt
    allnames=np.zeros(C)
    for L in lines:
        for c in L['names']: allnames[c]+=1
    D.append(dict(n=n,lines=lines,wiki=wk,epnamed=allnames))
pickle.dump(dict(D=D,chars=chars),open('work/autotest/data.pkl','wb'))
print('eps',[d['n'] for d in D],'lines',[len(d['lines']) for d in D],'named labeled',sum(1 for d in D for l in d['lines'] if l['y']>=0), 'C',C)
for d in D: print(d['n'],'wiki cast in classes',int((d['wiki']>0).sum()),'epnamed',int((d['epnamed']>0).sum()),'classes in labels',len({l['y'] for l in d['lines'] if l['y']>=0}))
