# يتعلّم أصوات الشخصيات من كل الحلقات، ويكتب اقتراح المتحدث لكل سطر في content/ANIME/speakers_ai.json
#   python scripts/speaker_learn.py          التعلّم والكتابة (دقيقة أو دقيقتان)
#   python scripts/speaker_learn.py --eval   يقيس أولاً بإخفاء كل حلقة موسومة كاملة، ويحفظ العتبات (بضع دقائق، ويكمل من حيث توقف)
# الفكرة: المتحدث يظهر غالباً في اللقطات القريبة من سطره. فمن بصمات الأشخاص (persons.json) نعرف المرشحين لكل سطر،
# ثم يتعلّم نموذج مزيج (EM) متوسط صوت كل شخصية من أسطر الحلقات كلها، وتبقى تحديدات الفريق مراسي ثابتة.
# يحتاج numpy، و voice2 و pidx و kf و subs المحسوبة محلياً.
import json, base64, os, sys, glob, collections, time, zlib
from decimal import Decimal, ROUND_HALF_UP
import numpy as np
A = 'content/ANIME/'
CONF = [dict(it=6, beta=.15, a=2., b=1.2), dict(it=6, beta=.12, a=1.2, b=.8), dict(it=3, beta=.15, a=1.2, b=.8), dict(it=4, beta=.12, a=1.5, b=1., kap=25)]
ABSENT = 2.        # من لا يظهر في أي لقطة من الحلقة (site/data/ep_seen.json) يُخفض ترجيحه. أما ترجيح الأكثر ظهوراً فجُرّب وأضعف الدقة
WIN = 15          # ثوانٍ قبل السطر وبعده يُعدّ من يظهر فيها حاضراً


def rd(p): return json.load(open(p, encoding='utf-8'))
def fix(t, d): return str(Decimal(t).quantize(Decimal(1).scaleb(-d), ROUND_HALF_UP))       # مثل toFixed في المتصفح
def half(x): return int(np.floor(x + .5))


def ends(n):
    o, tm = {}, lambda x: sum(float(q) * 60 ** k for k, q in enumerate(reversed(x.strip().replace(',', '.').split(':'))))
    p = A + 'subs/E%03d.ar.vtt' % n
    if os.path.exists(p):
        for l in open(p, encoding='utf-8').read().replace('\r', '').split('\n'):
            if '-->' in l:
                a, e = [tm(x.strip().split()[0]) for x in l.split('-->')]
                o['%.1f' % (half(a * 10) / 10)] = e
    return o


