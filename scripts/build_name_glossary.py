#!/usr/bin/env python3
"""يطابق الأسماء المكتوبة في ترجمة الحلقات (بين قوسين مثل «(جون)») مع أسماء الكيانات في الموقع، ويكتب:
  content/ANIME/glossary.json   ← يستعمله «البحث في الحوار» فيجد «غون» حين تكتب الترجمة «جون»
  content/ANIME/glossary.md     ← تقرير للفريق: الأسماء المختلفة، والمقترحة للمراجعة، وغير المطابقة

لا يغيّر شيئاً في الترجمة ولا في بيانات الموقع. شغّله بعد scripts/extract_subs.py:
    python scripts/build_name_glossary.py
الطرق: exact = الاسم نفسه · phonetic = الحروف الصامتة نفسها بعد توحيد (غ/ج، ق/ك، ث/س…) · fuzzy = تشابه عالٍ يحتاج مراجعة.
"""
import collections, difflib, glob, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
ANIME = ROOT / 'content' / 'ANIME'
TASH = re.compile(r'[\u064B-\u0652\u0670\u0640]')


def norm(s):
    s = TASH.sub('', s or '')
    s = re.sub('[أإآٱ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    s = re.sub(r'[^\u0621-\u063A\u0641-\u064A0-9a-zA-Z\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip().lower()


FOLD = str.maketrans({'غ': 'ج', 'ق': 'ك', 'ث': 'س', 'ص': 'س', 'ذ': 'ز', 'ظ': 'ز', 'ط': 'ت', 'ض': 'د', 'ح': 'ه', 'ء': ''})


def fold(s):
    return re.sub(r'(.)\1+', r'\1', norm(s).translate(FOLD).replace(' ', ''))


def skel(s):
    s = norm(s).translate(FOLD)
    s = re.sub('[اويى ]', '', s)
    return re.sub(r'(.)\1+', r'\1', s)


def main():
    subs = sorted(glob.glob(str(ANIME / 'subs' / 'E*.ar.vtt')))
    if not subs:
        raise SystemExit('لا توجد ملفات ترجمة في content/ANIME/subs — شغّل scripts/extract_subs.py أولاً')
    txt = '\n'.join(pathlib.Path(f).read_text(encoding='utf-8') for f in subs)
    cnt = collections.Counter(norm(m) for m in re.findall(r'\(([^()\n]{2,28})\)', txt))
    cnt = collections.Counter({k: v for k, v in cnt.items() if k and len(k.replace(' ', '')) >= 3 and v >= 3 and len(k.split()) <= 3})

    data = json.loads((ROOT / 'site' / 'data' / 'entities.json').read_text(encoding='utf-8'))
    ents = data if isinstance(data, list) else list(data.values())
    cands = []  # (entity, text, kind)
    for e in ents:
        n = (e.get('ar') or {}).get('n')
        if not n or re.match(r'(Chapter|Episode|Volume) \d', e.get('id', '')):
            continue
        base = re.sub(r'\s*\(.*?\)\s*', ' ', n).strip()
        forms = {base}
        forms.update(t for t in base.split() if len(norm(t)) >= 3)
        for f in forms:
            cands.append((e, f))
    out, rows = {}, []
    for sub, c in cnt.most_common():
        best = []
        ks = skel(sub)
        for e, f in cands:
            nf = norm(f)
            if nf == sub:
                best.append((1.0, 'exact', e, f)); continue
            kf = skel(f)
            if ks and kf == ks and difflib.SequenceMatcher(None, fold(sub), fold(f)).ratio() >= 0.8:
                best.append((0.95, 'phonetic', e, f)); continue
            if len(ks) >= 3 and len(kf) >= 3:
                r = difflib.SequenceMatcher(None, ks, kf).ratio()
                if r >= 0.86:
                    best.append((round(r * 0.9, 2), 'fuzzy', e, f))
        if not best:
            rows.append((sub, c, None)); continue
        best.sort(key=lambda t: (-t[0], 0 if t[2].get('ty') == 'character' else 1, -(t[2].get('ni') or 0), t[3] != sub))
        top = best[0]
        ids = []
        for b in best:
            if b[0] == top[0] and b[2]['id'] not in ids:
                ids.append(b[2]['id'])
        out[sub] = {'n': c, 'id': top[2]['id'], 'site': top[3], 'method': top[1], 'score': top[0], 'ambiguous': len(ids) > 1, 'ids': ids[:4]}
        rows.append((sub, c, out[sub]))
    # قرارات الفريق اليدوية من صفحة «مراجعة الأسماء»: glossary.fixes.json = {"names": {"<الاسم>": {"id": "<كيان>" | null}}}
    fixp = ANIME / 'glossary.fixes.json'
    ignored, manual, kinds = set(), set(), {}
    if fixp.exists():
        try:
            fixes = (json.loads(fixp.read_text(encoding='utf-8')).get('names') or {})
        except Exception as ex:
            fixes = {}
            print('تعذّرت قراءة ملف القرارات:', ex)
        byid = {e.get('id'): e for e in ents}
        for sub, f in fixes.items():
            i = (f or {}).get('id')
            if i is None:
                out.pop(sub, None); ignored.add(sub)
                if (f or {}).get('kind'):
                    kinds[sub] = f['kind']
                continue
            e = byid.get(i)
            if not e:
                continue
            base = re.sub(r'\s*\(.*?\)\s*', ' ', (e.get('ar') or {}).get('n') or '').strip()
            site = base if len(sub.split()) > 1 else (base.split()[0] if base else base)
            out[sub] = {'n': cnt.get(sub, 0), 'id': i, 'site': site, 'method': 'manual', 'score': 1.0, 'ambiguous': False, 'ids': [i]}
            manual.add(sub)
        print(f'طُبّق من قرارات الفريق: {len(manual)} اسماً، وتُجوهل {len(ignored)}')
    (ANIME / 'glossary.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    # كل الأسماء (المطابقة وغير المطابقة) لصفحة المراجعة
    names = []
    for sub, c in cnt.most_common():
        o = out.get(sub)
        names.append({'sub': sub, 'n': c, 'id': o['id'] if o else None, 'site': o['site'] if o else None, 'method': o['method'] if o else ('ignored' if sub in ignored else 'none'), 'score': o['score'] if o else 0, 'ids': o['ids'] if o else [], **({'kind': kinds[sub]} if sub in kinds else {})})
    (ANIME / 'glossary_names.json').write_text(json.dumps({'schemaVersion': 1, 'names': names}, ensure_ascii=False, indent=1), encoding='utf-8')

    L = ['# قاموس مطابقة الأسماء: ترجمة الحلقات ↔ الموقع', '',
         f'عدد الأسماء المفحوصة (ذُكرت 3 مرات فأكثر بين قوسين): {len(cnt)} · مطابقة: {len(out)}', '']
    diff = [(s, c, o) for s, c, o in rows if o and o['method'] in ('phonetic',) or (o and o['method'] == 'exact' and norm(o['site']) != s)]
    L += ['## كُتب بتهجئة مختلفة (مطابقة صوتية موثوقة)', '', '| في الترجمة | عدد المرات | في الموقع | الكيان |', '|---|---|---|---|']
    L += [f'| {s} | {c} | {o["site"]} | {o["id"]}{" (يحتمل غيره)" if o["ambiguous"] else ""} |' for s, c, o in diff]
    fz = [(s, c, o) for s, c, o in rows if o and o['method'] == 'fuzzy']
    L += ['', '## مقترحات تحتاج مراجعة بشرية (تشابه فقط)', '', '| في الترجمة | عدد المرات | الأقرب في الموقع | الكيان | الدرجة |', '|---|---|---|---|---|']
    L += [f'| {s} | {c} | {o["site"]} | {o["id"]} | {o["score"]} |' for s, c, o in fz[:80]]
    un = [(s, c) for s, c, o in rows if o is None]
    L += ['', '## أسماء في الترجمة بلا مقابل في الموقع', '', '، '.join(f'{s} ({c})' for s, c in un[:120]), '']
    (ANIME / 'glossary.md').write_text('\n'.join(L), encoding='utf-8')
    ok = sum(1 for o in out.values() if o['method'] in ('exact', 'phonetic'))
    print(f'تم: {len(out)} اسماً مطابقاً ({ok} موثوقاً، {len(fz)} للمراجعة)، {len(un)} بلا مقابل. التقرير: content/ANIME/glossary.md')


if __name__ == '__main__':
    main()
