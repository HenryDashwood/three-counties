"""Run against a temporary local server, a public URL or an offline file."""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


if len(sys.argv) > 1:
    url = sys.argv[1]
else:
    handler = partial(Handler, directory=str(Path(__file__).resolve().parents[1]))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1300, "height": 800})
    errors = []
    page.on("pageerror", lambda error: (errors.append(error), print(error)))
    page.on(
        "console",
        lambda msg: errors.append(msg.text[:350]) if msg.type == "error" else None,
    )
    # Keep optional third-party imagery out of the tests.
    page.route(
        "**/*",
        lambda route: (
            route.continue_()
            if route.request.url.startswith(url)
            or route.request.url.startswith("file:")
            else route.fulfill(status=204)
        ),
    )
    page.set_default_timeout(8000)
    page.goto(url)
    page.wait_for_function("document.querySelector('#countyPath').hasAttribute('d')")
    assert page.locator("#regionBtn").inner_text() == "Whole system"
    path = page.locator("#countyPath")
    initial = path.get_attribute("d")
    assert initial.count("L") > 500 and path.evaluate("p => p.getTotalLength()") > 1000
    page.click("#locationBtn")
    page.wait_for_function(
        "Array.from(document.querySelectorAll('#locator img')).every(img => img.naturalWidth > 0)"
    )
    assert page.is_visible("#britainMap") and page.is_visible("#northMap")
    page.click("#regional")
    assert page.locator("#dalesMap .passage").get_attribute("d").count("L") > 15000
    page.click("#localMap")
    page.wait_for_selector("#plan.on")
    page.click("#reset")
    page.click("#plus")
    page.wait_for_function(
        "d => document.querySelector('#countyPath').getAttribute('d') !== d",
        arg=initial,
    )
    page.mouse.move(600, 400)
    page.mouse.down()
    page.mouse.move(730, 480, steps=4)
    page.mouse.up()
    page.wait_for_selector("#ob:not(.on)")
    page.click("#reset")
    page.click("#options summary")
    page.uncheck("#borders")
    page.wait_for_selector("#counties", state="hidden")
    page.check("#borders")
    page.keyboard.press("Escape")
    page.click("#history")
    page.click("#chapterBtn")
    page.keyboard.press("Home")
    page.keyboard.press("Enter")
    assert page.inner_text("#year") == "1885"
    page.click("#play")
    page.click("#play")
    page.click("#trackBtn")
    page.get_by_role("option", name="Survey dates").click()
    assert page.inner_text("#year") == "1981"
    page.click("#pics")
    page.click("#nextphoto")
    assert page.inner_text("#counter") == "2 of 42"
    page.click("#exitphoto")
    page.click("#plans")
    page.click("#nextsheet")
    page.click("#sheets [data-dismiss]")
    page.click("#trace")
    assert page.get_attribute("#trace", "aria-pressed") == "true"
    page.set_viewport_size({"width": 390, "height": 830})
    page.click("#reset")
    page.click("#locationBtn")
    page.click("#national")
    page.click("#regional")
    assert page.is_visible("#dalesMap")
    page.keyboard.press("Escape")
    page.wait_for_selector("#locator", state="hidden")
    page.click("#jumpBtn")
    page.keyboard.type("Lanc")
    page.keyboard.press("Enter")
    assert "Lancaster" in page.inner_text("#jumpBtn")
    for button in ("plan", "side", "ob", "reset"):
        page.click("#" + button)
    assert not errors, errors
    print("Passed", url)
    browser.close()
