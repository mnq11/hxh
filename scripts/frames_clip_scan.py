import csv,sys,os,re,glob,time,subprocess,shutil,numpy as np,cv2,onnxruntime as ort
t0=time.time(); BUDGET=float(sys.argv[1]) if len(sys.argv)>1 else 120
rows=list(csv.DictReader(open('content/ANIME/unconfirmed_characters.csv',encoding='utf-8-sig')))
eps=sorted({int(r['episode']) for r in rows})
sess=ort.InferenceSession('content/ANIME/clip_cache/model.onnx',providers=['CPUExecutionProvider'])
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32)
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def emb(b):
    o=sess.run(None,{'pixel_values':np.stack(b)})[0]; return o/np.linalg.norm(o,axis=1,keepdims=True)
done=0
for e in eps:
    out=f'content/ANIME/clip_scan/E{e:03d}.npz'
    if os.path.exists(out): continue
    src=f'content/ANIME/source_mkv/E{e:03d}.mkv'
    if not os.path.exists(src): print('missing',e); continue
    if time.time()-t0>BUDGET: break
    d=f'/tmp/kf{e}'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    p=subprocess.run(['ffmpeg','-hide_banner','-loglevel','info','-skip_frame','nokey','-i',src,'-vf','scale=480:-1,showinfo','-vsync','vfr','-q:v','3',f'{d}/%05d.jpg'],capture_output=True,text=True)
    T=[float(x) for x in re.findall(r'pts_time:\s*([\d.]+)',p.stderr)]
    fs=sorted(glob.glob(d+'/*.jpg')); n=min(len(T),len(fs)); fs=fs[:n]; T=T[:n]
    FE=[];b=[]
    for f in fs:
        img=cv2.imread(f); h,w=img.shape[:2]
        for x0 in (0,(w-h)//2,w-h): b.append(prep(img[:,x0:x0+h]))
        if len(b)>=48: FE.append(emb(b)); b=[]
    if b: FE.append(emb(b))
    FE=np.concatenate(FE).reshape(n,3,-1).astype(np.float16)
    np.savez(out,T=np.array(T,np.float32),FE=FE)
    shutil.rmtree(d,ignore_errors=True); done+=1
    print('E',e,n,round(time.time()-t0),flush=True)
left=[e for e in eps if not os.path.exists(f'content/ANIME/clip_scan/E{e:03d}.npz')]
print('done',done,'left',len(left))
