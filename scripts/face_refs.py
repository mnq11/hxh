import json,re,glob,base64,os,numpy as np,cv2,onnxruntime as ort
A='content/ANIME/'
im=json.load(open('data/images.json')); man=json.load(open('assets/images/manifest.json')); db=json.load(open('data/db.json'))['entities']
def key(u):
    m=re.search(r'/images/([^/]+/[^/]+/[^/?]+)',u); return m.group(1) if m else None
sess=ort.InferenceSession(A+'clip_cache/model.onnx',providers=['CPUExecutionProvider'])
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32)
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def pad(a):
    h,w=a.shape[:2]; s=max(h,w); c=np.full((s,s,3),200,np.uint8); c[(s-h)//2:(s-h)//2+h,(s-w)//2:(s-w)//2+w]=a; return c
ids=[];owner=[];batch=[]
for cid,e in db.items():
    if e.get('type')!='character': continue
    n0=len(batch)
    for x in im.get(cid,[]):
        k=key(x['o'])
        if k in man:
            a=cv2.imread('assets/images/o/'+man[k][0],cv2.IMREAD_UNCHANGED)
            if a is None: continue
            if a.ndim==3 and a.shape[2]==4:
                al=a[:,:,3:4]/255.0; a=(a[:,:,:3]*al+200*(1-al)).astype(np.uint8)
            elif a.ndim==2: a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
            batch.append(prep(pad(a)))
    if len(batch)>n0:
        ids.append(cid); owner+= [len(ids)-1]*(len(batch)-n0)
RE=[]
for i in range(0,len(batch),32):
    o=sess.run(None,{'pixel_values':np.stack(batch[i:i+32])})[0]; RE.append(o/np.linalg.norm(o,axis=1,keepdims=True))
RE=np.concatenate(RE); owner=np.array(owner)
print('chars',len(ids),'refs',len(RE))
# per-character mean/std of best-score over frames of all scanned episodes
S=[]
for f in sorted(glob.glob(A+'face/E*.json')):
    d=json.load(open(f)); q=np.frombuffer(base64.b64decode(d['e']),dtype=np.int8).astype(np.float32).reshape(len(d['t']),3,512)*d['s']/127
    q/=(np.linalg.norm(q,axis=2,keepdims=True)+1e-9)
    s=np.einsum('fcd,rd->fcr',q,RE).max(1)       # f x refs
    best=np.full((len(q),len(ids)),-1.0,np.float32)
    for r in range(len(RE)): best[:,owner[r]]=np.maximum(best[:,owner[r]],s[:,r])
    S.append(best)
S=np.concatenate(S); mu=S.mean(0); sd=S.std(0)+1e-6
print('frames used',len(S))
SC=0.8
q=np.clip(np.round(RE/SC*127),-127,127).astype(np.int8)
json.dump({'ids':ids,'owner':owner.tolist(),'e':base64.b64encode(q.tobytes()).decode(),'s':SC,'d':512,'mu':[round(float(x),4) for x in mu],'sd':[round(float(x),4) for x in sd],'frames':int(len(S))},open(A+'face/refs.json','w'))
print('refs.json',os.path.getsize(A+'face/refs.json')//1024,'KB')
