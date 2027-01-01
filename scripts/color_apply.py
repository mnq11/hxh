# يلوّن رسومات الموقع بالأبيض والأسود بالنموذج المدرَّب. الأصل لا يُمس.
#   python scripts/color_apply.py --test           24 رسمة ولوحة مقارنة فقط: work/color/sheet.jpg
#   python scripts/color_apply.py                  كل الرسومات ← assets/color/ مع index.json
# مرجع الألوان: لقطات الشخصية التي سمّاها الفريق، وإلا فصورتها الملونة في الموقع، وإلا فالنتيجة تخمين وتُكتب كذلك في الفهرس.
import argparse, glob, json, os, random, time
import cv2, numpy as np, torch
import color_train as C
from color_data import safe
IMG, OUT, CROPS = 'assets/images/', 'assets/color/', 'content/ANIME/color/crops/'


def read(p):
    a = cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_UNCHANGED)
    if a is None: return None
    if a.ndim == 2: return cv2.cvtColor(a, cv2.COLOR_GRAY2RGB)
    if a.shape[2] == 4: k = a[..., 3:] / 255.; a = (a[..., :3] * k + 255 * (1 - k)).astype(np.uint8)
    return cv2.cvtColor(a[..., :3], cv2.COLOR_BGR2RGB)


def is_ink(im):
    """رسمة مانغا: بلا لون، وفيها ورق أبيض كثير. يستبعد لقطات الأنمي المظلمة والظلال."""
    s = im.max(2).astype(int) - im.min(2); g = im.mean(2); return np.percentile(s, 97) < 26 and ((g > 225).mean() > .22 or ((g > 225).mean() > .1 and (g < 40).mean() > .3))


def choose(paths, k=3, cap=160):
    """أقرب لقطات الشخصية إلى ألوانها المعتادة: يتجنب المشاهد المصبوغة بإضاءة خاصة."""
    P = paths if len(paths) <= cap else random.Random(3).sample(paths, cap); I, H = [], []
    for p in P:
        im = read(p)
        if im is None: continue
        h, w = im.shape[:2]; c = cv2.cvtColor(im[:, w // 6:w - w // 6], cv2.COLOR_RGB2LAB); q = cv2.calcHist([c], [1, 2], None, [24, 24], [64, 192, 64, 192]).flatten(); I.append(im); H.append(np.sqrt(q / q.sum()))
    if not I: return []
    H = np.array(H); m = H.mean(0); sc = H @ m + .12 * np.array([min(1, i.shape[1] / i.shape[0] / .8) for i in I]); o = [int(sc.argmax())]                 # ثم لقطات مختلفة عنها قليلاً
    while len(o) < min(k, len(I)): o.append(int(max((i for i in range(len(I)) if i not in o), key=lambda i: sc[i] - .25 * max(H[i] @ H[j] for j in o))))
    return [I[i] for i in o]


def paper(g):
    """خلفية الورق تبقى بيضاء: البياض المتصل بأعلى الصورة أو جانبيها بعد سد فتحات الخطوط. لا تُحسب منطقة تدخل وسط الصورة، فتلك وجه أو ملابس."""
    h, w = g.shape; m = np.zeros((h, w), np.uint8); z = max(h, w)
    for d in (110, 55, 30):                                                                   # فتحة أوسع كلما تسرب البياض إلى الوجه
        k = max(3, int(z / d) | 1); K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)); n, L, st, _ = cv2.connectedComponentsWithStats(1 - cv2.dilate((g < 200).astype(np.uint8), K), connectivity=4); mid = L[int(h * .3):int(h * .8), int(w * .32):int(w * .68)]
        for i in {*L[0], *L[:int(h * .7), 0], *L[:int(h * .7), -1]} - {0}:
            if st[i, 4] > .004 * h * w and (mid == i).mean() < .12: m |= cv2.dilate((L == i).astype(np.uint8), K)
    m &= (g >= 200).astype(np.uint8) | cv2.erode(m, np.ones((3, 3), np.uint8)); return cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8)


