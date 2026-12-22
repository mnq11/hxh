import base64, json
from playwright.sync_api import sync_playwright
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1280,"height":900})
    pg.on("pageerror",lambda e:errs.append(str(e)))
    mode={"ok":True}
    def h(route):
        if mode["ok"]: route.fulfill(status=200,content_type="image/png",body=PNG)
        else: route.abort()
    pg.route("**/static.wikia.nocookie.net/**",h)
    pg.goto("http://localhost:8765/index.html#/characters"); pg.wait_for_timeout(1500)
    print("cards with img:", pg.evaluate("document.querySelectorAll('.card .avatar.has-img img').length"), "of", pg.evaluate("document.querySelectorAll('.card').length"))
    src=pg.evaluate("document.querySelector('.card img')?.src"); print("thumb src:", src)
    pg.goto("http://localhost:8765/index.html#/e/Killua%20Zoldyck"); pg.wait_for_timeout(800)
    print("tabs:", pg.evaluate("[...document.querySelectorAll('.imgtabs button')].map(b=>b.textContent)"))
    print("img src:", pg.evaluate("document.querySelector('.imgslot img').src"))
    pg.click(".imgtabs button:nth-child(3)"); pg.wait_for_timeout(200)
    print("after tab:", pg.evaluate("document.querySelector('.imgslot img').src"), pg.evaluate("document.querySelector('.imgslot .full').href"), pg.evaluate("document.querySelector('.imgslot .fp').href"))
    pg.screenshot(path="/tmp/ent_img.png")
    # failure path
    mode["ok"]=False
    pg.goto("http://localhost:8765/index.html#/e/Gon%20Freecss"); pg.wait_for_timeout(1500)
    print("failed class:", pg.evaluate("document.querySelector('.imgslot').classList.contains('failed')"), "| fail text visible:", pg.evaluate("getComputedStyle(document.querySelector('.imgslot .fail')).display"))
    pg.goto("http://localhost:8765/index.html#/characters"); pg.wait_for_timeout(1500)
    print("cards img remaining after failure:", pg.evaluate("document.querySelectorAll('.card .avatar.has-img').length"))
    pg.screenshot(path="/tmp/list_fail.png")
    # noimg flag
    pg.goto("http://localhost:8765/index.html?noimg#/characters"); pg.wait_for_timeout(1000)
    print("noimg imgs:", pg.evaluate("document.querySelectorAll('.card img').length"))
    b.close()
print("page errors:",errs)
