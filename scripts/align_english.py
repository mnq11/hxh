#!/usr/bin/env python3
"""يوقّت النص الإنجليزي (بلا أوقات) على أوقات الترجمة العربية فيُنتج ترجمة إنجليزية تقريبية لكل حلقة.

المدخل : content/ANIME/subs/E###.ar.vtt  (مؤقّتة)  +  content/ANIME/subs_en_text/E###.en.txt  (بلا أوقات)
          و glossary.json لأسماء الشخصيات (نقاط ارتكاز بين اللغتين)
المخرج : content/ANIME/subs_en/E###.en.vtt   ·  en_align_report.json  ·  manifest.json: enVtt و enApprox

الطريقة: النصان ترجمتان من الأصل الياباني نفسه، فالترتيب واحد. أقسّم الإنجليزي إلى جمل والعربي إلى أسطر حوار، ثم أطابق
بالبرمجة الديناميكية على طريقة Gale–Church (تناسب الطول، مع احتمال دمج 2↔1 أو حذف سطر لا مقابل له)،
وأُضيف مكافأة حين يشترك الطرفان في اسم شخصية (من القاموس) أو رقم أو علامة استفهام. السطر الإنجليزي بلا مقابل يُوزَّع
زمنه بين جارَيه. الناتج تقديري: يُحتمل أن يتقدّم أو يتأخر ثواني عن الكلام الفعلي، وكل جملة موسومة بثقتها
في معرّف السطر: h مرتفعة · m متوسطة · l منخفضة (بلا مقابل).

الاستعمال (من جذر المشروع):
  python scripts/align_english.py              كل الحلقات (يتخطى ما أُنجز؛ --force لإعادته)
  python scripts/align_english.py 1 54 100     حلقات محددة
  python scripts/align_english.py --budget=150 جولة محدودة بالثواني (تُعاد حتى يكتمل)
  python scripts/align_english.py --eval       يطبع جودة المطابقة لكل حلقة (دون أن يغيّر الملفات الموجودة)
"""
import json, math, re, sys, time, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANI = ROOT / 'content' / 'ANIME'
TASH = re.compile('[\u064B-\u0652\u0670\u0640]')
PRE = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ب', 'ل', 'ك', 'ف']
SUF = ['ات', 'ون', 'ين', 'ان', 'ها', 'هم', 'نا', 'ه', 'ك', 'ي', 'ا']
AD = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')


def anorm(s):
    s = TASH.sub('', s or '').translate(AD)
    s = re.sub('[أإآٱ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه')
    return re.sub(r'\s+', ' ', re.sub(r'[^\u0621-\u064A0-9\s]', ' ', s)).strip()


def stem(w):
    for p in PRE:
        if w.startswith(p) and len(w) - len(p) >= 3:
            w = w[len(p):]
            break
    for sf in SUF:
        if w.endswith(sf) and len(w) - len(sf) >= 3:
            w = w[:-len(sf)]
            break
    return w


def ts(x):
    p = x.replace(',', '.').split(':')
    v = 0.0
    for a in p:
        v = v * 60 + float(a)
    return v


def fts(t):
    t = max(0.0, t)
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}'


def read_vtt(path):
    txt = Path(path).read_text(encoding='utf-8-sig').replace('\r', '')
    cues = []
    for blk in re.split(r'\n\s*\n', txt):
        ls = [l for l in blk.split('\n') if l.strip()]
        i = next((k for k, l in enumerate(ls) if '-->' in l), None)
        if i is None:
            continue
        a, b = [x.strip().split()[0] for x in ls[i].split('-->')]
        body = [re.sub(r'<[^>]+>', '', l).strip() for l in ls[i + 1:]]
        body = [l for l in body if l]
        if body:
            cues.append((ts(a), ts(b), body))
    return cues


# ───── أسماء الشخصيات: عربي (من القاموس) ↔ إنجليزي (أول اسم في معرّف الكيان) ─────
def load_names():
    p = ANI / 'glossary.json'
    out = []   # [(tokens tuple من stem عربي, label إنجليزي)]
    if not p.exists():
        return out
    g = json.loads(p.read_text(encoding='utf-8'))
    for k, v in g.items():
        if not isinstance(v, dict) or not v.get('id'):
            continue
        en = re.sub(r'[^a-z]', '', v['id'].split()[0].lower())
        if len(en) < 3:
            continue
        ts_ = tuple(stem(w) for w in anorm(k).split() if w)
        if ts_:
            out.append((ts_, en))
    return out