def load():
    SP, PN, WK = rd(A + 'speakers.json')['episodes'], rd(A + 'persons.json')['episodes'], rd('site/data/ep_chars_wiki.json')
    ok = lambda v: bool(v) and v[0] not in '!#'
    CL = sorted({v for e in PN.values() for v in e.values() if ok(v)} | {v for e in SP.values() for v in e.values() if ok(v)}) + ['OTHER', '#n']
    ix, C = {c: i for i, c in enumerate(CL)}, len(CL)
    SN = rd('site/data/ep_seen.json') if os.path.exists('site/data/ep_seen.json') else dict(ids=[], episodes={})
    V, N, K, D, Y, ON, NR, W, AB = [], [], [], [], [], [], [], [], []
    for f in sorted(glob.glob(A + 'voice2/E*.json')):
        n = int(f[-8:-5]); j = rd(f); P = PN.get(str(n), {}); T = SP.get(str(n), {})
        pf, kf = A + 'pidx/E%03d.json' % n, A + 'kf/E%03d/done.json' % n
        if not (os.path.exists(pf) and os.path.exists(kf)): continue
        v = np.frombuffer(base64.b64decode(j['e']), np.uint8).reshape(-1, j['dims']).astype(np.float32); v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-9
        pi, kt, E, bx = rd(pf), np.array(rd(kf)['t']), ends(n), collections.defaultdict(set)
        for t, fr, b in zip(pi['t'], pi['f'], pi['b']):
            q = P.get('%s|%d,%d' % (fix(t, 2), half((b[0] + b[2]) * 50), half((b[1] + b[3]) * 50)), '')
            if ok(q): bx[fr].add(ix[q])
        w0 = np.zeros(C, np.float32)
        for c, x in WK.get(str(n), {}).items():
            if c in ix: w0[ix[c]] = np.log1p(x)
        ab = np.zeros(C, np.float32)
        if str(n) in SN['episodes']:
            ab[:C - 2] = 1
            for c in SN['episodes'][str(n)][1]:
                if SN['ids'][int(c)] in ix: ab[ix[SN['ids'][int(c)]]] = 0
        for i, (t, h) in enumerate(zip(j['t'], j['h'])):
            k = '%.1f' % (half(t * 10) / 10); s, e = t, E.get(k, t + 2.5); mid = (s + e) / 2
            if h == 1: s, k = mid, k + 'b'                                                    # النصف الثاني من سطر يتكلم فيه شخصان
            elif h == 0: e = mid
            on, nr, L = np.zeros(C, np.float32), np.zeros(C, np.float32), max(.3, e - s)
            a = max(0, np.searchsorted(kt, s + .05, 'right') - 1)
            for q in range(a, max(a + 1, np.searchsorted(kt, e, 'right'))):
                for c in bx.get(q + 1, ()): on[c] += max(0, min(e, kt[q + 1] if q + 1 < len(kt) else e) - max(s, kt[q])) / L
            for q in range(np.searchsorted(kt, s - WIN), np.searchsorted(kt, e + WIN)):
                for c in bx.get(q + 1, ()): nr[c] += 1
            V.append(v[i]); N.append(n); K.append(k); D.append(e - s); Y.append(T.get(k, '')); ON.append(np.minimum(on, 1)); NR.append(np.log1p(nr)); W.append(w0); AB.append(ab)
    y = np.array([-1 if not a else ix.get(a, C - 2) for a in Y])
    return dict(V=np.array(V), N=np.array(N), K=K, D=np.array(D, np.float32), y=y, ON=np.array(ON), NR=np.array(NR), W=np.array(W), AB=np.array(AB), CL=CL)


def em(X_, tr, it, beta, a, b, c=1.2, kap=6, lw=5., shr=.6):
    """احتمال كل شخصية لكل سطر. tr = أسطر الفريق التي يُسمح بالتعلّم من أسمائها."""
    V, y, D = X_['V'], X_['y'], X_['D']; C = len(X_['CL']); iO, iN = C - 2, C - 1
    X = V - V[tr].mean(0); yt = y[tr]; known = np.bincount(yt, minlength=C) > 0
    M = np.zeros((C, X.shape[1]), np.float32)
    for k in np.unique(yt): M[k] = X[tr][yt == k].mean(0)
    R = X[tr] - M[yt]; R = R[yt != iO]; S = R.T @ R / len(R); d = len(S); S = (1 - shr) * S + shr * np.trace(S) / d * np.eye(d)
    w, U = np.linalg.eigh(S); T = (U / np.sqrt(w)).astype(np.float32); Z = X @ T; m = M @ T; mu = Z.mean(0)
    cand = (X_['ON'] > 0) | (X_['NR'] > 0) | (X_['W'] > 0); cand[:, [iO, iN]] = True
    pri = a * X_['ON'] + b * X_['NR'] + c * X_['W'] - ABSENT * X_['AB']; pri[:, iO] = 1.; pri[:, iN] = 0.; pri = np.where(cand, pri, -50)
    p = np.exp(pri - pri.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); p[tr] = 0
    for k in np.where(~known)[0]: m[k] = (p[:, k] @ Z + mu * kap) / (p[:, k].sum() + kap)     # بداية من لا صوت له: من يظهر وحده غالباً
    dur = np.minimum(D, 4)[:, None] / 2
    for t in range(it):
        q = -.5 * (m ** 2).sum(1)[None] + Z @ m.T; q -= q.mean(1, keepdims=True); L = beta * q + pri; L -= L.max(1, keepdims=True); p = np.exp(L); p /= p.sum(1, keepdims=True)
        if t == it - 1: return p
        w = (np.where(p > .5, p, 0) if t >= 2 else p) * dur; w[tr] = 0; w[tr, yt] = lw; w[:, iO] = 0; w[tr[yt == iO], iO] = 1
        m = ((w.T @ Z + mu[None] * kap) / (w.sum(0)[:, None] + kap)).astype(np.float32)


