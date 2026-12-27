"""Playwright smoke test for the self-contained build. Run python test/smoke.py."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"]
    )
    page = browser.new_page(viewport={"width": 900, "height": 530}, has_touch=True)
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.context.set_offline(True)
    page.set_content((Path(__file__).resolve().parents[1] / "index.html").read_text("utf8"))
    page.wait_for_function("document.fonts.status === 'loaded'")
    page.locator('[data-weapon="2"]').tap()
    assert page.locator('[data-weapon="2"]').get_attribute("aria-pressed") == "true"
    page.keyboard.press("h")
    assert page.locator("#title").text_content() == "Điều khiển"
    page.keyboard.press("Escape")
    page.locator('[data-act="start"]').tap()
    page.wait_for_function('!document.querySelector("#notice").textContent')
    page.locator('[data-key="special"]').tap()
    page.wait_for_function('document.querySelector(".player .meta span").textContent.endsWith("s")')
    page.keyboard.press("Escape")
    assert page.locator("#title").text_content() == "Tạm dừng"
    page.locator('#options [data-act="home"]').tap()
    assert page.locator("#menu").is_visible()
    assert not errors, errors
    browser.close()
    print("Offline browser test passed.")
