#!/usr/bin/env python3
"""يستخرج ترجمة كل حلقة كما هي من ملف mkv إلى content/ANIME/subs/E###.ar.vtt (بلا أي تعديل على النص)
ويضع في manifest.json الحقل vttRaw=true لكل حلقة تمّ استخراجها.

لماذا؟ ترجمة هذا الإصدار مكتوبة لعرضٍ أساسه من اليسار إلى اليمين (علامات الترقيم في طرف السطر المقابل)،
والمشغّل في الموقع يعرضها بالطريقة نفسها فتقع الفواصل وعلامات التنصيص والشرطات في مكانها الصحيح.

الاستعمال (من جذر المشروع):
    python scripts/extract_subs.py            # الحلقات التي لم تُستخرج بعد
    python scripts/extract_subs.py --force    # إعادة الاستخراج للجميع
    python scripts/extract_subs.py --budget 100   # يتوقف بعد ~100 ثانية ويُكمل في التشغيل التالي
آمن للتكرار: يكتب الملف مؤقتاً ثم يستبدل، ولا يلمس الفيديو.
"""
import argparse, json, os, pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'content' / 'ANIME'


def save(man):
    tmp = ROOT / 'manifest.json.part'
    tmp.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
    os.replace(tmp, ROOT / 'manifest.json')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--budget', type=float, default=0, help='ثوانٍ قبل التوقف (0 = بلا حدّ)')
    a = ap.parse_args()
    mf = ROOT / 'manifest.json'
    if not mf.exists():
        sys.exit('لم أجد content/ANIME/manifest.json — شغّل scripts/organize_anime.py أولاً')
    man = json.loads(mf.read_text(encoding='utf-8'))
    eps = man.get('episodes', {})
    t0 = time.time(); done = 0; todo = 0; fail = []
    (ROOT / 'subs').mkdir(exist_ok=True)
    for k in sorted(eps, key=int):
        m = eps[k]
        if not m.get('mkv') or not (ROOT / m['mkv']).exists():
            continue
        if m.get('vttRaw') and not a.force:
            continue
        if a.budget and time.time() - t0 > a.budget:
            todo += 1; continue
        out = ROOT / 'subs' / f'E{int(k):03d}.ar.vtt'
        part = out.with_suffix('.part')
        r = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', str(ROOT / m['mkv']),
                            '-map', '0:s:0', '-c:s', 'webvtt', '-f', 'webvtt', str(part)],
                           capture_output=True, text=True)
        ok = r.returncode == 0 and part.exists() and part.stat().st_size > 20 and part.read_text(encoding='utf-8', errors='replace').startswith('WEBVTT')
        if not ok:
            fail.append(int(k)); part.unlink(missing_ok=True); continue
        os.replace(part, out)
        m['vtt'] = f'subs/E{int(k):03d}.ar.vtt'; m['vttRaw'] = True
        done += 1
        if done % 10 == 0:
            save(man)
    save(man)
    left = sum(1 for k, m in eps.items() if m.get('mkv') and not m.get('vttRaw'))
    print(f'تم استخراج {done} ترجمة. المتبقي: {left}.' + (f' فشل: {fail}' if fail else ''))
    if left:
        print('أعد تشغيل الأمر نفسه ليكمل من حيث توقف.')


if __name__ == '__main__':
    main()
