#!/usr/bin/env python3
"""استيراد دبلجات (عربية، إنجليزية، أي لغة) وربطها بحلقات المشغّل — بمزامنة تلقائية.

ضع ملفاتك (mkv أو mp4 أو mka أو m4a أو mp3 أو ac3 أو flac…) في:
    content/ANIME/dubs_in/ara/      ← الدبلجة العربية
    content/ANIME/dubs_in/eng/      ← الدبلجة الإنجليزية
(أي مجلد بحرف لغة من ثلاثة أحرف يعمل: fre, spa, kor …) ثم من جذر المشروع:

    python scripts/import_dubs.py                  كل المجلدات
    python scripts/import_dubs.py --dry-run        معاينة المطابقة بين أسماء الملفات والحلقات دون كتابة شيء
    python scripts/import_dubs.py --lang ara --from "D:\\مجلد\\آخر"   مجلد من أي مكان
    python scripts/import_dubs.py --episodes 1-12 54    حلقات محددة فقط

ما يفعله لكل ملف:
  1. يستنتج رقم الحلقة من الاسم (S01E05، E05، Episode 5، الحلقة 5، - 05 -، 005 …). غير المفهوم يُذكر في التقرير ولا يُمسّ.
  2. يختار مسار الصوت المطابق للغة (وسم الملف)، أو المسار الوحيد؛ وإن تعدّدت المسارات ولم تتحدد اللغة استعمل --track N.
  3. يقارن المدة بنسخة الويب: يكشف تسريع PAL (25 مقابل 23.976 إطاراً) ويصحّحه بإرجاع السرعة والنغمة معاً.
  4. يقدّر فرق البداية بين الدبلجة والأصل (مقارنة تغيّر ارتفاع الصوت بين النسختين، أي الموسيقى والمؤثرات) ويضبطه داخل الملف نفسه.
     يتطلب numpy (pip install numpy). بدونه يُتخطّى هذا الضبط ويُذكر ذلك.
  5. يكتب audio/E###.<لغة>.m4a (AAC ستيريو 128k) ويحدّث manifest.json، فتظهر اللغة في المشغّل.
  لا يُحذف شيء ولا يُغيَّر الأصل. ما استُورد سابقاً يُتخطّى (أضف --force لإعادته).
  إن ظهر فرق خاطئ لحلقة: أعد استيرادها بـ  --force --offset 0  أو برقم تختاره بالثواني (موجب = الدبلجة متأخرة عن الأصل).
  والتقرير في content/ANIME/dubs_report.json.

تنبيه: استعمل دبلجات تملك حق استعمالها. لا تُنشر ملفات الصوت مع الموقع علناً.
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'content' / 'ANIME'
IN = ROOT / 'dubs_in'
AUD = ROOT / 'audio'
MEDIA = {'.mkv', '.mp4', '.m4v', '.mka', '.m4a', '.mp3', '.aac', '.ac3', '.eac3', '.dts', '.flac', '.opus', '.ogg', '.wav', '.webm', '.avi', '.ts'}
LANGALIAS = {'ara': {'ara', 'arb', 'ar'}, 'eng': {'eng', 'en'}, 'fre': {'fre', 'fra', 'fr'}, 'spa': {'spa', 'es'}, 'kor': {'kor', 'ko'},
             'ger': {'ger', 'deu', 'de'}, 'ita': {'ita', 'it'}, 'por': {'por', 'pt'}, 'rus': {'rus', 'ru'}, 'tur': {'tur', 'tr'}}
NOISE = {240, 360, 480, 576, 720, 1080, 1440, 2160, 264, 265, 2011, 2012, 5, 7}
PATS = [r'[Ss]\d{1,2}[ ._-]?[Ee](\d{1,3})(?!\d)', r'(?<![A-Za-z])[Ee][Pp]?[ ._-]?(\d{1,3})(?!\d)',
        r'[Ee]pisode[ ._-]*(\d{1,3})(?!\d)', r'الحلقة[ ._-]*(\d{1,3})', r'[ _.\]\)-]-[ _.]*(\d{1,3})(?=[ _.\[\(v-]|$)',
        r'(?<!\d)(\d{3})(?!\d)', r'^(\d{1,3})(?!\d)']
SR = 48000
PAL = 25 / (24000 / 1001)          # 1.04271
try:
    import numpy as np
except Exception:
    np = None


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, **kw)


def episode_of(name, valid):
    stem = Path(name).stem
    for pat in PATS:
        for m in re.finditer(pat, stem):
            k = int(m.group(1))
            if k in valid and not (pat.startswith('(?<!\\d)(\\d{3})') and k in NOISE):
                return k
    return None


def streams(p):
    r = sh(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=index,codec_type,codec_name,channels:stream_tags=language,title',
            '-of', 'json', str(p)], text=True)
    try:
        j = json.loads(r.stdout or '{}')
    except ValueError:
        return [], None
    au = [s for s in j.get('streams', []) if s.get('codec_type') == 'audio']
    try:
        dur = float(j['format']['duration'])
    except (KeyError, TypeError, ValueError):
        dur = None
    return au, dur


def pick_stream(au, lang, track):
    if track is not None:
        for s in au:
            if s['index'] == track:
                return s, None
        return None, f'لا يوجد مسار برقم {track}'
    if not au:
        return None, 'بلا مسار صوت'
    al = LANGALIAS.get(lang, {lang})
    hit = [s for s in au if (s.get('tags') or {}).get('language', '').lower() in al]
    if len(hit) >= 1:
        return hit[0], None
    if len(au) == 1:
        return au[0], None
    return None, f'{len(au)} مسارات ولا واحد منها بلغة {lang}: اختر بـ --track (أرقامها: ' + '، '.join(str(s['index']) for s in au) + ')'


def decode(p, idx, af='', ss=0.0):
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{ss:.3f}', '-i', str(p), '-map', f'0:{idx}', '-vn']
    if af:
        cmd += ['-af', af]
    cmd += ['-ac', '1', '-ar', '8000', '-f', 's16le', '-']
    r = sh(cmd)
    return np.frombuffer(r.stdout, dtype=np.int16).astype('float32') if r.stdout else None


def envelope(x, hop=400):                      # 20 قيمة في الثانية
    n = len(x) // hop
    if n < 40:
        return None
    e = np.log1p(np.sqrt(np.mean((x[:n * hop].reshape(n, hop)) ** 2, axis=1)) + 1.0)
    k = 41
    base = np.convolve(e, np.ones(k) / k, mode='same')
    e = e - base
    sd = e.std()
    return (e / sd) if sd > 1e-6 else None


def best_lag(a, b, maxlag=40.0, fps=20):
    """يرجع (lag بالثواني، ثقة): b(t+lag) ≈ a(t)  — lag موجب يعني أن الدبلجة متأخرة عن الأصل."""
    n = int(2 ** np.ceil(np.log2(len(a) + len(b))))
    fa, fb = np.fft.rfft(a, n), np.fft.rfft(b, n)
    c = np.fft.irfft(fb * np.conj(fa), n)
    m = int(maxlag * fps)
    seg = np.concatenate([c[-m:], c[:m + 1]])
    lags = np.arange(-m, m + 1) / fps
    i = int(np.argmax(seg))
    z = (seg[i] - np.median(seg)) / (seg.std() + 1e-9)
    return float(lags[i]), float(z)


def tempo_factor(ratio):
    """ratio = مدة الدبلجة ÷ مدة الأصل. يرجع معامل إرجاع السرعة (أو None)."""
    if abs(ratio - 1) < 0.004:
        return None, ''
    if abs(ratio - 1 / PAL) < 0.006:
        return 1 / PAL, 'الدبلجة أبطأ من الأصل بنسبة PAL (25↔23.976): أُرجعت السرعة'
    if abs(ratio - PAL) < 0.006:
        return PAL, 'الدبلجة أسرع من الأصل بنسبة PAL (25↔23.976): أُرجعت السرعة'
    return None, f'فرق المدة {ratio:.3f}× لا يطابق تسريعاً معروفاً: لم تُغيَّر السرعة'


def rate_filter(f):
    return f'aresample={SR},asetrate={SR * f:.3f},aresample={SR}'   # يغيّر السرعة والنغمة معاً ويعيد المعدل المعتاد


def one(src, ep, lang, ref, ref_dur, track, offset, force, dry):
    dst = AUD / f'E{ep:03d}.{lang}.m4a'
    au, ddur = streams(src)
    st, why = pick_stream(au, lang, track)
    row = {'file': str(src), 'ep': ep, 'lang': lang}
    if not st:
        row['status'] = 'تخطّي: ' + why
        return row
    row['stream'] = st['index']
    if dst.exists() and dst.stat().st_size > 0 and not force:
        row['status'] = 'موجود (استعمل --force لإعادته)'
        return row
    ratio = (ddur / ref_dur) if (ddur and ref_dur) else 1.0
    f, note = tempo_factor(ratio)
    af = rate_filter(f) if f else ''
    row.update({'dubDur': round(ddur or 0), 'refDur': round(ref_dur or 0), 'ratio': round(ratio, 4)})
    if note:
        row['note'] = note
    lag, conf, drift = 0.0, None, None
    if offset is not None:
        lag = float(offset); row['offsetSource'] = 'يدوي'
    elif np is not None and ref is not None:
        d = decode(src, st['index'], af)
        if d is not None and len(d) > 8000 * 120:
            ea, eb = ref, envelope(d)
            if ea is not None and eb is not None:
                A = 20 * 300
                l1, c1 = best_lag(ea[:A], eb[:A + 20 * 90])
                conf = round(c1, 1)
                if c1 >= 6:
                    lag = l1
                    if len(ea) > A * 2 and len(eb) > A * 2:
                        i = len(ea) - A - 20 * 60
                        j0 = max(0, i + int(round(l1 * 20)) - 20 * 30)
                        l2b, c2 = best_lag(ea[i:i + A], eb[j0:j0 + A + 20 * 60], 30.0)
                        if c2 >= 6:
                            drift = round(l2b + (j0 - i) / 20 - l1, 2)
                    row['offsetSource'] = 'تلقائي'
                else:
                    row['offsetSource'] = 'لم يتأكد: لم يُضبط الفرق (تحقق يدوياً أو مرّر --offset)'
    elif np is None:
        row['offsetSource'] = 'numpy غير مثبّت: بلا ضبط تلقائي (pip install numpy)'
    row['lag'] = round(lag, 2)
    if conf is not None:
        row['conf'] = conf
    if drift is not None and abs(drift) > 0.5:
        row['warn'] = f'انجراف محتمل بين أول الحلقة وآخرها ≈{drift:+.1f}ث'
    if dry:
        row['status'] = 'معاينة'
        return row
    flt = [af] if af else []
    cmd = ['ffmpeg', '-y', '-v', 'error']
    if lag > 0.02:
        cmd += ['-ss', f'{lag:.3f}']
    elif lag < -0.02:
        flt.append(f'adelay={int(-lag * 1000)}:all=1')
    AUD.mkdir(exist_ok=True)
    tmp = dst.with_suffix('.part.m4a')
    cmd += ['-i', str(src), '-map', f'0:{st["index"]}', '-vn', '-sn', *(['-af', ','.join(flt)] if flt else []),
            '-ac', '2', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(tmp)]
    r = sh(cmd)
    if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size == 0:
        tmp.unlink(missing_ok=True)
        row['status'] = 'فشل الاستخراج'
        return row
    tmp.replace(dst)
    row['status'] = 'تم'
    return row


def parse_eps(vals, valid):
    out = set()
    for v in vals:
        for part in str(v).split(','):
            if '-' in part:
                a, b = part.split('-', 1); out |= set(range(int(a), int(b) + 1))
            elif part.strip().isdigit():
                out.add(int(part))
    return out & valid if out else valid


def main():
    if not (shutil.which('ffmpeg') and shutil.which('ffprobe')):
        sys.exit('ffmpeg غير موجود في PATH')
    a = sys.argv[1:]
    def opt(name, default=None):
        return a[a.index(name) + 1] if name in a and a.index(name) + 1 < len(a) else default
    dry, force = '--dry-run' in a, '--force' in a
    lang_opt, folder_opt = opt('--lang'), opt('--from')
    track = int(opt('--track')) if opt('--track') else None
    offset = float(opt('--offset')) if opt('--offset') is not None else None
    man = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    eps = man['episodes']
    valid = {int(k) for k in eps}
    want = parse_eps([x for x in (a[a.index('--episodes') + 1:] if '--episodes' in a else []) if not x.startswith('--')], valid)
    jobs = []
    if folder_opt:
        if not lang_opt:
            sys.exit('مع --from لا بد من --lang (مثل ara أو eng)')
        jobs.append((lang_opt.lower(), Path(folder_opt)))
    else:
        IN.mkdir(exist_ok=True)
        for d in sorted(p for p in IN.iterdir() if p.is_dir() and re.fullmatch(r'[a-z]{3}', p.name.lower())):
            if not lang_opt or d.name.lower() == lang_opt.lower():
                jobs.append((d.name.lower(), d))
    if not jobs:
        sys.exit(f'لا توجد مجلدات لغات. أنشئ {IN}\\ara و {IN}\\eng وضع فيها الملفات.')
    report = []
    for lang, folder in jobs:
        files = sorted(p for p in folder.rglob('*') if p.is_file() and p.suffix.lower() in MEDIA)
        print(f'\n[{lang}] {len(files)} ملف في {folder}', flush=True)
        seen = {}
        for f in files:
            ep = episode_of(f.name, valid)
            if ep is None:
                report.append({'file': str(f), 'lang': lang, 'status': 'تخطّي: لم أفهم رقم الحلقة من الاسم'}); print('  ؟', f.name); continue
            if ep in seen:
                report.append({'file': str(f), 'ep': ep, 'lang': lang, 'status': f'تخطّي: الحلقة {ep} لها ملف آخر ({seen[ep].name})'}); print('  ⚠ مكرّر', f.name); continue
            seen[ep] = f
        for ep in sorted(seen):
            if ep not in want:
                continue
            e = eps[str(ep)]
            web = ROOT / (e.get('mp4') or '')
            ref = ref_dur = None
            if web.exists():
                au, ref_dur = streams(web)
                if np is not None and au and offset is None:
                    ref = decode(web, au[0]['index'])
                    ref = envelope(ref) if ref is not None else None
            row = one(seen[ep], ep, lang, ref, ref_dur, track, offset, force, dry)
            report.append(row)
            extra = ' · '.join(str(row[k]) for k in ('note', 'offsetSource', 'warn') if row.get(k))
            print(f'  {ep:>3}  {row["status"]}' + (f'  (فرق {row["lag"]:+.2f}ث، ثقة {row.get("conf")})' if 'lag' in row and row.get('offsetSource') == 'تلقائي' else '') + (f'  — {extra}' if extra else ''), flush=True)
        missing = sorted(want - set(seen))
        if missing and len(missing) < 60:
            print(f'  بلا ملف دبلجة {lang}: ' + ' '.join(map(str, missing)))
    if not dry:
        (ROOT / 'dubs_report.json').write_text(json.dumps({'schemaVersion': 1, 'rows': report}, ensure_ascii=False, indent=1), encoding='utf-8')
        subprocess.run([sys.executable, str(Path(__file__).with_name('audio_tracks.py'))])
    ok = sum(1 for r in report if r.get('status') in ('تم', 'معاينة'))
    print(f'\nتم: {ok} ملفاً من {len(report)}.' + ('' if dry else ' التقرير: content/ANIME/dubs_report.json'))


if __name__ == '__main__':
    main()
