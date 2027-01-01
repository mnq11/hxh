# من يظهر على الشاشة في كل حلقة ومتى: من تسميات الفريق (persons.json) ← site/data/ep_seen.json
#   python scripts/build_seen.py        (دقيقة تقريباً؛ أعده بعد كل تحديث لملف البصمات)
# يستبعد: مقدمة الحلقة القادمة (آخر 14 ثانية)، واللقطات المكررة في 3 حلقات فأكثر (فواصل وحوار الختام)، وملخص الحلقة السابقة في أولها.
# يحتاج numpy، و pidx و kf و manifest.json المحلية. الناتج أوقات وأسماء فقط.
import json, os, glob, base64, collections
from decimal import Decimal, ROUND_HALF_UP
import numpy as np
A = 'content/ANIME/'; PREVIEW, RECAP, GAP, HOLD, SIM = 14, 60, 8, 6, .95


def rd(p): return json.load(open(p, encoding='utf-8'))
def fix(t): return str(Decimal(t).quantize(Decimal('0.01'), ROUND_HALF_UP))
def half(x): return int(np.floor(x + .5))


def main():
    PN, MAN = rd(A + 'persons.json')['episodes'], rd(A + 'manifest.json')['episodes']; ok = lambda v: bool(v) and v[0] not in '!#'
    V, EP, T, B, NM, DUR, KT, FR = [], [], [], [], [], {}, {}, []
    for f in sorted(glob.glob(A + 'pidx/E*.json')):
        j = rd(f); n = j['n']; P = PN.get(str(n), {}); v = np.frombuffer(base64.b64decode(j['e']), np.int8).reshape(-1, j['d']).astype(np.float32); V.append(v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-9))
        KT[n] = rd(A + 'kf/E%03d/done.json' % n)['t']; DUR[n] = MAN.get(str(n), {}).get('duration') or (KT[n][-1] + 6)
        for t, fr, b in zip(j['t'], j['f'], j['b']):
            EP.append(n); T.append(t); B.append(b); FR.append(fr); NM.append(P.get('%s|%d,%d' % (fix(t), half((b[0] + b[2]) * 50), half((b[1] + b[3]) * 50)), ''))
    V, EP, T, B = np.concatenate(V), np.array(EP), np.array(T), np.array(B, np.float32); D = np.array([DUR[e] for e in EP])
    # اللقطات المكررة بين الحلقات: بصمة شبه مطابقة في الموضع نفسه من الإطار
    dup = collections.defaultdict(set)
    for a in range(0, len(V), 2000):
        i, k = np.where(V[a:a + 2000] @ V.T > SIM); i += a; m = EP[i] != EP[k]; i, k = i[m], k[m]; m = np.abs(B[i] - B[k]).max(1) < .05
        for x, e in zip(i[m].tolist(), EP[k[m]].tolist()): dup[x].add(e)
    out = (T >= D - PREVIEW) | np.array([len(dup.get(i, ())) >= 3 for i in range(len(T))])
    rec = {}
    for i, s in dup.items():
        n = int(EP[i])
        if T[i] < RECAP and (n - 1 in s or n - 2 in s): rec[n] = max(rec.get(n, 0), float(T[i]))
    S, first = collections.defaultdict(lambda: collections.defaultdict(dict)), {}
    for i, c in enumerate(NM):
        if ok(c) and not out[i] and T[i] > rec.get(int(EP[i]), -1): S[int(EP[i])][c][FR[i]] = float(T[i])
    ids = sorted({c for e in S.values() for c in e}); ix = {c: k for k, c in enumerate(ids)}; E = {}; tot = 0
    for n in sorted(S):
        o = {}
        for c, fr in sorted(S[n].items(), key=lambda z: -len(z[1])):
            seg = []
            for f in sorted(fr):
                s = fr[f]; e = min(s + HOLD, KT[n][f] if f < len(KT[n]) else s + HOLD)            # f يبدأ من 1، فالعنصر f هو بداية اللقطة التالية
                if seg and s - seg[-1][1] <= GAP: seg[-1][1] = max(seg[-1][1], e)
                else: seg.append([s, e])
            o[ix[c]] = [len(fr)] + [x for a, b in seg for x in (int(a), max(int(a) + 1, int(np.ceil(b))))]; tot += len(fr)
        E[n] = [int(DUR[n]), o]
    d = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    with open('site/data/ep_seen.json', 'w', encoding='utf-8', newline='\n') as f:
        f.write('{"schemaVersion":1,"note":' + d('من يظهر على الشاشة: الحلقة ← [المدة، {رقم الشخصية في ids: [عدد اللقطات، بداية، نهاية، …]}] بالثواني. يكتبه scripts/build_seen.py من تسميات الفريق') + ',"ids":' + d(ids) + ',"episodes":{\n' + ',\n'.join('"%d":%s' % (n, d(E[n])) for n in sorted(E)) + '}}\n')
    print('حلقات %d · شخصيات %d · ظهور %d · لقطات %d · مستبعد %d مكرر أو مقدمة، و%d حلقة لها ملخص سابق · %d ك.ب' % (len(E), len(ids), sum(len(e[1]) for e in E.values()), tot, int(out.sum()), len(rec), os.path.getsize('site/data/ep_seen.json') // 1024))


if __name__ == '__main__': main()
