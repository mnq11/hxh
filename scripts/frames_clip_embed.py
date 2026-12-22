import json,re,glob,os,numpy as np,cv2,onnxruntime as ort
im=json.load(open('data/images.json')); man=json.load(open('assets/images/manifest.json'))
S=json.load(open('content/ANIME/speakers.json'))['episodes']
def key(u):
    m=re.search(r'/images/([^/]+/[^/]+/[^/?]+)',u); return m.group(1) if m else None
sess=ort.InferenceSession('content/ANIME/clip_cache/model.onnx',providers=['CPUExecutionProvider'])
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32)
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def emb(batch):
    o=sess.run(None,{'pixel_values':np.stack(batch)})[0]; return o/np.linalg.norm(o,axis=1,keepdims=True)
def square_pad(a):
    h,w=a.shape[:2]; s=max(h,w); c=np.full((s,s,3),200,np.uint8); c[(s-h)//2:(s-h)//2+h,(s-w)//2:(s-w)//2+w]=a; return c
# refs
spk=sorted({v for d in S.values() for v in d.values() if not v.startswith('#')})
rl=[];rb=[]
for c in spk:
    for x in im.get(c,[]):
        k=key(x['o'])
        if k in man:
            a=cv2.imread('assets/images/o/'+man[k][0],cv2.IMREAD_UNCHANGED)
            if a is None: continue
            if a.ndim==3 and a.shape[2]==4:
                al=a[:,:,3:4]/255.0; a=(a[:,:,:3]*al+200*(1-al)).astype(np.uint8)
            elif a.ndim==2: a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
            rl.append((c,x['l'])); rb.append(prep(square_pad(a)))
import sys
mode=sys.argv[1]
if mode=='refs':
    RE=np.concatenate([emb(rb[i:i+16]) for i in range(0,len(rb),16)])
    np.savez('content/ANIME/clip_refs.npz',RE=RE,refs=np.array([f'{c}|{l}' for c,l in rl])); print(RE.shape)
else:
    lo,hi=int(sys.argv[2]),int(sys.argv[3])
    files=sorted(glob.glob('content/ANIME/frames_test/*.jpg'))[lo:hi]
    FE=[];batch=[]
    for f in files:
        img=cv2.imread(f); h,w=img.shape[:2]
        for x0 in (0,(w-h)//2,w-h): batch.append(prep(img[:,x0:x0+h]))
        if len(batch)>=48: FE.append(emb(batch)); batch=[]
    if batch: FE.append(emb(batch))
    FE=np.concatenate(FE).reshape(len(files),3,-1)
    np.savez(f'content/ANIME/clip_fr_{lo}.npz',FE=FE,files=np.array([os.path.basename(f) for f in files])); print(FE.shape)
