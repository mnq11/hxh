# يدرّب نموذج تلوين الرسومات على لقطات الأنمي، محلياً على كرت الشاشة.
#   python scripts/color_train.py                  يدرّب أو يكمل من حيث توقف (Ctrl+C آمن: يحفظ ثم يخرج)
#   python scripts/color_train.py --steps 60000    عدد الخطوات الكلي
# الفكرة: من كل لقطة ملونة نصنع رسمة حبر شبيهة بالمانغا، ونعطي النموذج معها صورة أخرى للشخصية نفسها.
# يحوّل النموذج المرجع أيضاً إلى رسمة، فيطابق خطوط الشعر بخطوط الشعر، وينسخ لون الموضع المطابق، ثم يصقل النتيجة.
# المدخلات: content/ANIME/color/crops/<الشخصية>/*.jpg من scripts/color_data.py . الناتج: content/ANIME/color/model.pt
# يحتاج torch و opencv-python و numpy. كل شيء محلي ولا يُرفع.
import argparse, glob, os, random, time
import cv2, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
cv2.setNumThreads(0)


# ───── رسمة حبر من لقطة ملونة ─────
def sketch(im, R):
    """im: RGB uint8 ← رسمة رمادية 0..1 (1 = ورق أبيض) بأسلوب متغيّر: خطوط، ومساحات سوداء، ونقاط تظليل أحياناً."""
    g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255; h, w = g.shape
    s = R.uniform(.5, 1.1) * max(h, w) / 320 + .25; k = R.uniform(1.5, 1.9); e = 0
    lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32) / 255
    for c, q in ((lab[..., 0], 1.), (lab[..., 1], 1.6), (lab[..., 2], 1.6)):
        d = cv2.GaussianBlur(c, (0, 0), s) - cv2.GaussianBlur(c, (0, 0), s * k); e = np.maximum(e, (-d if q == 1. else np.abs(d)) * q)
    line = 1 - np.clip(e * R.uniform(22, 60) - R.uniform(.05, .3), 0, 1); o = line
    if R.random() < .8:                                                                       # مساحات الحبر الأسود (شعر داكن، بدلات)
        t = R.uniform(.06, .32); o = np.minimum(o, np.clip((cv2.GaussianBlur(g, (0, 0), 1) - t) * 14 + .5, 0, 1))
    if R.random() < .35:                                                                      # تظليل بنقاط أو رمادي مسطح
        a, b = R.uniform(.25, .4), R.uniform(.45, .62); m = (cv2.GaussianBlur(g, (0, 0), 1.2) < b) & (g > a - .1)
        if R.random() < .5: p = R.choice((3, 4, 5)); y, x = np.mgrid[:h, :w]; tone = (((x + y) % p) + ((x - y) % p) > p * .55).astype(np.float32)
        else: tone = np.full((h, w), R.uniform(.55, .85), np.float32)
        o = np.where(m, np.minimum(o, tone), o)
    if R.random() < .12: o = .5 * o + .5 * np.clip(g * 1.4, 0, 1)
    return np.clip(o, 0, 1).astype(np.float32)


def refsketch(im):
    """رسمة ثابتة الأسلوب للمرجع، تُستخدم للمطابقة في التدريب والتلوين."""
    return sketch(im, random.Random(5))
def refin(im): return np.concatenate([im.transpose(2, 0, 1).astype(np.float32) / 127.5 - 1, refsketch(im)[None] * 2 - 1])


def flat(im):
    """اللون المستهدف: اللقطة بعد إزالة خطوطها السوداء، فالخطوط تأتي من الرسمة الأصلية عند الدمج."""
    k = max(3, int(max(im.shape[:2]) / 90) | 1); x = cv2.morphologyEx(im, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))); return cv2.bilateralFilter(x, 5, 28, 5)


