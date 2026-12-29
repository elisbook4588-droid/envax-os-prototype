"""Real local integration. Default: login + stock only. --sell writes a fictitious sale."""
from pathlib import Path
from argparse import ArgumentParser
from urllib.parse import urlsplit
import re
import sys

from playwright.sync_api import sync_playwright, expect

CORE = "http://127.0.0.1:18000"
POS = "http://127.0.0.1:5173"
SKU = "ENVAX-LOCAL-VASO-7OZ"


def run(page, sell):
    page.set_default_timeout(45000)
    page.context.route("**/*", lambda route: route.continue_() if
                       urlsplit(route.request.url).netloc in ("127.0.0.1:18000", "127.0.0.1:5173")
                       else route.abort())
    page.on("response", lambda r: print(r.request.method, urlsplit(r.url).path, r.status, flush=True)
            if "/api/v1/" in r.url or r.url.endswith("/login") else None)
    page.goto(CORE + "/login")
    page.locator("input[type=email]").fill("pos-integration@envax.local")
    env = Path(__file__).resolve().parents[2] / "ENVAX-CORE-WORKTREE/core-concept-test/.env"
    password = next(row.partition("=")[2].strip().strip("\"'") for row in env.read_text(
        encoding="utf-8-sig").splitlines() if row.startswith("ENVAX_LOCAL_POS_PASSWORD="))
    page.locator("input[type=password]").fill(password)
    with page.expect_response(lambda r: r.url == CORE + "/login" and r.request.method == "POST") as login:
        page.locator("button[type=submit]").click()
    assert login.value.status in (200, 302, 303)
    with page.expect_response(POS + "/api/v1/session") as session:
        page.goto(POS)
    assert session.value.status == 200
    expect(page.get_by_text("Core: POS Integration Local (FICTICIO)", exact=True)).to_be_visible(timeout=30000)

    def lookup():
        page.locator("#core-product-sku").fill(SKU)
        with page.expect_response("**/balance") as balance:
            page.locator(".core-product-lookup button").click()
        assert balance.value.status == 200
        available = int(balance.value.json()["balance"]["available"])
        expect(page.locator(".core-product-lookup-result")).to_contain_text(f"{available} disponibles")
        print("stock", available, flush=True)
        return available

    before = lookup()
    if not sell:
        return
    assert before == 25, "Expected pristine local fixture"
    nav = page.locator("aside.sidebar")
    nav.get_by_role("button", name="Caja básica").click()
    page.get_by_label("Base de apertura").fill("50000")
    with page.expect_response(POS + "/api/v1/cash/sessions/open") as opened:
        page.get_by_role("button", name="Abrir caja", exact=True).click()
    assert opened.value.status == 201
    print("cash_session_id", opened.value.json()["session_id"], flush=True)
    expect(page.get_by_text(re.compile(r"Caja Core #\d+ abierta"))).to_be_visible()
    nav.get_by_role("button", name="POS", exact=True).click()
    page.get_by_placeholder("Consumidor final o ID cliente").fill("ENVAX-LOCAL-001")
    product = page.locator(".product-card").filter(has_text="7 oz integración (FICTICIO)")
    product.click()
    product.click()
    page.locator("button.primary:has-text('Cobrar')").click()
    page.get_by_label("Efectivo recibido").fill("9000")
    with page.expect_response(POS + "/api/v1/sales", timeout=90000) as sale:
        page.get_by_role("button", name="Confirmar venta", exact=True).click()
    assert sale.value.status == 201
    result = sale.value.json()
    assert result["status"] == "completed" and result["total_amount"] == 9000
    print("sale_id", result["sale_id"], "total", result["total_amount"], flush=True)
    expect(page.get_by_text("Venta Core " + result["sale_number"])).to_be_visible()
    page.reload()
    assert lookup() == before - 2


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--sell", action="store_true")
    args = parser.parse_args()
    if not __debug__:
        sys.exit("Assertions are required")
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            run(browser.new_page(service_workers="block", viewport={"width": 1440, "height": 900}), args.sell)
        except Exception as exc:
            # Never echo credential-bearing Playwright call logs.
            tb = exc.__traceback__
            while tb and tb.tb_frame.f_code.co_name != "run":
                tb = tb.tb_next
            sys.exit(f"{type(exc).__name__}, line {tb.tb_lineno if tb else '?'}")
        finally:
            browser.close()
