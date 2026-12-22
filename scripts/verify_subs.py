#!/usr/bin/env python3
"""تحقق شامل من الترجمتين العربية والإنجليزية (numpy وffmpeg فقط).

لكل حلقة يُنتج ملخصاً في content/ANIME/verify/E###.json ثم يجمعها verify_report.json:

 ١) التوقيت مقابل الصوت الفعلي: نكشف «نشاط الكلام» من صوت الفيديو (طاقة + انتظام الطبقة) ونقارنه بنوافذ
    السطور: نسبة السطر التي يقع فيها كلام، والإزاحة المثلى بين الترجمة والكلام (ارتباط متقاطع ±3 ث)،
    وانجراف الإزاحة بين ثلث الحلقة الأول والأخير، وخطأ بداية كل سطر عن أقرب بداية كلام.
    يُطبَّق القياس نفسه على الترجمة العربية والإنجليزية (توقيت الإنجليزية مأخوذ من العربية أصلاً).
 ٢) اتساق النص بين الإنجليزية والعربية: أرقام، علامات استفهام، نسب الطول، أسماء من القاموس؛ وسطور بلا مقابل.
 ٣) جودة صياغة العربية شكلياً: علامات الترقيم المنقولة لبداية السطر (خلل اتجاه RTL)، سرعة القراءة،
    تداخل التوقيت، أقواس غير متزنة، سطور طويلة، حروف لاتينية مبعثرة.

القياس تقريب: الموسيقى والغناء والمؤثرات قد تُعدّ كلاماً. الإزاحة والانجراف أوثق من «نسبة التغطية».
الاستعمال: python3 -I scripts/verify_subs.py [أرقام…] [--force] [--budget=ث] [--merge]
"""
import importlib.util, json, os, re, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANI = os.path.join(ROOT, 'content', 'ANIME')
OUT = os.path.join(ANI, 'verify')

_spec = importlib.util.spec_from_file_location('voice_features', os.path.join(ROOT, 'scripts', 'voice_features.py'))
VF = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(VF)
SR, HOP, WIN = VF.SR, VF.HOP, VF.WIN
FPS = SR // HOP  # 100 إطاراً في الثانية


def ts(s):
    return VF.ts(s)


def read_blocks(path):
    """[(start,end,text)] من ملف VTT."""
    out = []
    if not os.path.exists(path):
        return out
    rx = re.compile(r'(\d+(?::\d+)*[.,]\d+)\s*-->\s*(\d+(?::\d+)*[.,]\d+)')
    txt = open(path, encoding='utf-8').read().replace('\r', '').replace('\ufeff', '')
    for b in re.split(r'\n\s*\n', txt):
        L = b.split('\n')
        i = next((k for k, l in enumerate(L) if rx.search(l)), None)
        if i is None:
            continue
        m = rx.search(L[i])
        t = '\n'.join(L[i + 1:]).strip()
        t = re.sub(r'<[^>]+>', '', t).replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&')
        out.append((ts(m.group(1)), ts(m.group(2)), t, (L[i - 1].strip() if i > 0 else '')))
    return out


# ───── ١) نشاط الكلام من الصوت ─────
def speech_activity(x):
    n_fr = (len(x) - WIN) // HOP + 1
    en = np.zeros(n_fr, np.float32)
    pk = np.zeros(n_fr, np.float32)
    CH = 12000
    lo, hi = SR // 400, SR // 70
    for a in range(0, n_fr, CH):
        b = min(n_fr, a + CH)
        idx = (a + np.arange(b - a))[:, None] * HOP + np.arange(WIN)[None, :]
        fr = x[idx]
        fr = fr - fr.mean(axis=1, keepdims=True)
        en[a:b] = np.log(np.sum(fr * fr, axis=1) + 1e-9)
        w = fr * VF.HAM
        ac = np.fft.irfft(np.abs(np.fft.rfft(w, 1024, axis=1)) ** 2, 1024, axis=1)[:, :260]
        seg = ac[:, lo:hi]
        pk[a:b] = seg.max(axis=1) / (ac[:, 0] + 1e-9)
    thr = np.percentile(en, 45)
    s = ((pk > 0.35) & (en > thr)).astype(np.float32)
    k = 11
    sm = np.convolve(s, np.ones(k) / k, mode='same')
    return (sm > 0.5)


def cue_mask(cues, n):
    c = np.zeros(n, np.bool_)
    for (s, e, t, _id) in cues:
        if not t.strip():
            continue
        a, b = int(s * FPS), min(n, int(e * FPS))
        if b > a:
            c[a:b] = True
    return c


