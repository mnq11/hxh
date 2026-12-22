#!/usr/bin/env python3
"""Download the images used by the sites into hxh/assets/images/ (resumable, safe to re-run).
   Layout:  assets/images/t/<xx>/<hash>.<ext>   360px thumbnails
            assets/images/o/<xx>/<hash>.<ext>   originals
            assets/images/manifest.json         { "<cdn key>": "<xx>/<hash>.<ext>" }   (cdn key = path on static.wikia.nocookie.net)
   Usage:  python download_images.py [seconds_budget=160] [workers=6] [--thumbs-only]
   Rights: the images are © Yoshihiro Togashi / Shueisha; this copy is for the project owner's own use (the owner stated the work is done under Togashi's supervision; that statement is not verifiable from here, so credits are kept)."""
import json, os, sys, time, hashlib, threading, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))            # .../hxh/hxh-reference
HXH = os.path.dirname(ROOT)                                                    # .../hxh
SRC = os.path.join(ROOT, "site", "data", "entities.json")
OUT = os.path.join(HXH, "assets", "images")
BASE = "https://static.wikia.nocookie.net/hunterxhunter/images/"
UA = {"User-Agent": "Mozilla/5.0 (HxH-reference local copy)"}
budget = float(next((a for a in sys.argv[1:] if a.replace('.', '').isdigit()), 160)); 
args_num = [a for a in sys.argv[1:] if a.replace('.', '').isdigit()]
workers = int(args_num[1]) if len(args_num) > 1 else 6
thumbs_only = "--thumbs-only" in sys.argv
E = json.load(open(SRC, encoding="utf-8"))
keys = []; seen = set()
for e in E.values():
    for i in e.get("im", []):
        k = i["t"].split("/revision")[0]
        if k not in seen: seen.add(k); keys.append(k)
def rel(k):
    ext = os.path.splitext(k.split("/")[-1])[1].lower().lstrip(".") or "png"
    h = hashlib.sha1(k.encode("utf-8")).hexdigest()
    return f"{h[:2]}/{h[2:18]}.{ext}"
MAGIC = (b"\x89PNG", b"\xff\xd8\xff", b"GIF8", b"RIFF")
def fetch(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0: return "skip"
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=45) as r: data = r.read()
            if len(data) < 64 or not data.startswith(MAGIC): raise ValueError("not an image")
            tmp = dest + ".part"; open(tmp, "wb").write(data); os.replace(tmp, dest); return "ok"
        except urllib.error.HTTPError as e:
            if e.code in (403, 404): return f"http{e.code}"
            time.sleep(1.5 * (attempt + 1))
        except Exception as e:
            err = str(e)
            if "allow list" in err or "Tunnel connection failed" in err: return "blocked"
            time.sleep(1.5 * (attempt + 1))
    return "fail"
t0 = time.time(); stats = {"ok": 0, "skip": 0, "fail": 0, "blocked": 0}; failed = []; lock = threading.Lock()
def job(k):
    if time.time() - t0 > budget: return
    r = rel(k); res = []
    res.append(fetch(BASE + k + "/revision/latest/scale-to-width-down/360", os.path.join(OUT, "t", r)))
    if not thumbs_only: res.append(fetch(BASE + k + "/revision/latest", os.path.join(OUT, "o", r)))
    with lock:
        for x in res:
            stats["ok" if x == "ok" else "skip" if x == "skip" else "blocked" if x == "blocked" else "fail"] += 1
            if x not in ("ok", "skip"): failed.append((k, x))
if "--probe" in sys.argv:
    print(fetch(BASE + keys[0] + "/revision/latest/scale-to-width-down/360", os.path.join(OUT, "t", rel(keys[0])))); sys.exit()
with ThreadPoolExecutor(workers) as ex: list(ex.map(job, keys))
manifest = {}
for k in keys:
    r = rel(k); t_ok = os.path.exists(os.path.join(OUT, "t", r))
    o_ok = os.path.exists(os.path.join(OUT, "o", r))
    if t_ok or o_ok: manifest[k] = [r, int(t_ok) + 2 * int(o_ok)]      # flag: 1=thumb, 2=original, 3=both
os.makedirs(OUT, exist_ok=True)
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), separators=(",", ":"))
json.dump(failed, open(os.path.join(OUT, "failed.json"), "w"))
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
print(f"keys={len(keys)} with_files={len(manifest)} {stats} elapsed={time.time()-t0:.0f}s total={size/1e6:.0f}MB complete={len(manifest)==len(keys) and not failed and time.time()-t0<=budget+30}")
