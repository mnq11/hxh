#!/usr/bin/env python3
"""Resolve image LINKS (not files) for each entity via the MediaWiki API.
Nothing is downloaded: we only store URLs that point to the wiki's own CDN."""
import json, re, sys, time, urllib.parse, urllib.request, collections
import mwparserfromhell as mw

BASE = "https://hunterxhunter.fandom.com/api.php"
UA = {"User-Agent": "HxH-reference-builder/1.0 (link resolver)"}
INFOBOX = {"hunterpedia:character", "hunterpedia:group", "hunterpedia:location", "hunterpedia:item", "hunterpedia:fauna",
           "hunterpedia:chapter", "hunterpedia:episode (2011)", "hunterpedia:episode (1999)", "greed island card",
           "volume infobox", "hunterpedia:music"}


def api(**p):
    p["format"] = "json"
    url = BASE + "?" + urllib.parse.urlencode(p)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception:
            time.sleep(2 * (i + 1))
    raise RuntimeError("failed " + url)


FILE_RE = re.compile(r"\[\[\s*(?:File|Image)\s*:\s*([^|\]\n]+)", re.I)
IMG_EXT = re.compile(r"\.(png|jpe?g|gif|webp)$", re.I)


def norm_file(n):
    n = n.strip().replace("_", " ")
    n = re.sub(r"^(file|image)\s*:", "", n, flags=re.I).strip()
    return n[0].upper() + n[1:] if n else n


def parse_image_param(raw):
    """-> list of (label, filename)"""
    out = []
    code = mw.parse(raw)
    # Switch template: option1=label | content | option2=label | content ...
    for t in code.filter_templates(recursive=True):
        if str(t.name).strip().lower().startswith("switch"):
            labels, contents = {}, []
            for pr in t.params:
                nm = str(pr.name).strip()
                if nm.lower().startswith("option"):
                    labels[nm] = str(pr.value).strip()
                else:
                    contents.append(str(pr.value))
            for i, c in enumerate(contents, 1):
                m = FILE_RE.search(c)
                if m:
                    out.append((labels.get(f"option{i}", ""), norm_file(m.group(1))))
    if out:
        return out
    # <gallery>
    for tag in code.filter_tags(matches=lambda x: str(x.tag).lower() == "gallery"):
        for line in str(tag.contents).splitlines():
            line = line.strip()
            if not line:
                continue
            parts = line.split("|")
            fn = norm_file(parts[0])
            if IMG_EXT.search(fn):
                out.append((parts[1].strip() if len(parts) > 1 else "", fn))
    if out:
        return out
    for m in FILE_RE.finditer(raw):
        out.append(("", norm_file(m.group(1))))
    if out:
        return out
    s = raw.strip().splitlines()[0].strip() if raw.strip() else ""
    s = norm_file(s)
    if IMG_EXT.search(s):
        out.append(("", s))
    return out


def main():
    pages = [json.loads(l) for l in open("data/pages.jsonl")]
    ent_files = {}
    for p in pages:
        code = mw.parse(p["wikitext"] or "")
        for t in code.filter_templates(recursive=False):
            if str(t.name).strip().lower() in INFOBOX:
                for pr in t.params:
                    if str(pr.name).strip().lower() == "image":
                        fl = parse_image_param(str(pr.value))
                        seen, uniq = set(), []
                        for lab, f in fl:
                            if f not in seen:
                                seen.add(f); uniq.append((lab, f))
                        if uniq:
                            ent_files[p["title"]] = uniq[:6]
                break
    allfiles = sorted({f for v in ent_files.values() for _, f in v})
    print("entities with infobox images", len(ent_files), "distinct files", len(allfiles), flush=True)

    info = {}
    for i in range(0, len(allfiles), 40):
        batch = allfiles[i:i + 40]
        j = api(action="query", titles="|".join("File:" + f for f in batch), prop="imageinfo",
                iiprop="url|size|mime", iiurlwidth=360, iilimit=1, redirects=1)
        norm = {}
        for n in j.get("query", {}).get("normalized", []):
            norm[n["to"]] = n["from"]
        red = {r["to"]: r["from"] for r in j.get("query", {}).get("redirects", [])}
        for pg in j.get("query", {}).get("pages", {}).values():
            if "imageinfo" in pg:
                ii = pg["imageinfo"][0]
                title = pg["title"]
                keyname = title[5:]
                info[keyname] = {"t": ii.get("thumburl") or ii.get("url"), "o": ii.get("url"), "d": ii.get("descriptionurl"),
                                 "w": ii.get("width"), "h": ii.get("height")}
                orig = red.get(title)
                if orig:
                    info[orig[5:]] = info[keyname]
        if (i // 40) % 10 == 0:
            print("resolved", min(i + 40, len(allfiles)), "/", len(allfiles), flush=True)
        time.sleep(0.25)

    out, missing = {}, 0
    for t, fl in ent_files.items():
        L = []
        for lab, f in fl:
            r = info.get(f) or info.get(f.replace("_", " "))
            if r and r["t"]:
                L.append({"l": lab, **r})
            else:
                missing += 1
        if L:
            out[t] = L
    print("entities with resolved images", len(out), "unresolved files", missing, flush=True)

    # fallback: pageimages for entities without infobox images
    titles = [p["title"] for p in pages if "/Image Gallery" not in p["title"] and p["title"] not in out]
    got = 0
    for i in range(0, len(titles), 40):
        j = api(action="query", titles="|".join(titles[i:i + 40]), prop="pageimages", piprop="thumbnail|original|name", pithumbsize=360)
        for pg in j.get("query", {}).get("pages", {}).values():
            if "thumbnail" in pg:
                out[pg["title"]] = [{"l": "", "t": pg["thumbnail"]["source"], "o": pg.get("original", {}).get("source"),
                                     "d": "https://hunterxhunter.fandom.com/wiki/File:" + urllib.parse.quote(pg.get("pageimage", "").replace(" ", "_")),
                                     "w": pg.get("original", {}).get("width"), "h": pg.get("original", {}).get("height")}]
                got += 1
        time.sleep(0.25)
    print("fallback pageimages", got, "of", len(titles), flush=True)
    json.dump(out, open("data/images.json", "w"), ensure_ascii=False)
    print("TOTAL entities with image links", len(out))


main()
