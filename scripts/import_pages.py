#!/usr/bin/env python3
"""يستورد صفحات الفصول التي يملكها الفريق إلى site/pages/<رقم الفصل>/ ويحدّث الفهرس.

المصدر مجلد فيه، لكل فصل، إمّا مجلد صور أو ملف .cbz/.zip. رقم الفصل يُقرأ من أول رقم في الاسم
(Chapter 12 / ch012 / 12 / الفصل_12). الصفحات تُرتَّب طبيعياً وتُسمّى 001.jpg و002.jpg…

تشغيل من جذر المشروع:
  python scripts/import_pages.py "D:\\path\\to\\chapters"            # نسخ
  python scripts/import_pages.py "D:\\path\\to\\chapters" --dry-run  # عرض ما سيحدث دون كتابة
  python scripts/import_pages.py "D:\\path\\to\\chapters" --force    # استبدال فصول موجودة
بعدها افتح  site/#/read/<رقم الفصل>  أو زر «اقرأ الفصل» في صفحة الفصل.
"""
import argparse, io, json, os, re, shutil, sys, zipfile

EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'pages')
nat = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', s)]


def chapter_no(name):
    m = re.search(r'(\d+)', name)
    return int(m.group(1)) if m else None


def is_img(n):
    return os.path.splitext(n)[1].lower() in EXTS


def from_dir(path):
    files = []
    for dp, _, fs in os.walk(path):
        for f in fs:
            if is_img(f):
                files.append(os.path.join(dp, f))
    files.sort(key=lambda p: nat(os.path.relpath(p, path)))
    return [(os.path.splitext(p)[1].lower(), lambda p=p: open(p, 'rb').read()) for p in files]


def from_zip(path):
    z = zipfile.ZipFile(path)
    names = [n for n in z.namelist() if not n.endswith('/') and is_img(n) and '__MACOSX' not in n]
    names.sort(key=nat)
    return [(os.path.splitext(n)[1].lower(), lambda n=n: z.read(n)) for n in names]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    if not os.path.isdir(a.src):
        sys.exit('المجلد غير موجود: ' + a.src)
    found = {}
    for name in sorted(os.listdir(a.src), key=nat):
        p = os.path.join(a.src, name)
        n = chapter_no(name)
        if n is None:
            continue
        low = name.lower()
        if os.path.isdir(p):
            pages = from_dir(p)
        elif low.endswith(('.cbz', '.zip')):
            try:
                pages = from_zip(p)
            except zipfile.BadZipFile:
                print('تخطّي ملف تالف:', name)
                continue
        else:
            continue
        if pages:
            if n in found:
                print('تحذير: فصل %d مكرر، يُستعمل الأخير (%s)' % (n, name))
            found[n] = pages
    if not found:
        sys.exit('لم أجد فصولاً (مجلدات صور أو cbz/zip باسم يحوي رقم الفصل).')
    done = skipped = total = 0
    for n in sorted(found):
        dest = os.path.join(ROOT, str(n))
        if os.path.isdir(dest) and os.listdir(dest) and not a.force:
            print('موجود، تخطّي (استعمل --force):', n)
            skipped += 1
            continue
        print('فصل %d: %d صفحة' % (n, len(found[n])))
        total += len(found[n])
        done += 1
        if a.dry_run:
            continue
        if os.path.isdir(dest):
            shutil.rmtree(dest)
        os.makedirs(dest)
        for i, (ext, read) in enumerate(found[n], 1):
            with open(os.path.join(dest, '%03d%s' % (i, ext)), 'wb') as f:
                f.write(read())
    if a.dry_run:
        print('تجربة فقط: %d فصل، %d صفحة، تخطّي %d' % (done, total, skipped))
        return
    idx = {}
    for d in os.listdir(ROOT):
        p = os.path.join(ROOT, d)
        if os.path.isdir(p) and d.isdigit():
            fs = sorted((f for f in os.listdir(p) if is_img(f)), key=nat)
            if fs:
                idx[str(int(d))] = {'files': fs}
    with open(os.path.join(ROOT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(idx.items(), key=lambda kv: int(kv[0]))), f, ensure_ascii=False, indent=1)
    print('تم: %d فصل جديد، %d صفحة، تخطّي %d. الفهرس الآن: %d فصل.' % (done, total, skipped, len(idx)))


if __name__ == '__main__':
    main()
