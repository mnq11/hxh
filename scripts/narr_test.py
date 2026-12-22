#!/usr/bin/env python3
"""اختبار «نفس المتحدث عبر الحلقات»: راوي «الحلقة القادمة» في نهاية كل حلقة هو صوت واحد؛ نقارنه بأسطر عشوائية."""
import importlib.util, json, os, re, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(name):
    sp = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', name + '.py'))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
vf = load('voice_features'); ev = load('voice_v2_eval'); ve = load('voice_embed')
ANI = vf.ANI
def seg(path, s, t):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.2f' % s, '-t', '%.2f' % (t - s), '-i', path, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], stdout=subprocess.PIPE)
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768.0
man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
enc = ve.Encoder(); rng = np.random.default_rng(5)
N = [], []
eps = [int(a) for a in sys.argv[1:]]
for n in [q for q in eps if str(q) in man]:
    e = man[str(n)]; path = os.path.join(ANI, e.get('mp4') or e.get('mkv'))
    cues = ev.cues_text(os.path.join(ANI, e['vtt']))
    nar = [c for c in cues if re.search(r'الحلقة\s+(القادمة|المقبلة|التالية)', ' '.join(c[2]))]
    oth = [c for c in cues if not re.search(r'["“”«»]', ' '.join(c[2])) and 1.5 < c[1] - c[0] < 6 and len(c[2]) <= 2 and not ev.dash_lines(c[2])]
    for c in nar[:1]:
        x = seg(path, c[0], c[1]); u = enc.embed(ve.norm_volume(x) if len(x) else x, 50)
        if u is not None: N[0].append((n, u))
    for c in [oth[i] for i in rng.choice(len(oth), min(6, len(oth)), replace=False)]:
        x = seg(path, c[0], c[1]); u = enc.embed(ve.norm_volume(x), 50) if len(x) else None
        if u is not None: N[1].append((n, u))
    print(n, len(N[0]), len(N[1]), flush=True)
A = N[0]; B = N[1]
same = [float(A[i][1] @ A[j][1]) for i in range(len(A)) for j in range(i + 1, len(A))]
diff = [float(a[1] @ b[1]) for a in A for b in B if a[0] != b[0]]
rr = [float(B[i][1] @ B[j][1]) for i in range(len(B)) for j in range(i + 1, len(B)) if B[i][0] != B[j][0]]
same, diff, rr = map(np.array, (same, diff, rr))
auc = (same[:, None] > diff[None, :]).mean() if len(same) and len(diff) else float('nan')
print('راوي↔راوي (حلقات مختلفة) n=%d وسيط %.3f' % (len(same), np.median(same)))
print('راوي↔سطر عادي n=%d وسيط %.3f' % (len(diff), np.median(diff)))
print('سطر عادي↔سطر عادي (حلقتان مختلفتان) وسيط %.3f' % np.median(rr))
print('AUC (احتمال أن يكون زوج الراوي أشبه من زوج مختلط): %.2f' % auc)
