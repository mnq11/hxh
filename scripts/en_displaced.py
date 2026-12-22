#!/usr/bin/env python3
"""تشخيص: سطور إنجليزية وُضعت في غير موضعها (ترتيب النص الإنجليزي لا يطابق ترتيب الفيديو، كأن يتداخل خطّا حوار وأخبار).
لكل سطر في subs_en يُحسب أفضل مقابل عربي في كامل الحلقة بالقاموس المتعلَّم والأسماء والأرقام؛ إن كان أقوى بكثير من المقابل
الحالي وبعيداً زمنياً فهو «منزاح». الناتج en_displaced.json (لا يغيّر شيئاً).
  python3 -I scripts/en_displaced.py [أرقام…] [--budget=ث]"""
import importlib.util, json, re, sys, time
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[1]
sp = importlib.util.spec_from_file_location('al', ROOT / 'scripts' / 'align_english.py'); AL = importlib.util.module_from_spec(sp); sp.loader.exec_module(AL)
sp2 = importlib.util.spec_from_file_location('vs', ROOT / 'scripts' / 'verify_subs.py'); VS = importlib.util.module_from_spec(sp2); sp2.loader.exec_module(VS)
ANI = AL.ANI
OUT = ANI / "en_displaced.json"
import os
THR = tuple(float(x) for x in os.environ.get("THR", "2.0,1.5,0.6").split(","))

def lexicon():
    J = json.loads((ANI / 'en_lexicon.json').read_text(encoding='utf-8'))
    L = {}
    for f, m in J['folds'].items():
        lx = AL.Lex([]); lx.m = m; L[int(f)] = lx
    return L

def score(lx, ue, ua):
    s = lx.match(ue, ua) + 1.6 * len(ue['ents'] & ua['ents']) + 1.0 * len(ue['nums'] & ua['nums'])
    return s

def episode(n, names, LX):
    man = json.loads((ANI / 'manifest.json').read_text(encoding='utf-8'))['episodes'][str(n)]
    if not man.get('enVtt'): return None
    ar = [a for a in VS.read_blocks(str(ANI / man['vtt'])) if a[2].strip()]
    en = VS.read_blocks(str(ANI / man['enVtt']))
    A = [{'t0': a[0], 't1': a[1], 'txt': a[2].replace('\n', ' ')} for a in ar]
    E = [{'t0': e[0], 't1': e[1], 'txt': e[2].replace('\n', ' '), 'c': e[3][-1:]} for e in en]
    for u in A: AL.feats(u, 'ar', names)
    for u in E: AL.feats(u, 'en', names)
    lx = LX[n % 2 ^ 1] if False else LX[(n + 1) % 2]   # قاموس الجزء الآخر
    at = np.array([u['t0'] for u in A])
    out = []
    for k, ue in enumerate(E):
        if len(ue['w']) < 2: continue
        sc = np.array([score(lx, ue, ua) for ua in A])
        j = int(np.argmax(sc)); best = sc[j]
        mid = (ue['t0'] + ue['t1']) / 2
        cur = [i for i, ua in enumerate(A) if ua['t0'] <= mid + 0.5 and ua['t1'] >= mid - 0.5]
        curs = max((sc[i] for i in cur), default=0.0)
        second = np.partition(sc, -2)[-2] if len(sc) > 1 else 0
        if best >= THR[0] and best >= curs + THR[1] and abs(A[j]["t0"] - mid) > 20 and best >= second + THR[2]:
            out.append({'k': k, 'at': round(mid, 1), 'to': round(A[j]['t0'], 1), 's': round(float(best), 2), 'cur': round(float(curs), 2), 'en': ue['txt'][:80], 'ar': A[j]['txt'][:80]})
    return {'cues': len(E), 'displaced': len(out), 'items': out}

def main(argv):
    nums = [int(a) for a in argv if a.isdigit()] or list(range(1, 149))
    budget = next((float(a.split('=')[1]) for a in argv if a.startswith('--budget=')), 1e9)
    names = AL.load_names(); LX = lexicon()
    R = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'schemaVersion': 1, 'episodes': {}}
    t0 = time.time()
    for n in nums:
        if str(n) in R['episodes'] and '--force' not in argv: continue
        if time.time() - t0 > budget: print('نفد الوقت؛ أعد التشغيل'); break
        try: r = episode(n, names, LX)
        except Exception as ex: r = None; print('E%03d error %r' % (n, ex))
        if r: R['episodes'][str(n)] = r; print('E%03d cues=%d displaced=%d' % (n, r['cues'], r['displaced']), flush=True)
        OUT.write_text(json.dumps(R, ensure_ascii=False), encoding='utf-8')
main(sys.argv[1:])
