#!/usr/bin/env python3
"""تقييم أولي: هل تفصل بصمة نصف السطر صوتَي المتحدثَين في الأسطر ذات الشرطتين؟
الاستعمال: python3 -I scripts/voice_v2_eval.py 1 2 3 ... [--q=0]"""
import importlib.util, json, os, re, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('vf', os.path.join(ROOT, 'scripts', 'voice_features.py'))
vf = importlib.util.module_from_spec(spec); spec.loader.exec_module(vf)
ANI = vf.ANI; SR = vf.SR

def cues_text(path):
    t = open(path, encoding='utf-8-sig').read().replace('\r', '')
    out = []
    rx = re.compile(r'(\d+(?::\d+)*[.,]\d+)\s*-->\s*(\d+(?::\d+)*[.,]\d+)')
    for b in re.split(r'\n\s*\n', t):
        L = b.strip().split('\n')
        for i, l in enumerate(L):
            m = rx.search(l)
            if m:
                out.append((vf.ts(m.group(1)), vf.ts(m.group(2)), [x.strip() for x in L[i + 1:] if x.strip()]))
                break
    return out

def dash_lines(tx):
    """أسطر المتحدثين إن كان السطر حواراً بشرطتين، وإلا None."""
    d = [bool(re.match(r'^[\s.!؟?،"]*-', x) or re.search(r'-\s*$', x)) for x in tx]
    if sum(d) == 2 and len(tx) == 2 and all(d):
        return tx
    return None

def feat(m, lf):
    return np.concatenate([m.mean(axis=0), m.std(axis=0), [np.median(lf), np.subtract(*np.percentile(lf, [75, 25])), 0.0]])

def seg_feat(mc, en, f0, pk, sl, cmn):
    v = (pk[sl] > 0.35) & (en[sl] > np.percentile(en, 35))
    if v.sum() < 8:
        return None
    m = mc[sl][v][:, 1:] - cmn
    return feat(m, np.log(f0[sl][v]))

def split_point(en, frac, mode):
    n = len(en)
    p = int(round(frac * n))
    if mode == 'naive' or n < 40:
        return p
    sm = np.convolve(en, np.ones(9) / 9, mode='same')
    lo, hi = max(int(n * 0.2), p - int(n * 0.2)), min(int(n * 0.8), p + int(n * 0.2))
    if hi <= lo:
        return p
    w = np.arange(lo, hi)
    cost = sm[w] + 0.02 * np.abs(w - p) / max(n, 1) * 100
    return int(w[np.argmin(cost)])

def main(argv):
    nums = [int(a) for a in argv if a.isdigit()]
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    res = {'naive': [], 'valley': []}; rnd = []
    for n in nums:
        e = man[str(n)]
        x = vf.decode(os.path.join(ANI, e.get('mp4') or e.get('mkv')))
        cues = cues_text(os.path.join(ANI, e['vtt']))
        # قياس القناة (وسيط MFCC) كما في الأصل
        allm = []; whole = []
        info = []
        for s, t, tx in cues:
            a, b = int(s * SR), min(int(t * SR), len(x))
            fr = vf.frames_of(x, a, b)
            if fr is None or len(fr) < vf.MIN_VOICED:
                info.append(None); continue
            mc, en, f0, pk = vf.analyse(fr)
            v = (pk > 0.35) & (en > np.percentile(en, 35))
            if v.sum() >= vf.MIN_VOICED:
                allm.append(mc[v][:, 1:])
            info.append((mc, en, f0, pk, tx))
        cmn = np.median(np.concatenate(allm), axis=0)
        W = []
        for it in info:
            if it is None: continue
            mc, en, f0, pk, tx = it
            v = (pk > 0.35) & (en > np.percentile(en, 35))
            if v.sum() >= vf.MIN_VOICED and dash_lines(tx) is None:
                W.append(feat(mc[v][:, 1:] - cmn, np.log(f0[v])))
        W = np.array(W); mu = W.mean(0); sd = W.std(0) + 1e-9
        z = lambda f: (f - mu) / sd
        rng = np.random.default_rng(1)
        for _ in range(600):
            i, j = rng.integers(0, len(W), 2)
            if i != j: rnd.append(float(np.linalg.norm(z(W[i]) - z(W[j]))))
        for it in info:
            if it is None: continue
            mc, en, f0, pk, tx = it
            dl = dash_lines(tx)
            if not dl: continue
            ln = [max(len(re.sub(r'[\s\W]', '', l)), 1) for l in dl]
            frac = ln[0] / (ln[0] + ln[1])
            for mode in ('naive', 'valley'):
                k = split_point(en, frac, mode)
                a = seg_feat(mc, en, f0, pk, slice(0, k), cmn); b = seg_feat(mc, en, f0, pk, slice(k, len(en)), cmn)
                if a is None or b is None: continue
                res[mode].append(float(np.linalg.norm(z(a) - z(b))))
        print('E%03d dash=%d' % (n, len(res['naive'])), flush=True)
    r = np.array(rnd); med = np.median(r)
    print('عشوائي (زوج أسطر مفردة): وسيط %.2f متوسط %.2f' % (med, r.mean()))
    for k, v in res.items():
        v = np.array(v)
        print('%-7s n=%d وسيط %.2f متوسط %.2f  نسبة الأزواج الأبعد من وسيط العشوائي %.0f٪' % (k, len(v), np.median(v), v.mean(), (v > med).mean() * 100))

if __name__=='__main__':
    main(sys.argv[1:])
