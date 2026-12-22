import sys, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; ANI=ROOT/'content'/'ANIME'
n=int(sys.argv[1]); lo=float(sys.argv[2]) if len(sys.argv)>2 else 0; hi=float(sys.argv[3]) if len(sys.argv)>3 else 1e9
man=json.loads((ANI/'manifest.json').read_text(encoding='utf-8'))['episodes'][str(n)]
def ts(s):
    m=re.match(r'(?:(\d+):)?(\d+):(\d+)[.,](\d+)',s); return (int(m.group(1) or 0))*3600+int(m.group(2))*60+int(m.group(3))+float('0.'+m.group(4))
def rd(p):
    out=[]
    for b in re.split(r'\r?\n\r?\n',Path(p).read_text(encoding='utf-8-sig')):
        L=b.split('\n'); i=next((k for k,l in enumerate(L) if '-->' in l),None)
        if i is None: continue
        a,c=[x.strip().split()[0] for x in L[i].split('-->')]
        x=re.sub(r'<[^>]+>','',' ⏎ '.join(l.strip() for l in L[i+1:] if l.strip()))
        if x: out.append((ts(a),ts(c),x))
    return out
A=rd(ANI/man['vtt']); E=rd(ANI/man['enVtt'])
for s,e,x in A:
    if s<lo or s>hi: continue
    en=' / '.join(t for a,b,t in E if a<e-0.05 and b>s+0.05)
    print('%.1f|%s||%s'%(round(s,1),x,en[:150]))
