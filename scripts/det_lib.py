# كشف الأشخاص في الأنمي بنموذج YOLOv8 (ONNX): صناديق الأشخاص الكاملة أو المقطوعة
import os,numpy as np,cv2,onnxruntime as ort
def providers():      # بطاقة الرسوميات على ويندوز إن ثُبّتت onnxruntime-directml، وإلا المعالج
    return [p for p in ('CUDAExecutionProvider','DmlExecutionProvider','CPUExecutionProvider') if p in ort.get_available_providers()]
class Det:
    def __init__(s,path,size=640,conf=0.35,iou=0.5):
        so=ort.SessionOptions()
        s.ss=ort.InferenceSession(path,so,providers=providers()); s.size=size; s.conf=conf; s.iou=iou
    def __call__(s,bgr):
        h,w=bgr.shape[:2]; r=min(s.size/h,s.size/w); nh,nw=int(round(h*r)),int(round(w*r))
        im=cv2.resize(bgr,(nw,nh),interpolation=cv2.INTER_LINEAR); Hs,Ws=-(-nh//32)*32,-(-nw//32)*32; ph,pw=(Hs-nh)//2,(Ws-nw)//2   # حشو إلى مضاعف 32 فقط: نصف الحساب للقطات 16:9
        can=np.full((Hs,Ws,3),114,np.uint8); can[ph:ph+nh,pw:pw+nw]=im
        x=can[:,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255
        o=s.ss.run(None,{'images':x})[0]
        o=o[0]
        if o.shape[0]<o.shape[1]: o=o.T            # (N, 4+classes)
        sc=o[:,4:].max(1); k=sc>=s.conf; o=o[k]; sc=sc[k]
        if not len(o): return []
        cx,cy,bw,bh=o[:,0],o[:,1],o[:,2],o[:,3]
        b=np.stack([cx-bw/2,cy-bh/2,cx+bw/2,cy+bh/2],1)
        b[:,[0,2]]=(b[:,[0,2]]-pw)/r; b[:,[1,3]]=(b[:,[1,3]]-ph)/r
        b[:,[0,2]]=b[:,[0,2]].clip(0,w); b[:,[1,3]]=b[:,[1,3]].clip(0,h)
        idx=cv2.dnn.NMSBoxes([[float(a[0]),float(a[1]),float(a[2]-a[0]),float(a[3]-a[1])] for a in b],sc.tolist(),s.conf,s.iou)
        return [(b[i].tolist(),float(sc[i])) for i in np.array(idx).flatten()]