def ar_units(cues):
    """يفصل كل مقطع عربي إلى وحدات حوار (سطر لكل متحدث حين تظهر الشرطة)."""
    U = []
    for s, e, body in cues:
        dash = [bool(re.search(r'(^\s*-\s)|(\s-\s*$)', l)) for l in body]
        parts = [[l] for l in body] if len(body) > 1 and all(dash) else [body]
        tot = sum(max(1, len(anorm(' '.join(p)))) for p in parts)
        t = s
        for p in parts:
            txt = ' '.join(p)
            w = max(1, len(anorm(txt))) / tot * (e - s)
            U.append({'t0': t, 't1': t + w, 'txt': txt})
            t += w
    return U


def en_units(lines):
    U, cur = [], []
    for l in lines:
        l = l.strip()
        if not l:
            continue
        if cur and (not re.search(r'[.?!…"”)\]]\s*$', cur[-1]) or l[0].islower()) and len(cur) < 4:
            cur.append(l)
        else:
            if cur:
                U.append(cur)
            cur = [l]
    if cur:
        U.append(cur)
    return [{'lines': u, 'txt': ' '.join(u)} for u in U]


def feats(u, side, names):
    if side == 'ar':
        n = anorm(u['txt'])
        toks = [stem(w) for w in n.split()]
        ents = set()
        tset = set(toks)
        for tk, en in names:
            if all(t in tset for t in tk):
                ents.add(en)
        nums = set(re.findall(r'\d+', n.replace(',', '')))
        q = '؟' in u['txt'] or '?' in u['txt']
        L = len(re.sub(r'[^\u0621-\u064A0-9]', '', n))
    else:
        low = u['txt'].lower()
        wt = set(re.findall(r"[a-z]+", low))
        ents = {en for _, en in names if en in wt}
        nums = set(re.findall(r'\d+', low.replace(',', '')))
        q = '?' in u['txt']
        L = len(re.sub(r'[^a-z0-9]', '', low))
    if side == 'ar':
        u['w'] = {t for t in toks if len(t) >= 3 and t not in AR_STOP}
    else:
        u['w'] = {w for w in re.findall(r"[a-z']+", low) if len(w) >= 3 and w not in EN_STOP}
    u.update(ents=ents, nums=nums, q=q, L=max(L, 1))


EN_STOP = set('''the and that this with for you your are was were have has had not but his her him she they them their there what when where who whom which will would could should can cannot just than then from into out about over more some any all one our its it's i'm you're that's don't didn't isn't can't won't let's i'll i've you'll he's she's we're they're how why been being does did doing done yes yeah okay hey well like get got now too very only also even still much many such each other another here those these while because after before again always never ever really'''.split())
AR_STOP = set(stem(w) for w in anorm('''هذا هذه ذلك تلك هنا هناك الذي التي الذين ان انه انها انت انا نحن هو هي هم لا لم لن ما من في على الى عن مع كل بعد قبل ثم او لكن حتى اذا كان كانت يكون ليس قد كما هل اذن الان فقط ايضا جدا مثل بين عند لدي لدينا لك لي له لها لهم''').split())


def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


BEADS = [(1, 1, 0.1), (1, 0, 2.2), (0, 1, 2.6), (2, 1, 2.3), (1, 2, 2.3), (2, 2, 4.2), (3, 1, 4.6), (1, 3, 4.6), (2, 3, 5.5), (3, 2, 5.5)]


