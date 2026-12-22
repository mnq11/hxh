#!/usr/bin/env python3
"""بصمات GE2E لكل سطر حوار (ولكل نصف في أسطر الشرطتين) -> content/ANIME/voice2/E###.json

الاستعمال (من جذر المشروع، مع PYTHONPATH إلى حزم المستخدم لـlibrosa):
  PYTHONPATH=~/.local/lib/python3.10/site-packages python3 scripts/voice_embed_all.py [حلقات…] [--force] [--budget=ثواني] [--part=i/n]
تخطّى ما اكتمل؛ آمن للإعادة. التخزين: بصمة 256 بُعداً مضغوطة uint8 (القيمة = q/255*0.8) بترميز base64.
"""
import base64, importlib.util, json, os, re, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(name):
    sp = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', name + '.py'))
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
vf = load('voice_features'); ev = load('voice_v2_eval'); ve = load('voice_embed')
ANI, SR = vf.ANI, vf.SR
OUT = os.path.join(ANI, 'voice2')
FR = 100          # إطار/ثانية
MINF = 50         # أقل من 0.5 ث لا يُحسب
SCALE = 0.8

def rms_split(x, a, b, frac):
    seg = x[a:b]; n = len(seg) // 160
    if n < 30: return a + int(frac * (b - a))
    e = np.sqrt((seg[:n * 160].reshape(n, 160) ** 2).mean(1)); e = np.convolve(e, np.ones(7) / 7, 'same')
    p = int(frac * n); lo, hi = max(int(.2 * n), p - int(.2 * n)), min(int(.8 * n), p + int(.2 * n))
    if hi <= lo: return a + p * 160
    w = np.arange(lo, hi); k = w[np.argmin(e[w] / (e.max() + 1e-9) + 0.3 * np.abs(w - p) / n)]
    return a + int(k) * 160

def episode(n, enc, force=False):
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    e = man.get(str(n))
    if not e or not e.get('vtt'): return 'no-sub'
    out = os.path.join(OUT, 'E%03d.json' % n)
    if os.path.exists(out) and not force: return 'skip'
    src = os.path.join(ANI, e.get('mp4') or e.get('mkv'))
    if not os.path.exists(src): return 'no-video'
    x = ve.norm_volume(vf.decode(src))
    M = enc.mel(x)
    cues = ev.cues_text(os.path.join(ANI, e['vtt']))
    items = []                                # (t, h, f0, f1)
    for s, t, tx in cues:
        a, b = int(s * SR), min(int(t * SR), len(x))
        if b - a < SR * 0.5: continue
        dl = ev.dash_lines(tx)
        if dl:
            ln = [max(len(re.sub(r'[\s\W]', '', l)), 1) for l in dl]
            k = rms_split(x, a, b, ln[0] / (ln[0] + ln[1]))
            items.append((s, 0, a // 160, k // 160)); items.append((s, 1, k // 160, b // 160))
        else:
            items.append((s, -1, a // 160, b // 160))
    wins = {}                                 # طول -> [(item, mel)]
    for i, (s, h, f0, f1) in enumerate(items):
        L = f1 - f0
        if L < MINF: continue
        if L >= 160:
            starts = list(range(f0, f1 - 160 + 1, 80))
            if starts[-1] != f1 - 160: starts.append(f1 - 160)
            for st in starts: wins.setdefault(160, []).append((i, M[st:st + 160]))
        else:
            c = (L // 20) * 20; st = f0 + (L - c) // 2
            wins.setdefault(c, []).append((i, M[st:st + c]))
    acc = {}
    for ln_, lst in wins.items():
        for k in range(0, len(lst), 128):
            part = lst[k:k + 128]
            E = enc._run(np.stack([m for _, m in part]))
            for (i, _), v in zip(part, E): acc.setdefault(i, []).append(v)
    ts, hs, bs = [], [], []
    for i in sorted(acc):
        v = np.mean(acc[i], axis=0); v /= (np.linalg.norm(v) + 1e-9)
        ts.append(round(items[i][0], 1)); hs.append(items[i][1])
        bs.append(np.clip(np.round(v / SCALE * 255), 0, 255).astype(np.uint8).tobytes())
    os.makedirs(OUT, exist_ok=True)
    tmp = out + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump({'schemaVersion': 2, 'model': 'ge2e-resemblyzer-0.1.4', 'dims': 256, 'scale': SCALE, 't': ts, 'h': hs,
                   'e': base64.b64encode(b''.join(bs)).decode('ascii')}, f, separators=(',', ':'))
    os.replace(tmp, out)
    return 'ok %d' % len(ts)

def main(argv):
    force = '--force' in argv
    budget = next((float(a.split('=')[1]) for a in argv if a.startswith('--budget=')), 1e9)
    part = next((a.split('=')[1] for a in argv if a.startswith('--part=')), None)
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    nums = [int(a) for a in argv if a.isdigit()] or sorted(int(k) for k in man)
    if part:
        i, k = map(int, part.split('/')); nums = [n for j, n in enumerate(nums) if j % k == i]
    enc = ve.Encoder(); t0 = time.time()
    for n in nums:
        if time.time() - t0 > budget:
            print('نفد الوقت؛ أعد التشغيل لإكمال الباقي.'); break
        s = time.time()
        try: r = episode(n, enc, force)
        except Exception as ex: r = 'error ' + str(ex)[:120]
        print('E%03d %s (%.1f ث)' % (n, r, time.time() - s), flush=True)

if __name__ == '__main__':
    main(sys.argv[1:])