def best_lag(s, c, maxlag=300):
    """الإزاحة d (بالإطارات) التي تعظّم Σ s[f]·c[f-d]: موجبة = تُؤخَّر الترجمة."""
    n = len(s)
    N = 1 << int(np.ceil(np.log2(2 * n)))
    S, C = np.fft.rfft(s.astype(np.float32), N), np.fft.rfft(c.astype(np.float32), N)
    cc = np.fft.irfft(S * np.conj(C), N)  # cc[d] = Σ s[f+d]·c[f]  أي تأخير c بمقدار d
    lags = np.arange(-maxlag, maxlag + 1)
    v = np.array([cc[d % N] for d in lags])
    k = int(np.argmax(v))
    base = max(float(c.sum()), 1.0)
    return int(lags[k]), float(v[k] / base), float(v[maxlag] / base)


def onsets(s, minrun=20):
    d = np.diff(np.concatenate([[0], s.astype(np.int8), [0]]))
    st, en = np.where(d == 1)[0], np.where(d == -1)[0]
    keep = (en - st) >= minrun
    return st[keep], en[keep]


def timing(cues, s):
    n = len(s)
    c = cue_mask(cues, n)
    if c.sum() < 500:
        return None
    cov = float((c & s).sum() / c.sum())
    lag, sc, sc0 = best_lag(s, c)
    third = n // 3
    th = []
    for a in (0, third, 2 * third):
        lg, _, _ = best_lag(s[a:a + third], c[a:a + third], 200)
        th.append(round(lg / FPS, 2))
    on, _ = onsets(s)
    errs = []
    for (st, e, t, _i) in cues:
        if not t.strip():
            continue
        f = int(st * FPS)
        j = np.searchsorted(on, f)
        cand = [on[k] - f for k in (j - 1, j) if 0 <= k < len(on)]
        cand = [x for x in cand if abs(x) <= 150]
        if cand:
            errs.append(min(cand, key=abs) / FPS)
    errs = np.array(errs) if errs else np.array([0.0])
    med = float(np.median(errs))
    dev = np.abs(errs - med)
    return {
        'coverage': round(cov, 3), 'lag': round(lag / FPS, 2), 'gain': round(sc - sc0, 3),
        'lagThirds': th, 'drift': round(max(th) - min(th), 2),
        'onsetMed': round(med, 2), 'onsetP90': round(float(np.percentile(dev, 90)), 2),
        'onsetN': int(len(errs)), 'cues': int(sum(1 for q in cues if q[2].strip())),
    }


# ───── ٢) اتساق النص ─────
AR_DIG = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
EN_NUM = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10}


def norm_ar(t):
    t = re.sub(r'[\u064B-\u0652\u0670\u0640]', '', t)
    return t.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')


def ar_tokens(t):
    out = set()
    for w in re.findall(r'[\u0621-\u064A]+', norm_ar(t)):
        out.add(w)
        if len(w) > 3 and w[0] in 'وبلفك':
            out.add(w[1:])
    return out


def digits(t):
    return set(re.findall(r'\d+', t.translate(AR_DIG)))


def letters(t, rx):
    return len(re.findall(rx, t))