class Lex:
    """قاموس مُتعلَّم: (كلمة إنجليزية، جذر عربي) → وزن، من أزواج جمل مؤكَّدة 1↔1 في حلقات أخرى."""
    def __init__(self, pairs, min_c=4, min_dice=0.28):
        ce, ca, cea = {}, {}, {}
        for ew, aw in pairs:
            for e in ew:
                ce[e] = ce.get(e, 0) + 1
            for a in aw:
                ca[a] = ca.get(a, 0) + 1
            for e in ew:
                for a in aw:
                    cea[(e, a)] = cea.get((e, a), 0) + 1
        self.m = {}
        self.pairs = len(pairs)
        for (e, a), c in cea.items():
            if c < min_c:
                continue
            d = 2 * c / (ce[e] + ca[a])
            if d >= min_dice:
                self.m.setdefault(e, {})[a] = d
        self.cache = {}

    def match(self, ue, ua):
        """عدد الكلمات الإنجليزية في الجملة التي لها مقابل في الجملة العربية."""
        k = (id(ue), id(ua))
        v = self.cache.get(k)
        if v is None:
            v = 0.0
            aw = ua['w']
            for e in ue['w']:
                t = self.m.get(e)
                if t:
                    b = max((t[a] for a in aw if a in t), default=0.0)
                    v += b
            self.cache[k] = v
        return v


def anchor_chain(E, A):
    """سلسلة نقاط ارتكاز متسقة (i,j): اسم أو رقم نادر يظهر في الجملة الإنجليزية i وفي السطر العربي j، بأطول ترتيب متزايد في الاثنين."""
    ne, na = len(E), len(A)
    ke, ka = {}, {}
    for i, u in enumerate(E):
        for k in [('e', x) for x in u['ents']] + [('n', x) for x in u['nums']]:
            ke.setdefault(k, []).append(i)
    for j, u in enumerate(A):
        for k in [('e', x) for x in u['ents']] + [('n', x) for x in u['nums']]:
            ka.setdefault(k, []).append(j)
    pairs = set()
    for k, ii in ke.items():
        jj = ka.get(k)
        if not jj or len(ii) > 3 or len(jj) > 3:
            continue
        for i in ii:
            for j in jj:
                if abs(i / ne - j / na) < 0.45:
                    pairs.add((i, j))
    pairs = sorted(pairs)
    n = len(pairs)
    if n < 6:
        return []
    best, prev = [1] * n, [-1] * n
    for x in range(n):
        for y in range(x):
            if pairs[y][0] < pairs[x][0] and pairs[y][1] < pairs[x][1] and best[y] + 1 > best[x]:
                best[x], prev[x] = best[y] + 1, y
    x = max(range(n), key=lambda t: best[t])
    ch = []
    while x != -1:
        ch.append(pairs[x])
        x = prev[x]
    ch.reverse()
    # أبعِد النقاط الشاذة عن الخط بين جارَيها
    for _ in range(2):
        keep = [ch[0]] if ch else []
        for k in range(1, len(ch) - 1):
            (i0, j0), (i1, j1), (i2, j2) = keep[-1], ch[k], ch[k + 1]
            exp = j0 + (j2 - j0) * (i1 - i0) / max(1, i2 - i0)
            if abs(j1 - exp) <= 14:
                keep.append(ch[k])
        if ch:
            keep.append(ch[-1])
        ch = keep
    return ch if len(ch) >= 6 else []


