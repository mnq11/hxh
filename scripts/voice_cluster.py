#!/usr/bin/env python3
"""تجميع الأصوات عبر كل الحلقات من بصمات voice2.

مرحلتان: (1) تجميع متوسط الارتباط داخل كل حلقة بعتبة تشابه t1، (2) تجميع مراكز المجموعات عبر الحلقات بعتبة t2.
مقاييس بلا تحديدات: تماسك الراوي (سطور «الحلقة القادمة» صوت واحد)، وتفريق أنصاف أسطر الشرطتين (متحدثان مختلفان).
  PYTHONPATH=~/.local/lib/python3.10/site-packages python3 scripts/voice_cluster.py [--t1=0.75 --t2=0.75] [--grid] [--write]
"""
import base64, collections, glob, importlib.util, json, os, re, sys
import numpy as np
from scipy.cluster.hierarchy import linkage, fcluster
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANI = os.path.join(ROOT, 'content', 'ANIME')
sp = importlib.util.spec_from_file_location('ev', os.path.join(ROOT, 'scripts', 'voice_v2_eval.py'))
ev = importlib.util.module_from_spec(sp); sp.loader.exec_module(ev)

def load_all():
    D = {}
    for f in sorted(glob.glob(os.path.join(ANI, 'voice2', 'E*.json'))):
        n = int(re.search(r'E(\d+)', f).group(1)); j = json.load(open(f, encoding='utf-8'))
        raw = np.frombuffer(base64.b64decode(j['e']), dtype=np.uint8).reshape(-1, j['dims']).astype(np.float32) / 255 * j['scale']
        raw /= (np.linalg.norm(raw, axis=1, keepdims=True) + 1e-9)
        D[n] = (np.array(j['t']), np.array(j['h']), raw)
    return D

def narr_keys():
    out = collections.defaultdict(set)
    for f in sorted(glob.glob(os.path.join(ANI, 'subs', 'E*.ar.vtt'))):
        n = int(re.search(r'E(\d+)', f).group(1))
        for s, t, tx in ev.cues_text(f):
            if re.search(r'الحلقة\s+(القادمة|المقبلة|التالية)', ' '.join(tx)): out[n].add(round(s, 1))
    return out

def run(D, t1, t2, NK):
    cen, info = [], []                      # مراكز مجموعات الحلقات
    local = {}                              # (n,i) -> محلي
    for n, (T, H, V) in D.items():
        idx = np.where(H != 1)[0] if False else np.where(H != 1)[0]    # أنصاف الشرطتين الثانية تُسند لاحقاً
        idx = np.where(H == -1)[0]          # أسطر المتحدث الواحد فقط تُجمَّع
        if len(idx) < 2: continue
        Z = linkage(V[idx], 'average', metric='cosine')
        lab = fcluster(Z, 1 - t1, 'distance')
        for c in np.unique(lab):
            m = idx[lab == c]; v = V[m].mean(0); cen.append(v / (np.linalg.norm(v) + 1e-9)); info.append((n, m))
    C = np.array(cen)
    Z = linkage(C, 'average', metric='cosine'); gl = fcluster(Z, 1 - t2, 'distance')
    G = collections.defaultdict(list)
    for k, (n, m) in enumerate(info):
        for i in m: G[gl[k]].append((n, i))
    cents = {c: (lambda v: v / (np.linalg.norm(v) + 1e-9))(np.mean([D[n][2][i] for n, i in mem], axis=0)) for c, mem in G.items()}
    lab = {}
    for c, mem in G.items():
        for n, i in mem: lab[(n, i)] = c
    # تعيين بقية البصمات (أنصاف الشرطتين) لأقرب مركز
    ids = list(cents); M = np.array([cents[c] for c in ids])
    for n, (T, H, V) in D.items():
        for i in np.where(H != -1)[0]:
            s = M @ V[i]; k = int(np.argmax(s)); lab[(n, i)] = ids[k] if s[k] >= t2 else -1
    return lab, G

def metrics(D, lab, G, NK):
    # الراوي
    nar = [lab[(n, i)] for n, (T, H, V) in D.items() for i in range(len(T)) if round(T[i], 1) in NK.get(n, ()) and H[i] == -1 and (n, i) in lab]
    cnt = collections.Counter(nar); top = cnt.most_common(1)[0] if cnt else (None, 0)
    # أنصاف الشرطتين
    same = tot = 0
    for n, (T, H, V) in D.items():
        by = collections.defaultdict(dict)
        for i in range(len(T)):
            if H[i] in (0, 1): by[T[i]][H[i]] = lab.get((n, i), -1)
        for d in by.values():
            if 0 in d and 1 in d and d[0] != -1 and d[1] != -1:
                tot += 1; same += d[0] == d[1]
    sizes = sorted((len(v) for v in G.values()), reverse=True)
    return {'مجموعات': len(G), 'أكبر10': sizes[:10], 'مفردة': sum(1 for s in sizes if s == 1), 'راوي في أكبر مجموعة': '%d/%d' % (top[1], len(nar)),
            'أزواج شرطتين في مجموعة واحدة': '%d/%d (%.0f٪)' % (same, tot, 100 * same / max(tot, 1))}

if __name__ == '__main__':
    a = sys.argv[1:]; D = load_all(); NK = narr_keys()
    gx = lambda k, d: float(next((x.split('=')[1] for x in a if x.startswith(k + '=')), d))
    if '--grid' in a:
        for t1 in (0.70, 0.75, 0.80):
            for t2 in (0.70, 0.75, 0.80):
                lab, G = run(D, t1, t2, NK); print(t1, t2, metrics(D, lab, G, NK), flush=True)
    else:
        t1, t2 = gx('--t1', 0.75), gx('--t2', 0.75); lab, G = run(D, t1, t2, NK); print(metrics(D, lab, G, NK))
