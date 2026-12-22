#!/usr/bin/env python3
"""Enrich db.json: typed family relations, arc participation, chapter/episode->arc/volume, inverse indexes.
Outputs data/enriched.json"""
import json, re, collections

db = json.load(open("data/db.json"))
E, edges = db["entities"], db["edges"]
red = json.load(open("data/redirects.json"))


def resolve(t):
    n = 0
    while t in red and n < 6:
        t = red[t]; n += 1
    return t


ARCS = ["Hunter Exam arc", "Heavens Arena arc", "Yorknew City arc", "Greed Island arc", "Chimera Ant arc",
        "13th Hunter Chairman Election arc", "Succession Contest arc"]
ARC_ALIASES = {a.lower(): a for a in ARCS}
ARC_ALIASES.update({"13<sup>th</sup> hunter chairman election arc": "13th Hunter Chairman Election arc",
                    "13th hunter chairman election arc": "13th Hunter Chairman Election arc"})


def arc_of(text):
    t = (text or "").lower()
    for k, v in ARC_ALIASES.items():
        if k in t:
            return v
    return None


# --- character arc participation: headings on character pages that are arc names
part = collections.defaultdict(list)
for t, e in E.items():
    if e["type"] != "character":
        continue
    for h in e["sections"]:
        a = arc_of(h)
        if a and a not in part[t]:
            part[t].append(a)
    # also by category (e.g. "Chimera Ant arc")
    for c in e["categories"]:
        a = arc_of(c)
        if a and a not in part[t]:
            part[t].append(a)

# --- family / relation labels from the 'relatives' field (text pairs "Name (Relation)")
rels = []
for t, e in E.items():
    if e["type"] != "character" or "relatives" not in e["fields"]:
        continue
    f = e["fields"]["relatives"]
    for chunk in re.split(r"\s;\s|\n", f["text"]):
        m = re.match(r"^\s*(.+?)\s*\(([^()]+)\)\s*$", chunk.strip())
        if not m:
            continue
        name, label = m.group(1).strip(), m.group(2).strip()
        tgt = None
        for l in f["links"]:
            if l.lower() == name.lower() or name.lower() in l.lower() or l.lower() in name.lower():
                tgt = l; break
        rels.append({"from": t, "to": tgt, "to_name": name, "label": label})

# --- chapters/episodes -> arc, volume
for t, e in E.items():
    if e["type"] in ("chapter", "episode", "episode1999"):
        a = arc_of(e["fields"].get("arc", {}).get("text"))
        e["arc"] = a
        if e["type"] == "chapter":
            m = re.search(r"\d+", e["fields"].get("volume number", {}).get("text", "") or "")
            e["volume"] = int(m.group()) if m else None
            m = re.search(r"\d+", e["fields"].get("chapter", {}).get("text", "") or "")
            e["number"] = int(m.group()) if m else None
        else:
            m = re.search(r"\d+", e["fields"].get("episode", {}).get("text", "") or "")
            e["number"] = int(m.group()) if m else None

# --- inverse index of edges
inc, out = collections.defaultdict(list), collections.defaultdict(list)
for ed in edges:
    out[ed["from"]].append(ed)
    inc[ed["to"]].append(ed)

json.dump({"participation": part, "relatives": rels}, open("data/enriched.json", "w"), ensure_ascii=False)
print("participation", sum(len(v) for v in part.values()), "chars", len(part))
print("relatives parsed", len(rels), "with target", sum(1 for r in rels if r["to"]))
print(collections.Counter(r["label"].lower() for r in rels).most_common(25))
c = collections.Counter(e.get("arc") for e in E.values() if e["type"] in ("chapter",))
print(c)
c = collections.Counter(e.get("arc") for e in E.values() if e["type"] in ("episode",))
print(c)
json.dump({t: {"arc": e.get("arc"), "number": e.get("number"), "volume": e.get("volume")} for t, e in E.items() if e["type"] in ("chapter", "episode", "episode1999")},
          open("data/ep_meta.json", "w"))