def align(E, A, c, use_anchors=True, chain=None, lex=None, lw=1.0):
    ne, na = len(E), len(A)
    band = max(45, int(0.22 * na))
    cE = [0]
    for u in E:
        cE.append(cE[-1] + u['L'])
    cA = [0]
    for u in A:
        cA.append(cA[-1] + u['L'])
    c0 = c
    INF = 1e18
    cost = [dict() for _ in range(ne + 1)]
    back = [dict() for _ in range(ne + 1)]
    cost[0][0] = 0.0

    guide = None
    if chain:
        pts = [(0, 0)] + list(chain) + [(ne, na)]
        guide = []
        for (i1, j1), (i2, j2) in zip(pts, pts[1:]):
            if i2 > i1:
                r = (cA[min(j2, na)] - cA[j1]) / max(1, cE[min(i2, ne)] - cE[i1])
                guide.append((i1, i2, j1, j2, min(2.5, max(0.25, r))))
        gi = 0

    def seg(i):
        for g in guide:
            if g[0] <= i < g[1]:
                return g
        return guide[-1]

    def lo_hi(i):
        if guide:
            g = seg(i)
            mid = g[2] + (g[3] - g[2]) * (i - g[0]) / max(1, g[1] - g[0])
            w = 32
        else:
            mid, w = i * na / max(ne, 1), band
        return max(0, int(mid - w)), min(na, int(mid + w) + 1)

    def group_cost(i, a, j, b):
        la, lb = cE[i + a] - cE[i], cA[j + b] - cA[j]
        c = seg(min(i, ne - 1))[4] if guide else c0
        if a and b:
            d = (lb - la * c) / math.sqrt(max(la, 1) * 14.0)
            p = max(2 * (1 - phi(abs(d))), 1e-6)
            k = -math.log(p) * 0.6
        elif a:
            k = min(0.04 * la, 2.5)
        else:
            k = min(0.03 * lb / max(c, 0.1), 2.5)
        bonus = 0.0
        if use_anchors and a and b:
            e1, e2, n1, n2 = set(), set(), set(), set()
            for u in E[i:i + a]:
                e1 |= u['ents']; n1 |= u['nums']
            for u in A[j:j + b]:
                e2 |= u['ents']; n2 |= u['nums']
            bonus += 2.6 * min(2, len(e1 & e2)) + 2.2 * min(2, len(n1 & n2))
            q1, q2 = any(u['q'] for u in E[i:i + a]), any(u['q'] for u in A[j:j + b])
            if q1 and q2:
                bonus += 0.7
            elif q1 != q2:
                bonus -= 0.4
        if lex is not None and a and b:
            mt = sum(lex.match(E[x], A[y]) for x in range(i, i + a) for y in range(j, j + b))
            bonus += lw * min(mt, 3.0)
        return k - bonus

    for i in range(ne + 1):
        lo, hi = lo_hi(i)
        for j in range(lo, hi + 1):
            cur = cost[i].get(j)
            if cur is None:
                continue
            for a, b, pc in BEADS:
                i2, j2 = i + a, j + b
                if i2 > ne or j2 > na:
                    continue
                v = cur + pc + group_cost(i, a, j, b)
                if v < cost[i2].get(j2, INF):
                    cost[i2][j2] = v
                    back[i2][j2] = (i, j, a, b)
    if na not in cost[ne]:
        # أنهِ بحذف ما تبقّى
        best = None
        for j, v in cost[ne].items():
            tot = v + 2.6 * (na - j)
            if best is None or tot < best[0]:
                best = (tot, j)
        if best is None:
            return None
        j = best[1]
    else:
        j = na
    i = ne
    beads = []
    if na not in cost[ne]:
        beads.append((ne, j, 0, na - j))
    while (i, j) != (0, 0):
        pi, pj, a, b = back[i][j]
        beads.append((pi, pj, a, b))
        i, j = pi, pj
    beads.reverse()
    return beads


NEXT_EN = re.compile(r'^\W*next\s+(time|episode)\b', re.I)
NEXT_AR = re.compile(r'الحلقة\s+(القادمة|المقبلة|التالية)')


def next_anchor(E, A):
    """مرتكز ثابت: «Next time…» الإنجليزي ↔ «الحلقة المقبلة…» العربي (آخر ظهور لكل منهما). يُرجع (ie, ja) أو None."""
    ie = [i for i, u in enumerate(E) if NEXT_EN.search(u['txt'])]
    ja = [j for j, u in enumerate(A) if NEXT_AR.search(u['txt'])]
    if not ie or not ja:
        return None
    ie, ja = ie[-1], ja[-1]
    # اقبل فقط إن كان قرب نهاية الإنجليزي، وقبل العربي ما يكفي من السطور
    if ie < len(E) - 4 or ja < 0.6 * len(A):
        return None
    return ie, ja


def solve(E, A, c, anchor, chain=None, use_anchors=True, lex=None, lw=1.0):
    if not anchor:
        return align(E, A, c, use_anchors=use_anchors, chain=chain, lex=lex, lw=lw)
    ie, ja = anchor
    head = align(E[:ie], A[:ja], c, use_anchors=use_anchors, chain=[p for p in (chain or []) if p[0] < ie and p[1] < ja], lex=lex, lw=lw) if ie and ja else []
    if head is None:
        return None
    return head + [(ie, ja, 1, 1)]