def consistency(ar, en, names):
    """يجمع السطور العربية والإنجليزية المتداخلة زمنياً في «مجموعات» (سطر عربي قد يُقسَم إلى إنجليزيَّين أو العكس)
    ثم يقارن نص كل مجموعة. التوقيت الإنجليزي مأخوذ من العربية أصلاً، فالتداخل هو الرابط الطبيعي."""
    A = [(i, a) for i, a in enumerate(ar) if a[2].strip()]
    E = list(enumerate(en))
    parent = {('a', i): ('a', i) for i, _ in A}
    parent.update({('e', k): ('e', k) for k, _ in E})

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(x, y):
        parent[find(x)] = find(y)

    ap = 0
    for k, (s, e, t, cid) in E:
        while ap < len(A) and A[ap][1][1] < s - 0.3:
            ap += 1
        q = ap
        while q < len(A) and A[q][1][0] <= e + 0.3:
            i, a = A[q]
            ov = min(e, a[1]) - max(s, a[0])
            if ov > 0.12 or ov > 0.4 * min(e - s, a[1] - a[0]):
                union(('e', k), ('a', i))
            q += 1
    comps = {}
    for node in parent:
        comps.setdefault(find(node), []).append(node)
    rows = []
    for nodes in comps.values():
        ai = sorted(i for t, i in nodes if t == 'a')
        ek = sorted(k for t, k in nodes if t == 'e')
        t0 = min([ar[i][0] for i in ai] + [en[k][0] for k in ek])
        atx = ' '.join(ar[i][2].replace('\n', ' ') for i in ai)
        etx = ' '.join(en[k][2].replace('\n', ' ') for k in ek)
        conf = ''.join(en[k][3][-1:] for k in ek)
        rows.append((t0, ai, ek, atx, etx, conf))
    rows.sort()
    ratios = []
    for (_t, ai, ek, atx, etx, _c) in rows:
        la, le = letters(atx, r'[\u0621-\u064A]'), letters(etx, r'[A-Za-z]')
        if la > 8 and le > 8:
            ratios.append(la / le)
    med = float(np.median(ratios)) if ratios else 1.0
    flags = []
    n_noar = n_noen = 0
    for (t0, ai, ek, atx, etx, conf) in rows:
        why = []
        if not ai:
            if len(etx) > 3:
                why.append('no-ar')
                n_noar += 1
        elif not ek:
            why.append('no-en')
            n_noen += 1
        else:
            da, de = digits(atx), digits(etx)
            if de and da and not (de & da):
                why.append('digits')
            if (('؟' in atx) or ('?' in atx)) != ('?' in etx) and len(etx) > 6:
                why.append('question')
            la, le = letters(atx, r'[\u0621-\u064A]'), letters(etx, r'[A-Za-z]')
            if la > 12 and le > 12:
                r = la / le
                if r > 2.4 * med or r < 0.42 * med:
                    why.append('length')
            if len(etx) > 4 and len(atx) > 4:
                toks = ar_tokens(' '.join(a or b for a, b in re.findall(r'[()]\s*([\u0621-\u064A]+)|([\u0621-\u064A]+)\s*[()]', atx)))
                el = etx.lower()
                for sub, first in names:
                    if sub in toks and not any(t.lower() in el for t in first.split('|')):
                        why.append('name:' + first.split('|')[0])
                        break
        if why:
            flags.append({'t': round(t0, 1), 'why': why, 'ar': atx[:90], 'en': etx[:90], 'c': conf[-1:] if conf else ''})
    return {
        'enCues': len(en), 'groups': len(rows), 'flags': len(flags), 'noAr': n_noar, 'arOnly': n_noen, 'lenMed': round(med, 2),
        'byKind': {k: sum(1 for f in flags if any(w.startswith(k) for w in f['why'])) for k in ('no-ar', 'no-en', 'digits', 'question', 'length', 'name')},
        'top': flags[:25], 'arOnlyAt': [f['t'] for f in flags if 'no-en' in f['why']][:25],
    }


# ───── ٣) جودة صياغة العربية ─────
TERM = '.!،؟?:'


def formal(ar):
    c = {'cues': 0, 'leadPunct': 0, 'lines': 0, 'cps': 0, 'overlap': 0, 'short': 0, 'unbalanced': 0, 'longLine': 0, 'latin': 0, 'zero': 0}
    ex = {'leadPunct': [], 'cps': [], 'unbalanced': []}
    prev_end = -1
    for (s, e, t, _i) in ar:
        if not t.strip():
            continue
        c['cues'] += 1
        d = e - s
        if d <= 0:
            c['zero'] += 1
        if s < prev_end - 0.02:
            c['overlap'] += 1
        prev_end = max(prev_end, e)
        flat = t.replace('\n', ' ')
        n = len(re.sub(r'\s', '', flat))
        if d > 0 and n / d > 22:
            c['cps'] += 1
            if len(ex['cps']) < 6:
                ex['cps'].append([round(s, 1), flat[:70], round(n / d, 1)])
        if d < 0.5 and n > 22:
            c['short'] += 1
        if flat.count('(') != flat.count(')') or flat.count('"') % 2:
            # علامات التنصيص المقسومة على عدة أسطر ليست خللاً؛ نعدّ الأقواس فقط
            if flat.count('(') != flat.count(')'):
                c['unbalanced'] += 1
                if len(ex['unbalanced']) < 6:
                    ex['unbalanced'].append([round(s, 1), flat[:70]])
        if re.search(r'[A-Za-z]{3,}', flat):
            c['latin'] += 1
        for ln in t.split('\n'):
            ln = ln.strip()
            if not ln:
                continue
            c['lines'] += 1
            if len(ln) > 48:
                c['longLine'] += 1
            m = re.match(r'^["«]?([.!،؟?:]+)', ln)
            if m and not re.match(r'^["«]?\.{2,}', ln) and not re.search(r'[.!؟?]["»]?(\s*-)?$', ln):
                c['leadPunct'] += 1
                if len(ex['leadPunct']) < 6:
                    ex['leadPunct'].append([round(s, 1), ln[:60]])
    return {'counts': c, 'examples': ex}


