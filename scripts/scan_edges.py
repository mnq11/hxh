import sys, json, time, importlib.util
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; ANI=ROOT/'content'/'ANIME'
spec=importlib.util.spec_from_file_location('ae',ROOT/'scripts'/'align_english.py'); ae=importlib.util.module_from_spec(spec); sys.argv=['x']; spec.loader.exec_module(ae)
names=ae.load_names()
J=json.loads((ANI/'en_lexicon.json').read_text(encoding='utf-8')); LX={}
for f,m in J['folds'].items():
    lx=ae.Lex([]); lx.m=m; LX[int(f)]=lx
lw=float(J.get('lw',ae.LEX_W))
base_fix=json.loads((ANI/'en_fixes.json').read_text(encoding='utf-8'))['episodes']
OUT=ANI/'edge_scan.json'
res=json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
budget=float(sys.argv[1]) if len(sys.argv)>1 else 150
import os
want=[int(x) for x in os.environ.get('EPS','').split(',') if x] or list(range(1,149))
t0=time.time()
def run(n,skip):
    fx=dict(base_fix)
    if skip: fx[str(n)]={'skip':skip}
    else: fx.pop(str(n),None)
    ae._FIX=fx
    r=ae.run_episode(n,names,lex=LX.get(n%2),lw=lw)
    return None if r is None else r[1]
def key(s): return (s['low'], -s['ok'], -s['supportAnchors'])
for n in want:
    if str(n) in res: continue
    if time.time()-t0>budget: break
    b=run(n,base_fix.get(str(n),{}).get('skip',[]))
    if b is None: res[str(n)]={'skip':None}; continue
    if b['low']<3:
        res[str(n)]={'base':[b['low'],b['ok'],b['timeCheckN'],round(b['supportAnchors'],3)],'best':None,'skipped':True}; continue
    pre=base_fix.get(str(n),{}).get('skip',[])
    start=(pre[0][1]+1) if pre and pre[0][0]==0 else 0
    best=None; tried=[]
    for k in range(1,11):
        sk=[[0,start+k-1]] if not pre else [[0,max(pre[0][1],0)+k]]
        s=run(n,sk)
        if s is None: break
        tried.append((k,s['low'],s['ok'],s['timeCheckN'],round(s['supportAnchors'],3)))
        if best is None or key(s)<key(best[1]): best=(k,s,sk)
    rec={'base':[b['low'],b['ok'],b['timeCheckN'],round(b['supportAnchors'],3)],'best':None}
    if best and best[1]['low']<=b['low']-2 and best[1]['ok']>=b['ok'] and best[1]['supportAnchors']>=b['supportAnchors']-0.01:
        rec['best']={'k':best[0],'skip':best[2],'low':best[1]['low'],'ok':best[1]['ok'],'support':round(best[1]['supportAnchors'],3)}
    res[str(n)]=rec
    OUT.write_text(json.dumps(res,ensure_ascii=False),encoding='utf-8')
OUT.write_text(json.dumps(res,ensure_ascii=False),encoding='utf-8')
print(len(res),'done; improved',sum(1 for v in res.values() if v.get('best')))
