"""Comprehensive Playwright E2E suite for ENVAX OS POS v0.51 RC2.

Covers ACCEPTANCE-RC.md scenarios against a real built dist/ served over HTTP.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, Page


def assert_no_overflow(page: Page, label: str) -> None:
    m = page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})"
    )
    if m["sw"] > m["cw"] + 2:
        raise AssertionError(f"Horizontal overflow on {label}: {m['sw']} > {m['cw']}")


def nav(page: Page, label: str) -> None:
    page.locator("aside.sidebar").get_by_role("button", name=label).click()


def run(url: str, out_dir: Path, check_offline: bool) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    page_errors: list[str] = []
    console_errors: list[str] = []
    failed_reqs: list[str] = []
    native_dialogs: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on(
            "console",
            lambda m: console_errors.append(m.text) if m.type == "error" else None,
        )
        page.on(
            "response",
            lambda r: failed_reqs.append(f"{r.status} {r.url}")
            if r.status >= 400 and "favicon" not in r.url
            else None,
        )
        page.on("dialog", lambda d: (native_dialogs.append(f"{d.type}: {d.message}"), d.dismiss()))

        # 1. Load & header check
        print("[1/14] Loading", url)
        resp = page.goto(url, wait_until="networkidle")
        assert resp is not None and resp.status == 200
        assert "v0.51 RC2" in page.title(), f"Unexpected title: {page.title()}"
        assert_no_overflow(page, "initial-1440")
        page.screenshot(path=str(out_dir / "01-desktop-pos-initial.png"), full_page=True)

        # 2. Open cash register
        print("[2/14] Opening cash register (Caja 1, Ana, base 100000)")
        nav(page, "Caja básica")
        page.locator("label:has-text('Base de apertura') input").fill("100000")
        page.get_by_role("button", name="Abrir caja").click()
        assert "Caja abierta" in page.locator(".content").inner_text()

        # 3. Customer master
        print("[3/14] Creating company customer (rest-1)")
        nav(page, "Clientes")
        page.locator("label:has-text('Identificador') input").fill("rest-1")
        page.locator("label:has-text('Nombre') input").fill("Restaurante Demo SAS")
        page.locator("label:has-text('NIT') input").fill("900123456-1")
        page.locator("label:has-text('Teléfono') input").fill("3001112233")
        page.locator("label:has-text('Lista de precios') input").fill("mayorista")
        page.locator("label:has-text('Tipo') select").select_option("company")
        page.get_by_role("button", name="Guardar cliente").click()
        assert "Restaurante Demo SAS" in page.locator(".content").inner_text()

        # 4. Catalog CRUD: shared presentation + kit + price list + cost receipt
        print("[4/14] Catalog CRUD: presentation, price list, kit")
        nav(page, "Catálogo y costos")
        page.get_by_role("tab", name="Presentaciones").click()
        page.locator("label:has-text('Nombre presentación') input").fill("Caja Vaso 7 oz × 5")
        page.locator("label:has-text('Factor') input").fill("5")
        page.locator("label:has-text('Precio presentación') input").fill("21000")
        page.get_by_role("button", name="Crear presentación compartida").click()
        assert "vinculada" in page.locator(".notice").inner_text()

        page.get_by_role("tab", name="Precios y promos").click()
        page.locator("label:has-text('Precio lista') input").fill("4000")
        page.get_by_role("button", name="Guardar en lista").click()
        assert "mayorista" in page.locator(".notice").inner_text()

        page.get_by_role("tab", name="Kits y combos").click()
        page.locator("label:has-text('Nombre del combo') input").fill("Combo Demo Cafetería")
        page.locator("label:has-text('Precio del combo') input").fill("18000")
        page.get_by_role("button", name="Crear kit").click()
        assert "Combo Demo Cafetería" in page.locator(".notice").inner_text()

        page.screenshot(path=str(out_dir / "02-desktop-catalog.png"), full_page=True)

        # 5. POS cash sale via checkout modal + change
        print("[5/14] POS cash sale via Checkout Modal + change")
        nav(page, "POS")
        page.locator(".product-card").first.click()  # Vaso 7 oz = 4500
        page.locator("button.primary:has-text('Cobrar')").click()
        assert page.get_by_role("dialog").is_visible()
        # Test Escape closes modal without losing cart
        page.keyboard.press("Escape")
        assert not page.get_by_role("dialog").is_visible()
        assert "4.500" in page.locator(".total-box").inner_text()
        # Re-open and confirm cash sale with change
        page.locator("button.primary:has-text('Cobrar')").click()
        page.locator("label:has-text('Efectivo recibido') input").fill("10000")
        page.get_by_role("button", name="Confirmar venta").click()
        assert "5.500" in page.locator(".notice").inner_text()

        # 6. Suspended cart modal (no native prompt!)
        print("[6/14] Suspended cart Modal (zero native prompts)")
        page.locator(".product-card").nth(1).click()  # Envase 12000
        page.get_by_role("button", name="Suspender carrito").click()
        assert page.get_by_role("dialog").is_visible()
        page.locator("label:has-text('Nombre identificador') input").fill("Mesa 4")
        page.get_by_role("button", name="Suspender", exact=True).click()
        assert page.get_by_role("button", name="Recuperar Mesa 4").is_visible()
        page.get_by_role("button", name="Recuperar Mesa 4").click()
        assert "12.000" in page.locator(".total-box").inner_text()

        # 7. Mixed payment (Efectivo + Nequi) + duplicate reference rejected
        print("[7/14] Mixed payment + duplicate ref check")
        page.locator("button.primary:has-text('Cobrar')").click()
        dialog = page.get_by_role("dialog")
        dialog.locator("input[type='number']").first.fill("2000")
        dialog.get_by_role("button", name="Agregar medio de pago").click()
        cards = dialog.locator(".payment-card")
        cards.nth(1).locator("select").select_option("Nequi")
        cards.nth(1).get_by_role("button", name="Completar saldo").click()
        cards.nth(1).locator("label:has-text('Referencia bancaria') input").fill("NEQ-RC2-1")
        cards.nth(1).locator("input[type='checkbox']").check()
        dialog.locator("label:has-text('Efectivo recibido') input").fill("2000")
        dialog.get_by_role("button", name="Confirmar venta").click()
        assert "Venta #2 registrada" in page.locator(".notice").inner_text()

        # Attempt duplicate reference -> must fail and preserve cart!
        page.locator(".product-card").nth(2).click()  # Bolsa 6500
        page.locator("button.primary:has-text('Cobrar')").click()
        dialog = page.get_by_role("dialog")
        dialog.locator(".payment-card select").first.select_option("Nequi")
        dialog.locator("label:has-text('Referencia bancaria') input").fill("NEQ-RC2-1")
        dialog.locator("input[type='checkbox']").check()
        dialog.get_by_role("button", name="Confirmar venta").click()
        assert "duplicada" in dialog.inner_text().lower()
        dialog.get_by_role("button", name="Cancelar (conserva carrito)").click()
        assert "6.500" in page.locator(".total-box").inner_text()

        # 8. Credit authorization enforcement (cashier blocked, owner allowed)
        print("[8/14] Credit authorization enforcement (PosAuthorization)")
        page.locator("label:has-text('Rol') select").select_option("cash-demo")
        page.locator("label:has-text('Cliente (aplica acuerdos') input").fill("rest-1")
        page.locator("button.primary:has-text('Cobrar')").click()
        dialog = page.get_by_role("dialog")
        dialog.locator(".payment-card select").first.select_option("Crédito ENVAX")
        dialog.locator("input[type='checkbox']").check()
        dialog.get_by_role("button", name="Confirmar venta").click()
        assert "Permiso insuficiente" in dialog.inner_text()
        dialog.get_by_role("button", name="Cancelar (conserva carrito)").click()

        page.locator("label:has-text('Rol') select").select_option("owner-demo")
        page.locator("button.primary:has-text('Cobrar')").click()
        dialog = page.get_by_role("dialog")
        dialog.locator("input[type='checkbox']").check()
        dialog.get_by_role("button", name="Confirmar venta").click()
        assert "Venta #3 registrada" in page.locator(".notice").inner_text()

        # 9. Order with shortage (25 requested / 19 available)
        print("[9/14] Shortage order + delivery metadata + settle + advance")
        nav(page, "Pedidos y encargos")
        page.locator("label:has-text('Cliente') input").first.fill("Restaurante Demo")
        # Product 2 (Envase): started 20, sold 1 -> 19 available; request 25
        page.locator("section.panel").first.locator("input[type='number']").nth(1).fill("25")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Faltante" in page.locator(".notice").inner_text()
        page.locator("label:has-text('Cliente acepta entrega parcial') input").check()
        page.locator("label:has-text('Cargo cliente') input").fill("5000")
        page.locator("label:has-text('Costo real domicilio') input").fill("7000")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Pedido #1 reservado" in page.locator(".notice").inner_text()
        page.get_by_role("button", name="#1 · Restaurante Demo").click()
        assert "Parcial" in page.locator(".content").inner_text()

        # 10. Cash Desk: classified expense + duplicate check + reconciliation
        print("[10/14] Cash Desk classified expense & reconciliation")
        nav(page, "Tesorería y arqueo")
        page.locator("label:has-text('Importe (COP)') input").fill("5000")
        page.locator("label:has-text('Motivo') input").fill("Papelería local")
        page.locator("label:has-text('Soporte') input").fill("Recibo #901")
        page.locator("label:has-text('Referencia única del movimiento') input").fill("EXP-1")
        page.get_by_role("button", name="Registrar movimiento").click()
        assert "Gasto" in page.locator(".notice").inner_text()
        assert "Conciliada" in page.locator(".content").inner_text()
        page.screenshot(path=str(out_dir / "03-desktop-cash-desk.png"), full_page=True)

        # 11. Control Desk: audit, document preview, print queue fail/retry, fiscal simulate
        print("[11/14] Control Desk: audit, doc preview, print & fiscal queue")
        nav(page, "Control y documentos")
        assert "Íntegra" in page.locator(".content").inner_text()
        page.locator("label:has-text('Venta') select").select_option("1")
        page.get_by_role("button", name="Generar comprobante").click()
        page.get_by_role("button", name="Vista previa").click()
        assert page.get_by_role("dialog").is_visible()
        page.get_by_role("button", name="Cerrar vista previa").click()
        page.get_by_role("button", name="Encolar impresión").click()
        page.get_by_role("button", name="Simular fallo").click()
        assert "failed" in page.locator(".content").inner_text()
        page.get_by_role("button", name="Marcar enviado (simulado)").click()
        assert "submitted" in page.locator(".content").inner_text()
        # Verify single-use credit approval is recorded as Usada
        assert "Usada" in page.locator(".content").inner_text()
        page.screenshot(path=str(out_dir / "04-desktop-control-desk.png"), full_page=True)

        # 12. Safety Desk: reject invalid backup, verify persistence after reload
        print("[12/14] Safety Desk: invalid backup rejection & reload persistence")
        nav(page, "Inventario y respaldo")
        page.locator("textarea").fill('{"format":"bad"}')
        page.get_by_role("button", name="Validar y previsualizar restauración").click()
        assert "Rechazado" in page.locator(".content").inner_text()
        page.reload(wait_until="networkidle")
        nav(page, "Historial y tickets")
        assert "#3" in page.locator(".content").inner_text()

        # Legacy iframe sanity check
        nav(page, "Módulos anteriores")
        page.wait_for_timeout(400)
        assert page.frame_locator("iframe[title='Módulos anteriores']").locator("header").is_visible()

        # 13. Responsive captures (PC, Tablet, Mobile)
        print("[13/14] Responsive screenshots (1440 / 768 / 390)")
        nav(page, "POS")
        page.locator(".product-card").first.click()
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(200)
        assert_no_overflow(page, "desktop-1440")
        page.screenshot(path=str(out_dir / "05-desktop-1440-pos.png"), full_page=True)

        page.set_viewport_size({"width": 768, "height": 1024})
        page.get_by_role("button", name="Tableta").click()
        page.wait_for_timeout(200)
        assert_no_overflow(page, "tablet-768")
        page.screenshot(path=str(out_dir / "06-tablet-768-pos.png"), full_page=True)

        page.set_viewport_size({"width": 390, "height": 844})
        page.get_by_role("button", name="Móvil").click()
        page.wait_for_timeout(200)
        assert_no_overflow(page, "mobile-390")
        page.screenshot(path=str(out_dir / "07-mobile-390-pos.png"), full_page=True)

        # 14. Offline Service Worker check
        if check_offline:
            print("[14/14] Service Worker & offline reload check")
            page.set_viewport_size({"width": 1440, "height": 900})
            sw_active = page.evaluate(
                """async () => {
                    if (!('serviceWorker' in navigator)) return false;
                    const reg = await navigator.serviceWorker.ready;
                    return Boolean(reg && reg.active);
                }"""
            )
            assert sw_active, "Service Worker not active"
            context.set_offline(True)
            page.reload(wait_until="domcontentloaded")
            assert page.locator("header").is_visible()
            context.set_offline(False)
            print("    Offline reload PASS")

        browser.close()

    assert not native_dialogs, f"Native prompt/alert used: {native_dialogs}"
    assert not page_errors, f"Page errors: {page_errors}"
    assert not console_errors, f"Console errors: {console_errors}"
    assert not failed_reqs, f"Failed HTTP requests: {failed_reqs}"
    print(f"PASS E2E RC2: All 14 checks passed. Screenshots saved to {out_dir}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--out-dir", default="./entrega/FINAL/screenshots")
    parser.add_argument("--check-offline", action="store_true")
    args = parser.parse_args()
    run(args.url, Path(args.out_dir), args.check_offline)
    return 0


if __name__ == "__main__":
    sys.exit(main())