LEX_W = 1.6     # وزن مكافأة القاموس في المطابقة (يُضبط بالتقييم --lex)
PAIRS = {}      # حلقة → أزواج (كلمات إنجليزية، جذور عربية) من مطابقات 1↔1 المؤكَّدة، لتعلُّم القاموس


_FIX = None


def en_fixes():
    """en_fixes.json: {"schemaVersion":1,"episodes":{"135":{"skip":[[9,93]],"why":"..."}}} — أرقام أسطر النص الإنجليزي الخام (من 0، شاملة الطرفين)."""
    global _FIX
    if _FIX is None:
        _FIX = {}
        p = ANI / 'en_fixes.json'
        if p.exists():
            try:
                _FIX = json.loads(p.read_text(encoding='utf-8')).get('episodes', {})
            except Exception as ex:
                print('تعذّرت قراءة en_fixes.json:', ex)
    return _FIX


def run_episode(n, names, guided=False, ho=None, nxt=True, lex=None, lw=1.0, fast=False):
    arp, enp = ANI / 'subs' / f'E{n:03d}.ar.vtt', ANI / 'subs_en_text' / f'E{n:03d}.en.txt'
    if not (arp.exists() and enp.exists()):
        return None
    A = ar_units(read_vtt(arp))
    lines = enp.read_text(encoding='utf-8').split('\n')
    skip = en_fixes().get(str(n), {}).get('skip', [])
    if skip:    # سطور إنجليزية ليس لها مقابل في العربية (ملخّص سابق لم يُترجم مثلاً): تُستثنى من المطابقة بدل أن تُزيح ما بعدها
        lines = [l for i, l in enumerate(lines) if not any(a_ <= i <= b_ for a_, b_ in skip)]
    E = en_units(lines)
    if len(A) < 10 or len(E) < 10:
        return None
    for u in A:
        feats(u, 'ar', names)
    for u in E:
        feats(u, 'en', names)
    par = lambda k: zlib.crc32(str(k).encode()) % 2
    if ho is not None:      # تقييم بإخفاء نصف نقاط الارتكاز عن المطابِق وقياس الدقة على النصف الآخر
        for u in A + E:
            u['ents_all'], u['nums_all'] = u['ents'], u['nums']
            u['ents'] = {k for k in u['ents'] if par(k) != ho}
            u['nums'] = {k for k in u['nums'] if par(k) != ho}
    nA = [u['t0'] for u in A if NEXT_AR.search(u['txt'])]
    nE = [i for i, u in enumerate(E) if NEXT_EN.search(u['txt'])]
    anchor = next_anchor(E, A) if nxt else None
    if anchor:      # ما بعد «الحلقة المقبلة» في العربي هو مقدّمة الحلقة التالية — لا مقابل له في النص الإنجليزي
        A = A[:anchor[1] + 1]
        E = E[:anchor[0] + 1]
    c = sum(u['L'] for u in A) / max(1, sum(u['L'] for u in E))
    chain = anchor_chain(E, A) if guided else []
    beads = solve(E, A, c, anchor, chain=chain, lex=lex, lw=lw)
    if beads is None:
        return None
    beads0 = solve(E, A, c, anchor, use_anchors=False) if (ho is None and not fast) else None

    def support(bd):
        has = ok = 0
        for i, j, a, b in bd:
            if not (a and b):
                continue
            e1, e2, n1, n2 = set(), set(), set(), set()
            for u in E[i:i + a]:
                e1 |= u['ents']; n1 |= u['nums']
            for u in A[j:j + b]:
                e2 |= u['ents']; n2 |= u['nums']
            if e1 or n1:
                has += 1
                ok += bool((e1 & e2) or (n1 & n2))
        return (ok / has if has else None), has

    # أوقات
    pr = []
    T = [None] * len(E)
    conf = ['l'] * len(E)
    for i, j, a, b in beads:
        if not (a and b):
            continue
        seg = A[j:j + b]
        if a == b:
            for k in range(a):
                T[i + k] = (seg[k]['t0'], seg[k]['t1'])
        else:
            t0, t1 = seg[0]['t0'], seg[-1]['t1']
            tot = sum(u['L'] for u in E[i:i + a])
            t = t0
            for k in range(a):
                w = E[i + k]['L'] / tot * (t1 - t0)
                T[i + k] = (t, t + w)
                t += w
        sure = (a, b) == (1, 1) and (E[i]['ents'] & A[j]['ents'] or E[i]['nums'] & A[j]['nums'])
        mildlen = (a, b) == (1, 1) and abs(A[j]['L'] - E[i]['L'] * c) <= 0.5 * max(A[j]['L'], 4)
        la = sum(u['L'] for u in E[i:i + a]); lb = sum(u['L'] for u in A[j:j + b])
        z = abs(lb - la * c) / math.sqrt(max(la, 1) * 14.0)
        lm = sum(lex.match(E[x], A[y]) for x in range(i, i + a) for y in range(j, j + b)) if lex is not None else 0.0
        for k in range(a):
            conf[i + k] = 'h' if (sure or mildlen) else ('m' if (z < 2.2 or lm >= 1.0) else 'l')
        if (a, b) == (1, 1) and (sure or mildlen) and ho is None:
            pr.append((E[i]['w'], A[j]['w']))
    if ho is None:
        PAIRS[n] = pr
    # بلا مقابل: وزّع بين الجارين
    i = 0
    while i < len(E):
        if T[i] is not None:
            i += 1
            continue
        k = i
        while k < len(E) and T[k] is None:
            k += 1
        prev_end = T[i - 1][1] if i > 0 else None
        next_start = T[k][0] if k < len(E) else None
        tot = sum(E[x]['L'] for x in range(i, k))
        if prev_end is not None and next_start is not None:
            span = max(next_start - prev_end, 0.8 * (k - i))
            t = prev_end
        elif next_start is not None:
            span = min(tot * 0.07, next_start)
            t = max(0.0, next_start - span)
        else:
            span = tot * 0.07
            t = prev_end if prev_end is not None else 0.0
        for x in range(i, k):
            w = E[x]['L'] / tot * span
            T[x] = (t, t + w)
            t += w
        i = k
    # لا تداخل ولا أطوال شاذة
    out, last = [], 0.0
    for x, u in enumerate(E):
        s, e = T[x]
        s = max(s, last - 0.4)
        e = max(e, s + 0.9)
        e = min(e, s + 8.0)
        out.append((s, e, u['lines'], conf[x]))
        last = e
    # فحص زمني مستقل: لكل جملة إنجليزية فيها اسم/رقم، هل يوجد سطر عربي يحمل المرتكز نفسه قرب زمنها المُسند؟
    ok = tot = 0
    for x, u in enumerate(E):
        key = u['ents'] | u['nums'] if ho is None else {k for k in u['ents_all'] | u['nums_all'] if par(k) == ho}
        if not key:
            continue
        mid = (out[x][0] + out[x][1]) / 2
        cand = [a for a in A if ((a['ents'] | a['nums']) if ho is None else (a['ents_all'] | a['nums_all'])) & key and abs((a['t0'] + a['t1']) / 2 - mid) < 25]
        if not cand:
            continue
        tot += 1
        ok += any(a['t0'] - 2.5 <= mid <= a['t1'] + 2.5 for a in cand)
    s1, n1 = support(beads)
    s0, n0 = support(beads0) if beads0 else (None, 0)
    stat = {'en': len(E), 'ar': len(A), 'high': conf.count('h'), 'mid': conf.count('m'), 'low': conf.count('l'),
            'supportAnchors': None if s1 is None else round(s1, 3), 'supportLengthOnly': None if s0 is None else round(s0, 3), 'anchored': n1,
            'ratio': round(c, 3), 'timeCheck': None if not tot else round(ok / tot, 3), 'timeCheckN': tot, 'ok': ok,
            'nextErr': round(abs(out[nE[-1]][0] - nA[-1]), 1) if nA and nE and nE[-1] < len(out) else None, 'nextAnchor': bool(anchor), 'skipped': sum(b_ - a_ + 1 for a_, b_ in en_fixes().get(str(n), {}).get('skip', []))}
    return out, stat


