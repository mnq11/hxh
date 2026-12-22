#!/usr/bin/env python3
"""Export a compact dataset for the static site. Facts/fields/relations only (no article prose)."""
import json, re, os, sys, importlib.util, collections

sys.path.insert(0, "content"); sys.path.insert(0, "scripts"); import scope
def load(p, n):
    spec = importlib.util.spec_from_file_location(n, p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
A = load("content/arcs_world_ar.py", "aw")
C = load("content/chars_ar.py", "ch")
C2 = load("content/chars_ar2.py", "ch2")
C3 = load("content/chars_ar3.py", "ch3")
C.CHARS.update(C2.CHARS); C.CHARS.update(C3.CHARS)
CD = load("content/cards_ar.py", "cd")
MI = load("content/misc_ar.py", "mi")
CH = load("content/chapters_ar.py", "chp").CH

db = json.load(open("data/db.json"))
E, edges = db["entities"], db["edges"]
en = json.load(open("data/enriched.json"))
part, rels = en["participation"], en["relatives"]
meta = json.load(open("data/ep_meta.json"))

NEN_AR = {"Enhancement":"التعزيز","Transmutation":"التحويل","Emission":"الإطلاق","Conjuration":"التجسيد","Manipulation":"التحكّم","Specialization":"التخصّص"}
ARC_AR = {a:d["ar"] for a,d in json.load(open("site/data/content.json"))["arcs"].items()} if os.path.exists("site/data/content.json") else {}
def _fv(rec, k):
    v = rec["f"].get(k); return v["t"].replace("\n", " ").replace("*", "").strip() if v else ""
def auto_ar(rec):
    """Structured Arabic summary built only from infobox facts (no prose). Marked as auto in the UI."""
    ty, parts = rec["ty"], []
    if ty == "character":
        st = rec.get("st", "")
        sta = "حيّ" if st.startswith("Alive") else "متوفى" if st.startswith("Deceased") else "غير معروف"
        parts.append("شخصية %s." % ("غير مسمّاة" if "Unnamed Characters" in rec["c"] else "ثانوية"))
        occ, aff = _fv(rec, "occupation"), _fv(rec, "affiliation")
        if occ: parts.append("المهنة/الدور: %s." % occ)
        if aff: parts.append("الانتماء: %s." % aff)
        parts.append("الحالة: %s." % sta)
        if rec.get("nen") and rec["nen"] in NEN_AR: parts.append("نوع النن: %s." % NEN_AR[rec["nen"]])
        if rec.get("arcs"): parts.append("تظهر في: %s." % "، ".join(ARC_AR.get(a, a) for a in rec["arcs"]))
        md = _fv(rec, "manga debut")
        if md: parts.append("أول ظهور في المانغا: %s." % md)
    elif ty == "location":
        li = _fv(rec, "located in"); md = _fv(rec, "manga debut")
        parts.append("مكان في عالم القصة.")
        if li: parts.append("يقع في: %s." % li)
        if md: parts.append("أول ظهور في المانغا: %s." % md)
    elif ty == "group":
        stt = _fv(rec, "status"); md = _fv(rec, "manga debut")
        parts.append("منظمة أو مجموعة في القصة.")
        if stt: parts.append("الحالة: %s." % stt)
        if md: parts.append("أول ظهور: %s." % md)
    elif ty == "fauna":
        li = _fv(rec, "located in"); aka = _fv(rec, "also known as"); md = _fv(rec, "manga debut")
        parts.append("كائن حي في عالم القصة.")
        if aka: parts.append("يُعرف أيضاً بـ: %s." % aka)
        if li: parts.append("موطنه: %s." % li)
        if md: parts.append("أول ظهور: %s." % md)
    elif ty == "item":
        cl = _fv(rec, "classification"); ub = _fv(rec, "used by"); md = _fv(rec, "manga debut")
        parts.append("عنصر أو مفهوم في القصة.")
        if cl: parts.append("التصنيف: %s." % cl)
        if ub: parts.append("يستخدمه: %s." % ub)
        if md: parts.append("أول ظهور: %s." % md)
    elif ty == "card":
        ct, no, rk, tr = _fv(rec, "type"), _fv(rec, "number"), _fv(rec, "rank"), _fv(rec, "transform")
        parts.append("بطاقة من بطاقات لعبة جزيرة الطمع.")
        if no: parts.append("رقمها: %s." % no)
        if rk: parts.append("رتبتها: %s." % rk)
        if ct: parts.append("نوع الخانة: %s." % ct)
        if tr: parts.append("قيمة التحويل: %s." % tr)
    else:
        return None
    return " ".join(parts) if len(parts) > 1 else None

_WT = {}
for _l in open("data/pages.jsonl", encoding="utf-8"):
    _d = json.loads(_l)
    if _d["title"].endswith("(G.I card)") or re.match(r"Episode \d+ \(2011\)$", _d["title"]): _WT[_d["title"]] = _d["wikitext"]
HIDE_CATS = re.compile(r"^(Image Gallery|Articles without pictures|Unofficially Titled Articles|Featured|Articles needing review|"
                       r"Pages with broken file links|Article stubs|Appearance Templates|Gallery Templates|GallerySwitch|Blog posts|"
                       r"Characters without officially translated names|Characters with unconfirmed gender|Content)$")
IMG_BASE = "https://static.wikia.nocookie.net/hunterxhunter/images/"
def _imgs():
    # links only (thumbnail path on the wiki's own CDN + label); nothing is downloaded or hosted
    raw = json.load(open("data/images.json")) if os.path.exists("data/images.json") else {}
    out = {}
    for t, L in raw.items():
        r = []
        for i in L[:6]:
            u = i["t"]
            if not u.startswith(IMG_BASE): continue
            if re.search(r"WSJ|Jump|1999", i.get("l", ""), re.I): continue      # magazine covers and the 1999 anime are not in scope
            r.append({"l": i.get("l", ""), "t": u[len(IMG_BASE):]})
        if r: out[t] = r
    return out
IMGS = _imgs()
KEEP_FIELDS = {"name", "kana", "rōmaji", "romaji", "kanji", "japanese voice", "english voice", "manga debut", "anime debut",
               "game debut", "novel debut", "gender", "age", "height", "weight", "birthday", "eyes", "hair", "blood", "status", "race",
               "affiliation", "previous affiliation", "occupation", "previous occupation", "abilities", "natural abilities",
               "relatives", "also known as", "type", "classification", "leader", "members", "base of operations", "affiliations",
               "located in", "controlled by", "inhabitants", "capital", "fauna", "flora", "resources", "owned by", "used by",
               "created by", "ability", "price", "primary ability", "chapter", "page length", "release date", "arc", "volume number",
               "volume name", "anime", "episode", "air date", "english air date", "adapted", "episode title", "opening song",
               "ending song", "story romaji title", "story kana title", "number", "rank", "transform", "volume title",
               "volume romaji title", "volume kanji title", "volume number", "previous volume", "next volume", "alias"}

def trim(s, n=600):
    s = s or ""
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"

out_e = {}
for t, e in E.items():
    if "/Image Gallery" in t or t.endswith("/Image Gallery") or "/Image_Gallery" in t:
        continue
    typ = e["type"] or ("arc" if t.endswith(" arc") else "page")
    if scope.out_of_scope(t, typ, e["categories"]):
        continue
    fields = {}
    for k, v in e["fields"].items():
        if k in KEEP_FIELDS and k not in scope.DROP_FIELDS and v["text"]:
            fields[k] = {"t": trim(v["text"]), "l": v["links"][:30]}
    cats = [c for c in e["categories"] if not HIDE_CATS.match(c)]
    rec = {"id": t, "ty": typ, "u": e["url"], "c": cats[:25], "f": fields, "ni": e["n_images"],
           "h": [h for h in e["sections"] if h][:30] if typ in ("arc", "page") else []}
    if e.get("nen_type"): rec["nen"] = e["nen_type"]
    if e.get("status"): rec["st"] = trim(e["status"], 60)
    if t in part: rec["arcs"] = part[t]
    if t in meta: rec.update({k: v for k, v in meta[t].items() if v is not None and k not in ("date", "air", "aired", "released", "pages", "jump", "song", "op", "ed")})
    if t in C.CHARS:
        ar, role, txt = C.CHARS[t]; rec["ar"] = {"n": ar, "r": role, "t": txt}
    if t in C.GROUPS:
        ar, txt = C.GROUPS[t]; rec["ar"] = {"n": ar, "r": "منظمة / مجموعة", "t": txt}

    if "ar" not in rec:
        a = auto_ar(rec)
        if a: rec["as"] = a
    if t in CD.CARDS:
        an, tx = CD.CARDS[t]
        num = _fv(rec, "number"); rk = _fv(rec, "rank")
        if not (num and rk):
            w = _WT.get(t, "")
            m1 = re.search(r"\|\s*Number\s*=\s*(?:<nowiki>#</nowiki>)?\s*(#?[-\d]+)", w); m2 = re.search(r"\|\s*Rank\s*=\s*(\S+)", w)
            num = num or (("#" + m1.group(1).lstrip("#")) if m1 else ""); rk = rk or (m2.group(1) if m2 else ""); rk = "" if rk == "N/A" else rk
        kind = "بطاقة خانة مخصّصة" if typ == "card" else "بطاقة في لعبة جزيرة الطمع"
        meta = " · ".join(x for x in (("الرقم " + num) if num else "", ("الرتبة " + rk) if rk else "") if x)
        rec["ar"] = {"n": an, "r": kind + (" · " + meta if meta else ""), "t": tx}
        rec.pop("as", None)
    if t in MI.MISC and "ar" not in rec:
        an, rl, tx = MI.MISC[t]
        rec["ar"] = {"n": an, "r": rl, "t": tx}
        rec.pop("as", None)
    if typ == "chapter":
        cn = _fv(rec, "chapter")
        if cn in CH:
            vol = _fv(rec, "volume number"); arc = _fv(rec, "arc"); nm = _fv(rec, "name")
            lab = ("الفصل " + cn) if cn.isdigit() else ("الفصل الخاص " + cn)
            rl = lab + (" · المجلد " + vol if vol else "") + (" · " + ARC_AR.get(arc, arc) if arc else "")
            rec["ar"] = {"n": lab + (" — " + nm if nm else ""), "r": rl, "t": CH[cn]}
            rec.pop("as", None)
    if typ == "episode":
        w = _WT.get(t, "")
        adp = re.findall(r"\|\s*Adapted(?:\s*\d*)?\s*=\s*\[\[Chapter (\d+)\]\]", w)
        if adp:
            en = _fv(rec, "episode"); ttl = _fv(rec, "episode title"); arc = _fv(rec, "arc")
            nums = sorted({int(x) for x in adp})
            rng = (str(nums[0]) if len(nums) == 1 else "%d–%d" % (nums[0], nums[-1]))
            lines = []
            for n in nums:
                tx = CH.get(str(n))
                if tx: lines.append("ف" + str(n) + ": " + tx)
            rec["ar"] = {"n": "الحلقة " + en + (" — " + ttl if ttl else ""),
                         "r": "حلقة من مسلسل 2011 · " + ARC_AR.get(arc, arc) + " · تقتبس " + ("الفصل " if len(nums) == 1 else "الفصول ") + rng,
                         "t": "تقتبس هذه الحلقة " + ("الفصل " if len(nums) == 1 else "الفصول ") + rng + " من المانغا. ملخّص الأحداث بحسب الفصول المقتبسة:\n" + "\n".join(lines)}
            rec["ar"]["auto"] = 1
            rec["adapted"] = nums
            rec.pop("as", None)
        elif re.search(r"\|\s*Adapted\s*=\s*Filler \(Recap\)", w):
            en = _fv(rec, "episode"); ttl = _fv(rec, "episode title"); arc = _fv(rec, "arc")
            rec["ar"] = {"n": "الحلقة " + en + (" — " + ttl if ttl else ""), "r": "حلقة ملخِّصة (Recap) · " + ARC_AR.get(arc, arc),
                         "t": "حلقة ملخِّصة لا تقتبس فصولاً جديدة؛ تستعرض أحداث " + ARC_AR.get(arc, arc) + " حتى هذه النقطة.", "auto": 1}
    if t in IMGS:
        rec["im"] = IMGS[t]
    out_e[t] = rec

# --- volumes: auto summary from chapter records ---
_vol = collections.defaultdict(list)
for _t, _r in out_e.items():
    if _r["ty"] == "chapter":
        _v = _fv(_r, "volume number"); _c = _fv(_r, "chapter")
        if _v != "" and _c.isdigit(): _vol[_v].append((int(_c), _fv(_r, "arc")))
for _t, _r in out_e.items():
    if _r["ty"] != "volume": continue
    _v = _fv(_r, "volume number"); L = sorted(_vol.get(_v, []))
    ttl = _fv(_r, "volume title")
    if L:
        arcs = []
        for _, a in L:
            if a and a not in arcs: arcs.append(a)
        txt = "يضم المجلد %s الفصول %d–%d (%d فصلاً)" % (_v, L[0][0], L[-1][0], len(L)) + (" ويغطي: " + "، ".join(ARC_AR.get(a, a) for a in arcs) if arcs else "") + "."
    else:
        txt = "مجلد خاص (%s) يضم مادة خارج تسلسل الفصول المرقّمة." % (ttl or _v)
    _r["ar"] = {"n": "المجلد " + _v + (" — " + ttl if ttl else ""), "r": "مجلد المانغا", "t": txt, "auto": 1}

titles = set(out_e)
out_edges = []
for ed in edges:
    if ed["from"] in titles and ed["to"] in titles:
        out_edges.append([ed["from"], ed["to"], ed["rel"]])
for r in rels:
    if r["from"] in titles and r["to"] in titles:
        out_edges.append([r["from"], r["to"], "relative:" + r["label"]])
# drop plain 'relative' duplicates when a labelled one exists
lab = {(a, b) for a, b, r in out_edges if r.startswith("relative:")}
out_edges = [e for e in out_edges if not (e[2] == "relative" and (e[0], e[1]) in lab)]
seen, uniq = set(), []
for e in out_edges:
    k = tuple(e)
    if k not in seen: seen.add(k); uniq.append(e)

content = {"arcs": {k: v for k, v in A.ARCS.items()}, "nen_types": A.NEN_TYPES, "nen_basics": A.NEN_BASICS,
           "nen_applied": A.NEN_APPLIED, "nen_rules": A.NEN_RULES, "world": A.WORLD, "timeline": A.TIMELINE,
           "overview": A.STORY_OVERVIEW}
os.makedirs("site/data", exist_ok=True)
json.dump(out_e, open("site/data/entities.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(uniq, open("site/data/edges.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(content, open("site/data/content.json", "w"), ensure_ascii=False, separators=(",", ":"))
tc = collections.Counter(r["ty"] for r in out_e.values())
print(tc, len(uniq))
for f in os.listdir("site/data"):
    print(f, os.path.getsize("site/data/" + f) // 1024, "KB")
