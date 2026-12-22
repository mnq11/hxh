import json,re,sys,os,glob,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
im=json.load(open('data/images.json')); man=json.load(open('assets/images/manifest.json'))
S=json.load(open('content/ANIME/speakers.json'))['episodes']
def key(u):
    m=re.search(r'/images/([^/]+/[^/]+/[^/?]+)',u); return m.group(1) if m else None
spk=sorted({v for d in S.values() for v in d.values() if not v.startswith('#')})
def loadref(p):
    a=cv2.imread(p,cv2.IMREAD_UNCHANGED)
    if a is None: return None
    if a.ndim==3 and a.shape[2]==4:
        al=a[:,:,3:4]/255.0; a=(a[:,:,:3]*al+200*(1-al)).astype(np.uint8)
    elif a.ndim==2: a=cv2.cvtColor(a,cv2.COLOR_GRAY2BGR)
    h=420; s=h/a.shape[0]; return cv2.resize(a,(max(1,int(a.shape[1]*s)),h))
REFS=[]
for c in spk:
    for x in im.get(c,[]):
        k=key(x['o'])
        if k in man:
            p='assets/images/o/'+man[k][0]
            r=loadref(p)
            if r is not None: REFS.append((c,x['l'],r))
def work(files):
    sift=cv2.SIFT_create(nfeatures=900)
    rd=[]
    for c,l,r in REFS:
        g=cv2.cvtColor(r,cv2.COLOR_BGR2GRAY); kp,d=sift.detectAndCompute(g,None); rd.append((kp,d))
    bf=cv2.BFMatcher()
    out={}
    for f in files:
        img=cv2.imread(f); g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
        kp,d=sift.detectAndCompute(g,None)
        row=[]
        for (rk,rdsc) in rd:
            n=0
            if d is not None and rdsc is not None and len(rk)>=8 and len(kp)>=8:
                m=bf.knnMatch(rdsc,d,k=2)
                good=[a for a,b in (x for x in m if len(x)==2) if a.distance<0.75*b.distance]
                if len(good)>=6:
                    src=np.float32([rk[a.queryIdx].pt for a in good]); dst=np.float32([kp[a.trainIdx].pt for a in good])
                    H,mask=cv2.estimateAffinePartial2D(src,dst,method=cv2.RANSAC,ransacReprojThreshold=6)
                    n=int(mask.sum()) if mask is not None else 0
            row.append(n)
        out[os.path.basename(f)]=row
    return out
if __name__=='__main__':
    files=sorted(glob.glob('content/ANIME/frames_test/*.jpg'))
    lo,hi=int(sys.argv[1]),int(sys.argv[2]); files=files[lo:hi]
    ch=[files[i::2] for i in range(2)]
    with ProcessPoolExecutor(2) as ex: res=list(ex.map(work,ch))
    o={}
    [o.update(r) for r in res]
    json.dump({'refs':[(c,l) for c,l,_ in REFS],'res':o},open(f'content/ANIME/frames_sift_{lo}.json','w'))
    print(len(REFS),len(o))