def vtt(cues):
    L = ['WEBVTT', '', 'NOTE ترجمة إنجليزية بتوقيت تقديري مطابَق بالترجمة العربية؛ المعرّف: رقم السطر + h/m/l للثقة', '']
    for k, (s, e, lines, cf) in enumerate(cues, 1):
        L.append(f'e{k}{cf}')
        L.append(f'{fts(s)} --> {fts(e)}')
        L += [l.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;') for l in lines]
        L.append('')
    return '\n'.join(L)


def main():
    a = sys.argv[1:]
    if '--lex' in a:
        names = load_names()
        W_ = sorted({int(x) for x in a if x.isdigit()}) or [int(k) for k in json.loads((ANI / 'manifest.json').read_text(encoding='utf-8'))['episodes']]
        lws = [float(x.split('=')[1]) for x in a if x.startswith('--lw=')] or [1.0]
        t0 = time.time()
        for n in W_:
            run_episode(n, names)
        print('تمرير أول:', round(time.time() - t0), 'ث', sum(len(v) for v in PAIRS.values()), 'زوج', flush=True)
        L = {f: Lex([p for n, v in PAIRS.items() if n % 2 != f for p in v]) for f in (0, 1)}
        print('قاموس:', {f: (sum(len(t) for t in L[f].m.values()), L[f].pairs) for f in L}, flush=True)
        base = [0, 0]
        for lw in [0.0] + lws:
            ok = tot = 0
            for n in W_:
                for ho in (0, 1):
                    r = run_episode(n, names, ho=ho, lex=(L[n % 2] if lw else None), lw=lw)
                    if r:
                        ok += r[1]['ok']; tot += r[1]['timeCheckN']
            print(f'lw={lw}: دقة {ok / max(1, tot):.4f} ({ok}/{tot})  t={round(time.time() - t0)}ث', flush=True)
        return
    if '--nx' in a:
        names = load_names()
        W_ = sorted({int(x) for x in a if x.isdigit()}) or [int(k) for k in json.loads((ANI / 'manifest.json').read_text(encoding='utf-8'))['episodes']]
        res = {False: [], True: []}
        for n in W_:
            for g in (False, True):
                r = run_episode(n, names, nxt=g)
                if r and r[1]['nextErr'] is not None:
                    res[g].append((n, r[1]['nextErr']))
        for g in (False, True):
            v = res[g]
            bad = [n for n, e in v if e > 3]
            print('مع المرتكز' if g else 'بدونه', 'حلقات فيها المرتكزان:', len(v), '· انحراف >3ث:', len(bad), bad[:25])
        return
    if '--ho' in a:
        names = load_names()
        W_ = sorted({int(x) for x in a if x.isdigit()})
        T = {False: [0, 0], True: [0, 0]}
        for n in W_:
            row = []
            for g in (False, True):
                ok = tot = 0
                for ho in (0, 1):
                    r = run_episode(n, names, guided=g, ho=ho)
                    if r:
                        ok += r[1]['ok']; tot += r[1]['timeCheckN']
                T[g][0] += ok; T[g][1] += tot
                row.append(f'{ok / tot:.3f}' if tot else '-')
            print(f'{n:>3}  بدون إرشاد {row[0]} · بالإرشاد {row[1]}  (من {tot})', flush=True)
        print('المجموع: بدون', round(T[False][0] / max(1, T[False][1]), 3), '· مع', round(T[True][0] / max(1, T[True][1]), 3), 'من', T[True][1])
        return
    if '--learn' in a:
        # تمرير أول بلا قاموس على كل الحلقات ثم حفظ قاموسين متقاطعين (حلقة زوجية تستعمل قاموس الفردية وبالعكس) في en_lexicon.json
        names = load_names()
        eps_ = sorted(int(k) for k in json.loads((ANI / 'manifest.json').read_text(encoding='utf-8'))['episodes'])
        t0 = time.time()
        for n in eps_:
            run_episode(n, names, fast=True)
        folds = {}
        for f in (0, 1):
            lx = Lex([p for n, v in PAIRS.items() if n % 2 != f for p in v])
            folds[str(f)] = {e: {a_: round(d, 3) for a_, d in t.items()} for e, t in sorted(lx.m.items())}
        (ANI / 'en_lexicon.json').write_text(json.dumps({'schemaVersion': 1, 'lw': LEX_W, 'note': 'قاموس مُتعلَّم من مطابقات مؤكَّدة؛ المفتاح = رقم الحلقة % 2 يُستعمل لها قاموسُ الجزء الآخر',
                                                          'pairs': sum(len(v) for v in PAIRS.values()), 'folds': folds}, ensure_ascii=False), encoding='utf-8')
        print('قاموس:', {f: len(t) for f, t in folds.items()}, 'كلمة إنجليزية ·', sum(len(v) for v in PAIRS.values()), 'زوج ·', round(time.time() - t0), 'ث')
        return
    force, ev = '--force' in a, '--eval' in a
    budget = next((float(x.split('=')[1]) for x in a if x.startswith('--budget=')), None)
    t_start = time.time()
    want = {int(x) for x in a if x.isdigit()}
    mf = ANI / 'manifest.json'
    man = json.loads(mf.read_text(encoding='utf-8'))
    names = load_names()
    LX, lw = {}, LEX_W
    lp = ANI / 'en_lexicon.json'
    if lp.exists() and '--no-lex' not in a:
        try:
            J = json.loads(lp.read_text(encoding='utf-8'))
            lw = float(J.get('lw', LEX_W))
            for f, m_ in J['folds'].items():
                lx = Lex([])
                lx.m = m_
                LX[int(f)] = lx
        except Exception as ex:
            print('تعذّرت قراءة en_lexicon.json:', ex)
    outdir = ANI / 'subs_en'
    if not ev:
        outdir.mkdir(exist_ok=True)
    rp = ANI / 'en_align_report.json'
    rep = json.loads(rp.read_text(encoding='utf-8')) if rp.exists() else {'schemaVersion': 1, 'episodes': {}}
    nums = sorted(want) if want else sorted(int(k) for k in man['episodes'])
    # إزاحات يدوية من مراجعة الفريق (صفحة #/en-review): {"schemaVersion":1,"offsets":{"8":0.5}} — بالثواني، موجب = تأخير
    offs = {}
    op = ANI / 'en_offsets.json'
    if op.exists():
        try:
            offs = {int(k): float(v) for k, v in json.loads(op.read_text(encoding='utf-8')).get('offsets', {}).items() if abs(float(v)) <= 120}
        except Exception as ex:
            print('تعذّرت قراءة en_offsets.json:', ex)
    done = 0
    for n in nums:
        dst = outdir / f'E{n:03d}.en.vtt'
        if dst.exists() and not force and not ev and not want:
            continue
        if budget and time.time() - t_start > budget:
            print('انتهت مهلة هذه الجولة؛ أعد تشغيل الأمر نفسه ليكمل من حيث توقف.')
            break
        r = run_episode(n, names, lex=LX.get(n % 2), lw=lw)
        if r is None:
            print(f'{n:>3}  تخطّي (ينقص ملف)')
            continue
        cues, st = r
        off = offs.get(n, 0.0)
        if off:
            cues = [(max(0.0, s0 + off), max(0.0, e0 + off), ln, cf) for s0, e0, ln, cf in cues]
        st['enOff'] = off
        st['lex'] = bool(LX)
        print(f'{n:>3}  جمل {st["en"]:>3}/{st["ar"]:>3} عربية · ثقة h{st["high"]} m{st["mid"]} l{st["low"]} · دعم الارتكاز {st["supportAnchors"]} (بالطول فقط {st["supportLengthOnly"]}) · فحص زمني {st["timeCheck"]} من {st["timeCheckN"]}', flush=True)
        if ev:
            continue
        dst.write_text(vtt(cues), encoding='utf-8')
        man['episodes'][str(n)]['enVtt'] = f'subs_en/E{n:03d}.en.vtt'
        man['episodes'][str(n)]['enApprox'] = True
        if off:
            man['episodes'][str(n)]['enOff'] = off
        else:
            man['episodes'][str(n)].pop('enOff', None)
        rep['episodes'][str(n)] = st
        done += 1
        if done % 10 == 0:
            mf.write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
            rp.write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding='utf-8')
    if not ev:
        mf.write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
        rp.write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'تم: {done} حلقة. الناتج في content/ANIME/subs_en')


if __name__ == '__main__':
    main()
