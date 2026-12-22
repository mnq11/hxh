#!/usr/bin/env python3
"""يقدّر الدقيقة التي يبدأ عندها كل فصل مقتبس داخل حلقته، بمطابقة ملخّص الفصل (العربي) بنص الترجمة.

الناتج: content/ANIME/chapter_map.json  (تقديري، ويُعرض في الموقع بعلامة «≈»)
  { "<حلقة>": { "<فصل>": {"t": ثوانٍ, "conf": "high|mid|low"} } }

الطريقة: نوافذ زمنية متداخلة على الحوار، وكل فصل له كلمات مميّزة (أسماء وأشياء من ملخّصه) تُوزن بندرتها،
ثم تقسيم الحلقة بترتيب الفصول بحيث يكون مجموع تطابق كل فصل مع نافذته أعلى ما يمكن (برمجة ديناميكية).
لا شبكة ولا تنزيل: يقرأ site/data/entities.json و content/ANIME/subs/*.vtt فقط. آمن لإعادة التشغيل.

    python scripts/build_chapter_map.py [--debug N]
"""
import json, math, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENT = os.path.join(ROOT, 'site', 'data', 'entities.json')
ANI = os.path.join(ROOT, 'content', 'ANIME')
MAN = os.path.join(ANI, 'manifest.json')
GLOS = os.path.join(ANI, 'glossary.json')
OUT = os.path.join(ANI, 'chapter_map.json')
FIXES = os.path.join(ANI, 'chapter_map.fixes.json')
MANGA = os.path.join(ROOT, 'assets', 'manga', 'manifest.json')

TASH = re.compile(r'[\u064B-\u065F\u0670\u0640]')
NONAR = re.compile(r'[^\u0621-\u064A0-9 ]')
PRE = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ب', 'ل', 'ك', 'ف']
SUF = ['ات', 'ون', 'ين', 'ان', 'ها', 'هم', 'نا', 'ه', 'ك', 'ي', 'ا']


def norm(s):
    s = TASH.sub('', s or '')
    s = re.sub('[أإآٱ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه')
    return re.sub(r'\s+', ' ', NONAR.sub(' ', s)).strip().lower()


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


ALIAS = {}


def canon(w):
    s = stem(w)
    return ALIAS.get(w) or ALIAS.get(s) or s


def toks(text):
    return [canon(w) for w in norm(text).split(' ') if len(w) >= 3]


def ts(x):
    p = x.replace(',', '.').split(':')
    p = [float(v) for v in p]
    return p[0] * 3600 + p[1] * 60 + p[2] if len(p) == 3 else p[0] * 60 + p[1]


def read_vtt(path):
    cues = []
    with open(path, encoding='utf-8-sig') as f:
        blocks = re.split(r'\n\s*\n', f.read().replace('\r', ''))
    for b in blocks:
        ls = [l for l in b.split('\n') if l.strip()]
        for i, l in enumerate(ls):
            if '-->' in l:
                a, c = [t.strip().split(' ')[0] for t in l.split('-->')[:2]]
                txt = ' '.join(ls[i + 1:])
                txt = re.sub(r'<[^>]+>', '', txt)
                try:
                    cues.append((ts(a), ts(c), txt))
                except ValueError:
                    pass
                break
    return cues


