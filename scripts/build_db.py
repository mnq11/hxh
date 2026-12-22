#!/usr/bin/env python3
"""Parse the crawled wikitext into a structured database (entities + typed edges)."""
import json, re, sys, collections
import mwparserfromhell as mw

D = "data/"
pages = [json.loads(l) for l in open(D + "pages.jsonl")]
red = json.load(open(D + "redirects.json"))

# resolve redirect chains
def resolve(t):
    seen = 0
    while t in red and seen < 6:
        t = red[t]; seen += 1
    return t

titles = {p["title"] for p in pages}
NEN = {"Enhancers": "Enhancement", "Emitters": "Emission", "Conjurers": "Conjuration",
       "Manipulators": "Manipulation", "Transmuters": "Transmutation", "Specialists": "Specialization"}

INFOBOX = {
    "hunterpedia:character": "character", "hunterpedia:group": "group", "hunterpedia:location": "location",
    "hunterpedia:item": "item", "hunterpedia:fauna": "fauna", "hunterpedia:chapter": "chapter",
    "hunterpedia:episode (2011)": "episode", "hunterpedia:episode (1999)": "episode1999",
    "greed island card": "card", "volume infobox": "volume", "hunterpedia:music": "music",
}
INLINE = {"dtb", "jap", "furigana", "ruby", "tt", "clr", "clrl", "clrr", "note", "infer"}


def clean_node(code):
    """Return plain text from a mwparserfromhell wikicode."""
    for tag in code.filter_tags(matches=lambda t: str(t.tag).lower() in ("ref", "gallery", "references")):
        try:
            code.remove(tag)
        except ValueError:
            pass
    for br in code.filter_tags(matches=lambda t: str(t.tag).lower() == "br"):
        try:
            code.replace(br, " ; ")
        except ValueError:
            pass
    for t in code.filter_templates(recursive=True):
        name = str(t.name).strip().lower()
        try:
            if name in ("dtb", "tt", "infer") and t.params:
                code.replace(t, str(t.params[0].value))
            elif name in ("jap", "furigana", "ruby") and t.params:
                code.replace(t, str(t.params[0].value))
            elif name == "switch":
                vals = [str(p.value) for p in t.params if str(p.name).startswith("option")]
                code.replace(t, "")
            else:
                code.remove(t)
        except ValueError:
            pass
    s = code.strip_code(normalize=True, collapse=True)
    s = re.sub(r"\[\[File:[^\]]*\]\]", "", s)
    s = re.sub(r"\s*;\s*(;\s*)+", " ; ", s)
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip(" ;\n")


def clean_str(raw):
    return clean_node(mw.parse(raw))


def link_targets(raw):
    out = []
    for l in mw.parse(raw).filter_wikilinks():
        t = str(l.title).strip().split("#")[0]
        if t.lower().startswith(("file:", "category:", "wikipedia:", "w:", "image:")) or not t:
            continue
        t = resolve(t[0].upper() + t[1:])
        if t not in out:
            out.append(t)
    return out


def sections(code):
    """Split wikitext into {heading: plain text}, keeping lead as ''."""
    out, cur, buf = {}, "", []
    text = str(code)
    parts = re.split(r"^(={2,4})\s*(.+?)\s*\1\s*$", text, flags=re.M)
    lead = parts[0]
    out[""] = lead
    i = 1
    while i < len(parts):
        out[parts[i + 1].strip()] = parts[i + 2] if i + 2 < len(parts) else ""
        i += 3
    return out


def first_infobox(code):
    for t in code.filter_templates(recursive=False):
        n = str(t.name).strip().lower()
        if n in INFOBOX:
            return INFOBOX[n], t
    return None, None


entities, edges = {}, []


def add_edge(a, b, rel, field=None):
    if a != b and b:
        edges.append({"from": a, "to": b, "rel": rel, "field": field})


FIELD_REL = {
    "character": {"affiliation": "member_of", "previous affiliation": "former_member_of", "relatives": "relative",
                  "occupation": "occupation", "previous occupation": "former_occupation"},
    "group": {"leader": "led_by", "members": "has_member", "affiliations": "affiliated_with",
              "base of operations": "based_in"},
    "location": {"located in": "located_in", "controlled by": "controlled_by", "inhabitants": "inhabited_by",
                 "capital": "capital", "locations": "contains", "fauna": "has_fauna"},
    "item": {"owned by": "owned_by", "used by": "used_by", "created by": "created_by", "located in": "located_in"},
    "fauna": {"located in": "located_in"},
}

for p in pages:
    title = p["title"]
    code = mw.parse(p["wikitext"] or "")
    kind, ib = first_infobox(code)
    cats = sorted({c.replace("Category:", "") for c in p["categories"]})
    ent = {"id": title, "title": title, "type": kind, "categories": cats, "fields": {}, "sections": {},
           "url": "https://hunterxhunter.fandom.com/wiki/" + title.replace(" ", "_"),
           "images": sorted(set(p["images"]))[:40], "n_images": len(set(p["images"])), "link_count": len(set(p["links"]))}
    if ib is not None:
        for pr in ib.params:
            k = str(pr.name).strip().lower()
            raw = str(pr.value)
            if k in ("image", "image gallery"):
                continue
            ent["fields"][k] = {"text": clean_str(raw), "links": link_targets(raw)}
    # sections
    body = str(code)
    if ib is not None:
        body = body.replace(str(ib), "", 1)
    for h, txt in sections(body).items():
        c = clean_str(txt)
        if c:
            ent["sections"][h] = c
    # Nen type
    nen = [NEN[c] for c in cats if c in NEN]
    if nen:
        ent["nen_type"] = nen[0]
    elif any("Unknown Nen type" in c for c in cats):
        ent["nen_type"] = "Unknown"
    ent["status"] = ("Deceased" if "Deceased characters" in cats else ent["fields"].get("status", {}).get("text"))
    entities[title] = ent
    # edges from infobox
    if kind in FIELD_REL:
        for f, rel in FIELD_REL[kind].items():
            if f in ent["fields"]:
                for t in ent["fields"][f]["links"]:
                    if t in titles or resolve(t) in titles:
                        add_edge(title, resolve(t), rel, f)
    if kind == "chapter":
        f = ent["fields"]
        for fld, rel in (("arc", "in_arc"), ("volume number", "in_volume"), ("previous chapter", "prev"), ("next chapter", "next")):
            for t in f.get(fld, {}).get("links", []):
                add_edge(title, resolve(t), rel, fld)
    if kind in ("episode", "episode1999"):
        for t in ent["fields"].get("arc", {}).get("links", []):
            add_edge(title, resolve(t), "in_arc", "arc")

# category-based membership edges (groups / affiliations)
cat_to_page = {}
for t in titles:
    cat_to_page.setdefault(t.lower(), t)
for title, ent in entities.items():
    for c in ent["categories"]:
        g = cat_to_page.get(c.lower())
        if g and entities[g]["type"] in ("group",) and ent["type"] == "character":
            add_edge(title, g, "category_member_of", "category")

# dedupe edges
seen, uniq = set(), []
for e in edges:
    k = (e["from"], e["to"], e["rel"])
    if k not in seen:
        seen.add(k); uniq.append(e)

json.dump({"entities": entities, "edges": uniq}, open(D + "db.json", "w"), ensure_ascii=False)
tc = collections.Counter(e["type"] for e in entities.values())
print(tc)
print("edges", len(uniq), collections.Counter(e["rel"] for e in uniq))
