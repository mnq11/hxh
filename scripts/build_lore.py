#!/usr/bin/env python3
"""Build site/data/lore.json: Nen encyclopedia, world dossiers, ability catalog, statistics. Run after export_site_data.py + extract_abilities.py."""
import json, sys, re, collections, importlib.util
def load(p, n):
    s = importlib.util.spec_from_file_location(n, p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
N = load("content/lore_nen_ar.py", "n"); W = load("content/lore_world_ar.py", "w"); AB = dict(load("content/abilities_ar.py", "ab").AB); AB.update(load("content/abilities_ar2.py", "ab2").AB2); AB.update(load("content/abilities_ar3.py", "ab3").AB3); AB.update(load("content/abilities_ar4.py", "ab4").AB4)
E = json.load(open("site/data/entities.json"))
raw = json.load(open("data/abilities_raw.json"))

# ---- Nen encyclopedia
ids = [x["id"] for x in N.NEN]; assert len(ids) == len(set(ids))
gids = {g for g, _ in N.GROUPS}; assert all(x["group"] in gids for x in N.NEN)
nen = {"groups": [{"id": g, "ar": a} for g, a in N.GROUPS], "entries": [{k: x[k] for k in ("id", "group", "ar", "en", "text")} for x in N.NEN]}

# ---- world dossiers (links must exist)
miss = []
dos = []
for d in W.LORE:
    rel = []
    for r in d.get("related", []):
        if r in E: rel.append(r)
        else: miss.append((d["id"], r))
    o = {k: d[k] for k in ("id", "cat", "ar", "en", "summary", "facts", "sections") if k in d}
    if d.get("wiki") in E: o["wiki"] = d["wiki"]
    for k in ("table", "table2"):
        if k in d: o[k] = d[k]
    o["related"] = rel
    dos.append(o)
world = {"cats": [{"id": c, "ar": a} for c, a in W.CATS], "items": dos}

# ---- ability catalog
types_ar = {"Enhancement": "التعزيز", "Transmutation": "التحويل", "Emission": "الإطلاق", "Conjuration": "التجسيد", "Manipulation": "التحكّم", "Specialization": "التخصّص"}
seen = {}
for a in raw:
    if a["user"] not in E or a["name"].strip().lower() in ("unknown", ""): continue
    k = (a["user"], a["name"].lower())
    if k in seen:                       # keep the template version (has types) over infobox-only
        if a.get("infobox_only"): continue
        if not seen[k].get("infobox_only"): continue
    seen[k] = a
stolen_names = {(a["user"], a["name"].lower()) for a in raw if a.get("stolen")}
out, used = [], set()
for (u, nl), a in sorted(seen.items(), key=lambda kv: (kv[0][0], kv[1]["name"])):
    e = E[u]
    if e["ty"] != "character": continue
    key = f'{u}||{a["name"]}'
    row = {"u": u, "n": a["name"], "ty": a["types"]}
    if a.get("romaji"): row["r"] = a["romaji"]
    if a.get("lit"): row["l"] = a["lit"]
    if a.get("stolen") or (u, nl) in stolen_names: row["s"] = 1
    if a.get("former"): row["f"] = 1
    if key in AB:
        row["ar"], row["note"] = AB[key]; used.add(key)
    out.append(row)
unused = [k for k in AB if k not in used]
tc = collections.Counter(t for r in out for t in r["ty"])

# ---- statistics (canon characters only; entities were already scope-filtered)
chars = [e for e in E.values() if e["ty"] == "character"]
nen_count = collections.Counter(e.get("nen") or "غير مذكور" for e in chars)
status = collections.Counter()
for e in chars:
    s = (e.get("st") or "غير معروف").split("(")[0].split(";")[0].strip()
    status[s] += 1
arcs = collections.Counter(a for e in chars for a in e.get("arcs", []))
stats = {"characters": len(chars), "nen_types": dict(nen_count), "status": dict(status), "arcs": dict(arcs),
         "abilities": len(out), "ability_users": len({r["u"] for r in out}), "ability_types": dict(tc),
         "chapters": sum(1 for e in E.values() if e["ty"] == "chapter"), "episodes": sum(1 for e in E.values() if e["ty"] == "episode"),
         "groups": sum(1 for e in E.values() if e["ty"] == "group"), "locations": sum(1 for e in E.values() if e["ty"] == "location"),
         "items": sum(1 for e in E.values() if e["ty"] == "item"), "cards": sum(1 for e in E.values() if e["ty"] == "card"),
         "fauna": sum(1 for e in E.values() if e["ty"] == "fauna")}
VW = load("content/vows_ar.py", "vw"); VX = load("content/vows_ar2.py", "vx").VFIX; NT = load("content/nen_types_ar.py", "nt")
ent_ok = {k for k in E}
vows = {"cats": [{"id": a, "ar": b, "desc": c} for a, b, c in VW.CATS],
        "items": [x for x in VW.V if all(u in ent_ok for u in x["us"])]}
for x in vows["items"]: x["t"] = VX.get(x["us"][0] + "||" + x["n"], x["t"])
assert len(vows["items"]) == len(VW.V), "vows with missing users"
vows["stats"] = {"items": len(vows["items"]), "users": len({u for x in vows["items"] for u in x["us"]}), "by_cat": dict(collections.Counter(x["c"] for x in vows["items"]))}
json.dump({"nen": nen, "world": world, "abilities": out, "types_ar": types_ar, "stats": stats, "vows": vows, "type_pages": NT.TYPES}, open("site/data/lore.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("nen", len(nen["entries"]), "| dossiers", len(dos), "| abilities", len(out), "with notes", len(used), "| unused note keys:", unused)
print("missing related:", miss); print(stats)
