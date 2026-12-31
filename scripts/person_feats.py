# بصمة ألوان الشعر والجذع والساقين (HSV) لكل شخص: 3 نطاقات × 28 خانة
import numpy as np,cv2
def _hist(c):
    H,S,V=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).reshape(-1,3).astype(np.float32).T
    h=np.zeros(28,np.float32); col=(S>50)&(V>40); hb=(H/180*12).astype(int)%12; vb=(V>140).astype(int)
    np.add.at(h,hb[col]*2+vb[col],1); np.add.at(h,24+np.minimum(3,(V[~col]/64).astype(int)),1); return np.sqrt(h/max(1,h.sum()))
def color_feat(im,b):                       # b: صندوق نسبي (0..1)
    H,W=im.shape[:2]; x0,y0,x1,y1=b[0]*W,b[1]*H,b[2]*W,b[3]*H; w,h=x1-x0,y1-y0; out=[]
    X0=min(int(x0+.18*w),W-2); X1=max(X0+2,int(x1-.18*w))
    for a0,a1 in ((0,.3),(.3,.62),(.62,1)):
        Y0=min(int(y0+a0*h),H-2); Y1=max(Y0+2,int(y0+a1*h)); out.append(_hist(im[Y0:Y1,X0:X1]))
    return np.concatenate(out)
