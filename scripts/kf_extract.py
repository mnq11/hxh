# يستخرج لقطات تغيّر المشهد من كل حلقة إلى content/ANIME/kf/E###/ (للاستخدام المحلي فقط، لا تُرفع إلى GitHub)
# الاستخدام: python scripts/kf_extract.py [من] [إلى] — يُكمل من حيث توقّف، ويتخطى الحلقات المكتملة. Ctrl+C للإيقاف.
# لا يحتاج ffmpeg: يفك الفيديو بـOpenCV (معيار المشهد يختلف بين إصدارات ffmpeg، فثُبِّت هنا ليعطي النتيجة نفسها عند الجميع).
# عدد الحلقات المتزامنة: متغير البيئة KF_JOBS (الافتراضي ربع أنوية المعالج).
import sys,os,json,time
from multiprocessing import Pool
A='content/ANIME/'; OUT=A+'kf/'; TH=0.30; GAP=6.0
def utf8():
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
def extract(src,d,th=TH):
    import cv2
    cap=cv2.VideoCapture(src); fps=cap.get(cv2.CAP_PROP_FPS) or 24; prev=None; pm=0.0; last=-99.0; ts=[]; k=-1
    if not cap.isOpened(): return []
    while True:
        ok,fr=cap.read()
        if not ok: break
        k+=1; t=cap.get(cv2.CAP_PROP_POS_MSEC)/1000 or k/fps
        g=cv2.resize(fr,(320,180),interpolation=cv2.INTER_NEAREST)
        m=sum(cv2.mean(cv2.absdiff(g,prev))[:3])/3 if prev is not None else 0.0
        sc=min(m,abs(m-pm))/100; pm=m; prev=g                       # فرق متوسط الألوان عن الإطار السابق، ناقص الحركة المستمرة
        if sc>th or t-last>=GAP:
            h,w=fr.shape[:2]; ok2,buf=cv2.imencode('.jpg',cv2.resize(fr,(640,int(round(h*640/w/2))*2),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,88])
            ts.append(round(t,6)); last=t
            with open(d+'/%05d.jpg'%len(ts),'wb') as f: f.write(buf.tobytes())
    cap.release(); return ts
def job(n):
    t0=time.time(); d=OUT+'E%03d'%n; os.makedirs(d,exist_ok=True)
    ts=extract(A+'web/E%03d.mp4'%n,d)
    if ts:
        with open(d+'/done.json','w') as f: json.dump({'n':n,'t':ts,'th':TH},f)
    return n,len(ts),time.time()-t0
if __name__=='__main__':
    utf8(); a=sys.argv; lo=int(a[1]) if len(a)>1 else 1; hi=int(a[2]) if len(a)>2 else 148
    todo=[n for n in range(lo,hi+1) if os.path.exists(A+'web/E%03d.mp4'%n) and not os.path.exists(OUT+'E%03d/done.json'%n)]
    if not todo: sys.exit('لا حلقات جديدة: كل ما في content/ANIME/web مُستخرج.')
    J=int(os.environ.get('KF_JOBS',0)) or max(1,(os.cpu_count() or 4)//4); t0=time.time(); print('%d حلقة، %d معاً'%(len(todo),J),flush=True)
    with Pool(J) as pool:
        for i,(n,c,s) in enumerate(pool.imap_unordered(job,todo),1):
            left=(time.time()-t0)/i*(len(todo)-i)/60
            print(('E%03d: %d لقطة في %.0f ث | %d من %d | يبقى نحو %.0f دقيقة'%(n,c,s,i,len(todo),left)) if c else 'E%03d: تعذّر فتح الفيديو'%n,flush=True)
    print('انتهى. التالي: python scripts/person_scan.py 1e9')
