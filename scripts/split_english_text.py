#!/usr/bin/env python3
"""يقسّم نص الحوار الإنجليزي الكامل (ملف واحد بلا أوقات) إلى ملف لكل حلقة.

المدخل  : content/ANIME/subs_en_text/_source/dataset.txt   (أو مسار آخر كوسيط أول)
المخرج  : content/ANIME/subs_en_text/E001.en.txt … E148.en.txt  (سطر الحوار في سطر)
          content/ANIME/en_text_report.json  (عدد الأسطر لكل حلقة ومطابقة العناوين مع الموقع)
          والحقل enText في manifest.json لكل حلقة موجودة محلياً.

القاعدة: كل حلقة تنتهي بسطر «Next time: …» ثم تبدأ التي بعدها؛ والحلقة الأخيرة تمتد إلى نهاية الملف.
النص من ترجمة طرف ثالث: للاستعمال الداخلي في أداتكم، ولا يُنشر علناً دون إذن.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANI = ROOT / 'content' / 'ANIME'
OUT = ANI / 'subs_en_text'
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / '_source' / 'dataset.txt'
norm = lambda s: re.sub(r'[^a-z0-9]+', '', s.lower().replace('×', 'x'))


def main():
    L = [l.rstrip('\r').lstrip('\ufeff') for l in SRC.read_text(encoding='utf-8-sig').split('\n')]
    while L and not L[-1].strip():
        L.pop()
    nt = [i for i, l in enumerate(L) if re.match(r'\s*next time:', l, re.I)]
    if len(nt) != 147:
        print(f'تنبيه: وجدت {len(nt)} سطر «Next time» والمتوقع 147؛ راجع التقسيم.')
    bounds = [-1] + nt + [len(L) - 1]
    eps = {n + 1: L[bounds[n] + 1:bounds[n + 1] + 1] for n in range(len(bounds) - 1)}
    OUT.mkdir(parents=True, exist_ok=True)
    ents = {}
    try:
        E = json.loads((ROOT / 'site' / 'data' / 'entities.json').read_text(encoding='utf-8'))
        ents = E if isinstance(E, dict) else {x['id']: x for x in E}
    except Exception:
        pass
    rep, odd = {}, []
    for n, lines in eps.items():
        (OUT / f'E{n:03d}.en.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
        row = {'lines': len(lines)}
        if n >= 2:
            raw = L[nt[n - 2]]
            t = re.sub(r'^\s*next time:\s*', '', raw, flags=re.I).strip() or L[nt[n - 2] + 1].strip()
            site = ents.get(f'Episode {n} (2011)', {}).get('f', {}).get('episode title', {}).get('t', '')
            row['title'] = t
            if site:
                row['titleMatch'] = norm(site) == norm(t)
                if not row['titleMatch']:
                    odd.append(n)
        rep[str(n)] = row
    mf = ANI / 'manifest.json'
    man = json.loads(mf.read_text(encoding='utf-8'))
    for k, e in man['episodes'].items():
        if int(k) in eps:
            e['enText'] = f'subs_en_text/E{int(k):03d}.en.txt'
    mf.write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
    (ANI / 'en_text_report.json').write_text(json.dumps({'schemaVersion': 1, 'episodes': rep, 'titleWordingDiffers': odd}, ensure_ascii=False, indent=1), encoding='utf-8')
    ls = sorted(r['lines'] for r in rep.values())
    print(f'تم: {len(eps)} حلقة · الأسطر الوسيط {ls[len(ls)//2]} (أقل {ls[0]}، أكثر {ls[-1]}) · عناوين بصياغة مختلفة عن الموقع: {len(odd)} {odd}')


if __name__ == '__main__':
    main()
