# بصمات الأشخاص من لقطات المشاهد: كشف كل شخص ثم بصمة CLIP لثلاثة مقاطع (الجسم كله، الرأس، الجذع والملابس)
# بعد الانتهاء شغّل scripts/person_index.py لبناء بيانات صفحة #/persons
# الاستخدام: python scripts/person_scan.py [ميزانية_بالثواني=100] [من] [إلى] — يُكمل من حيث توقّف
import json,os,sys,time,base64,numpy as np,cv2,onnxruntime as ort
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from det_lib import Det,providers
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
A='content/ANIME/'; t0=time.time(); BUDGET=float(sys.argv[1]) if len(sys.argv)>1 else 100
lo=int(sys.argv[2]) if len(sys.argv)>2 else 1; hi=int(sys.argv[3]) if len(sys.argv)>3 else 148
det=Det(A+'det_cache/person_v1.3_s.onnx',conf=0.35)
clip=ort.InferenceSession(A+'clip_cache/model.onnx',providers=providers())
M=np.array([0.48145466,0.4578275,0.40821073],np.float32); SD=np.array([0.26862954,0.26130258,0.27577711],np.float32); SC=0.8
def prep(bgr):
    x=cv2.resize(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB),(224,224),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
    return ((x-M)/SD).transpose(2,0,1)
def emb(b):
    o=clip.run(None,{'pixel_values':np.stack(b)})[0]; return o/np.linalg.norm(o,axis=1,keepdims=True)
def square(im,cx,cy,s):
    h,w=im.shape[:2]; s=max(16,int(s)); x0=int(cx-s/2); y0=int(cy-s/2)
    x0=min(max(0,x0),max(0,w-s)); y0=min(max(0,y0),max(0,h-s)); return im[y0:y0+s,x0:x0+s]
def crops(im,b):
    x0,y0,x1,y1=b; w,h=x1-x0,y1-y0; cx=(x0+x1)/2
    body=square(im,cx,(y0+y1)/2,max(w,h))                              # الجسم كله
    hs=min(h*0.4,w*1.1); head=square(im,cx,y0+hs/2,hs)                  # الرأس: أعلى الصندوق
    tw=w; torso=square(im,cx,y0+h*0.55,min(max(tw,h*0.35),h*0.5))      # الجذع والملابس
    return [body,head,torso]
for need in (A+'det_cache/person_v1.3_s.onnx',A+'clip_cache/model.onnx'):
    if not os.path.exists(need): sys.exit('ملف ناقص: '+need)
eps=sorted(int(d[1:]) for d in os.listdir(A+'kf') if d.startswith('E') and os.path.exists(A+'kf/%s/done.json'%d)) if os.path.isdir(A+'kf') else []
os.makedirs(A+'person',exist_ok=True)
todo=[n for n in eps if lo<=n<=hi and not os.path.exists(A+'person/E%03d.json'%n)]
if not todo: sys.exit('لا حلقات جديدة للمسح: %d حلقة لها لقطات وكلها ممسوحة. شغّل أولاً: python scripts/kf_extract.py'%len(eps))
print('%d حلقة للمسح'%len(todo),flush=True); DONE=0; print('المعالجة على:',clip.get_providers()[0],flush=True)
for n in eps:
    if n<lo or n>hi: continue
    out=A+'person/E%03d.json'%n
    if os.path.exists(out): continue
    if time.time()-t0>BUDGET: print('نفدت الميزانية قبل',n); break
    kd=A+'kf/E%03d/'%n; meta=json.load(open(kd+'done.json')); T=meta['t']
    part=A+'person/E%03d.part.json'%n; rec=[]; E=[]; start=0
    if os.path.exists(part):                                   # استئناف من منتصف الحلقة
        P=json.load(open(part)); rec=[tuple(r) for r in P['rec']]; start=P['i']
        E=list(np.frombuffer(base64.b64decode(P['e']),np.float32).reshape(-1,3,512)) if P['e'] else []
    stopped=False
    for i in range(start,len(T)):
        if time.time()-t0>BUDGET:
            json.dump({'i':i,'rec':rec,'e':base64.b64encode(np.array(E,np.float32).tobytes()).decode() if E else ''},open(part,'w')); stopped=True; break
        t=T[i]; f=kd+'%05d.jpg'%(i+1)
        if not os.path.exists(f): continue
        im=cv2.imread(f); H,W=im.shape[:2]
        cs=[]
        for b,s in sorted(det(im),key=lambda z:-z[1])[:6]:
            if (b[3]-b[1])<0.07*H or (b[2]-b[0])<0.03*W: continue
            cs+=[prep(c) for c in crops(im,b)]; rec.append((t,[round(b[0]/W,4),round(b[1]/H,4),round(b[2]/W,4),round(b[3]/H,4)],round(s,3)))
        if cs: E+=list(emb(cs).reshape(-1,3,512))
    if stopped: print('E%03d: توقّف عند اللقطة %d من %d'%(n,i,len(T))); break
    E=np.array(E) if E else np.zeros((0,3,512),np.float32)
    q=np.clip(np.round(E/SC*127),-127,127).astype(np.int8)
    json.dump({'n':n,'t':[r[0] for r in rec],'b':[r[1] for r in rec],'s':[r[2] for r in rec],'e':base64.b64encode(q.tobytes()).decode(),'dims':512,'scale':SC,'th':meta['th'],'frames':len(T)},open(out,'w'))
    DONE+=1; print('E%03d: %d لقطة، %d شخصاً | %d من %d | يبقى نحو %.0f دقيقة'%(n,len(T),len(rec),DONE,len(todo),(time.time()-t0)/DONE*(len(todo)-DONE)/60),flush=True)
