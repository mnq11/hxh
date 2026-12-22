import json,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
eps=sys.argv[1:]
S=json.load(open('content/ANIME/speakers.json'))['episodes']
def job(a):
    e,t=a
    out=f'content/ANIME/frames_test/E{int(e):03d}_{float(t):.1f}.jpg'
    if os.path.exists(out): return
    subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{float(t)+0.6:.2f}','-i',f'content/ANIME/source_mkv/E{int(e):03d}.mkv','-frames:v','1','-vf','scale=480:-1',out])
jobs=sorted({(e,t.rstrip('b')) for e in eps for t,v in S[e].items() if v not in('#unk','#crowd')})
print(len(jobs),flush=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(job,jobs))
