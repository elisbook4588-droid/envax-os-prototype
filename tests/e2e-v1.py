"""Extended Playwright E2E suite for ENVAX OS POS v1.0 RC1.

Complements tests/e2e-rc2.py with the v1.0 operational scenarios:
- explicit initial cost valuation + kit order with component competition and valuation
- partial return of a delivered kit sale
- paid order cancellation with refund
- credit on orders enforced by PosAuthorization (cashier rejected, owner approved)
- double-click safety / checkout idempotency key
- backup export -> invalid rejection -> valid preview -> restore round trip
- cross-register: open Caja 2, sale, transfer to Caja 1, handoff, Z close with justified difference
- two open tabs sharing localStorage: duplicate payment reference rejected across tabs
- offline reload with Service Worker
"""

from __future__ import annotations

import argparse
import json
import re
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


def notice(page: Page) -> str:
    return page.locator(".notice").inner_text()


def content(page: Page) -> str:
    return page.locator(".content").inner_text()


def inv_row(page: Page, name: str) -> list[str]:
    rows = page.locator("section.panel table tbody tr")
    for i in range(rows.count()):
        cells = [c.strip() for c in rows.nth(i).locator("td").all_inner_texts()]
        if cells and name in cells[0]:
            return cells
    raise AssertionError(f"Fila de inventario no encontrada: {name}")


def order_form(page: Page):
    return page.locator("section.panel").first


def orders_panel(page: Page):
    return page.locator("section.panel").nth(1)


def qty_input(page: Page, product_id: int):
    # Inputs de producto (ordenados por id) son los primeros del formulario de pedido.
    return order_form(page).locator("input[type='number']").nth(product_id - 1)


def select_order(page: Page, order_id: int, customer: str) -> None:
    orders_panel(page).get_by_role("button", name=f"#{order_id} · {customer}").click()


def settle_cash_order(page: Page, amount: int) -> None:
    panel = orders_panel(page)
    panel.locator("input[aria-label='Importe']").fill(str(amount))
    panel.locator("label:has-text('Efectivo recibido') input").fill(str(amount))
    panel.get_by_role("button", name="Liquidar pedido").click()


def pos_cash_sale(page: Page, product_name: str, received: int) -> None:
    nav(page, "POS")
    page.locator(".product-card", has_text=product_name).click()
    page.locator("button.primary:has-text('Cobrar')").click()
    dialog = page.get_by_role("dialog")
    dialog.locator("label:has-text('Efectivo recibido') input").fill(str(received))
    dialog.get_by_role("button", name="Confirmar venta").click()


