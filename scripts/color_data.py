# يحضّر لقطات التعليم لنموذج التلوين: قص كل شخصية سمّاها الفريق من لقطات الحلقات.
#   python scripts/color_data.py                   (بضع دقائق؛ يكمل إن توقف، وأعده بعد تحديث persons.json)
# المدخلات: persons.json و pidx و kf المحلية. الناتج: content/ANIME/color/crops/<الشخصية>/*.jpg (محلي لا يُرفع)
import collections, glob, json, os, random, time
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal, ROUND_HALF_UP
import cv2, numpy as np
A = 'content/ANIME/'; OUT = A + 'color/crops'; MAX, SIDE, DARK = 900, 384, 75        # حد لقطات الشخصية، أطول ضلع، وأدنى إضاءة


def rd(p): return json.load(open(p, encoding='utf-8'))
def fix(t): return str(Decimal(t).quantize(Decimal('0.01'), ROUND_HALF_UP))          # مثل toFixed في المتصفح
def half(x): return int(np.floor(x + .5))
def safe(c): return ''.join('_' if x in '<>:"/\\|?*' else x for x in c).rstrip('. ')


def main():
    t0, P, by = time.time(), rd(A + 'persons.json')['episodes'], collections.defaultdict(list)
    for f in sorted(glob.glob(A + 'pidx/E*.json')):
        j = rd(f); q = P.get(str(j['n']), {})
        for t, fr, b in zip(j['t'], j['f'], j['b']):
            v = q.get('%s|%d,%d' % (fix(t), half((b[0] + b[2]) * 50), half((b[1] + b[3]) * 50)), '')
            if v and v[0] not in '!#' and b[3] - b[1] > .4 and .12 < b[2] - b[0] < .85: by[v].append((j['n'], fr, b))
    R = random.Random(7); J = []
    for c, L in by.items():
        os.makedirs(OUT + '/' + safe(c), exist_ok=True)
        for n, fr, b in (L if len(L) <= MAX else R.sample(L, MAX)): J.append((fr, n, b, '%s/%s/%03d_%05d_%d.jpg' % (OUT, safe(c), n, fr, half(b[0] * 100))))
    J.sort(key=lambda x: (x[1], x[0])); print('شخصيات %d · لقطات مطلوبة %d' % (len(by), len(J)), flush=True); st = collections.Counter()

    def cut(a):
        fr, n, b, o = a
        if os.path.exists(o): return 'موجودة'
        try: im = cv2.imdecode(np.fromfile(A + 'kf/E%03d/%05d.jpg' % (n, fr), np.uint8), 1)
        except OSError: return 'مفقودة'
        h, w = im.shape[:2]; im = im[int(b[1] * h):int(np.ceil(b[3] * h)), int(b[0] * w):int(np.ceil(b[2] * w))]
        if min(im.shape[:2]) < 48: return 'صغيرة'
        if cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 2].mean() < DARK: return 'مظلمة'           # مشاهد الليل تفسد الألوان
        z = SIDE / max(im.shape[:2])
        if z < 1: im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_AREA)
        cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 92])[1].tofile(o); return 'جديدة'
    with ThreadPoolExecutor(8) as p:
        for i, s in enumerate(p.map(cut, J), 1):
            st[s] += 1
            if i % 5000 == 0: print('  %d من %d · %d ثانية' % (i, len(J), time.time() - t0), flush=True)
    print(dict(st), '· %d ثانية' % (time.time() - t0))


if __name__ == '__main__': main()
