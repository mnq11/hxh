#!/usr/bin/env python3
"""ترتيب حلقات الأنمي وتجهيزها للعرض داخل الموقع.

المدخل  : ملفات zip في content/ANIME (التي ينزّلها Drive)، وكل منها يحوي zip لكل حلقة فيه ملف mkv.
المخرجات (كلها داخل content/ANIME):
  source_mkv/E001.mkv   النسخة الأصلية مُعاد تسميتها (بلا أي تغيير في المحتوى)
  web/E001.mp4          نفس الفيديو والصوت بلا إعادة ترميز (remux) في حاوية mp4 للمتصفح
  subs/E001.ar.vtt      الترجمة العربية المدمجة، بصيغة WebVTT
  manifest.json         فهرس الحلقات (المدة، الحجم، الترميز، اللغات) يقرؤه الموقع
يتخطى ما هو موجود، ويمكن إعادة تشغيله بأمان.
تشغيل من جذر المشروع:  python scripts/organize_anime.py
يحتاج ffmpeg و ffprobe في PATH.
"""
import io, json, os, re, shutil, subprocess, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'content' / 'ANIME'
SRC, WEB, SUBS = ROOT / 'source_mkv', ROOT / 'web', ROOT / 'subs'
EP = re.compile(r'_E(\d{1,3})_', re.I)


def run(cmd):
    return subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')


AR_RE = re.compile(r'[\u0600-\u06FF]')
LEAD_RE = re.compile(r'^([!?؟.…]+)\s*(.*)$')


def fix_vtt(path):
    """بعض الترجمات العربية تضع علامة الترقيم في أول السطر (تظهر في الجهة الخطأ في المتصفح): ننقلها إلى آخره."""
    lines = Path(path).read_text(encoding='utf-8').split('\n')
    out = []
    for l in lines:
        m = LEAD_RE.match(l)
        if m and AR_RE.search(m.group(2)) and not re.search(r'[!?؟.…]$', m.group(2)):
            l = m.group(2) + m.group(1)
        out.append(l)
    Path(path).write_text('\n'.join(out), encoding='utf-8')


def extract():
    SRC.mkdir(parents=True, exist_ok=True)
    got = {}
    for outer in sorted(ROOT.glob('*.zip')):
        with zipfile.ZipFile(outer) as zo:
            for info in zo.infolist():
                if not info.filename.lower().endswith('.zip'):
                    continue
                m = EP.search(info.filename)
                if not m:
                    continue
                n = int(m.group(1)); dest = SRC / f'E{n:03d}.mkv'
                got[n] = dest
                if dest.exists() and dest.stat().st_size > 0:
                    continue
                with zo.open(info) as f:
                    inner = zipfile.ZipFile(io.BytesIO(f.read()))
                mk = [i for i in inner.infolist() if i.filename.lower().endswith('.mkv')]
                if not mk:
                    print('تحذير: لا mkv داخل', info.filename); continue
                tmp = dest.with_suffix('.part')
                with inner.open(mk[0]) as s, open(tmp, 'wb') as d:
                    shutil.copyfileobj(s, d, 1 << 20)
                tmp.replace(dest)
                print('استخراج', dest.name, flush=True)
    return got


def probe(path):
    r = run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)])
    try:
        return json.loads(r.stdout)
    except Exception:
        return {}


def process(n, mkv):
    WEB.mkdir(exist_ok=True); SUBS.mkdir(exist_ok=True)
    info = probe(mkv)
    st = info.get('streams', [])
    vid = [s for s in st if s.get('codec_type') == 'video']
    aud = [s for s in st if s.get('codec_type') == 'audio']
    sub = [s for s in st if s.get('codec_type') == 'subtitle']
    lang = lambda s: (s.get('tags') or {}).get('language', 'und')
    mp4 = WEB / f'E{n:03d}.mp4'
    if not (mp4.exists() and mp4.stat().st_size > 0):
        a = next((s for s in aud if lang(s) == 'jpn'), aud[0] if aud else None)
        cmd = ['ffmpeg', '-y', '-v', 'error', '-i', str(mkv), '-map', '0:v:0']
        if a is not None:
            cmd += ['-map', f"0:{a['index']}"]
        tag = ['-tag:v', 'hvc1'] if vid and vid[0].get('codec_name') == 'hevc' else []
        tmp = mp4.with_suffix('.part.mp4')
        r = run(cmd + ['-c', 'copy'] + tag + ['-sn', '-movflags', '+faststart', str(tmp)])
        if r.returncode == 0:
            tmp.replace(mp4)
        else:
            print('فشل remux', n, r.stderr[:200]); tmp.unlink(missing_ok=True)
    vtt = None
    pick = next((s for s in sub if lang(s) in ('ara', 'ar')), None)
    if pick is not None and (pick.get('codec_name') in ('subrip', 'ass', 'ssa', 'mov_text', 'webvtt')):
        vtt = SUBS / f'E{n:03d}.ar.vtt'
        if not (vtt.exists() and vtt.stat().st_size > 0):
            r = run(['ffmpeg', '-y', '-v', 'error', '-i', str(mkv), '-map', f"0:{pick['index']}", str(vtt)])
            if r.returncode != 0:
                vtt = None
            else:
                fix_vtt(vtt)
    fm = info.get('format', {})
    return {
        'mp4': f'web/E{n:03d}.mp4' if mp4.exists() else None,
        'mkv': f'source_mkv/E{n:03d}.mkv',
        'vtt': f'subs/E{n:03d}.ar.vtt' if vtt and vtt.exists() else None,
        'duration': round(float(fm.get('duration', 0) or 0)),
        'size': int(fm.get('size', 0) or 0),
        'video': (vid[0].get('codec_name') if vid else None),
        'res': (f"{vid[0].get('width')}x{vid[0].get('height')}" if vid else None),
        'audio': sorted({lang(s) for s in aud}),
        'subs': sorted({lang(s) for s in sub}),
    }


def main():
    for t in ('ffmpeg', 'ffprobe'):
        if not shutil.which(t):
            sys.exit(t + ' غير موجود في PATH')
    got = extract()
    eps = {}
    for n in sorted(got):
        eps[str(n)] = process(n, got[n])
        print('جاهز', n, flush=True)
    miss = [n for n in range(1, 149) if n not in got]
    with open(ROOT / 'manifest.json', 'w', encoding='utf-8') as f:
        json.dump({'schemaVersion': 1, 'episodes': eps, 'missing': miss}, f, ensure_ascii=False)
    print('تم:', len(eps), 'حلقة. ناقص:', miss)


if __name__ == '__main__':
    main()
