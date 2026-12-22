#!/usr/bin/env python3
"""يبني site/pages/index.json من المجلدات site/pages/<رقم الفصل>/ (صور jpg/png/webp مرتبة بأسمائها).
تشغيل من جذر المشروع:  python scripts/make_pages_index.py
"""
import json, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'pages')
exts = {'.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'}
nat = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', s)]
idx = {}
for d in sorted(os.listdir(root)) if os.path.isdir(root) else []:
    p = os.path.join(root, d)
    if os.path.isdir(p) and d.isdigit():
        files = sorted((f for f in os.listdir(p) if os.path.splitext(f)[1].lower() in exts), key=nat)
        if files: idx[str(int(d))] = {'files': files}
os.makedirs(root, exist_ok=True)
with open(os.path.join(root, 'index.json'), 'w', encoding='utf-8') as f:
    json.dump(idx, f, ensure_ascii=False, indent=1)
print('chapters:', len(idx), 'pages:', sum(len(v['files']) for v in idx.values()))
