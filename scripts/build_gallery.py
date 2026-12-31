"""يبني site/gallery_data.js: نسبة أبعاد كل صورة ولونها الغالب، من النسخ المحلية في assets/images.
لا ينسخ أي صورة؛ الأرقام فقط. يحتاج Pillow وnumpy. التشغيل: python scripts/build_gallery.py"""
import collections, json, os
import numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
E = json.load(open('site/data/entities.json', encoding='utf-8')); MF = json.load(open('assets/images/manifest.json', encoding='utf-8'))
# حدود الصبغة (0–360) وحرف كل لون: r أحمر، o برتقالي، y أصفر، g أخضر، b أزرق، p بنفسجي، k وردي؛ w أبيض وأسود، d داكنة
HUE = [(14, 'r'), (42, 'o'), (68, 'y'), (165, 'g'), (255, 'b'), (290, 'p'), (344, 'k'), (361, 'r')]


def path(t):
    m = MF.get(t.split('/revision')[0])
    for d, bit in (('t', 1), ('o', 2)):
        if m and m[1] & bit and os.path.exists(p := f'assets/images/{d}/{m[0]}'):
            return p


def look(p):
    im = Image.open(p); w, h = im.size; im.seek(0); im = im.convert('RGBA')
    im.thumbnail((72, 72)); a = np.asarray(im, float); a = a[a[..., 3] > 128][:, :3] / 255
    if not len(a):
        return w, h, 'w'
    mx, mn = a.max(1), a.min(1); c = mx - mn
    if (c > .12).mean() < .06:
        return w, h, 'w'
    if np.median(mx) < .2:
        return w, h, 'd'
    r, g, b = a.T; q = np.where(c == 0, 1, c)
    hue = np.where(mx == r, (g - b) / q % 6, np.where(mx == g, (b - r) / q + 2, (r - g) / q + 4)) * 60
    n = collections.Counter()
    for x, k in zip(hue, c):
        n[next(l for top, l in HUE if x < top)] += k if k > .1 else 0
    return w, h, n.most_common(1)[0][0]


D, n = {}, collections.Counter()
for e in E.values():
    L = []
    for i in e.get('im') or []:
        p = path(i['t'])
        if p:
            w, h, c = look(p); L.append('%d%s' % (round(100 * w / h), c)); n[c] += 1
        else:
            L.append('100x'); n['x'] += 1
    if L:
        D[e['id']] = ' '.join(L)
with open('site/gallery_data.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* يولّده scripts/build_gallery.py، لا تعدّله يدوياً. لكل سجل: صوره بترتيبها، وكل صورة «العرض÷الارتفاع ×100» ثم حرف لونها الغالب */\nwindow.GALLERY=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(D), sum(n.values()), dict(n), os.path.getsize('site/gallery_data.js'))