def run(X, tr): return sum(em(X, tr, **k) for k in CONF) / len(CONF)


def thresholds(c, q):
    """أدنى ثقة تبقى الدقة فوقها 90٪ و95٪، بشرط 30 سطراً على الأقل."""
    o = np.argsort(-q); a = np.cumsum(c[o]) / np.arange(1, len(o) + 1); r = {}
    for t in (.9, .95):
        k = np.where((a >= t) & (np.arange(1, len(o) + 1) >= 30))[0]
        r[str(int(t * 100))] = dict(p=round(float(q[o][k.max()]), 3), cover=round(float((k.max() + 1) / len(o)), 3)) if len(k) else None
    return r


def calib(c, q):
    """منحنى يحوّل ثقة النموذج إلى دقة مقيسة: نقاط [ثقة، دقة] صاعدة (انحدار رتيب على مجموعات متساوية)."""
    o = np.argsort(q); n = max(2, min(10, len(o) // 40)); B = [[float(q[b].mean()), float(c[b].mean()), len(b)] for b in np.array_split(o, n)]; i = 0
    while i < len(B) - 1:
        if B[i][1] <= B[i + 1][1]: i += 1; continue
        a, b = B[i], B.pop(i + 1); w = a[2] + b[2]; B[i] = [(a[0] * a[2] + b[0] * b[2]) / w, (a[1] * a[2] + b[1] * b[2]) / w, w]; i = max(0, i - 1)
    return [[round(a * 100), round(b * 100)] for a, b, _ in B]


def main():
    t0 = time.time(); X = load(); CL = X['CL']; C = len(CL); lab = np.where(X['y'] >= 0)[0]; out = A + 'speakers_ai.json'
    print('أسطر %d · موسوم %d في %d حلقة · شخصيات %d' % (len(X['N']), len(lab), len(set(X['N'][lab])), C - 2), flush=True)
    old = rd(out) if os.path.exists(out) else {}; ev = old.get('eval')
    if ev and 'cal' not in ev: ev = None
    if '--eval' in sys.argv or not ev:
        P = np.zeros((len(lab), C), np.float32); G = X['N'][lab]
        # كل حلقة تُحفظ فور انتهائها في work/، فإن توقف القياس يكمل من حيث وصل. يبدأ من جديد إن تغيّرت التسميات
        sig = zlib.crc32(X['y'].astype(np.int32).tobytes() + b''.join(np.round(X[k] * 100).astype(np.int32).tobytes() for k in ('NR', 'ON', 'AB')) + json.dumps(CONF).encode()); os.makedirs('work/speaker_eval', exist_ok=True)
        for e in sorted(set(G.tolist())):
            cf = 'work/speaker_eval/%08x_%03d.npy' % (sig, e)
            if os.path.exists(cf): P[G == e] = np.load(cf)
            else: P[G == e] = run(X, lab[G != e])[lab[G == e]]; np.save(cf, P[G == e])
            print('  أُخفيت الحلقة', e, 'دقة %.2f' % (P[G == e].argmax(1) == X['y'][lab][G == e]).mean(), flush=True)
        r, yy = P.argmax(1), X['y'][lab]; c, nm, q = r == yy, yy < C - 2, P.max(1)
        # من لم يحدد له الفريق أي سطر خارج الحلقة المخفية: صوته مستنتج من الصورة وحدها، فله عتبة أعلى
        new = np.array([a < C - 2 and not ((yy == a) & (G != e)).any() for a, e in zip(r, G)]); old = (r != C - 2) & ~new
        ev = dict(lines=int(len(lab)), episodes=len(set(G.tolist())), acc=round(float(c.mean()), 3), accNamed=round(float(c[nm].mean()), 3), thr=thresholds(c[old], q[old]), thrNew=thresholds(c[new], q[new]), linesNew=int(new.sum()),
                  cal=calib(c[old], q[old]), calNew=calib(c[new], q[new]),
                  # قياس كل صوت: كم سطراً من أسطره عرفه النموذج حين أُخفيت حلقته
                  acc1={CL[k]: [int(c[yy == k].sum()), int((yy == k).sum())] for k in sorted(set(yy.tolist())) if k != C - 2},
                  # تحديدات يخالفها النموذج بثقة عالية: تستحق إعادة الاستماع
                  doubt=[[int(G[i]), X['K'][lab[i]], CL[yy[i]], CL[r[i]], int(round(float(q[i]) * 100))] for i in np.argsort(-q) if not c[i] and yy[i] != C - 2 and r[i] != C - 2 and q[i] > .85])
        print('حلقة جديدة:', {k: v for k, v in ev.items() if k not in ('cal', 'calNew', 'acc1', 'doubt')}, 'تحديدات تستحق المراجعة:', len(ev['doubt']), flush=True)
    P = run(X, lab); r, q = P.argmax(1), P.max(1); E = collections.defaultdict(dict); Q = P.copy(); Q[:, C - 2] = 0; top = np.argsort(-Q, 1)[:, :3]; pq = np.round(np.take_along_axis(Q, top, 1) * 100).astype(int)
    todo = np.where((X['y'] < 0) & (pq[:, 0] >= 1))[0]; ids = sorted({CL[k] for k in r if k != C - 2} | {CL[k] for i in todo for k, v in zip(top[i], pq[i]) if v >= 2}); pos = {c: i for i, c in enumerate(ids)}
    for i in todo:      # الأول وثقته، ثم بديلان إن لم يكن واثقاً
        v = [x for k, p in list(zip(top[i], pq[i]))[:1 if pq[i, 0] >= 90 else 3] if p >= 2 and CL[k] in pos for x in (pos[CL[k]], int(p))]
        if v: E[str(X['N'][i])][X['K'][i]] = v
    heard = {c: (X['y'][lab] == CL.index(c)).any() for c in ids}
    un = collections.Counter(); ue = collections.defaultdict(collections.Counter)
    for n, e in E.items():
        for v in e.values():
            if v[1] >= 30 and not heard[ids[v[0]]]: un[ids[v[0]]] += 1; ue[n][ids[v[0]]] += 1
    # أنفع الحلقات للتحديد: التي تجمع أكثر الأصوات غير المسموعة نصيباً من كل الأسطر
    done, rec = set(), []
    for _ in range(6):
        s = {n: sum(un[c] for c, k in x.items() if k >= 5 and c not in done) for n, x in ue.items()}; b = max(s, key=s.get)
        w = [c for c, k in ue[b].most_common() if k >= 5 and c not in done]; rec.append([int(b), w[:6]]); done |= set(w)
    d = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write('{"schemaVersion":1,"note":' + d('اقتراح المتحدث لكل سطر لم يحدده الفريق: الحلقة ← الثانية ← [رقم الشخصية في ids، الثقة ٪، ثم بديلان بثقتهما إن لم يكن واثقاً]. يكتبه scripts/speaker_learn.py') + ',"eval":' + d(ev) + ',\n"heard":' + d([int((X['y'][lab] == CL.index(c)).sum()) for c in ids]) + ',\n"next":' + d(rec) + ',\n"ids":' + d(ids) + ',"episodes":{\n' + ',\n'.join('"%s":%s' % (n, d(E[n])) for n in sorted(E, key=int)) + '}}\n')
    th = {h: (ev[k].get('90') or dict(p=2))['p'] for h, k in ((True, 'thr'), (False, 'thrNew'))}
    g = [v[1] / 100 >= th[bool(heard[ids[v[0]]])] for e in E.values() for v in e.values() if v[1] >= 30]
    print('كُتب %d اقتراحاً، منها %d بثقة تكفي لدقة 90٪ · %d ثانية' % (len(g), sum(g), time.time() - t0))
    print('أصوات لم يحدد لها الفريق أي سطر: %d شخصية، %d سطراً. أنفع الحلقات للتحديد:\n  %s' % (len(un), sum(un.values()), '\n  '.join('%d (%s)' % (b, '، '.join(w)) for b, w in rec)))


if __name__ == '__main__': main()
