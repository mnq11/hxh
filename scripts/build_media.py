"""يبني site/media_data.js: تواريخ صدور الفصول والمجلدات في اليابان، وعدد صفحات كل فصل، وتواريخ عرض حلقات 2011.
المصدر: صناديق المعلومات في data/pages.jsonl (Hunterpedia، CC BY-SA). التشغيل: python scripts/build_media.py"""
import json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MON = {m[:3]: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}
E = json.load(open('site/data/entities.json', encoding='utf-8'))
T = {}
for line in open('data/pages.jsonl', encoding='utf-8'):
    d = json.loads(line); T[d['title']] = d['wikitext']


def field(t, k):
    m = re.search(r'\|\s*' + re.escape(k) + r'\s*=\s*(.*?)(?=\n\s*\||\n?\}\}\s*\n)', t, re.S)
    return m[1] if m else ''


def date(page, k):
    s = re.sub(r'<ref.*?(/>|</ref>)', '', field(T[page], k), flags=re.S); s = re.sub(r'<sup>.*?</sup>', '', s)
    for m in re.finditer(r'([A-Z][a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})', s):
        if m[1][:3] in MON:
            return '%s-%02d-%02d' % (m[3], MON[m[1][:3]], int(m[2]))
    raise SystemExit('لا تاريخ: ' + page)


def pages(page):
    m = re.search(r'\d+', field(T[page], 'Page length'))
    return int(m[0]) if m else 0


ch = ['Chapter %d' % n for n in range(1, 421)]
sp = sorted(e['id'] for e in E.values() if e['ty'] == 'chapter' and e['id'] not in set(ch))
D = {'c': [date(x, 'Release Date') for x in ch], 'pg': [pages(x) for x in ch], 'e': [date('Episode %d (2011)' % n, 'Air Date') for n in range(1, 149)],
     'v': [date('Volume %d' % n, 'Release Date') for n in range(40)], 'sp': {x: date(x, 'Release Date') for x in sp}}
for k in 'ce':
    assert D[k] == sorted(D[k]), k
with open('site/media_data.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* يولّده scripts/build_media.py، لا تعدّله يدوياً. c تاريخ كل فصل، pg صفحاته، e تاريخ عرض كل حلقة، v تاريخ كل مجلد (0–39)، sp الفصول الخاصة. المصدر: Hunterpedia، CC BY-SA */\nwindow.MEDIA=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({k: len(v) for k, v in D.items()}, sum(D['pg']), D['sp'])
