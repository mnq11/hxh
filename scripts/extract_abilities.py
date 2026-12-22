#!/usr/bin/env python3
"""Extract named Nen abilities from the {{Abilities}} templates on in-scope canon character pages.
Output data/abilities_raw.json: [{user, name, romaji, lit, types:[...], desc_len, stolen}] (English descriptions are NOT kept)."""
import json, re, sys
import mwparserfromhell as mw
sys.path.insert(0, "scripts"); import scope
db = json.load(open("data/db.json"))["entities"]
pages = {}
for l in open("data/pages.jsonl"):
    d = json.loads(l); pages[d["title"]] = d["wikitext"]
GENERIC = {"ten", "zetsu", "ren", "hatsu", "gyo", "in", "en", "shu", "ko", "ken", "ryu", "nen"}
TYPES = ["Enhancement", "Transmutation", "Emission", "Conjuration", "Manipulation", "Specialization"]

def plain(code):
    c = mw.parse(str(code)); out = ""
    for n in c.nodes:
        if isinstance(n, mw.nodes.Template) and n.name.strip().lower() == "jap":
            out += n.get(1).value.strip_code().strip() if n.has(1) else ""
        else:
            out += n.strip_code() if hasattr(n, "strip_code") else str(n)
    return re.sub(r"['\"“”]{2,3}|^'+|'+$", "", out).strip(" \n:*")

res = []
DESC = {}
for t, e in db.items():
    if e["type"] != "character" or scope.out_of_scope(t, "character", e["categories"]): continue
    w = pages.get(t)
    if not w: continue
    for tpl in mw.parse(w).filter_templates(recursive=False):
        if tpl.name.strip().lower() != "abilities": continue
        i = 1
        while i < 40:
            if not tpl.has(f"ability{i}") and not tpl.has(f"nentype{i}") and not tpl.has(f"desc{i}"):
                if i > 12: break
                i += 1; continue
            raw = tpl.get(f"ability{i}").value if tpl.has(f"ability{i}") else None
            name = plain(raw) if raw else ""
            if not name:
                i += 1; continue
            romaji = lit = ""
            for j in mw.parse(str(raw)).filter_templates():
                if j.name.strip().lower() == "jap":
                    romaji = j.get(3).value.strip_code().strip() if j.has(3) else ""
                    lit = j.get(4).value.strip_code().strip() if j.has(4) else ""
                    break
            nt = tpl.get(f"nentype{i}").value.strip_code() if tpl.has(f"nentype{i}") else ""
            types = [x for x in TYPES if x.lower() in nt.lower()]
            name = re.split(r"\{\{|<|\(|\*|\[", name)[0]
            name = re.sub(r"\s+", " ", name).strip(" :'`\"")
            if name.lower().startswith(("type", "unknown")): i += 1; continue
            if name.lower() in GENERIC or len(name) > 60 or not name:
                i += 1; continue
            desc = tpl.get(f"desc{i}").value.strip_code().strip() if tpl.has(f"desc{i}") else ""
            DESC[(t, name)] = desc
            res.append({"user": t, "name": name, "romaji": re.sub(r"lit\.?\s*", "", romaji).strip(), "lit": lit.replace('lit. ', '').strip('" '),
                        "types": types, "nt": nt.strip()[:40]})
            i += 1
# merge names that only appear in the infobox "abilities" field (type unknown)
ent = json.load(open("site/data/entities.json")) if __import__("os").path.exists("site/data/entities.json") else {}
have = {(r["user"], r["name"].lower()) for r in res}
for t, e in ent.items():
    if e["ty"] != "character" or "abilities" not in e["f"]: continue
    field = re.sub(r"\(([^)]*)\)", lambda m: "[" + m.group(1).replace(";", "|") + "]", e["f"]["abilities"]["t"])
    for tok in re.split(r";|\n", field):
        qual = " ".join(re.findall(r"\[(.*?)\]", tok)).lower()
        nm = re.sub(r"\[.*?\]", "", tok).strip(" `\"'")
        if nm and nm.lower() not in GENERIC and len(nm) < 60 and (t, nm.lower()) not in have:
            res.append({"user": t, "name": nm, "romaji": "", "lit": "", "types": [], "nt": "", "infobox_only": True,
                        "stolen": any(k in qual for k in ("stolen", "borrowed")), "former": "formerly" in qual}); have.add((t, nm.lower()))
json.dump(res, open("data/abilities_raw.json", "w"), ensure_ascii=False, indent=0)
json.dump({f"{u}||{n}": d for (u, n), d in DESC.items()}, open("/tmp/abil_desc.json", "w"), ensure_ascii=False)
print(len(res), "abilities,", len({r["user"] for r in res}), "users")
