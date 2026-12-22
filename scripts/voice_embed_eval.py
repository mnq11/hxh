#!/usr/bin/env python3
"""تقييم بصمة GE2E: أزواج الشرطتين (متحدثان مختلفان حتماً) مقابل أزواج عشوائية، ونصفا السطر الواحد (متحدث واحد).
python3 -I scripts/voice_embed_eval.py 1 2 3"""
import importlib.util, json, os, sys, time
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(name):
    sp = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', name + '.py'))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
vf = load('voice_features'); ev = load('voice_v2_eval'); ve = load('voice_embed')
ANI, SR = vf.ANI, vf.SR

def rms_split(x, a, b, frac):
    seg = x[a:b]; n = len(seg) // 160
    if n < 30: return a + int(frac * (b - a))
    e = np.sqrt((seg[:n * 160].reshape(n, 160) ** 2).mean(1)); e = np.convolve(e, np.ones(7) / 7, 'same')
    p = int(frac * n); lo, hi = max(int(.2 * n), p - int(.2 * n)), min(int(.8 * n), p + int(.2 * n))
    if hi <= lo: return a + p * 160
    w = np.arange(lo, hi); k = w[np.argmin(e[w] / (e.max() + 1e-9) + 0.3 * np.abs(w - p) / n)]
    return a + int(k) * 160

def main(argv):
    nums = [int(a) for a in argv if a.isdigit()]
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    enc = ve.Encoder()
    single, halves, dash = [], [], []
    for n in nums:
        e = man[str(n)]; t0 = time.time()
        x = ve.norm_volume(vf.decode(os.path.join(ANI, e.get('mp4') or e.get('mkv'))))
        cues = ev.cues_text(os.path.join(ANI, e['vtt']))
        S = []
        for s, t, tx in cues:
            a, b = int(s * SR), min(int(t * SR), len(x))
            if (b - a) < 0.9 * SR: continue
            dl = ev.dash_lines(tx)
            if dl:
                import re
                ln = [max(len(re.sub(r'[\s\W]', '', l)), 1) for l in dl]
                k = rms_split(x, a, b, ln[0] / (ln[0] + ln[1]))
                u, v = enc.embed(x[a:k], 50), enc.embed(x[k:b], 50)
                if u is not None and v is not None: dash.append(float(u @ v))
            else:
                u = enc.embed(x[a:b], 60)
                if u is not None: S.append(u)
                if (b - a) > 3.2 * SR:
                    m = (a + b) // 2
                    p, q = enc.embed(x[a:m], 50), enc.embed(x[m:b], 50)
                    if p is not None and q is not None: halves.append(float(p @ q))
        single += [(n, u) for u in S]
        print('E%03d وحيد=%d شرطتان=%d (%.0f ث)' % (n, len(S), len(dash), time.time() - t0), flush=True)
    rng = np.random.default_rng(2); rnd = []
    for _ in range(3000):
        i, j = rng.integers(0, len(single), 2)
        if i != j and single[i][0] == single[j][0]: rnd.append(float(single[i][1] @ single[j][1]))
    r, d, h = np.array(rnd), np.array(dash), np.array(halves)
    print('أزواج عشوائية داخل الحلقة: وسيط %.3f' % np.median(r))
    print('نصفا سطر واحد (متحدث واحد): n=%d وسيط %.3f' % (len(h), np.median(h)))
    print('نصفا سطر الشرطتين (مختلفان): n=%d وسيط %.3f' % (len(d), np.median(d)))
    print('نسبة أزواج الشرطتين الأقل تشابهاً من وسيط العشوائي: %.0f٪' % ((d < np.median(r)).mean() * 100))
    print('نسبة أزواج الشرطتين الأقل تشابهاً من ربع الأعلى لنصفَي المتحدث الواحد: %.0f٪' % ((d < np.percentile(h, 25)).mean() * 100))

main(sys.argv[1:])
