# يقيس: هل بصمة الشخص المكتشف (رأس/جسم/جذع) تطابق مراجع الشخصيات؟ الحقيقة: المتحدث في أسطر الحوار المسماة القريبة زمنياً
import json,base64,sys,numpy as np
A='content/ANIME/'
def b64(e,d,sc):
    x=np.frombuffer(base64.b64decode(e),dtype=np.int8).astype(np.float32).reshape(-1,d)/127*sc   # البصمات int8
    return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-9)
refs=json.load(open(A+'face/refs.json')); RE=b64(refs['e'],512,0.8); RID=refs['ids']; OW=np.array(refs['owner']); MU=np.array(refs['mu']); SD=np.array(refs['sd'])
wiki=json.load(open('site/data/ep_chars_wiki.json')); sp=json.load(open(A+'speakers.json'))['episodes']
tot_all={k:[0,0,0] for k in (0,1,2)}
for n in [int(a) for a in sys.argv[1:]]:
    P=json.load(open(A+'person/E%03d.json'%n)); q=b64(P['e'],512*3,0.8*1).reshape(-1,3,512) if False else None
    raw=np.frombuffer(base64.b64decode(P['e']),dtype=np.int8).astype(np.float32).reshape(-1,3,512)/127*0.8
    q=raw/(np.linalg.norm(raw,axis=2,keepdims=True)+1e-9)
    T=np.array(P['t']); cast=[RID.index(c) for c in wiki.get(str(n),{}) if c in RID]
    def scores(v):
        sim=v@RE.T; z=np.full((len(v),len(RID)),-9.0)
        for ci in range(len(RID)):
            m=OW==ci
            if m.any(): z[:,ci]=(sim[:,m].max(1)-MU[ci])/(SD[ci]+1e-6)
        return z
    Z={k:scores(q[:,k]) for k in (0,1,2)}
    lines=[(float(k.rstrip('b')),v) for k,v in sp.get(str(n),{}).items() if v and not v.startswith('#') and v in RID]
    for k in (0,1,2):
        hit=hit_c=tot=0
        for t,c in lines:
            m=np.where(np.abs(T-(t+0.6))<=3)[0]
            if not len(m): continue
            tot+=1; ci=RID.index(c); hit+=int(ci in Z[k][m].argmax(1))
            if cast: hit_c+=int(ci in np.array(cast)[Z[k][m][:,cast].argmax(1)])
        tot_all[k][0]+=hit; tot_all[k][1]+=hit_c; tot_all[k][2]+=tot
        print('ep%d %s: كل الشخصيات %d/%d | مقيّداً بشخصيات الحلقة %d/%d'%(n,['الجسم','الرأس','الجذع'][k],hit,tot,hit_c,tot))
print('المجموع:',{['الجسم','الرأس','الجذع'][k]:'%d/%d (%.0f٪) | مقيّد %d/%d (%.0f٪)'%(v[0],v[2],100*v[0]/max(1,v[2]),v[1],v[2],100*v[1]/max(1,v[2])) for k,v in tot_all.items()})
