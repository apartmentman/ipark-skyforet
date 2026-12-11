"""스카이포레 라이브 반영 전 로컬 검수 스크린샷

    cd repos/ipark-skyforet
    python3 -m http.server 8124 &
    LD_LIBRARY_PATH=/workspace/.chrome-libs/usr/lib/x86_64-linux-gnu python3 shot_check.py
"""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8124/index.html"
OUT = "../../downloads/skyforet-check/"
problems = []


def watch(page, label):
    page.on("console", lambda m: problems.append(f"[{label}] console.{m.type}: {m.text}")
            if m.type == "error" else None)
    page.on("pageerror", lambda e: problems.append(f"[{label}] pageerror: {e}"))
    page.on("requestfailed", lambda r: problems.append(f"[{label}] requestfailed: {r.url}"))


def scroll_to(page, sel, offset):
    page.evaluate(
        """([sel, off]) => {
            document.documentElement.style.scrollBehavior = 'auto';
            const el = document.querySelector(sel);
            window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - off));
        }""", [sel, offset])
    page.wait_for_timeout(700)


def img_report(page, label):
    info = page.evaluate("""() => {
        const out = [];
        document.querySelectorAll('img').forEach(img => {
            const r = img.getBoundingClientRect();
            out.push({src: img.currentSrc.split('/').pop(), ok: img.complete && img.naturalWidth > 0,
                      nw: img.naturalWidth, w: Math.round(r.width), h: Math.round(r.height)});
        });
        return out;
    }""")
    for i in info:
        print(f"  [{label}] img {i['src']} ok={i['ok']} nat={i['nw']} box={i['w']}x{i['h']}")
        if not i["ok"]:
            problems.append(f"[{label}] image failed: {i['src']}")


def layout_report(page, label):
    info = page.evaluate("""() => ({
        vw: innerWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        docH: document.documentElement.scrollHeight,
        footAdmin: (function(){const e=document.querySelector('.foot-admin');
            if(!e) return null; const r=e.getBoundingClientRect();
            const cs=getComputedStyle(e);
            return {text:e.textContent.trim(), color:cs.color, size:cs.fontSize,
                    w:Math.round(r.width), h:Math.round(r.height)};})()
    })""")
    print(f"[{label}] layout: {info}")
    if info["overflowX"] > 0:
        problems.append(f"[{label}] horizontal overflow {info['overflowX']}px")


with sync_playwright() as p:
    b = p.chromium.launch()

    pg = b.new_page(viewport={"width": 1440, "height": 900})
    watch(pg, "pc")
    pg.goto(URL, wait_until="networkidle")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(1200)
    layout_report(pg, "pc")
    pg.screenshot(path=OUT + "pc-01-hero.png")
    pg.click(".evt-close2")
    pg.wait_for_timeout(400)

    # lazy 이미지 모두 로드시키기
    for sel in ["#premium", ".prod", "#gallery", "#location", "#outline", "#register"]:
        scroll_to(pg, sel, 90)
    pg.wait_for_timeout(900)

    scroll_to(pg, ".prod", 90)
    pg.screenshot(path=OUT + "pc-02-premium-prod.png")
    scroll_to(pg, "#gallery", 70)
    pg.screenshot(path=OUT + "pc-03-gallery.png")
    pg.evaluate("window.scrollBy(0, 560)")
    pg.wait_for_timeout(600)
    pg.screenshot(path=OUT + "pc-04-gallery-grid.png")
    scroll_to(pg, "#location", 70)
    pg.screenshot(path=OUT + "pc-05-location.png")
    scroll_to(pg, "footer", 0)
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + "pc-06-footer.png")
    img_report(pg, "pc")
    pg.evaluate("""() => {document.documentElement.style.scrollBehavior='auto';
        document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'));
        window.scrollTo(0,0);}""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + "pc-full.png", full_page=True)
    pg.close()

    m = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                   is_mobile=True, has_touch=True)
    watch(m, "mobile")
    m.goto(URL, wait_until="networkidle")
    m.evaluate("document.fonts.ready")
    m.wait_for_timeout(1200)
    layout_report(m, "mobile")
    m.screenshot(path=OUT + "mo-01-hero.png")
    m.tap(".evt-close2")
    m.wait_for_timeout(400)
    for sel in ["#premium", ".prod", "#gallery", "#location"]:
        scroll_to(m, sel, 60)
        m.wait_for_timeout(500)
    scroll_to(m, ".prod", 70)
    m.screenshot(path=OUT + "mo-02-prod.png")
    scroll_to(m, "#gallery", 60)
    m.screenshot(path=OUT + "mo-03-gallery.png")
    m.evaluate("window.scrollBy(0, 700)")
    m.wait_for_timeout(500)
    m.screenshot(path=OUT + "mo-04-gallery-tiles.png")
    scroll_to(m, "#location", 60)
    m.screenshot(path=OUT + "mo-05-location.png")
    scroll_to(m, "footer", 0)
    m.wait_for_timeout(400)
    m.screenshot(path=OUT + "mo-06-footer.png")
    img_report(m, "mobile")
    m.close()

    b.close()

print("problems:", len(problems))
for pr in problems:
    print(" -", pr)
print("done")
raise SystemExit(1 if problems else 0)
