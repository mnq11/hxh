#!/usr/bin/env python3
"""بصمة الصوت لكل سطر حوار (يعتمد numpy وffmpeg فقط).

لكل سطر في ترجمة الحلقة تُحسب بصمة قصيرة من صوت الفيديو نفسه: متوسط وانحراف معاملات MFCC
على الإطارات المنطوقة فقط + طبقة الصوت (F0). تُحفظ في content/ANIME/voice/E###.json.
الموقع يقارن البصمات داخل الحلقة الواحدة ليقترح «نفس الصوت» اعتماداً على ما حدّده الفريق،
ولا يعتمد عليها وحدها: دقتها تُقاس حياً على تحديدات الفريق (انظر site/speakers.js).

الاستعمال (من جذر المشروع):
  python3 -I scripts/voice_features.py [أرقام حلقات…] [--force] [--budget=ثواني]
"""
import json, os, re, subprocess, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANI = os.path.join(ROOT, 'content', 'ANIME')
OUT = os.path.join(ANI, 'voice')
SR, WIN, HOP, NFFT, NMEL, NCEP = 16000, 400, 160, 512, 40, 13
MIN_VOICED = 12          # أقل عدد إطارات منطوقة (≈0.12 ث) ليُعتمد السطر


def ts(s):
    p = s.replace(',', '.').split(':')
    v = 0.0
    for x in p:
        v = v * 60 + float(x)
    return v


def read_cues(path):
    cues, t0, t1 = [], None, None
    rx = re.compile(r'(\d+(?::\d+)*[.,]\d+)\s*-->\s*(\d+(?::\d+)*[.,]\d+)')
    with open(path, encoding='utf-8') as f:
        for line in f:
            m = rx.search(line)
            if m:
                cues.append((ts(m.group(1)), ts(m.group(2))))
    return cues


def mel_fb():
    lo, hi = 100.0, 7600.0
    m = lambda f: 2595 * np.log10(1 + f / 700.0)
    inv = lambda x: 700 * (10 ** (x / 2595.0) - 1)
    pts = inv(np.linspace(m(lo), m(hi), NMEL + 2))
    bins = np.floor((NFFT + 1) * pts / SR).astype(int)
    fb = np.zeros((NMEL, NFFT // 2 + 1))
    for i in range(NMEL):
        a, b, c = bins[i], bins[i + 1], bins[i + 2]
        for k in range(a, b):
            fb[i, k] = (k - a) / max(b - a, 1)
        for k in range(b, c):
            fb[i, k] = (c - k) / max(c - b, 1)
    return fb


FB = mel_fb()
DCT = np.cos(np.pi / NMEL * (np.arange(NMEL) + 0.5)[None, :] * np.arange(NCEP)[:, None]) * np.sqrt(2.0 / NMEL)
HAM = np.hamming(WIN)


def decode(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode != 0 or not p.stdout:
        raise RuntimeError(p.stderr.decode('utf-8', 'ignore')[:200])
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768.0


def frames_of(x, a, b):
    """إطارات المقطع [a,b) بالعينات: (n,WIN)."""
    n = (b - a - WIN) // HOP + 1
    if n <= 0:
        return None
    idx = a + np.arange(n)[:, None] * HOP + np.arange(WIN)[None, :]
    return x[idx]


def analyse(fr):
    """لكل إطار: MFCC (NCEP)، لوغاريتم الطاقة، F0، وهل هو منطوق."""
    fr = fr - fr.mean(axis=1, keepdims=True)
    en = np.log(np.sum(fr * fr, axis=1) + 1e-9)
    emp = np.concatenate([fr[:, :1], fr[:, 1:] - 0.97 * fr[:, :-1]], axis=1) * HAM
    pw = np.abs(np.fft.rfft(emp, NFFT, axis=1)) ** 2
    mc = (np.log(pw @ FB.T + 1e-9)) @ DCT.T
    # الطبقة: ارتباط ذاتي عبر FFT على الإشارة غير المُبرَّزة
    w = fr * HAM
    ac = np.fft.irfft(np.abs(np.fft.rfft(w, 1024, axis=1)) ** 2, 1024, axis=1)[:, :260]
    lo, hi = SR // 400, SR // 70
    seg = ac[:, lo:hi]
    k = np.argmax(seg, axis=1)
    peak = seg[np.arange(len(seg)), k] / (ac[:, 0] + 1e-9)
    f0 = SR / (k + lo)
    return mc, en, f0, peak


def episode(n, force=False):
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    e = man.get(str(n))
    if not e or not e.get('vtt'):
        return 'no-sub'
    out = os.path.join(OUT, 'E%03d.json' % n)
    if os.path.exists(out) and not force:
        return 'skip'
    src = os.path.join(ANI, e.get('mp4') or e.get('mkv'))
    if not os.path.exists(src):
        return 'no-video'
    x = decode(src)
    cues = read_cues(os.path.join(ANI, e['vtt']))
    rows = []
    for (s, t) in cues:
        a, b = int(s * SR), min(int(t * SR), len(x))
        fr = frames_of(x, a, b)
        if fr is None or len(fr) < MIN_VOICED:
            continue
        mc, en, f0, pk = analyse(fr)
        v = (pk > 0.35) & (en > np.percentile(en, 35))
        if v.sum() < MIN_VOICED:
            continue
        m = mc[v][:, 1:]
        rows.append((round(s, 1), m, np.log(f0[v]), float(v.mean()), int(v.sum())))
    if not rows:
        return 'empty'
    allm = np.concatenate([r[1] for r in rows])
    cmn = np.median(allm, axis=0)             # إزالة أثر القناة/الموسيقى الثابتة للحلقة
    t_, f_ = [], []
    for s, m, lf, vr, nv in rows:
        m = m - cmn
        feat = np.concatenate([m.mean(axis=0), m.std(axis=0), [np.median(lf), np.subtract(*np.percentile(lf, [75, 25])), vr]])
        t_.append(s)
        f_.append([round(float(z), 2) for z in feat])
    os.makedirs(OUT, exist_ok=True)
    tmp = out + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump({'schemaVersion': 1, 'dims': len(f_[0]), 'cues': len(cues), 't': t_, 'f': f_}, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, out)
    return 'ok %d/%d' % (len(t_), len(cues))


def main(argv):
    force = '--force' in argv
    budget = next((float(a.split('=')[1]) for a in argv if a.startswith('--budget=')), 1e9)
    nums = [int(a) for a in argv if a.isdigit()]
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    if not nums:
        nums = sorted(int(k) for k in man)
    t0 = time.time()
    for n in nums:
        if time.time() - t0 > budget:
            print('نفد الوقت المسموح؛ أعد التشغيل لإكمال الباقي (يتخطى ما اكتمل).')
            break
        s = time.time()
        try:
            r = episode(n, force)
        except Exception as ex:
            r = 'error ' + str(ex)[:120]
        print('E%03d %s (%.1f ث)' % (n, r, time.time() - s), flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
