# اختبار البصمات على عينة من الحلقة 5 سُمّيت بالنظر (للاختبار فقط، ليست تحديدات الفريق)
import json,base64,cv2,numpy as np
A='content/ANIME/'
GT={'gon':'48 68 70 74 76 78 82 84 160 162 164 166 192 272 316 318 320 322 338 342 344 348 350 352 354 356 358 364 366 370 372 374 390 392 394 450 456 458',
'killua':'66 168 184 188 190 274 398','kurapika':'56 80 86 88 90 106 112 180 266 268 278 292 294 296 396 418 420 422 424 426 432 434 436 438 448 452 460 462 464',
'leorio':'92 100 102 114 182 194 196 260 262 270 276 280 282 286 302 304 306 308 310 312 388','hisoka':'64 72 218 224 234 258 264 284 300 314 324 326 328 334 336 340 346 362 378 380 382 384 386 440 444',
'satotz':'4 8 22 24 26 414 416 454','redhat':'136 140 142 146 150 158 472','stripes':'128 148 152 154 470','bluecap':'130 144 156 412','pokkle':'38 410 476'}
json.dump(GT,open('work/persons/gt5.json','w'))
P=json.load(open(A+'person/E005.json')); T=json.load(open(A+'kf/E005/done.json'))['t']; ix={}
for i,t in enumerate(T): ix.setdefault(t,i+1)
q=np.frombuffer(base64.b64decode(P['e']),np.int8).astype(np.float32).reshape(-1,3,512); q/=np.linalg.norm(q,axis=2,keepdims=True)
def hist(c):
    hs=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).reshape(-1,3).astype(np.float32); H,S,V=hs.T
    h=np.zeros(24+4,np.float32); col=(S>50)&(V>40); hb=(H/180*12).astype(int)%12; vb=(V>140).astype(int)
    np.add.at(h,hb[col]*2+vb[col],1); np.add.at(h,24+np.minimum(3,(V[~col]/64).astype(int)),1); return np.sqrt(h/ max(1,h.sum()))
def colf(im,b):
    H,W=im.shape[:2]; x0,y0,x1,y1=b[0]*W,b[1]*H,b[2]*W,b[3]*H; w,h=x1-x0,y1-y0; out=[]
    for a0,a1 in ((0,.3),(.3,.62),(.62,1)):
        c=im[int(y0+a0*h):max(int(y0+a0*h)+2,int(y0+a1*h)),int(x0+.18*w):max(int(x0+.18*w)+2,int(x1-.18*w))]; out.append(hist(c))
    return np.array(out)
Cl=np.array([colf(cv2.imread(A+'kf/E005/%05d.jpg'%ix[t]),b) for t,b in zip(P['t'],P['b'])])
ids=[];y=[]
for k,v in GT.items():
    for a in v.split(): ids.append(int(a)); y.append(k)
ids=np.array(ids);y=np.array(y);t=np.array(P['t'])[ids]
nz=lambda v:v/(np.linalg.norm(v,axis=1,keepdims=True)+1e-9)
cen=lambda v:nz(v-v.mean(0))
B={'body':cen(q[:,0])[ids],'head':cen(q[:,1])[ids],'torso':cen(q[:,2])[ids],'body_raw':q[ids,0]}
colS=sum(Cl[ids,i]@Cl[ids,i].T for i in range(3))/3; colAll=nz(Cl.reshape(len(Cl),-1)-Cl.reshape(len(Cl),-1).mean(0))[ids]
S={k:v@v.T for k,v in B.items()}; S['لون']=colAll@colAll.T
S['clip3']=S['body']+S['head']+S['torso']
for w in (.5,1,2): S['clip3+%.1f لون'%w]=S['clip3']+w*S['لون']
S['body+لون']=S['body']+S['لون']
print('n',len(ids),'أصناف',len(GT),'أكثرها %.2f'%max(np.mean(y==k) for k in GT))
for gap in (10,60):
    print('استبعاد الجيران الزمنيين ±%dث'%gap)
    for k,s in S.items():
        s=s.copy(); s[np.abs(t[:,None]-t[None])<gap]=-9; ok=np.array([np.any((y==y[i])&(s[i]>-9)) for i in range(len(y))])
        nn=y[s.argmax(1)]==y; ap=[]
        for i in np.where(ok)[0]:
            o=np.argsort(-s[i]); o=o[s[i][o]>-9]; r=(y[o]==y[i]); ap.append((np.cumsum(r)/np.arange(1,len(r)+1))[r].mean())
        print('  %-14s أقرب جار %.2f | mAP %.2f'%(k,nn[ok].mean(),np.mean(ap)))