@torch.no_grad()
def paint(net, S, im, refs, dv, hints=()):
    """im: رسمة RGB ← النسخة الملونة بالمقاس نفسه. hints: [(س، ص من 0 إلى 1، (ر، خ، ز))…]"""
    g = im.mean(2).astype(np.float32); H_, W_ = g.shape; k, (y, x, h, w) = C.fit(im, S); k = k.mean(2).astype(np.float32) / 127.5 - 1; X = np.zeros((5, S, S), np.float32); X[0] = k
    for hx, hy, c in hints: a, b = int(y + hy * h), int(x + hx * w); X[1:4, max(0, a - 2):a + 3, max(0, b - 2):b + 3] = (np.array(c, np.float32) / 127.5 - 1)[:, None, None]; X[4, max(0, a - 2):a + 3, max(0, b - 2):b + 3] = 1
    Rf = [C.fit(r, S)[0] for r in refs] or [np.full((S, S, 3), 255, np.uint8)]; n = len(Rf); T = lambda z: torch.from_numpy(np.ascontiguousarray(z))
    xs = T(X)[None].repeat(2 * n, 1, 1, 1); xs[n:] = xs[n:].flip(3); rs = torch.stack([T(C.refin(r)) for r in Rf]).repeat(2, 1, 1, 1); on = torch.full((2 * n,), float(bool(refs)))
    p = net(xs.to(dv), rs.to(dv), on.to(dv)).cpu(); p[n:] = p[n:].flip(3); p = p.median(0).values if n > 1 else p.mean(0)
    p = ((p.numpy().transpose(1, 2, 0) + 1) * 127.5)[y:y + h, x:x + w]; p = cv2.resize(p, (W_, H_), interpolation=cv2.INTER_CUBIC).clip(0, 255)
    q = g / 255; t = cv2.GaussianBlur(q, (0, 0), max(.6, max(H_, W_) / 700)); tone = np.minimum(q ** .9, 1); mid = (t > .3) & (t < .93); tone = np.where(mid, .45 * tone + .55 * t ** .6, tone)[..., None]       # النقاط تصير ظلاً ناعماً
    v = p.max(2, keepdims=True).clip(1); p = p * np.maximum(1, 150 / v) ** .6; b = paper(g)[..., None]; return (p * (1 - b) + 255 * b).clip(0, 255) * tone


def main():
    A = argparse.ArgumentParser(); A.add_argument('--test', action='store_true'); A.add_argument('--model', default='content/ANIME/color/model.pt'); A.add_argument('--force', action='store_true'); o = A.parse_args(); dv = 'cuda' if torch.cuda.is_available() else 'cpu'
    s = torch.load(o.model, map_location='cpu', weights_only=True); net = C.Net(s['width']); net.load_state_dict({k: v.float() for k, v in s['net'].items()}); net.to(dv).eval(); print('نموذج عند الخطوة', s['step'], '·', dv)
    E, M = json.load(open('site/data/entities.json', encoding='utf-8')), json.load(open(IMG + 'manifest.json', encoding='utf-8')); hp = 'content/ANIME/color/hints.json'; HT = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
    os.makedirs(OUT, exist_ok=True); ix = json.load(open(OUT + 'index.json', encoding='utf-8')) if os.path.exists(OUT + 'index.json') else {}; J = []
    def local(im): p = M.get(im['t'].split('/revision/')[0]); return next((IMG + d + '/' + p[0] for d in ('o', 't') if p and os.path.exists(IMG + d + '/' + p[0])), None)
    for e in E.values():
        if e['ty'] not in ('character', 'group', 'location', 'item', 'fauna') or not e.get('im'): continue
        L = [(im['t'].split('/revision/')[0], local(im)) for im in e['im']]; L = [(k, f) for k, f in L if f and not f.endswith('.gif')]; B = None
        for k, f in L:
            if not o.force and not o.test and k in ix: continue
            im = read(f)
            if im is None or not is_ink(im): continue
            if B is None:
                cr = glob.glob(CROPS + glob.escape(safe(e['id'])) + '/*.jpg') if e['ty'] == 'character' else []; q = [r for r in (read(z) for _, z in L) if r is not None and np.percentile(r.max(2).astype(int) - r.min(2), 90) > 45][:1]
                c = choose(cr, 3 - len(q)) if len(cr) >= 4 else []; B = (q + c, 'لقطات' if c else 'صورة' if q else 'تخمين')        # صورة الشخصية الرسمية أولاً ثم لقطاتها
            J.append((e['id'], k, im, B))
        if o.test and len(J) >= 400: break
    if o.test: R = random.Random(11); J = R.sample([j for j in J if j[3][0]], min(18, sum(bool(j[3][0]) for j in J))) + R.sample([j for j in J if not j[3][0]], min(6, sum(not j[3][0] for j in J)))
    t0, sheet = time.time(), []
    for i, (c, k, im, (refs, kind)) in enumerate(J, 1):
        out = paint(net, s['size'], im, refs, dv, HT.get(k, ())).astype(np.uint8)
        if o.test: sheet.append(np.hstack([C.fit(z, 240)[0] for z in (im, out, refs[0] if refs else np.full((9, 9, 3), 70, np.uint8))])); continue
        n = k.replace('/', '_').rsplit('.', 1)[0] + '.webp'; cv2.imencode('.webp', out[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])[1].tofile(OUT + n); ix[k] = [n, kind]
        if i % 100 == 0: print('  %d من %d · %d ثانية' % (i, len(J), time.time() - t0), flush=True)
    if o.test: os.makedirs('work/color', exist_ok=True); sheet += [np.full_like(sheet[0], 40)] * (-len(sheet) % 3); cv2.imencode('.jpg', np.vstack([np.hstack(sheet[i:i + 3]) for i in range(0, len(sheet), 3)])[..., ::-1])[1].tofile('work/color/sheet.jpg'); print('work/color/sheet.jpg')
    else: json.dump(ix, open(OUT + 'index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('لُوّنت %d رسمة في %d ثانية' % (len(J), time.time() - t0))


if __name__ == '__main__': main()
