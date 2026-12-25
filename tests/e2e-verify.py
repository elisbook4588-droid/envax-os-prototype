"""Cross-platform Playwright E2E verification for ENVAX OS v0.26.

Usage:
  python tests/e2e-verify.py --url http://127.0.0.1:4173/ --out-dir ./test-results --check-offline
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, Page


def assert_no_horizontal_overflow(page: Page, label: str) -> None:
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })"
    )
    if metrics["scrollWidth"] > metrics["clientWidth"] + 2:
        raise AssertionError(
            f"Horizontal overflow on {label}: scrollWidth={metrics['scrollWidth']} > clientWidth={metrics['clientWidth']}"
        )


def run_suite(url: str, out_dir: Path, check_offline: bool) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    page_errors: list[str] = []
    console_errors: list[str] = []
    failed_requests: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )
        page.on(
            "response",
            lambda resp: failed_requests.append(f"{resp.status} {resp.url}")
            if resp.status >= 400 and "favicon" not in resp.url
            else None,
        )
        page.on("dialog", lambda dialog: dialog.accept("Carrito espera"))

        # 1. Initial load & title
        print(f"[1/10] Loading {url}")
        resp = page.goto(url, wait_until="networkidle")
        assert resp is not None and resp.status == 200, f"HTTP status error: {resp}"
        title = page.title()
        assert "v0.26" in title or "ENVAX OS" in title, f"Unexpected title: {title}"
        assert page.locator("header").is_visible(), "Header not visible"
        assert_no_horizontal_overflow(page, "desktop-initial")
        page.screenshot(path=str(out_dir / "01-desktop-pos-initial.png"), full_page=True)

        # 2. Open cash register (Caja básica)
        print("[2/10] Opening cash register (Caja 1, Ana, base 10000)")
        page.locator("aside").get_by_role("button", name="Caja básica").click()
        page.locator("label:has-text('Base de apertura') input").fill("10000")
        page.get_by_role("button", name="Abrir caja").click()
        assert "Caja abierta" in page.locator(".content").inner_text()
        assert "10.000" in page.locator(".content").inner_text()

        # 3. POS cash sale + change
        print("[3/10] Executing POS cash sale with change")
        page.locator("aside").get_by_role("button", name="POS").click()
        page.locator(".product").first.click()  # Vaso 7 oz = 4500
        page.get_by_role("button", name="Completar saldo").click()
        page.locator("label:has-text('Efectivo recibido') input").fill("10000")
        page.get_by_role("button", name="Confirmar cobro").click()
        notice_text = page.locator(".notice").inner_text()
        assert "5.500" in notice_text, f"Expected change $5.500, got: {notice_text}"

        # 4. Reload persistence check
        print("[4/10] Checking persistence after reload")
        page.reload(wait_until="networkidle")
        page.locator("aside").get_by_role("button", name="Historial y tickets").click()
        history_text = page.locator(".content").inner_text()
        assert "#1" in history_text, f"Sale #1 did not persist after reload: {history_text}"

        # 5. Park and resume cart
        print("[5/10] Testing suspended cart (park + resume)")
        page.locator("aside").get_by_role("button", name="POS").click()
        page.locator(".product").nth(1).click()  # Envase triangular 12000
        page.get_by_role("button", name="Suspender carrito").click()
        resume_btn = page.get_by_role("button", name="Recuperar Carrito espera")
        assert resume_btn.is_visible(), "Suspended cart button not visible"
        resume_btn.click()
        assert "12.000" in page.locator(".total").inner_text()

        # 6. Mixed payment (Efectivo + Nequi)
        print("[6/10] Testing mixed payment (Efectivo + Nequi)")
        page.locator(".payment input[type='number']").first.fill("2000")
        page.get_by_role("button", name="Agregar medio").click()
        payment_blocks = page.locator(".payment")
        payment_blocks.nth(1).locator("select").select_option("Nequi")
        payment_blocks.nth(1).get_by_role("button", name="Completar saldo").click()
        payment_blocks.nth(1).locator("label:has-text('Referencia') input").fill("NEQ-E2E-001")
        payment_blocks.nth(1).locator("input[type='checkbox']").check()
        page.locator("label:has-text('Efectivo recibido') input").fill("2000")
        page.get_by_role("button", name="Confirmar cobro").click()
        assert "Venta registrada" in page.locator(".notice").inner_text()

        # 7. Order reservation + settlement
        print("[7/10] Testing order reservation (WhatsApp)")
        page.locator("aside").get_by_role("button", name="Pedidos").click()
        page.locator("label:has-text('Cliente') input").first.fill("Cliente E2E")
        page.locator("section.panel").first.locator("input[type='number']").first.fill("2")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Cliente E2E" in page.locator(".content").inner_text()
        assert "Reservado" in page.locator(".content").inner_text()

        # 8. Treasury, X report, and inventory projection
        print("[8/10] Testing treasury X report, inventory table, and legacy iframe")
        page.locator("aside").get_by_role("button", name="Tesorería y devoluciones").click()
        assert "Informe X" in page.locator(".content").inner_text()
        page.locator("aside").get_by_role("button", name="Inventario y respaldo").click()
        inv_text = page.locator(".content").inner_text()
        assert "Disponible" in inv_text and "Reservado" in inv_text and "Físico estimado" in inv_text
        # Confirm stock math: Vaso started 40, sold 1, reserved 2 -> available 37, reserved 2, physical 39
        assert "37" in inv_text and "39" in inv_text, f"Unexpected inventory math: {inv_text}"
        page.locator("aside").get_by_role("button", name="Módulos anteriores").click()
        page.wait_for_timeout(500)
        iframe = page.frame_locator("iframe[title='Módulos anteriores']")
        assert iframe.locator("header").is_visible(), "Legacy iframe did not load properly"

        # 9. Responsive viewports & screenshots
        print("[9/10] Capturing responsive screenshots (desktop, tablet, mobile)")
        page.locator("aside").get_by_role("button", name="POS").click()
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(200)
        assert_no_horizontal_overflow(page, "desktop-1440")
        page.screenshot(path=str(out_dir / "02-desktop-1440-pos.png"), full_page=True)

        page.set_viewport_size({"width": 768, "height": 1024})
        page.get_by_role("button", name="Tableta").click()
        page.wait_for_timeout(200)
        assert_no_horizontal_overflow(page, "tablet-768")
        page.screenshot(path=str(out_dir / "03-tablet-768-pos.png"), full_page=True)

        page.set_viewport_size({"width": 390, "height": 844})
        page.get_by_role("button", name="Móvil").click()
        page.wait_for_timeout(200)
        assert_no_horizontal_overflow(page, "mobile-390")
        page.screenshot(path=str(out_dir / "04-mobile-390-pos.png"), full_page=True)

        # 10. Optional offline Service Worker check
        if check_offline:
            print("[10/10] Checking Service Worker registration and offline reload")
            page.set_viewport_size({"width": 1440, "height": 900})
            sw_active = page.evaluate(
                """async () => {
                    if (!('serviceWorker' in navigator)) return false;
                    const reg = await navigator.serviceWorker.ready;
                    return Boolean(reg && reg.active);
                }"""
            )
            assert sw_active, "Service Worker is not active"
            context.set_offline(True)
            page.reload(wait_until="domcontentloaded")
            assert page.locator("header").is_visible(), "App shell failed to load offline"
            context.set_offline(False)
            print("    Offline reload PASS")
        else:
            print("[10/10] Offline check skipped (--check-offline not set)")

        browser.close()

    assert not page_errors, f"Page errors detected: {page_errors}"
    assert not console_errors, f"Console errors detected: {console_errors}"
    assert not failed_requests, f"Failed network requests (>=400): {failed_requests}"

    print(f"PASS E2E: All checks succeeded against {url}. Screenshots in {out_dir}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--out-dir", default="./test-results/e2e")
    parser.add_argument("--check-offline", action="store_true")
    args = parser.parse_args()
    run_suite(args.url, Path(args.out_dir), args.check_offline)
    return 0


if __name__ == "__main__":
    sys.exit(main())
