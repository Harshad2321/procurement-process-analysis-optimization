import csv
import sys
import threading

sys.path.insert(0, ".")
from app.server import Handler, ReviewServer

srv = ReviewServer(("127.0.0.1", 0), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
Handler.log_message = lambda *args: None
import os

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        channel=os.getenv("CHANNEL", "msedge") or None, headless=True
    )
    p = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.set_default_timeout(10000)
    p.goto(f"http://127.0.0.1:{srv.server_port}")

    def ready():
        p.wait_for_selector("#export:enabled")
        assert "Unable" not in p.inner_text("#result")

    def visit(i):
        if p.is_visible("#workspace"):
            p.select_option("#workspace", index=i)
        else:
            p.click(f'[data-nav="{i}"]')
        ready()

    def click(selector):
        p.locator(selector).first.click()
        ready()

    ready()
    for i in range(13):
        visit(i)
        p.screenshot(path=f"data/desktop{i}.png", full_page=True)
        if i in [0, 2, 10]:
            p.screenshot(path="docs/view" + str(i) + ".png")
        with p.expect_download() as dl:
            p.click("#export")
        with dl.value.path().open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.DictReader(stream))
            assert rows and rows[0]["selection"] == "{}"
            if i == 10:
                assert len(rows) == 4 and round(float(rows[0]["grouped_npv"])) == -23575
            if i == 9:
                assert len(rows) == 50 and len({r["id"] for r in rows}) == 50
        print(i, flush=True)
    visit(0)
    click("[data-prior=pin]")
    click(".bar")
    assert "34,150" in p.inner_text("#result")
    click("tr[data-i]")
    click("tr[data-i]")
    p.wait_for_selector("article table")
    p.click("#close")
    click("#reset")
    click('[data-move="50"]')
    click("[data-sort=edits]")
    p.fill("#search input", "4508056684_00001")
    p.press("#search input", "Enter")
    ready()
    assert "4508056684_00001" in p.inner_text("#result")
    click("#reset")
    visit(2)
    p.locator("path[data-edge]").first.press("Enter")
    ready()
    assert p.inner_text("h1") == "Case ledger"
    click("#reset")
    visit(3)
    click("tr[data-i]")
    assert p.locator(".path").count()
    click("#reset")
    visit(4)
    click("tr[data-i]")
    assert p.locator("#chips").count()
    click("#reset")
    visit(10)
    assert "18,096" in p.inner_text("#cash")
    p.locator(".inputs input").nth(6).fill("50")
    assert "826" in p.inner_text("#cash") and "10,130" in p.inner_text("#cash")
    p.locator(".inputs input").nth(14).fill("8.5")
    assert p.is_enabled("#export")
    p.select_option("[data-f=category]", "Trading products (old structure)")
    ready()
    assert "4,434" in p.inner_text("#cash")
    click("#reset")
    click('[data-preset="3"]')
    p.locator(".inputs input").first.fill("-1")
    assert p.is_disabled("#export")
    click("#reset")
    visit(1)
    for field, value in [("start", "2018-01-01"), ("end", "2018-01-31")]:
        p.fill("[data-f=" + field + "]", value)
        p.press("[data-f=" + field + "]", "Tab")
        ready()
    assert "55.3%" in p.inner_text("#result")
    click("[data-prior=pin]")
    for field, value in [("end", "2018-02-28"), ("start", "2018-02-01")]:
        p.fill("[data-f=" + field + "]", value)
        p.press("[data-f=" + field + "]", "Tab")
        ready()
    assert "58.3%" in p.inner_text("#result") and "19,926" in p.inner_text("#result")
    click("#reset")
    p.select_option("[data-f=route]", "Consignment")
    ready()
    assert "0 eligible" in p.inner_text("#result")
    click("#reset")
    for i, name, count in [
        (7, "Gap above 1", "214"),
        (8, "Clear before or without GR", "655"),
    ]:
        visit(i)
        click('td button:text-is("' + name + '")')
        assert count in p.inner_text(".kpis")
        click("#reset")
    visit(1)
    p.select_option("#dimension", "company")
    ready()
    p.fill("[data-f=start]", "2025-01-01")
    p.press("[data-f=start]", "Tab")
    p.wait_for_selector("#result .call")
    assert "No items" in p.inner_text("#result")
    click("#reset")
    p.set_viewport_size({"width": 390, "height": 850})
    visit(0)
    for i in range(13):
        visit(i)
        p.screenshot(path=f"data/mobile{i}.png", full_page=True)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), i
    p.route("**/api/summary*", lambda route: route.abort(), times=1)
    p.select_option("#workspace", index=0)
    click("#retry")
    assert not errors, errors
    browser.close()
    print("Browser smoke passed")