def load_names():
    p = os.path.join(ANI, 'glossary.json')
    out = []
    try:
        G = json.load(open(p, encoding='utf-8'))
        for sub, o in G.items():
            if isinstance(o, dict) and o.get('score', 0) >= 0.95 and o.get('id') and len(sub) >= 3:
                allt = [t for t in re.sub(r'\s*\(.*', '', o['id']).split() if t.isalpha() and len(t) >= 3]
                first = '|'.join(allt)
                if allt:
                    nm = norm_ar(sub)
                if ' ' not in nm.strip():
                    out.append((nm.strip(), first))
    except Exception:
        pass
    return out


def episode(n, force, names):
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
    x = VF.decode(src)
    s = speech_activity(x)
    ar = read_blocks(os.path.join(ANI, e['vtt']))
    en = read_blocks(os.path.join(ANI, e['enVtt'])) if e.get('enVtt') and os.path.exists(os.path.join(ANI, e['enVtt'])) else []
    res = {'schemaVersion': 1, 'n': n, 'duration': e.get('duration'), 'speechShare': round(float(s.mean()), 3),
           'ar': timing(ar, s), 'en': timing(en, s) if en else None, 'text': consistency(ar, en, names) if en else None,
           'form': formal(ar)}
    os.makedirs(OUT, exist_ok=True)
    tmp = out + '.tmp'
    json.dump(res, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, out)
    t = res['ar']
    return 'ok lag=%s cov=%s' % (t and t['lag'], t and t['coverage'])


def text_only(n, names):
    """يعيد حساب اتساق النص فقط (بلا صوت) ويحدّث ملف الحلقة."""
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    e = man.get(str(n))
    out = os.path.join(OUT, 'E%03d.json' % n)
    if not e or not os.path.exists(out) or not e.get('enVtt'):
        return 'skip'
    d = json.load(open(out, encoding='utf-8'))
    ar = read_blocks(os.path.join(ANI, e['vtt']))
    en = read_blocks(os.path.join(ANI, e['enVtt']))
    d['text'] = consistency(ar, en, names)
    d['form'] = formal(ar)
    json.dump(d, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return 'ok flags=%d noAr=%d noEn=%d' % (d['text']['flags'], d['text']['noAr'], d['text']['arOnly'])


def merge():
    eps = {}
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.json'):
            d = json.load(open(os.path.join(OUT, f), encoding='utf-8'))
            eps[str(d['n'])] = d
    rep = {'schemaVersion': 1, 'episodes': {}}
    for k, d in eps.items():
        t = d['text']
        rep['episodes'][k] = {
            'ar': d['ar'], 'en': d['en'], 'speechShare': d['speechShare'],
            'text': ({kk: t[kk] for kk in ('enCues', 'groups', 'flags', 'noAr', 'arOnly', 'lenMed', 'byKind')} | {'top': t['top'][:12], 'arOnlyAt': t['arOnlyAt'][:12]}) if t else None,
            'form': d['form'],
        }
    json.dump(rep, open(os.path.join(ANI, 'verify_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return len(eps)


def main(argv):
    force = '--force' in argv
    budget = next((float(a.split('=')[1]) for a in argv if a.startswith('--budget=')), 1e9)
    nums = [int(a) for a in argv if a.isdigit()]
    man = json.load(open(os.path.join(ANI, 'manifest.json'), encoding='utf-8'))['episodes']
    if '--merge' in argv:
        print('دُمج', merge(), 'حلقة في verify_report.json')
        return
    if not nums:
        nums = sorted(int(k) for k in man)
    names = load_names()
    if '--text' in argv:
        for n in nums:
            print('E%03d %s' % (n, text_only(n, names)))
        print('دُمج', merge(), 'حلقة في verify_report.json')
        return
    t0 = time.time()
    for n in nums:
        if time.time() - t0 > budget:
            print('نفد الوقت المسموح؛ أعد التشغيل لإكمال الباقي (يتخطى ما اكتمل).')
            break
        s = time.time()
        try:
            r = episode(n, force, names)
        except Exception as ex:
            r = 'error ' + repr(ex)[:140]
        print('E%03d %s (%.1f ث)' % (n, r, time.time() - s), flush=True)
    if os.path.isdir(OUT):
        print('دُمج', merge(), 'حلقة في verify_report.json')


if __name__ == '__main__':
    main(sys.argv[1:])
