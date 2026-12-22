#!/usr/bin/env python3
"""Rewrite the raw data files so they hold only in-scope (story) pages. Idempotent. Run from the project root."""
import json, sys, os
sys.path.insert(0, "scripts"); import scope

db = json.load(open("data/db.json")); E = db["entities"]
def typ(t, e): return e["type"] or ("arc" if t.endswith(" arc") else "page")
drop = {t for t, e in E.items() if scope.out_of_scope(t, typ(t, e), e["categories"])}
keep = set(E) - drop
db["entities"] = {t: e for t, e in E.items() if t in keep}
db["edges"] = [x for x in db["edges"] if x["from"] in keep and x["to"] in keep]
json.dump(db, open("data/db.json", "w"), ensure_ascii=False, separators=(",", ":"))

n = m = 0
with open("data/pages.jsonl") as f, open("data/pages.tmp", "w") as g:
    for l in f:
        d = json.loads(l); n += 1
        if d["title"] not in drop:
            g.write(l); m += 1
os.replace("data/pages.tmp", "data/pages.jsonl")
for name in ("images.json", "ep_meta.json"):
    p = "data/" + name
    if os.path.exists(p):
        d = json.load(open(p)); json.dump({k: v for k, v in d.items() if k not in drop}, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
p = "data/enriched.json"; d = json.load(open(p))
d["participation"] = {k: v for k, v in d["participation"].items() if k not in drop}
d["relatives"] = [r for r in d["relatives"] if r["from"] not in drop and (r.get("to") or "") not in drop]
json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
print("pages kept", m, "of", n, "| entities kept", len(keep), "dropped", len(drop))
