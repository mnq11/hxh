#!/usr/bin/env python3
"""بصمة صوتية بنموذج GE2E (أوزان Resemblyzer) تعمل بـnumpy فقط، دون torch.

الأوزان تُقرأ من حزمة resemblyzer المثبتة (pretrained.pt) بقارئ مبسّط لملف torch.
استعمالها كوحدة: from voice_embed import Encoder; Encoder().embed(wav16k)  -> متجه 256 طبيعي.
"""
import glob, os, pickle, zipfile
import numpy as np

SR = 16000
PARTIAL = 160   # إطار = 1.6 ث، كما دُرّب النموذج


class _Stor:
    def __init__(self, key, dt): self.key, self.dt, self.arr = key, dt, None


class _T:
    def __init__(self, st, off, size, stride): self.st, self.off, self.size, self.stride = st, off, tuple(size), tuple(stride)

    def mat(self):
        a = self.st.arr
        if not self.size: return a[self.off:self.off + 1].copy()
        return np.lib.stride_tricks.as_strided(a[self.off:], shape=self.size, strides=tuple(x * a.itemsize for x in self.stride)).copy()


def _load_state(path):
    """يقرأ ملف torch القديم (غير المضغوط) أو المضغوط بلا torch."""
    import collections
    dts = {'FloatStorage': np.float32, 'DoubleStorage': np.float64, 'LongStorage': np.int64, 'HalfStorage': np.float16}
    if zipfile.is_zipfile(path):
        raise RuntimeError('صيغة zip غير مدعومة في هذا القارئ المبسّط')
    store = {}

    class U(pickle.Unpickler):
        def find_class(self, mod, name):
            if name in dts: return name
            if name == '_rebuild_tensor_v2' or name == '_rebuild_tensor':
                return lambda st, off, size, stride, *a: _T(st, off, size, stride)
            if name == 'OrderedDict': return collections.OrderedDict
            return super().find_class(mod, name)

        def persistent_load(self, pid):
            _, typ, key, loc, numel = pid[:5]
            st = store.get(key) or store.setdefault(key, _Stor(key, dts[typ]))
            st.n = numel
            return st

    with open(path, 'rb') as f:
        pickle.load(f); pickle.load(f); pickle.load(f)
        obj = U(f).load()
        keys = pickle.load(f)
        for k in keys:
            n = int(np.frombuffer(f.read(8), dtype=np.int64)[0])
            st = store[k]; st.arr = np.frombuffer(f.read(n * np.dtype(st.dt).itemsize), dtype=st.dt)

    def conv(o):
        if isinstance(o, _T): return o.mat()
        if isinstance(o, dict): return {k: conv(v) for k, v in o.items()}
        return o
    return conv(obj)


def _sig(x): return 1.0 / (1.0 + np.exp(-x))


class Encoder:
    def __init__(self, path=None):
        if path is None:
            c = glob.glob(os.path.expanduser('~/.local/lib/python3*/site-packages/resemblyzer/pretrained.pt')) + \
                glob.glob('/usr/lib/python3*/site-packages/resemblyzer/pretrained.pt') + \
                glob.glob('/usr/local/lib/python3*/site-packages/resemblyzer/pretrained.pt')
            path = c[0]
        st = _load_state(path)
        st = st.get('model_state', st)
        self.W = [(st['lstm.weight_ih_l%d' % i], st['lstm.weight_hh_l%d' % i],
                   st['lstm.bias_ih_l%d' % i] + st['lstm.bias_hh_l%d' % i]) for i in range(3)]
        self.lw, self.lb = st['linear.weight'], st['linear.bias']
        self._mel = None

    def mel(self, wav):
        import librosa
        m = librosa.feature.melspectrogram(y=wav.astype(np.float32), sr=SR, n_fft=400, hop_length=160, n_mels=40)
        return m.astype(np.float32).T      # (T,40)، كما في Resemblyzer (بلا لوغاريتم)

    def _run(self, x):                     # x: (B,T,40) -> (B,256)
        B, T, _ = x.shape
        for (wi, wh, b) in self.W:
            H = wh.shape[1]
            h = np.zeros((B, H), np.float32); c = np.zeros((B, H), np.float32)
            pre = x @ wi.T + b             # (B,T,4H)
            out = np.empty((B, T, H), np.float32)
            for t in range(T):
                g = pre[:, t] + h @ wh.T
                i, f, gg, o = np.split(g, 4, axis=1)
                c = _sig(f) * c + _sig(i) * np.tanh(gg)
                h = _sig(o) * np.tanh(c)
                out[:, t] = h
            x = out
        e = np.maximum(x[:, -1] @ self.lw.T + self.lb, 0)
        return e / (np.linalg.norm(e, axis=1, keepdims=True) + 1e-9)

    def embed(self, wav, min_frames=60):
        """wav: float32 16k لمقطع قصير؛ يعيد (256,) أو None إن كان أقصر من الحد."""
        m = self.mel(wav)
        T = len(m)
        if T < min_frames:
            return None
        if T <= PARTIAL:
            parts = [m]
        else:
            step = PARTIAL // 2
            starts = list(range(0, T - PARTIAL + 1, step))
            if starts[-1] != T - PARTIAL:
                starts.append(T - PARTIAL)
            parts = [m[s:s + PARTIAL] for s in starts]
        E = np.concatenate([self._run(p[None]) for p in parts])
        v = E.mean(axis=0)
        return v / (np.linalg.norm(v) + 1e-9)


def norm_volume(wav, target=-30.0):
    d = target - 10 * np.log10(np.mean(wav ** 2) + 1e-12)
    return wav * (10 ** (d / 20)) if d > 0 else wav