def run(url: str, out_dir: Path, check_offline: bool) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    page_errors: list[str] = []
    console_errors: list[str] = []
    failed_reqs: list[str] = []
    native_dialogs: list[str] = []

    def watch(pg: Page) -> None:
        pg.on("pageerror", lambda e: page_errors.append(str(e)))
        pg.on(
            "console",
            lambda m: console_errors.append(m.text) if m.type == "error" else None,
        )
        pg.on(
            "response",
            lambda r: failed_reqs.append(f"{r.status} {r.url}")
            if r.status >= 400 and "favicon" not in r.url
            else None,
        )
        pg.on("dialog", lambda d: (native_dialogs.append(f"{d.type}: {d.message}"), d.dismiss()))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()
        watch(page)

        # 1. Load & open register
        print("[1/15] Loading", url)
        resp = page.goto(url, wait_until="networkidle")
        assert resp is not None and resp.status == 200
        assert "v1.0 RC1" in page.title(), f"Unexpected title: {page.title()}"
        assert_no_overflow(page, "initial-1440")
        nav(page, "Caja básica")
        page.locator("label:has-text('Base de apertura') input").fill("100000")
        page.get_by_role("button", name="Abrir caja").click()
        assert "Caja abierta" in content(page)

        # 2. Catalog: explicit initial valuation for kit components + kit creation
        print("[2/15] Catalog: initial cost valuation (p1=80000, p2=60000) + kit creation")
        nav(page, "Catálogo y costos")
        page.get_by_role("tab", name="Costos e impuestos").click()
        for pid, total, ref in [("1", "80000", "INI-1"), ("2", "60000", "INI-2")]:
            page.locator("label:has-text('Producto con stock inicial') select").select_option(pid)
            page.locator("label:has-text('Valor total declarado') input").fill(total)
            page.locator("label:has-text('Referencia única de valoración') input").fill(ref)
            page.get_by_role("button", name="Registrar valoración inicial").click()
            assert "Valoración inicial registrada" in content(page), content(page)
        for pid, total, ref in [("1", "10000", "INI-3"), ("2", "10000", "INI-4")]:
            page.locator("label:has-text('Producto con stock inicial') select").select_option(pid)
            page.locator("label:has-text('Valor total declarado') input").fill(total)
            page.locator("label:has-text('Referencia única de valoración') input").fill(ref)
            page.get_by_role("button", name="Registrar valoración inicial").click()
        assert "ya tiene valoración registrada" in notice(page), notice(page)
        page.locator("label:has-text('Activar seguimiento de costo promedio en checkout') input").check()
        assert "Seguimiento de costos activado" in notice(page), notice(page)

        page.get_by_role("tab", name="Kits y combos").click()
        page.locator("label:has-text('Nombre del combo') input").fill("Combo Demo Cafetería")
        page.locator("label:has-text('Precio del combo') input").fill("18000")
        page.get_by_role("button", name="Crear kit").click()
        assert "Combo Demo Cafetería" in notice(page), notice(page)

        # 3. Kit order: shortage detection, partial reservation, component competition
        print("[3/15] Kit order: shortage (25 requested / 20 available), partial reserve, stock competition")
        nav(page, "Pedidos y encargos")
        order_form(page).locator("label:has-text('Cliente') input").first.fill("Cliente Mostrador")
        qty_input(page, 4).fill("25")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Faltante" in notice(page), notice(page)
        page.locator("label:has-text('Cliente acepta entrega parcial') input").check()
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Pedido #1 reservado" in notice(page), notice(page)

        # All component stock is now reserved: an individual product cannot be reserved.
        order_form(page).locator("label:has-text('Cliente') input").first.fill("Cliente Mostrador")
        qty_input(page, 1).fill("1")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Faltante" in notice(page), notice(page)
        qty_input(page, 1).fill("0")

        nav(page, "Inventario y respaldo")
        assert inv_row(page, "Vaso 7 oz")[1:5] == ["0", "40", "0", "40"], inv_row(page, "Vaso 7 oz")
        assert inv_row(page, "Envase triangular")[1:5] == ["0", "20", "0", "20"], inv_row(page, "Envase triangular")
        assert inv_row(page, "Combo Demo")[1:5] == ["0", "20", "0", "20"], inv_row(page, "Combo Demo")
        page.screenshot(path=str(out_dir / "01-desktop-inventory-reserved.png"), full_page=True)

        # 4. Settle kit order in cash (cost 20 * 7000 = 140000) and advance to Entregado
        print("[4/15] Settle kit order (cash 360000, cost 140000) and advance to Entregado")
        nav(page, "Pedidos y encargos")
        select_order(page, 1, "Cliente Mostrador")
        panel = orders_panel(page)
        assert "Parcial" in panel.inner_text()
        assert "360.000" in panel.inner_text(), panel.inner_text()
        settle_cash_order(page, 360000)
        assert "Pedido #1 liquidado (Venta #1)" in notice(page), notice(page)
        for expected in ["Preparando", "Preparado", "Despachado", "Entregado"]:
            panel.get_by_role("button", name="Avanzar a siguiente estado").click()
            assert expected in panel.inner_text(), f"Estado esperado {expected}: {panel.inner_text()}"
        assert panel.get_by_role("button", name="Avanzar a siguiente estado").count() == 0
        page.screenshot(path=str(out_dir / "02-desktop-order-delivered.png"), full_page=True)

        nav(page, "Historial y tickets")
        page.locator("section.panel").first.locator("button.list-card-btn").filter(has_text="#1").first.click()
        ticket = content(page)
        assert "Costo histórico" in ticket and "140.000" in ticket, ticket
        assert "no válido como factura fiscal DIAN" in ticket
        assert "20 × Combo Demo Cafetería" in ticket, ticket

        # 5. Partial return of 2 kits from the delivered order
        print("[5/15] Partial return: 2 kits -> refund 36000, cost restored 14000, stock restored")
        nav(page, "Tesorería y arqueo")
        left = page.locator("section.panel").nth(0)
        right = page.locator("section.panel").nth(1)
        right.locator("label:has-text('Venta') select").select_option("1")
        right.locator("label:has-text('Producto a devolver') select").select_option("4")
        right.locator("label:has-text('Cantidad') input").fill("2")
        left.locator("label:has-text('Motivo / justificación') input").fill("Devolución parcial cliente")
        right.get_by_role("button", name="Devolver (motivo de tesorería)").click()
        assert "Devolución registrada" in notice(page) and "36.000" in notice(page), notice(page)
        assert "Conciliada" in content(page)
        page.screenshot(path=str(out_dir / "03-desktop-cash-return.png"), full_page=True)

        nav(page, "Inventario y respaldo")
        assert inv_row(page, "Vaso 7 oz")[1:5] == ["4", "0", "0", "4"], inv_row(page, "Vaso 7 oz")
        assert inv_row(page, "Envase triangular")[1:5] == ["2", "0", "0", "2"], inv_row(page, "Envase triangular")
        assert inv_row(page, "Combo Demo")[1:5] == ["2", "0", "0", "2"], inv_row(page, "Combo Demo")

        # 6. Cash sale in POS + paid order cancellation with full refund
        print("[6/15] POS sale #2 + order #2 settled (sale #3) and cancelled with refund")
        pos_cash_sale(page, "Envase triangular", 12000)
        assert "Venta #2 registrada" in notice(page), notice(page)

        nav(page, "Pedidos y encargos")
        order_form(page).locator("label:has-text('Cliente') input").first.fill("Cliente Cancela")
        qty_input(page, 2).fill("1")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Pedido #2 reservado" in notice(page), notice(page)
        select_order(page, 2, "Cliente Cancela")
        settle_cash_order(page, 12000)
        assert "Pedido #2 liquidado (Venta #3)" in notice(page), notice(page)
        panel = orders_panel(page)
        assert "Cancelar pedido pagado" in panel.inner_text()
        panel.locator("input[placeholder='Motivo obligatorio']").fill("Cliente desiste antes de despacho")
        panel.locator("input[type='number']").first.fill("12000")
        panel.get_by_role("button", name="Confirmar cancelación").click()
        assert "Pedido #2 cancelado con reembolso registrado" in notice(page), notice(page)
        assert "Cancelado" in panel.inner_text()

        # 7. Credit order: cashier rejected by PosAuthorization, owner approved
        print("[7/15] Credit order: cashier rejected, owner approval consumed")
        order_form(page).locator("label:has-text('Cliente') input").first.fill("Cliente Crédito")
        qty_input(page, 2).fill("1")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "Pedido #3 reservado" in notice(page), notice(page)
        select_order(page, 3, "Cliente Crédito")
        panel = orders_panel(page)
        page.locator("label:has-text('Rol') select").select_option("cash-demo")
        panel.locator("select[aria-label='Medio']").select_option("Crédito ENVAX")
        panel.locator("input[aria-label='Importe']").fill("12000")
        panel.locator("label:has-text('Autorización de crédito') input[type='checkbox']").check()
        panel.get_by_role("button", name="Liquidar pedido").click()
        assert "Permiso insuficiente" in notice(page), notice(page)
        assert "Reservado" in panel.inner_text()
        page.locator("label:has-text('Rol') select").select_option("owner-demo")
        panel.locator("label:has-text('Motivo autorización') input").fill("Cupo aprobado cliente frecuente")
        panel.get_by_role("button", name="Liquidar pedido").click()
        assert "Pedido #3 liquidado (Venta #4)" in notice(page), notice(page)
        assert "Pagado" in panel.inner_text()
        page.screenshot(path=str(out_dir / "04-desktop-credit-order.png"), full_page=True)

        # 7b. Order form validations: backorder requires ETA, advance cannot exceed real shipping cost
        print("[7b/15] Order validation: backorder ETA required, advance <= real shipping cost")
        form = order_form(page)
        form.locator("label:has-text('Cliente') input").first.fill("Cliente Validación")
        qty_input(page, 3).fill("1")
        form.locator("label:has-text('Es producto por encargo') input").check()
        page.get_by_role("button", name="Reservar pedido").click()
        assert "fecha estimada de entrega" in notice(page), notice(page)
        form.locator("label:has-text('Fecha estimada de entrega') input").fill("2027-01-15")
        form.locator("label:has-text('Costo real domicilio') input").fill("20000")
        form.locator("label:has-text('Anticipo flete') input").fill("30000")
        page.get_by_role("button", name="Reservar pedido").click()
        assert "no puede superar el costo real" in notice(page), notice(page)
        form.locator("label:has-text('Es producto por encargo') input").uncheck()
        form.locator("label:has-text('Costo real domicilio') input").fill("0")
        form.locator("label:has-text('Anticipo flete') input").fill("0")
        qty_input(page, 3).fill("0")
        assert orders_panel(page).locator("button.list-card-btn").count() == 3

        # 8. Double-click safety: same idempotency key must not duplicate the sale
        print("[8/15] Double-click safety on Confirmar venta (checkout idempotency key)")
        nav(page, "POS")
        page.locator(".product-card", has_text="Bolsa blanca").click()
        page.locator("button.primary:has-text('Cobrar')").click()
        dialog = page.get_by_role("dialog")
        dialog.locator("label:has-text('Efectivo recibido') input").fill("6500")
        page.evaluate(
            """() => {
                const btn = [...document.querySelectorAll('[role="dialog"] button')]
                    .find((b) => b.textContent.includes('Confirmar venta'));
                if (!btn) throw new Error('boton confirmar no encontrado');
                btn.click();
                btn.click();
            }"""
        )
        page.wait_for_timeout(300)
        assert "Venta #5 registrada" in notice(page), notice(page)
        nav(page, "Historial y tickets")
        hist = page.locator("section.panel").first.inner_text()
        assert "Ventas registradas (5)" in hist, hist
        assert "#5" in hist and "#6" not in hist, hist

        # 9. Backup: export -> corrupted rejected -> valid preview -> restore round trip
        print("[9/15] Backup export, corrupted rejection and restore round trip")
        nav(page, "Inventario y respaldo")
        with page.expect_download() as dl_info:
            page.get_by_role("button", name="Exportar respaldo JSON").click()
        backup_raw = Path(dl_info.value.path()).read_text(encoding="utf-8")
        backup = json.loads(backup_raw)
        assert backup["format"] == "envax-pos-backup" and backup["version"] == 1
        assert len(backup["state"]["sales"]) == 5 and len(backup["state"]["posOrders"]) == 3

        corrupted = json.loads(backup_raw)
        corrupted["state"]["cash"]["base"] = -1
        page.locator("textarea").fill(json.dumps(corrupted, ensure_ascii=False))
        page.get_by_role("button", name="Validar y previsualizar restauración").click()
        assert "Rechazado" in content(page), content(page)
        assert not page.get_by_role("dialog").is_visible()

        page.locator("textarea").fill(backup_raw)
        page.get_by_role("button", name="Validar y previsualizar restauración").click()
        dialog = page.get_by_role("dialog")
        assert dialog.is_visible()
        assert "Confirmar restauración de respaldo" in dialog.inner_text()
        page.screenshot(path=str(out_dir / "05-desktop-backup-preview.png"), full_page=True)
        dialog.get_by_role("button", name="Confirmar y restaurar").click()
        assert "Respaldo restaurado correctamente" in notice(page), notice(page)
        assert not page.get_by_role("dialog").is_visible()
        # Estado restaurado: el pedido #3 a crédito sigue pendiente y el kit sin stock tras la devolución.
        assert inv_row(page, "Vaso 7 oz")[1:5] == ["4", "0", "0", "4"], inv_row(page, "Vaso 7 oz")
        assert inv_row(page, "Envase triangular")[1:5] == ["0", "0", "1", "1"], inv_row(page, "Envase triangular")

        # 10. Cross-register: Caja 2 open, sale, transfer to Caja 1, handoff, Z close with difference
        print("[10/15] Cross-register: Caja 2 open, sale, transfer to Caja 1, handoff, Z close")
        page.locator("select[aria-label='Caja activa']").select_option("Caja 2")
        nav(page, "Caja básica")
        page.locator("label:has-text('Base de apertura') input").fill("50000")
        page.get_by_role("button", name="Abrir caja").click()
        assert "Caja abierta" in content(page)
        assert "Caja 2" in page.locator("section.panel").first.inner_text()

        pos_cash_sale(page, "Bolsa blanca", 7000)
        assert "Venta #6 registrada" in notice(page) and "500" in notice(page), notice(page)

        nav(page, "Tesorería y arqueo")
        left = page.locator("section.panel").nth(0)
        assert "56.500" in content(page), content(page)
        left.locator("label:has-text('Importe (COP)') input").fill("10000")
        left.locator("label:has-text('Motivo / justificación') input").fill("Traslado a caja principal")
        left.locator("label:has-text('Caja destino para traslado') select").select_option("Caja 1")
        left.get_by_role("button", name="Trasladar efectivo").click()
        assert "Traslado de" in notice(page) and "Caja 1" in notice(page), notice(page)
        assert "46.500" in content(page), content(page)

        nav(page, "Caja básica")
        page.locator("label:has-text('Operador') select").select_option("Luis")
        page.locator("label:has-text('Conteo físico para relevo') input").fill("46500")
        page.get_by_role("button", name="Relevo con conteo").click()
        assert "Relevo registrado hacia Luis" in notice(page), notice(page)
        assert "Luis" in page.locator(".page-context").inner_text()

        nav(page, "Tesorería y arqueo")
        left = page.locator("section.panel").nth(0)
        left.locator("label:has-text('Motivo / justificación') input").fill("Faltante menor de caja justificado")
        counts = {0: 0, 1: 0, 2: 0, 3: 4, 4: 1, 5: 0, 6: 1, 7: 0, 8: 2, 9: 0, 10: 0}  # 4*10000+5000+1000+2*200 = 46400
        for idx, q in counts.items():
            left.locator(".denom-grid input").nth(idx).fill(str(q))
        assert "46.400" in left.inner_text(), left.inner_text()
        left.get_by_role("button", name="Cerrar con arqueo (Informe Z)").click()
        assert "Caja cerrada con arqueo" in notice(page) and "46.400" in notice(page), notice(page)
        top = content(page)
        assert "Z · #" in top and "Cerrada" in top and "Conciliada" in top, top
        assert re.search(r"Diferencia f[ií]sica:\s*[^\d\n]*100\b", top), top
        page.screenshot(path=str(out_dir / "06-desktop-cierre-z.png"), full_page=True)

        # Caja 1 remains open after independent closure of Caja 2
        page.locator("select[aria-label='Caja activa']").select_option("Caja 1")
        nav(page, "POS")
        assert "Caja abierta" in page.locator(".header-meta").inner_text()

        # 11. Two open tabs: shared local state, duplicate reference rejected across tabs
        print("[11/15] Two tabs sharing localStorage: duplicate reference rejected")
        page2 = context.new_page()
        watch(page2)
        page2.goto(url, wait_until="networkidle")

        nav(page, "POS")
        page.locator(".product-card", has_text="Bolsa blanca").click()
        page.locator("button.primary:has-text('Cobrar')").click()
        d1 = page.get_by_role("dialog")
        d1.locator(".payment-card select").first.select_option("Nequi")
        d1.locator("label:has-text('Referencia bancaria única') input").fill("TAB-DUP-1")
        d1.locator(".payment-card input[type='checkbox']").first.check()
        d1.get_by_role("button", name="Confirmar venta").click()
        assert "Venta #7 registrada" in notice(page), notice(page)

        nav(page2, "POS")
        page2.locator(".product-card", has_text="Bolsa blanca").click()
        page2.locator("button.primary:has-text('Cobrar')").click()
        d2 = page2.get_by_role("dialog")
        d2.locator(".payment-card select").first.select_option("Nequi")
        d2.locator("label:has-text('Referencia bancaria única') input").fill("tab-dup-1")
        d2.locator(".payment-card input[type='checkbox']").first.check()
        d2.get_by_role("button", name="Confirmar venta").click()
        assert "duplicada" in d2.inner_text().lower(), d2.inner_text()
        page2.screenshot(path=str(out_dir / "07-desktop-duplicate-tab.png"), full_page=True)
        d2.get_by_role("button", name="Cancelar (conserva carrito)").click()

        page2.reload(wait_until="networkidle")
        nav(page2, "Historial y tickets")
        hist2 = page2.locator("section.panel").first.inner_text()
        assert "Ventas registradas (7)" in hist2, hist2
        assert "#7" in hist2 and "#8" not in hist2, hist2
        page2.close()

        # 12. Reload persistence on primary tab (Caja 1 still open, sales intact)
        print("[12/15] Reload persistence after restore and cross-register operations")
        nav(page, "Historial y tickets")
        page.reload(wait_until="networkidle")
        nav(page, "Historial y tickets")
        assert "Ventas registradas (7)" in content(page), content(page)
        nav(page, "Inventario y respaldo")
        assert inv_row(page, "Bolsa blanca")[1:5] == ["32", "0", "0", "32"], inv_row(page, "Bolsa blanca")
        assert "Respaldos y recuperación" in content(page)

        # 12b. Costed receipt in UI + duplicate receipt rejected
        print("[12b/15] Costed receipt (Vaso +10, total 30000) and duplicate receipt rejection")
        nav(page, "Catálogo y costos")
        page.get_by_role("tab", name="Costos e impuestos").click()
        page.locator("label:has-text('Producto (no kit)') select").select_option("1")
        page.locator("label:has-text('Cantidad recibida') input").fill("10")
        page.locator("label:has-text('Costo total lote (COP)') input").fill("30000")
        page.locator("label:has-text('Referencia única de recepción') input").fill("REC-UI-1")
        page.get_by_role("button", name="Registrar recepción valorada").click()
        assert "Recepción registrada: 10 u." in notice(page) and "30.000" in notice(page), notice(page)
        page.locator("label:has-text('Costo total lote (COP)') input").fill("30000")
        page.locator("label:has-text('Referencia única de recepción') input").fill("REC-UI-1")
        page.get_by_role("button", name="Registrar recepción valorada").click()
        assert "Recepción duplicada" in notice(page), notice(page)
        nav(page, "Inventario y respaldo")
        assert inv_row(page, "Vaso 7 oz")[1:5] == ["14", "0", "0", "14"], inv_row(page, "Vaso 7 oz")
        assert_no_overflow(page, "final-1440")

        # 13. Offline reload with Service Worker
        if check_offline:
            print("[13/15] Service Worker & offline reload check")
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
        else:
            print("[13/15] Offline check skipped (--check-offline not set)")

        browser.close()

    assert not native_dialogs, f"Native prompt/alert used: {native_dialogs}"
    assert not page_errors, f"Page errors: {page_errors}"
    assert not console_errors, f"Console errors: {console_errors}"
    assert not failed_reqs, f"Failed HTTP requests: {failed_reqs}"
    print(f"PASS E2E v1.0: All 15 checks passed. Screenshots saved to {out_dir}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--out-dir", default="./evidencia/e2e-v1")
    parser.add_argument("--check-offline", action="store_true")
    args = parser.parse_args()
    run(args.url, Path(args.out_dir), args.check_offline)
    return 0


if __name__ == "__main__":
    sys.exit(main())
