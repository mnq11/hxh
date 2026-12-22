import json, random
from playwright.sync_api import sync_playwright
ents = json.load(open('/home/claude/site/data/entities.json'))
ids = list(ents); random.seed(7); sample = random.sample(ids, 220) + ['Gon Freecss','Meruem','Phantom Troupe','Chapter 1','Episode 1 (2011)','Volume 1','Hunter Association']
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width":1280,"height":900})
    pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    pg.on("console", lambda m: errs.append(("console", m.text)) if m.type=="error" else None)
    pg.goto("http://localhost:8765/index.html"); pg.wait_for_timeout(1200)
    bad = 0
    for i in sample:
        pg.evaluate("h => location.hash = h", "#/e/" + __import__('urllib.parse').parse.quote(i, safe=''))
        pg.wait_for_timeout(40)
        t = pg.inner_text("h1")
        if not t.strip(): bad += 1; print("EMPTY h1", i)
    print("entities checked", len(sample), "bad", bad)
    # list filters
    pg.goto("http://localhost:8765/index.html#/characters"); pg.wait_for_timeout(600)
    pg.select_option("#f_nen", "Conjuration"); pg.wait_for_timeout(300); print("Conjuration:", pg.inner_text("#cnt"))
    pg.select_option("#f_nen", ""); pg.select_option("#f_status", "dead"); pg.wait_for_timeout(300); print("dead:", pg.inner_text("#cnt"))
    pg.select_option("#f_status", ""); pg.select_option("#f_arc", "Chimera Ant arc"); pg.wait_for_timeout(300); print("chimera arc:", pg.inner_text("#cnt"))
    pg.fill("#f_q", "كيلوا"); pg.wait_for_timeout(300); print("search ar كيلوا:", pg.inner_text("#cnt"))
    # global search
    pg.fill("#q", "hisoka"); pg.wait_for_timeout(300); print("suggest:", pg.inner_text("#suggest")[:80].replace("\n"," | "))
    pg.fill("#q", "ميروم"); pg.wait_for_timeout(300); print("suggest ar:", pg.inner_text("#suggest")[:80].replace("\n"," | "))
    # every route
    for r in ["/story","/groups","/places","/items","/fauna","/cards","/nen","/world","/media","/media/episode","/media/episode1999","/media/volume","/media/arc:Chimera%20Ant%20arc","/more","/graph","/search/zoldyck"]:
        pg.goto("http://localhost:8765/index.html#"+r); pg.wait_for_timeout(350)
        print(r, "OK" if pg.query_selector("h1") else "NO H1")
    for a in ["Hunter Exam arc","Heavens Arena arc","Yorknew City arc","Greed Island arc","Chimera Ant arc","13th Hunter Chairman Election arc","Succession Contest arc"]:
        pg.goto("http://localhost:8765/index.html#/arc/"+a.replace(" ","%20")); pg.wait_for_timeout(250)
        print(a, pg.inner_text("h1")[:40])
    # mobile
    pg.set_viewport_size({"width":390,"height":800}); pg.goto("http://localhost:8765/index.html#/e/Kurapika"); pg.wait_for_timeout(500)
    pg.screenshot(path="/tmp/mobile.png")
    print("mobile scrollWidth", pg.evaluate("document.documentElement.scrollWidth"))
    b.close()
print("ERRORS:", errs[:10], len(errs))
