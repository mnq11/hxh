import json,os,sys,time,glob,base64,numpy as np,cv2,onnxruntime as ort
t0=time.time(); BUDGET=float(sys.argv[1]) if len(sys.argv)>1 else 100
A='content/ANIME/'
sess=ort.InferenceSession(A+'clip_cache/model.onnx',providers=['CPUExecutionProvider'])
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32)
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def emb(b):
    o=sess.run(None,{'pixel_values':np.stack(b)})[0]; return o/np.linalg.norm(o,axis=1,keepdims=True)
SC=0.8
eps=sorted(int(os.path.basename(f)[1:4]) for f in glob.glob(A+'voice2/E*.json'))
only=[int(x) for x in sys.argv[2:]]
if only: eps=[e for e in eps if e in only]
done=0
for e in eps:
    out=A+'face/E%03d.json'%e
    if os.path.exists(out): continue
    src=A+'source_mkv/E%03d.mkv'%e
    if not os.path.exists(src): continue
    if time.time()-t0>BUDGET: break
    T=sorted(set(json.load(open(A+'voice2/E%03d.json'%e))['t']))
    cap=cv2.VideoCapture(src); FE=[];b=[];keep=[]
    for t in T:
        cap.set(cv2.CAP_PROP_POS_MSEC,(t+0.6)*1000); ok,f=cap.read()
        if not ok: continue
        f=cv2.resize(f,(480,270),interpolation=cv2.INTER_AREA); h,w=f.shape[:2]
        keep.append(t)
        for x0 in (0,(w-h)//2,w-h): b.append(prep(f[:,x0:x0+h]))
        if len(b)>=48: FE.append(emb(b)); b=[]
    cap.release()
    if b: FE.append(emb(b))
    FE=np.concatenate(FE).reshape(len(keep),3,-1)
    q=np.clip(np.round(FE/SC*127),-127,127).astype(np.int8)
    tmp=out+'.part'
    json.dump({'t':keep,'e':base64.b64encode(q.tobytes()).decode(),'s':SC,'d':512,'c':3},open(tmp,'w'))
    os.replace(tmp,out); done+=1
    print('E',e,len(keep),round(time.time()-t0),'maxabs',round(float(np.abs(FE).max()),3),flush=True)
left=[e for e in eps if not os.path.exists(A+'face/E%03d.json'%e) and os.path.exists(A+'source_mkv/E%03d.mkv'%e)]
print('done',done,'left',len(left))
