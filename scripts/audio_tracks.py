#!/usr/bin/env python3
"""تحليل مسارات الصوت في حلقات content/ANIME وربطها بالمشغّل.

ما يفعله (آمن ويمكن إعادته؛ لا يغيّر الأصل ولا ملفات web):
  python scripts/audio_tracks.py              تحليل كل الحلقات (ffprobe) ← audio_report.json + تحديث manifest.json
  python scripts/audio_tracks.py --extract    وإن وُجدت في mkv مسارات صوت إضافية تُستخرج إلى audio/E001.<لغة>.m4a
  python scripts/audio_tracks.py add 1 دبلجة.mkv ara     يضيف صوت ملف آخر (دبلجتك) إلى الحلقة 1 بلغة ara

المشغّل يقرأ من manifest.json الحقول:
  audio      رموز لغات المسارات داخل الملف (الأول هو الذي في نسخة الويب)
  audioInfo  تفاصيل كل مسار (اللغة، الترميز، عدد القنوات، العنوان)
  dub        خريطة {لغة: مسار ملف الصوت الجانبي} لكل صوت إضافي — يظهر في المشغّل اختيار «لغة الصوت»

تنبيه: لغة كل مسار مأخوذة من وسوم الملف نفسه (ما كتبه من صنع الملف)، لا من الاستماع إلى الكلام.
الملفات الجانبية المقبولة: audio/E###.<لغة>.(m4a|aac|mp3|opus|ogg|wav|flac)
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'content' / 'ANIME'
AUD = ROOT / 'audio'
EXT = ('m4a', 'aac', 'mp3', 'opus', 'ogg', 'wav', 'flac')
LANG = re.compile(r'^[a-z]{2,3}[0-9]?$')


def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries',
                        'format=duration:stream=index,codec_type,codec_name,channels,duration:stream_tags=language,title',
                        '-of', 'json', str(p)], capture_output=True, text=True)
    try:
        j = json.loads(r.stdout or '{}')
    except ValueError:
        return None
    return j


def audio_streams(j):
    out = []
    for s in (j or {}).get('streams', []):
        if s.get('codec_type') != 'audio':
            continue
        t = s.get('tags') or {}
        lg = (t.get('language') or '').strip().lower() or 'und'
        out.append({'i': s.get('index'), 'lang': lg, 'codec': s.get('codec_name'), 'ch': s.get('channels'),
                    'title': (t.get('title') or '').strip(), 'dur': float(s['duration']) if s.get('duration') else None})
    return out


def sidecars(n):
    res = {}
    if AUD.is_dir():
        for f in sorted(AUD.glob(f'E{n:03d}.*')):
            parts = f.name.split('.')
            if len(parts) == 3 and parts[2].lower() in EXT and LANG.match(parts[1].lower()) and f.stat().st_size > 0:
                res[parts[1].lower()] = f'audio/{f.name}'
    return res


def extract(src, idx, dst):
    tmp = dst.with_suffix('.part.m4a')
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(src), '-map', f'0:{idx}', '-vn', '-sn',
                        '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(tmp)])
    if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size == 0:
        tmp.unlink(missing_ok=True)
        return False
    tmp.replace(dst)
    return True


def add(n, file, lang):
    lang = lang.lower()
    if not LANG.match(lang):
        sys.exit('رمز اللغة يجب أن يكون مثل ara أو eng أو jpn')
    j = probe(file)
    st = audio_streams(j)
    if not st:
        sys.exit('لا يوجد مسار صوت في هذا الملف')
    AUD.mkdir(exist_ok=True)
    dst = AUD / f'E{n:03d}.{lang}.m4a'
    pick = next((s for s in st if s['lang'] == lang), st[0])
    print('استخراج المسار', pick['i'], pick['lang'], '←', file)
    if not extract(Path(file), pick['i'], dst):
        sys.exit('فشل الاستخراج')
    print('تم:', dst)


def main():
    if not shutil.which('ffprobe'):
        sys.exit('ffprobe غير موجود في PATH (يأتي مع ffmpeg)')
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if args and args[0] == 'add':
        if len(args) < 4:
            sys.exit('الاستعمال: audio_tracks.py add <رقم الحلقة> <ملف> <لغة>')
        add(int(args[1]), args[2], args[3])
        args = []
    do_extract = '--extract' in sys.argv
    mf = ROOT / 'manifest.json'
    man = json.loads(mf.read_text(encoding='utf-8'))
    eps = man['episodes']
    report, issues_n = {}, 0
    langs = {}
    for n in sorted(eps, key=int):
        e = eps[n]
        k = int(n)
        src = ROOT / e['mkv'] if e.get('mkv') else None
        web = ROOT / (e.get('mp4') or '') if e.get('mp4') else None
        s_src = audio_streams(probe(src)) if src and src.exists() else []
        j_web = probe(web) if web and web.exists() else None
        s_web = audio_streams(j_web)
        try:
            real = float(j_web['format']['duration'])
        except (TypeError, KeyError, ValueError):
            real = None
        base = s_src or s_web
        issues = []
        if not base:
            issues.append('بلا صوت')
        if len(s_src) > len(s_web) > 0:
            issues.append(f'نسخة الويب فيها {len(s_web)} من {len(s_src)} مساراً')
        if any(s['lang'] == 'und' for s in base):
            issues.append('لغة مسار غير محددة في الوسوم')
        if any((s['ch'] or 2) < 2 for s in base):
            issues.append('مسار أحادي القناة')
        d_vid = e.get('duration')
        if real and d_vid and abs(real - d_vid) > 3:
            issues.append(f'مدة الحلقة في manifest كانت {d_vid}ث والفعلية {real:.0f}ث — صُحّحت')
            e['duration'] = d_vid = round(real)
        for s in s_web:
            if d_vid and s['dur'] and abs(s['dur'] - d_vid) > 3:
                issues.append(f'طول الصوت {s["dur"]:.0f}ث يخالف طول الفيديو {d_vid}ث')
        if do_extract and len(s_src) > 1 and src:
            AUD.mkdir(exist_ok=True)
            cnt = {s_src[0]['lang']: 1}
            for s in s_src[1:]:
                cnt[s['lang']] = cnt.get(s['lang'], 0) + 1
                tag = s['lang'] + (str(cnt[s['lang']]) if cnt[s['lang']] > 1 else '')
                tag = re.sub(r'[^a-z0-9]', '', tag)[:4] or 'x'
                dst = AUD / f'E{k:03d}.{tag}.m4a'
                if not (dst.exists() and dst.stat().st_size > 0):
                    print('استخراج', k, tag, flush=True)
                    extract(src, s['i'], dst)
        side = sidecars(k)
        e['audio'] = [s['lang'] for s in base]
        e['audioInfo'] = [{k2: v for k2, v in s.items() if k2 in ('lang', 'codec', 'ch', 'title')} for s in base]
        if side:
            e['dub'] = side
        else:
            e.pop('dub', None)
        for s in base:
            langs[s['lang']] = langs.get(s['lang'], 0) + 1
        for d in side:
            langs['+' + d] = langs.get('+' + d, 0) + 1
        issues_n += bool(issues)
        report[n] = {'src': s_src, 'web': s_web, 'sidecars': side, 'issues': issues}
    mf.write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
    (ROOT / 'audio_report.json').write_text(json.dumps(
        {'schemaVersion': 1, 'note': 'اللغات من وسوم الملفات لا من الاستماع',
         'summary': {'episodes': len(report), 'withIssues': issues_n, 'langs': langs}, 'episodes': report},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'تم: {len(report)} حلقة · اللغات {langs} · حلقات فيها ملاحظات: {issues_n}. التقرير: content/ANIME/audio_report.json')


if __name__ == '__main__':
    main()
