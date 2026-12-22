#!/usr/bin/env python3
"""ينشئ نسخة H.264 (8-bit) تعمل في كل المتصفحات من حلقات content/ANIME/source_mkv.
الأصل لا يتغيّر. الناتج: content/ANIME/web_h264/E001.mp4 ويُسجَّل في manifest.json (الحقل h264) فيستعمله المشغّل تلقائياً
عندما لا يدعم المتصفح HEVC.

تشغيل من جذر المشروع (يحتاج ffmpeg في PATH):
  python scripts/make_web_videos.py              # كل الحلقات (يتخطى الموجود)
  python scripts/make_web_videos.py 1 54 100     # حلقات محددة
  python scripts/make_web_videos.py --nvenc      # بطاقة NVIDIA (أسرع بكثير)
الحلقة الواحدة تأخذ نحو 1-3 دقائق بالمعالج، وبضع عشرات الثواني ببطاقة الرسوميات.
"""
import json, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'content' / 'ANIME'
OUT = ROOT / 'web_h264'


def main():
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg غير موجود في PATH')
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    nvenc = '--nvenc' in sys.argv
    mf = ROOT / 'manifest.json'
    man = json.loads(mf.read_text(encoding='utf-8'))
    eps = man['episodes']
    want = [str(int(a)) for a in args] if args else sorted(eps, key=int)
    OUT.mkdir(exist_ok=True)
    for n in want:
        e = eps.get(n)
        if not e:
            print('لا توجد الحلقة', n); continue
        src = ROOT / e['mkv']
        dst = OUT / f'E{int(n):03d}.mp4'
        if not (dst.exists() and dst.stat().st_size > 0):
            enc = ['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '23'] if nvenc else ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22']
            tmp = dst.with_suffix('.part.mp4')
            cmd = ['ffmpeg', '-y', '-v', 'error', '-i', str(src), '-map', '0:v:0', '-map', '0:a:0?', *enc,
                   '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-sn', '-movflags', '+faststart', str(tmp)]
            print('تحويل', n, flush=True)
            r = subprocess.run(cmd)
            if r.returncode != 0:
                print('فشل', n); tmp.unlink(missing_ok=True); continue
            tmp.replace(dst)
        e['h264'] = f'web_h264/E{int(n):03d}.mp4'
        mf.write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
    print('تم')


if __name__ == '__main__':
    main()
