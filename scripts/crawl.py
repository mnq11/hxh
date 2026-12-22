#!/usr/bin/env python3
"""Crawl Hunterpedia (MediaWiki API) -> raw JSONL.
Stores wikitext, categories, outgoing links and image FILE NAMES only (no image download)."""
import json, sys, time, urllib.parse, urllib.request, os

BASE = "https://hunterxhunter.fandom.com/api.php"
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "HxH-reference-builder/1.0 (research; contact via site owner)"}


def api(**p):
    p["format"] = "json"
    url = BASE + "?" + urllib.parse.urlencode(p)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            time.sleep(2 * (i + 1))
    raise RuntimeError("failed " + url)


def all_titles(ns):
    titles, cont = [], {}
    while True:
        j = api(action="query", list="allpages", apnamespace=ns, aplimit=500, apfilterredir="nonredirects", **cont)
        titles += [p["title"] for p in j["query"]["allpages"]]
        if "continue" not in j:
            return titles
        cont = {"apcontinue": j["continue"]["apcontinue"]}


def fetch_batch(batch):
    res = {}
    cont = {}
    while True:
        j = api(action="query", titles="|".join(batch), prop="revisions|categories|links|images",
                rvprop="content", rvslots="main", cllimit="max", pllimit="max", imlimit="max", plnamespace=0, **cont)
        for pid, pg in j["query"]["pages"].items():
            r = res.setdefault(pg["title"], {"title": pg["title"], "pageid": pg.get("pageid"), "wikitext": None,
                                              "categories": [], "links": [], "images": []})
            if "revisions" in pg:
                r["wikitext"] = pg["revisions"][0]["slots"]["main"]["*"]
            r["categories"] += [c["title"] for c in pg.get("categories", [])]
            r["links"] += [l["title"] for l in pg.get("links", [])]
            r["images"] += [i["title"] for i in pg.get("images", [])]
        if "continue" not in j:
            return res
        cont = {k: v for k, v in j["continue"].items() if k != "continue"}


if __name__ == "__main__":
    ns0 = all_titles(0)
    cats = all_titles(14)
    json.dump({"ns0": ns0, "ns14": cats}, open(os.path.join(OUT, "titles.json"), "w"), ensure_ascii=False)
    print("titles", len(ns0), "cats", len(cats), flush=True)
    done = set()
    path = os.path.join(OUT, "pages.jsonl")
    if os.path.exists(path):
        for line in open(path):
            done.add(json.loads(line)["title"])
    todo = [t for t in ns0 if t not in done]
    with open(path, "a") as f:
        for i in range(0, len(todo), 25):
            b = todo[i:i + 25]
            for rec in fetch_batch(b).values():
                f.write(json.dumps(rec, ensure_ascii=False) + "\n")
            f.flush()
            if (i // 25) % 10 == 0:
                print("progress", i + len(b), "/", len(todo), flush=True)
            time.sleep(0.3)
    print("done", flush=True)