def fit(im, S, R=None, fill=255):
    """يضع الصورة في مربع S: قص عشوائي خفيف وقلب عند التدريب، أو احتواء كامل عند الاستخدام."""
    h, w = im.shape[:2]
    if R is not None:
        q = R.uniform(.72, 1.); a, b = int(h * q), int(w * q); y, x = R.randint(0, h - a), R.randint(0, w - b); im = im[y:y + a, x:x + b]; h, w = a, b
        if R.random() < .5: im = im[:, ::-1]
    z = S / max(h, w); nw, nh = max(1, round(w * z)), max(1, round(h * z)); im = cv2.resize(im, (nw, nh), interpolation=cv2.INTER_AREA if z < 1 else cv2.INTER_CUBIC)
    o = np.full((S, S) + im.shape[2:], fill, im.dtype); y, x = (S - nh) // 2, (S - nw) // 2; o[y:y + nh, x:x + nw] = im; return o, (y, x, nh, nw)


def warp(im, R):
    """تشويه المرجع حتى يأخذ النموذج منه اللون لا الموضع."""
    h, w = im.shape[:2]; n = 4; d = np.array([[[R.uniform(-.13, .13) for _ in range(n)] for _ in range(n)] for _ in range(2)], np.float32)
    dx, dy = [cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC) for a in d]; y, x = np.mgrid[:h, :w].astype(np.float32); return cv2.remap(im, x + dx * w, y + dy * h, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


class Crops(torch.utils.data.Dataset):
    def __init__(s, root, S, n):
        s.S, s.n, s.by = S, n, {}
        for d in sorted(glob.glob(root + '/*')):
            L = sorted(glob.glob(d + '/*.jpg'))
            if len(L) >= 4: s.by[os.path.basename(d)] = L
        s.c = list(s.by); s.w = np.cumsum([len(s.by[c]) ** .6 for c in s.c])                   # لا تطغى الشخصيات الرئيسية
    def __len__(s): return s.n
    def rd(s, p): return cv2.cvtColor(cv2.imdecode(np.fromfile(p, np.uint8), 1), cv2.COLOR_BGR2RGB)
    def __getitem__(s, i):
        R = random.Random(); u0 = max(.25, .75 - 1.5 * i / s.n); L = s.by[s.c[int(np.searchsorted(s.w, R.random() * s.w[-1]))]]; p = R.choice(L); im = s.rd(p); im, (y, x, h, w) = fit(im, s.S, R); im = np.ascontiguousarray(im); T = flat(im)
        m = np.zeros((s.S, s.S), np.float32); m[y:y + h, x:x + w] = 1; k = np.ones((s.S, s.S), np.float32); k[y:y + h, x:x + w] = sketch(np.ascontiguousarray(im[y:y + h, x:x + w]), R)
        u = R.random(); ref = np.full((s.S, s.S, 3), 255, np.uint8); on = 1.                   # يبدأ بمراجع سهلة (الصورة نفسها مشوّهة) ثم لقطات أخرى
        if u < .12: on = 0.                                                                   # بلا مرجع: يتعلّم التخمين
        elif R.random() < u0: ref = warp(im, R); ref = ref[:, ::-1] if R.random() < .5 else ref
        else: ref = fit(s.rd(R.choice([q for q in L if q != p])), s.S, R)[0]
        ref = np.ascontiguousarray(ref); rk = refsketch(ref)
        H = np.zeros((4, s.S, s.S), np.float32)                                               # نقاط لون يضعها المستخدم
        if R.random() < .5:
            for _ in range(R.randint(1, 10)):
                a, b, r = y + R.randrange(h), x + R.randrange(w), R.randint(1, 4); sl = (slice(max(0, a - r), a + r + 1), slice(max(0, b - r), b + r + 1)); H[:3, sl[0], sl[1]] = (T[a, b] / 127.5 - 1)[:, None, None]; H[3, sl[0], sl[1]] = 1
        t = lambda z: torch.from_numpy(np.ascontiguousarray(z).transpose(2, 0, 1).astype(np.float32) / 127.5 - 1)
        return torch.from_numpy(np.concatenate([k[None] * 2 - 1, H])), torch.cat([t(ref), torch.from_numpy(rk[None] * 2 - 1)]), torch.tensor(on), t(T), torch.from_numpy(m[None])


# ───── النموذج: U-Net مع انتباه إلى صورة المرجع ─────
def gn(c): return nn.GroupNorm(next(g for g in (16, 12, 8, 6, 4, 2) if c % g == 0), c)
class Res(nn.Module):
    def __init__(s, a, b): super().__init__(); s.f = nn.Sequential(gn(a), nn.SiLU(), nn.Conv2d(a, b, 3, 1, 1), gn(b), nn.SiLU(), nn.Conv2d(b, b, 3, 1, 1)); s.k = nn.Conv2d(a, b, 1) if a != b else nn.Identity()
    def forward(s, x): return s.k(x) + s.f(x)
class Att(nn.Module):
    """كل موضع في الرسمة يبحث عن أشباهه في المرجع (أو في الرسمة نفسها)."""
    def __init__(s, c, r=None, h=4): super().__init__(); r = r or c; s.h = h; s.n = gn(c); s.m = gn(r); s.q = nn.Conv2d(c, c, 1); s.kv = nn.Conv2d(r, 2 * c, 1); s.o = nn.Conv2d(c, c, 1); s.null = nn.Parameter(torch.randn(1, h, 1, 2 * c // h) * .02); nn.init.zeros_(s.o.weight)
    def forward(s, x, r=None, on=None):
        B, C, H, W = x.shape; n = s.n(x); r_ = s.m(x if r is None else r); sp = lambda z: z.view(B, s.h, -1, z.shape[2] * z.shape[3]).transpose(2, 3)
        q = sp(s.q(n)); kv = torch.cat([sp(s.kv(r_)), s.null.expand(B, -1, -1, -1).to(q.dtype)], 2); k, v = kv.chunk(2, 3); M = None
        if on is not None: M = torch.ones(B, 1, 1, kv.shape[2], dtype=torch.bool, device=x.device); M[..., :-1] = on.view(B, 1, 1, 1) > .5
        return x + s.o(F.scaled_dot_product_attention(q, k, v, attn_mask=M).transpose(2, 3).reshape(B, C, H, W))
class Copy(nn.Module):
    """ينسخ لون المرجع من المواضع المتشابهة في الرسم. إن لم يجد شبيهاً (أو لا مرجع) استعمل لونه المخمَّن."""
    def __init__(s, c, d=64): super().__init__(); s.q = nn.Sequential(gn(c), nn.Conv2d(c, d, 1)); s.g = nn.Sequential(gn(c), nn.SiLU(), nn.Conv2d(c, 3, 3, 1, 1)); s.null = nn.Parameter(torch.zeros(1)); s.t = nn.Parameter(torch.tensor(2.3)); s.i = nn.Conv2d(3, c, 1)
    def forward(s, h, k, rgb, on):
        B, C, H, W = h.shape; h_ = h.float(); q = F.normalize(s.q(h_), dim=1).flatten(2).transpose(1, 2); k = F.normalize(s.q(k.float()), dim=1).flatten(2); v = F.adaptive_avg_pool2d(rgb.float(), (H, W)).flatten(2)
        a = (q @ k) * s.t.exp().clamp(max=60) - (1 - on[:, None, None]) * 1e4; a = torch.cat([a, s.null.expand(B, H * W, 1)], 2).softmax(2); y = a[..., :-1] @ v.transpose(1, 2) + a[..., -1:] * torch.tanh(s.g(h_)).flatten(2).transpose(1, 2)
        y = y.transpose(1, 2).view(B, 3, H, W); return h + s.i(y), y
class Net(nn.Module):
    def __init__(s, c=48):
        super().__init__(); d = [c, 2 * c, 4 * c, 6 * c, 8 * c]; s.c = c; r = [c // 2, c, 2 * c, 4 * c, 6 * c]
        s.i = nn.Conv2d(5, c, 3, 1, 1); s.e = nn.ModuleList([Res(d[max(0, i - 1)], d[i]) for i in range(5)]); s.dn = nn.ModuleList([nn.Conv2d(x, x, 3, 2, 1) for x in d[:4]])
        s.cp = Copy(d[3]); s.ri = nn.Conv2d(4, r[0], 3, 1, 1); s.re = nn.ModuleList([Res(r[max(0, i - 1)], r[i]) for i in range(5)]); s.rd = nn.ModuleList([nn.Conv2d(x, x, 3, 2, 1) for x in r[:4]])
        s.a4 = Att(d[4], r[4]); s.sa = Att(d[4]); s.mid = Res(d[4], d[4]); s.a3 = Att(d[3], r[3]); s.pal = nn.Linear(r[4], d[4])
        s.u = nn.ModuleList([Res(d[i + 1] + d[i], d[i]) for i in range(4)]); s.a3u = Att(d[3], r[3]); s.o = nn.Sequential(gn(c), nn.SiLU(), nn.Conv2d(c, 3, 3, 1, 1))
    def enc(s, x):
        h = s.i(x)
        for i in range(4):
            h = s.e[i](h); h = s.dn[i](h) if i < 3 else h
        return h
    def forward(s, x, ref, on, aux=False):
        r, Q = s.ri(ref), []; rk = s.enc(torch.cat([ref[:, 3:], torch.zeros_like(ref)], 1))     # المرجع يمر من مرمّز الرسمة نفسه
        for i in range(5): r = s.re[i](r); Q.append(r); r = s.rd[i](r) if i < 4 else r
        h, K = s.i(x), []
        for i in range(5):
            h = s.e[i](h)
            if i == 3: h, y = s.cp(h, rk, ref[:, :3], on); h = s.a3(h, Q[3], on)
            K.append(h); h = s.dn[i](h) if i < 4 else h
        h = s.a4(h, Q[4], on) + (s.pal(Q[4].mean((2, 3))) * on[:, None])[..., None, None]; h = s.mid(s.sa(h))
        for i in (3, 2, 1, 0):
            h = s.u[i](torch.cat([F.interpolate(h, scale_factor=2, mode='nearest'), K[i]], 1))
            if i == 3: h = s.a3u(h, Q[3], on)
        o = torch.tanh(s.o(h).float() + 2 * F.interpolate(y, size=x.shape[2:], mode='bilinear', align_corners=False).clamp(-.97, .97).atanh() / 2); return (o, y) if aux else o
class Disc(nn.Module):
    """يميّز التلوين الحقيقي من الباهت، فلا يستقر النموذج على البني الرمادي."""
    def __init__(s, c=48):
        super().__init__(); sn = nn.utils.spectral_norm; L, a = [], 4
        for b, st in ((c, 2), (2 * c, 2), (4 * c, 2), (4 * c, 1)): L += [sn(nn.Conv2d(a, b, 4, st, 1)), nn.LeakyReLU(.2)]; a = b
        s.f = nn.Sequential(*L, sn(nn.Conv2d(a, 1, 4, 1, 1)))
    def forward(s, k, y): return s.f(torch.cat([k, y], 1)).float()


def chroma(y): return torch.stack([y[:, 0] - y[:, 1], y[:, 2] - .5 * (y[:, 0] + y[:, 1])], 1)
def loss_rec(p, t, m):
    w = m / m.mean().clamp_min(.1); L = (p - t).abs().mul(w).mean() + 1.5 * (chroma(p) - chroma(t)).abs().mul(w).mean()
    for k in (4, 16) if p.shape[2] > 64 else (4,): L = L + .5 * (F.avg_pool2d(p * m, k) - F.avg_pool2d(t * m, k)).abs().mean()
    return L


def main():
    A = argparse.ArgumentParser(); a = A.add_argument
    a('--data', default='content/ANIME/color/crops'); a('--out', default='content/ANIME/color'); a('--size', type=int, default=320); a('--batch', type=int, default=8); a('--width', type=int, default=48); a('--steps', type=int, default=60000); a('--gan', type=int, default=8000, help='خطوة بدء المميّز'); a('--lr', type=float, default=2e-4); a('--workers', type=int, default=6); a('--minutes', type=float, default=0); o = A.parse_args()
    dv = 'cuda' if torch.cuda.is_available() else 'cpu'; print('الجهاز:', torch.cuda.get_device_name(0) if dv == 'cuda' else 'المعالج فقط (بطيء جداً: ثبّت torch مع CUDA)', flush=True); os.makedirs(o.out, exist_ok=True); torch.backends.cudnn.benchmark = True
    G, D_ = Net(o.width).to(dv), Disc(o.width).to(dv); E = Net(o.width).to(dv); E.load_state_dict(G.state_dict()); E.requires_grad_(False); g = torch.optim.AdamW(G.parameters(), o.lr, betas=(.9, .99), weight_decay=1e-4); d = torch.optim.AdamW(D_.parameters(), o.lr, betas=(.5, .99)); i = 0; f = o.out + '/train.pt'
    if os.path.exists(f):
        s = torch.load(f, map_location=dv, weights_only=True)
        if s['width'] == o.width: G.load_state_dict(s['G']); D_.load_state_dict(s['D']); E.load_state_dict(s['E']); g.load_state_dict(s['g']); d.load_state_dict(s['d']); i = s['i']; print('أكمل من الخطوة', i, flush=True)
    DS = Crops(o.data, o.size, (o.steps - i) * o.batch); print('شخصيات', len(DS.c), '· لقطات', sum(map(len, DS.by.values())), '· معاملات %.1f مليون' % (sum(p.numel() for p in G.parameters()) / 1e6), flush=True)
    if i >= o.steps: print('اكتمل التدريب'); return
    dl = torch.utils.data.DataLoader(DS, o.batch, num_workers=o.workers, pin_memory=dv == 'cuda', drop_last=True, persistent_workers=o.workers > 0); amp = dv == 'cuda'; sc, sd = torch.amp.GradScaler(dv, enabled=amp), torch.amp.GradScaler(dv, enabled=amp); t0 = time.time(); i0 = i; av = None
    def save():
        torch.save(dict(G=G.state_dict(), D=D_.state_dict(), E=E.state_dict(), g=g.state_dict(), d=d.state_dict(), i=i, width=o.width), f + '.tmp'); os.replace(f + '.tmp', f); torch.save(dict(net={k: v.half() for k, v in E.state_dict().items()}, width=o.width, size=o.size, step=i), o.out + '/model.pt')
    try:
        for x, r, on, t, m in dl:
            x, r, on, t, m = [z.to(dv, non_blocking=True) for z in (x, r, on, t, m)]; lr = o.lr * min(1, (i + 1) / 500) * (1 if i < o.steps * .6 else max(.05, 1 - (i - o.steps * .6) / (o.steps * .4)))
            for q in (g, d):
                for z in q.param_groups: z['lr'] = lr
            with torch.autocast(dv, torch.float16 if amp else torch.bfloat16, enabled=amp): p, cy = G(x, r, on, True)
            t8, m8 = [F.adaptive_avg_pool2d(z, cy.shape[2:]) for z in (t, m)]; R = loss_rec(p, t, m); L = R + .7 * loss_rec(cy, t8, m8)
            if i >= o.gan:
                K = x[:, :1]; D_.requires_grad_(False)
                with torch.autocast(dv, torch.float16 if amp else torch.bfloat16, enabled=amp): fk = D_(K, p * m + (1 - m))
                L = L + .06 * min(1, (i - o.gan) / 2000) * -fk.mean(); D_.requires_grad_(True)
            g.zero_grad(set_to_none=True); sc.scale(L).backward(); sc.unscale_(g); nn.utils.clip_grad_norm_(G.parameters(), 1.); sc.step(g); sc.update()
            if i >= o.gan:
                with torch.autocast(dv, torch.float16 if amp else torch.bfloat16, enabled=amp): a_, b_ = D_(K, t * m + (1 - m)), D_(K, (p * m + (1 - m)).detach())
                d.zero_grad(set_to_none=True); sd.scale(F.relu(1 - a_).mean() + F.relu(1 + b_).mean()).backward(); sd.step(d); sd.update()
            with torch.no_grad():
                w = min(.999, (i + 1) / (i + 20))
                for u, v in zip(E.parameters(), G.parameters()): u.lerp_(v, 1 - w)
            i += 1
            if i % 20 == 0: q = float(R.detach()); av = q if av is None else .9 * av + .1 * q
            if i % 200 == 0: z = (time.time() - t0) / (i - i0); print('خطوة %d/%d · الخطأ %.3f · %.2f ث/خطوة · بقي %.1f ساعة' % (i, o.steps, av, z, (o.steps - i) * z / 3600), flush=True)
            if i % 1000 == 0: save()
            if i >= o.steps or (o.minutes and time.time() - t0 > o.minutes * 60): break
    except KeyboardInterrupt: print('توقّف. يُحفظ…')
    except torch.cuda.OutOfMemoryError: print('ذاكرة الكرت لا تكفي. أعد التشغيل مع --batch 4'); return
    save(); print('حُفظ عند الخطوة', i, '←', o.out + '/model.pt')


if __name__ == '__main__': main()
