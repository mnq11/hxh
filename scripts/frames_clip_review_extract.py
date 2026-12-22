import json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
R=json.load(open('content/ANIME/clip_scores.json'))
jobs=[(int(r['episode']),r['best_time']) for r in R if r['best_time']!='']
jobs=sorted(set(jobs))
def go(a):
    e,t=a; out=f'content/ANIME/clip_review_frames/E{e:03d}_{t}.jpg'
    if not os.path.exists(out):
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',f'content/ANIME/source_mkv/E{e:03d}.mkv','-frames:v','1','-vf','scale=480:-1','-q:v','4',out])
with ThreadPoolExecutor(2) as ex: list(ex.map(go,jobs))
print(len(jobs),len(os.listdir('content/ANIME/clip_review_frames')))