def main():
    dbg = 0
    if '--debug' in sys.argv:
        try:
            dbg = int(sys.argv[sys.argv.index('--debug') + 1])
        except Exception:
            dbg = 5
    E = json.load(open(ENT, encoding='utf-8'))
    man = json.load(open(MAN, encoding='utf-8'))
    # أسماء الحوار ← أسماء الموقع (من قاموس الأسماء) ليتطابق «جون» مع «غون»
    ALIAS['النن'] = 'نين'
    if os.path.exists(GLOS):
        G = json.load(open(GLOS, encoding='utf-8'))
        for sub, o in G.items():
            if not isinstance(o, dict) or o.get('score', 0) < 0.9 or o.get('id') not in E:
                continue
            ar = (E[o['id']].get('ar') or {}).get('n') or ''
            first = norm(re.sub(r'\(.*?\)', ' ', ar)).split(' ')
            first = [w for w in first if w]
            ns = norm(sub)
            if first and ns and ' ' not in ns:
                ALIAS[stem(ns)] = stem(first[0])

    # طول الفصل بالصفحات يعطي توقعاً أولياً لموضع الحدود (الأنمي يتبع المانغا تقريباً بالتناسب)
    pages = {}
    if os.path.exists(MANGA):
        try:
            for k, v in (json.load(open(MANGA, encoding='utf-8')).get('chapters') or {}).items():
                m = re.match(r'Chapter\s+(\d+)$', k)
                if m and v.get('pages'):
                    pages[int(m.group(1))] = len(v['pages'])
        except Exception:
            pass
    med = sorted(pages.values())[len(pages) // 2] if pages else 20
    eps = sorted(int(k) for k, v in man['episodes'].items() if v.get('vtt'))
    subs = {}
    for n in eps:
        p = os.path.join(ANI, 'subs', 'E%03d.ar.vtt' % n)
        if os.path.exists(p):
            subs[n] = read_vtt(p)
    # ندرة الكلمة عبر كل الحوار (كل سطر وثيقة)
    df = Counter()
    ncue = 0
    for cues in subs.values():
        for _, _, t in cues:
            ncue += 1
            df.update(set(toks(t)))
    idf = lambda w: math.log((ncue + 1) / (1 + df.get(w, 0)))
    common = {w for w, c in df.items() if c > 0.03 * ncue}

    out, W, STEP = {}, 120.0, 20.0
    stats = Counter()
    for n in eps:
        e = E.get('Episode %d (2011)' % n) or {}
        chs = [c for c in (e.get('adapted') or []) if isinstance(c, int) and ('Chapter %d' % c) in E]
        cues = subs.get(n)
        if not cues or len(chs) < 2:
            stats['single' if cues else 'nosubs'] += 1
            continue
        # كلمات كل فصل: من ملخّصه وعنوانه
        cw = {}
        for c in chs:
            ce = E['Chapter %d' % c]
            ar = ce.get('ar') or {}
            cw[c] = set(w for w in toks((ar.get('n') or '') + ' ' + (ar.get('t') or '')) if w not in common)
        inch = Counter(w for c in chs for w in cw[c])
        dur = max(x[1] for x in cues)
        nwin = max(2, int(dur // STEP))
        # كلمات كل نافذة
        wt = []
        for i in range(nwin):
            a, b = i * STEP, i * STEP + W
            s = set()
            for (x, y, t) in cues:
                if y >= a and x <= b:
                    s.update(toks(t))
            wt.append(s)
        # درجة كل فصل في كل نافذة، ثم توحيدها (z) ليتساوى تأثير الفصول
        Z = {}
        for c in chs:
            raw = []
            for s in wt:
                v = 0.0
                for w in cw[c]:
                    if w in s:
                        v += idf(w) * (1.0 if inch[w] == 1 else 0.35)
                raw.append(v)
            m = sum(raw) / len(raw)
            sd = math.sqrt(sum((r - m) ** 2 for r in raw) / len(raw)) or 1.0
            Z[c] = [(r - m) / sd for r in raw]
        k = len(chs)
        # برمجة ديناميكية: best[j][i] = أفضل مجموع لوضع الفصول 0..j في النوافذ 0..i-1 (الفصل j يشغل آخرها)
        NEG = -1e18
        minlen = 2
        # التوقع الأولي لبداية كل فصل (بالنوافذ) من تراكم الصفحات؛ والانحراف الحر ±10% من الحلقة
        pg = [pages.get(c, med) for c in chs]
        tot = float(sum(pg))
        prior = [0.0]
        for q in pg[:-1]:
            prior.append(prior[-1] + q / tot * nwin)
        LAM = 200.0
        pen = lambda j, p: LAM * max(0.0, abs(p - prior[j]) / nwin - 0.10) ** 2
        pre = {c: [0.0] for c in chs}
        for c in chs:
            for z in Z[c]:
                pre[c].append(pre[c][-1] + z)
        best = [[NEG] * (nwin + 1) for _ in range(k)]
        arg = [[0] * (nwin + 1) for _ in range(k)]
        for i in range(minlen, nwin + 1):
            best[0][i] = pre[chs[0]][i]
        for j in range(1, k):
            c = chs[j]
            for i in range((j + 1) * minlen, nwin + 1):
                bj, ba = NEG, 0
                for p in range(j * minlen, i - minlen + 1):
                    if best[j - 1][p] <= NEG / 2:
                        continue
                    v = best[j - 1][p] + pre[c][i] - pre[c][p] - pen(j, p)
                    if v > bj:
                        bj, ba = v, p
                best[j][i], arg[j][i] = bj, ba
        if best[k - 1][nwin] <= NEG / 2:
            stats['fail'] += 1
            continue
        bounds = [0] * k
        i = nwin
        for j in range(k - 1, 0, -1):
            p = arg[j][i]
            bounds[j] = p
            i = p
        entry = {}
        for j in range(1, k):
            c, pc = chs[j], chs[j - 1]
            b = bounds[j]
            lo, hi = max(0, b - 5), min(nwin, b + 5)
            bef = (sum(Z[pc][lo:b]) - sum(Z[c][lo:b])) / max(1, b - lo)
            aft = (sum(Z[c][b:hi]) - sum(Z[pc][b:hi])) / max(1, hi - b)
            sharp = bef + aft
            off = abs(b - prior[j]) / nwin
            conf = 'high' if sharp > 1.2 and off < 0.2 else 'mid' if sharp > 0.5 and off < 0.3 else 'low'
            stats[conf] += 1
            # الوقت: بداية النافذة ثم نتراجع إلى أقرب سطر حوار
            t = b * STEP
            near = [x for (x, y, _) in cues if x >= t - 5]
            t = max(0.0, round((near[0] if near else t) - 1, 1))
            entry[str(c)] = {'t': t, 'conf': conf, 's': round(sharp, 2), 'pr': round(prior[j] * STEP)}
        entry[str(chs[0])] = {'t': 0, 'conf': 'high', 's': 0}
        out[str(n)] = entry
        if dbg and len(out) <= dbg:
            print('— حلقة', n, 'فصول', chs)
            for c in chs[1:]:
                en = entry[str(c)]
                tt = en['t']
                line = [t for (x, y, t) in cues if x >= tt][:2]
                print('   فصل %d عند %d:%02d [%s s=%s توقع صفحات %d:%02d]: %s' % (c, tt // 60, tt % 60, en['conf'], en['s'], en['pr'] // 60, en['pr'] % 60, ' | '.join(line)))
                print('      عنوانه:', (E['Chapter %d' % c].get('ar') or {}).get('n'))
    # تصحيحات الفريق اليدوية (من صفحة «مراجعة حدود الفصول») تتقدّم على التقدير الآلي
    nfix = 0
    if os.path.exists(FIXES):
        try:
            fx = json.load(open(FIXES, encoding='utf-8')).get('episodes') or {}
            for e, d in fx.items():
                for c, o in (d or {}).items():
                    t = float((o or {}).get('t', 0))
                    if t >= 1:
                        out.setdefault(str(e), {})[str(c)] = {'t': round(t, 1), 'conf': 'high', 's': 0, 'fixed': True}
                        nfix += 1
        except Exception as ex:
            print('تعذّرت قراءة ملف التصحيحات:', ex)
    if nfix:
        print('طُبّق من التصحيحات اليدوية:', nfix)
    tmp = OUT + '.part'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump({'schemaVersion': 1, 'note': 'تقديري: مطابقة ملخّص الفصل بنص الترجمة', 'episodes': out}, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    print('حلقات فيها حدود فصول:', len(out), '| إحصاء:', dict(stats))


if __name__ == '__main__':
    main()
