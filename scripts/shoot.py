import sys, asyncio
from playwright.sync_api import sync_playwright
routes = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width":1280,"height":900})
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("console:"+m.text) if m.type=="error" else None)
    for i,r in enumerate(routes):
        pg.goto("http://localhost:8765/index.html#"+r); pg.wait_for_timeout(1500)
        pg.screenshot(path=f"/tmp/shot{i}.png", full_page=False)
        print(r, "->", pg.title(), "| h1:", pg.inner_text("h1")[:60] if pg.query_selector("h1") else None)
    print("ERRORS:", errs)
    b.close()
