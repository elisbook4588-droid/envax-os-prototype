import {useState} from 'react';
import {Package, Plus, Layers, Tag, DollarSign, Boxes} from 'lucide-react';
import {Badge, EmptyState, fmt, fmtNum} from './components/ui';

type Tab = 'productos' | 'presentaciones' | 'precios' | 'costos' | 'kits';

export function CatalogDesk({
  state: s,
  act,
}: {
  state: any;
  act: (fn: (v: any) => void | string) => boolean;
}) {
  const g = globalThis as any;
  const E = g.Envax;
  const [tab, setTab] = useState<Tab>('productos');

  // Product CRUD form
  const nextId = Math.max(0, ...s.products.map((p: any) => p.id)) + 1;
  const [pid, setPid] = useState(String(nextId));
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [barcode, setBarcode] = useState('');
  const [brand, setBrand] = useState('');
  const [presentation, setPresentation] = useState('');
  const [attrSize, setAttrSize] = useState('');
  const [attrColor, setAttrColor] = useState('');
  const [editingExisting, setEditingExisting] = useState(false);

  // Presentation form
  const [presRoot, setPresRoot] = useState(String(s.products.find((p: any) => p.stockRoot == null && !p.kit)?.id || 1));
  const [presName, setPresName] = useState('');
  const [presFactor, setPresFactor] = useState('10');
  const [presPrice, setPresPrice] = useState('');
  const [presBarcode, setPresBarcode] = useState('');

  // Pricing / Tiers / Lists / Customer agreements / Promos
  const [priceProd, setPriceProd] = useState(String(s.products[0]?.id || 1));
  const [tierMin, setTierMin] = useState('5');
  const [tierPrice, setTierPrice] = useState('');
  const [listName, setListName] = useState('mayorista');
  const [listPrice, setListPrice] = useState('');
  const [custId, setCustId] = useState('');
  const [custPrice, setCustPrice] = useState('');
  const [promoId, setPromoId] = useState('PROMO-1');
  const [promoMin, setPromoMin] = useState('1');
  const [promoPrice, setPromoPrice] = useState('');
  const [promoStart, setPromoStart] = useState(() => new Date().toISOString().slice(0, 16));
  const [promoEnd, setPromoEnd] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16));

  // Cost receipt
  const [recvProd, setRecvProd] = useState(String(s.products.find((p: any) => !p.kit)?.id || 1));
  const [recvQty, setRecvQty] = useState('10');
  const [recvTotal, setRecvTotal] = useState('');
  const [recvRef, setRecvRef] = useState('');
  const [initProd, setInitProd] = useState(String(s.products.find((p: any) => !p.kit)?.id || 1));
  const [initTotal, setInitTotal] = useState('');
  const [initRef, setInitRef] = useState('');
  const [taxRateProd, setTaxRateProd] = useState(String(s.products[0]?.id || 1));
  const [taxRateBps, setTaxRateBps] = useState('1900');

  // Kit creation
  const baseProducts = s.products.filter((p: any) => p.stockRoot == null && !p.kit);
  const [kitName, setKitName] = useState('');
  const [kitPrice, setKitPrice] = useState('');
  const [kitCompA, setKitCompA] = useState(String(baseProducts[0]?.id || 1));
  const [kitQtyA, setKitQtyA] = useState('2');
  const [kitCompB, setKitCompB] = useState(String(baseProducts[1]?.id || ''));
  const [kitQtyB, setKitQtyB] = useState('1');

  function loadProductForEdit(p: any) {
    setEditingExisting(true);
    setPid(String(p.id));
    setName(p.name || '');
    setPrice(String(p.price ?? 0));
    setBarcode(p.barcode || '');
    setBrand(p.brand || '');
    setPresentation(p.presentation || '');
    setAttrSize(p.attributes?.capacidad || p.attributes?.tamano || '');
    setAttrColor(p.attributes?.color || '');
    setTab('productos');
  }

  function resetProductForm() {
    setEditingExisting(false);
    setPid(String(Math.max(0, ...s.products.map((p: any) => p.id)) + 1));
    setName('');
    setPrice('');
    setBarcode('');
    setBrand('');
    setPresentation('');
    setAttrSize('');
    setAttrColor('');
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      <div className="tab-bar" role="tablist" aria-label="Secciones de catálogo">
        {(
          [
            ['productos', 'Productos', Package],
            ['presentaciones', 'Presentaciones', Layers],
            ['precios', 'Precios y promos', Tag],
            ['costos', 'Costos e impuestos', DollarSign],
            ['kits', 'Kits y combos', Boxes],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-pressed={tab === id}
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'productos' && (
        <div className="two-col">
          <section className="panel">
            <div className="panel-header">
              <h2>Catálogo ({s.products.length})</h2>
              <button type="button" onClick={resetProductForm}>
                <Plus size={16} />
                Nuevo SKU
              </button>
            </div>
            {s.products.length === 0 ? (
              <EmptyState title="Sin productos" description="Crea tu primer SKU en el formulario." />
            ) : (
              s.products
                .slice()
                .sort((a: any, b: any) => a.id - b.id)
                .map((p: any) => (
                <div className="line-row" key={p.id}>
                  <div className="line-main">
                    <strong>
                      #{p.id} · {p.name}
                    </strong>
                    <small>
                      {fmt(p.price)} · Disp: {E.available(s, p.id)}
                      {p.barcode ? ` · EAN: ${p.barcode}` : ''}
                      {p.brand ? ` · ${p.brand}` : ''}
                    </small>
                    <div className="chip-row" style={{marginTop: 4}}>
                      {p.stockRoot != null && <Badge tone="info">Presentación ×{p.stockFactor}</Badge>}
                      {p.kit && <Badge tone="warning">Kit ({p.kit.length} comp.)</Badge>}
                      {p.tiers?.length > 0 && <Badge tone="success">Escalas</Badge>}
                      {p.promotions?.length > 0 && <Badge tone="warning">Promo</Badge>}
                    </div>
                  </div>
                  <button type="button" onClick={() => loadProductForEdit(p)}>
                    Editar
                  </button>
                </div>
              ))
            )}
          </section>

          <section className="panel">
            <h2>{editingExisting ? `Editar producto #${pid}` : 'Crear producto'}</h2>
            <label className="field">
              ID interno
              <input
                type="number"
                min="1"
                value={pid}
                readOnly={editingExisting}
                onChange={(e) => setPid(e.target.value)}
              />
            </label>
            <label className="field">
              Nombre comercial
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Vaso 12 oz · paquete" />
            </label>
            <label className="field">
              Precio general (COP)
              <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} />
            </label>
            <label className="field">
              Código de barras / SKU
              <input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="Ej: 770123456" />
            </label>
            <label className="field">
              Marca
              <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Ej: Envax Demo" />
            </label>
            <label className="field">
              Presentación
              <input value={presentation} onChange={(e) => setPresentation(e.target.value)} placeholder="Ej: Paquete × 50" />
            </label>
            <div className="two-col">
              <label className="field">
                Capacidad / tamaño
                <input value={attrSize} onChange={(e) => setAttrSize(e.target.value)} placeholder="Ej: 12 oz" />
              </label>
              <label className="field">
                Color
                <input value={attrColor} onChange={(e) => setAttrColor(e.target.value)} placeholder="Ej: Blanco" />
              </label>
            </div>
            <button
              type="button"
              className="primary"
              onClick={() => {
                const ok = act((v) => {
                  const existing = v.products.find((x: any) => x.id === Number(pid));
                  const attrs: Record<string, string> = {...(existing?.attributes || {})};
                  if (attrSize.trim()) attrs.capacidad = attrSize.trim();
                  if (attrColor.trim()) attrs.color = attrColor.trim();
                  E.saveProduct(v, {
                    ...(existing || {}),
                    id: Number(pid),
                    name,
                    price: Number(price),
                    barcode,
                    brand,
                    presentation,
                    attributes: Object.keys(attrs).length ? attrs : undefined,
                  });
                  return `Producto #${pid} guardado.`;
                });
                if (ok && !editingExisting) resetProductForm();
              }}
            >
              Guardar producto
            </button>
          </section>
        </div>
      )}

      {tab === 'presentaciones' && (
        <section className="panel">
          <h2>Crear presentación que comparte inventario</h2>
          <p className="muted small-text">
            La presentación no duplica existencias: descuenta directamente del producto base según su factor de conversión.
          </p>
          <div className="two-col">
            <label className="field">
              Producto base
              <select value={presRoot} onChange={(e) => setPresRoot(e.target.value)}>
                {baseProducts.map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} · {p.name} (Stock: {p.stock})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Nombre presentación
              <input value={presName} onChange={(e) => setPresName(e.target.value)} placeholder="Ej: Caja × 10 paquetes" />
            </label>
            <label className="field">
              Factor (unidades base)
              <input type="number" min="2" step="1" value={presFactor} onChange={(e) => setPresFactor(e.target.value)} />
            </label>
            <label className="field">
              Precio presentación (COP)
              <input type="number" min="0" value={presPrice} onChange={(e) => setPresPrice(e.target.value)} />
            </label>
            <label className="field">
              Código de barras (opcional)
              <input value={presBarcode} onChange={(e) => setPresBarcode(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const ok = act((v) => {
                const newId = Math.max(0, ...v.products.map((p: any) => p.id)) + 1;
                E.saveProduct(v, {
                  id: newId,
                  name: presName,
                  price: Number(presPrice),
                  barcode: presBarcode,
                  stockRoot: Number(presRoot),
                  stockFactor: Number(presFactor),
                  presentation: `×${presFactor} unidades base`,
                });
                return `Presentación #${newId} vinculada al producto base #${presRoot}.`;
              });
              if (ok) {
                setPresName('');
                setPresPrice('');
                setPresBarcode('');
              }
            }}
          >
            Crear presentación compartida
          </button>
        </section>
      )}

      {tab === 'precios' && (
        <div className="two-col">
          <section className="panel">
            <h2>Reglas de precio</h2>
            <p className="muted small-text">Precedencia: Acuerdo cliente &gt; Lista de precios &gt; General (+ mejor promoción vigente en general).</p>
            <label className="field">
              Producto
              <select value={priceProd} onChange={(e) => setPriceProd(e.target.value)}>
                {s.products.map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} · {p.name} ({fmt(p.price)})
                  </option>
                ))}
              </select>
            </label>

            <h3>Escala por volumen</h3>
            <div className="two-col">
              <label className="field">
                Cantidad mínima
                <input type="number" min="1" value={tierMin} onChange={(e) => setTierMin(e.target.value)} />
              </label>
              <label className="field">
                Precio unitario (COP)
                <input type="number" min="0" value={tierPrice} onChange={(e) => setTierPrice(e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                act((v) => {
                  const p = v.products.find((x: any) => x.id === Number(priceProd));
                  const nextTiers = [...(p.tiers || []).filter((t: any) => t.min !== Number(tierMin)), {min: Number(tierMin), price: Number(tierPrice)}];
                  E.saveProduct(v, {...p, tiers: nextTiers});
                  return `Escala >= ${tierMin} u. guardada.`;
                })
              }
            >
              Guardar escala
            </button>

            <h3>Lista de precios</h3>
            <div className="two-col">
              <label className="field">
                Nombre lista
                <input value={listName} onChange={(e) => setListName(e.target.value)} placeholder="mayorista" />
              </label>
              <label className="field">
                Precio lista (COP)
                <input type="number" min="0" value={listPrice} onChange={(e) => setListPrice(e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                act((v) => {
                  const p = v.products.find((x: any) => x.id === Number(priceProd));
                  if (!listName.trim()) throw Error('Nombre de lista requerido');
                  E.saveProduct(v, {...p, listPrices: {...(p.listPrices || {}), [listName.trim()]: {price: Number(listPrice)}}});
                  return `Precio lista "${listName.trim()}" guardado.`;
                })
              }
            >
              Guardar en lista
            </button>
          </section>

          <section className="panel">
            <h2>Acuerdo por cliente y promoción</h2>
            <h3>Precio acordado por cliente</h3>
            <div className="two-col">
              <label className="field">
                ID cliente
                <input list="cat-cust-list" value={custId} onChange={(e) => setCustId(e.target.value)} placeholder="Ej: rest-1" />
                <datalist id="cat-cust-list">
                  {(s.customers || []).map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </datalist>
              </label>
              <label className="field">
                Precio acordado (COP)
                <input type="number" min="0" value={custPrice} onChange={(e) => setCustPrice(e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                act((v) => {
                  const p = v.products.find((x: any) => x.id === Number(priceProd));
                  if (!custId.trim()) throw Error('ID de cliente requerido');
                  E.saveProduct(v, {...p, customerPrices: {...(p.customerPrices || {}), [custId.trim()]: {price: Number(custPrice)}}});
                  return `Acuerdo guardado para cliente ${custId.trim()}.`;
                })
              }
            >
              Guardar acuerdo cliente
            </button>

            <h3>Promoción temporal</h3>
            <div className="two-col">
              <label className="field">
                ID promoción
                <input value={promoId} onChange={(e) => setPromoId(e.target.value)} />
              </label>
              <label className="field">
                Cantidad mínima
                <input type="number" min="1" value={promoMin} onChange={(e) => setPromoMin(e.target.value)} />
              </label>
              <label className="field">
                Precio promo (COP)
                <input type="number" min="0" value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} />
              </label>
              <label className="field">
                Inicio
                <input type="datetime-local" value={promoStart} onChange={(e) => setPromoStart(e.target.value)} />
              </label>
              <label className="field">
                Fin
                <input type="datetime-local" value={promoEnd} onChange={(e) => setPromoEnd(e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              className="primary"
              onClick={() =>
                act((v) => {
                  const p = v.products.find((x: any) => x.id === Number(priceProd));
                  const startIso = new Date(promoStart).toISOString();
                  const endIso = new Date(promoEnd).toISOString();
                  const nextPromos = [
                    ...(p.promotions || []).filter((x: any) => x.id !== promoId.trim()),
                    {id: promoId.trim(), min: Number(promoMin), price: Number(promoPrice), start: startIso, end: endIso},
                  ];
                  E.saveProduct(v, {...p, promotions: nextPromos});
                  return `Promoción ${promoId.trim()} aplicada.`;
                })
              }
            >
              Guardar promoción
            </button>
          </section>
        </div>
      )}

      {tab === 'costos' && (
        <div className="two-col">
          <section className="panel">
            <h2>Recepción de mercancía y costo promedio</h2>
            <p className="muted small-text">
              Si el inventario inicial no tiene valoración registrada, el motor bloquea el cálculo en vez de inventar costos.
            </p>
            <label className="field">
              Producto (no kit)
              <select value={recvProd} onChange={(e) => setRecvProd(e.target.value)}>
                {s.products.filter((p: any) => !p.kit).map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="two-col">
              <label className="field">
                Cantidad recibida
                <input type="number" min="1" step="1" value={recvQty} onChange={(e) => setRecvQty(e.target.value)} />
              </label>
              <label className="field">
                Costo total lote (COP)
                <input type="number" min="0" step="1" value={recvTotal} onChange={(e) => setRecvTotal(e.target.value)} />
              </label>
            </div>
            <label className="field">
              Referencia única de recepción
              <input value={recvRef} onChange={(e) => setRecvRef(e.target.value)} placeholder="Ej: REC-001" />
            </label>
            <button
              type="button"
              className="primary"
              onClick={() => {
                const ok = act((v) => {
                  const rec = g.PosCosts.receive(v, Number(recvProd), Number(recvQty), Number(recvTotal), recvRef);
                  return `Recepción registrada: ${rec.units} u. · ${fmt(rec.total)} (${rec.reference}).`;
                });
                if (ok) {
                  setRecvTotal('');
                  setRecvRef('');
                }
              }}
            >
              Registrar recepción valorada
            </button>
            <h3>Valorar inventario inicial sin costo</h3>
            <p className="muted small-text">
              Solo aplica a productos con stock físico y sin valoración registrada. El total lo declara el usuario; el sistema no estima costos.
            </p>
            <div className="two-col">
              <label className="field">
                Producto con stock inicial
                <select value={initProd} onChange={(e) => setInitProd(e.target.value)}>
                  {baseProducts.map((p: any) => (
                    <option key={p.id} value={String(p.id)}>
                      #{p.id} · {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Valor total declarado (COP)
                <input type="number" min="1" step="1" value={initTotal} onChange={(e) => setInitTotal(e.target.value)} />
              </label>
            </div>
            <label className="field">
              Referencia única de valoración
              <input value={initRef} onChange={(e) => setInitRef(e.target.value)} placeholder="Ej: ACTA-INV-001" />
            </label>
            <button
              type="button"
              onClick={() => {
                const ok = act((v) => {
                  const rec = g.PosCosts.valueInitial(v, Number(initProd), Number(initTotal), initRef);
                  return `Valoración inicial registrada: ${rec.units} u. · ${fmt(rec.total)} (${rec.reference}).`;
                });
                if (ok) {
                  setInitTotal('');
                  setInitRef('');
                }
              }}
            >
              Registrar valoración inicial
            </button>

            <h3>Recepciones recientes</h3>
            {(s.costReceipts || []).slice(-6).reverse().map((r: any, i: number) => (
              <div className="line-row" key={i}>
                <span className="line-main">
                  <strong>{r.reference}</strong>
                  <small>Producto #{r.id} · {r.units} u.</small>
                </span>
                <strong className="tabular">{fmt(r.total)}</strong>
              </div>
            ))}
          </section>

          <section className="panel">
            <h2>Control de costos e impuestos informativos</h2>
            <label className="check-row">
              <input
                type="checkbox"
                checked={!!s.costTracking}
                onChange={(e) =>
                  act((v) => {
                    v.costTracking = e.target.checked;
                    return e.target.checked ? 'Seguimiento de costos activado.' : 'Seguimiento de costos desactivado.';
                  })
                }
              />
              Activar seguimiento de costo promedio en checkout
            </label>
            <p className="muted small-text">
              Nota: con seguimiento activo, cada venta (incluidos kits) captura el costo promedio de los componentes. Si un producto o componente no tiene valoración registrada, el costo queda pendiente y no se inventa.
            </p>
            <h3>Tarifa tributaria informativa (bps)</h3>
            <p className="muted small-text">No emite factura DIAN. 1900 bps = 19%, 0 bps = exento/no responsable.</p>
            <div className="two-col">
              <label className="field">
                Producto
                <select value={taxRateProd} onChange={(e) => setTaxRateProd(e.target.value)}>
                  {s.products.map((p: any) => (
                    <option key={p.id} value={String(p.id)}>
                      #{p.id} · {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Tarifa (bps, 0–10000)
                <input type="number" min="0" max="10000" value={taxRateBps} onChange={(e) => setTaxRateBps(e.target.value)} />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                act((v) => {
                  const rate = Number(taxRateBps);
                  if (!Number.isSafeInteger(rate) || rate < 0 || rate > 10000) throw Error('Tarifa inválida (0–10000 bps)');
                  v.taxRates = {...(v.taxRates || {}), [Number(taxRateProd)]: rate};
                  return `Tarifa ${rate / 100}% configurada para producto #${taxRateProd}.`;
                })
              }
            >
              Guardar tarifa informativa
            </button>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Unidades costo</th>
                    <th>Valor costo</th>
                    <th>Costo prom.</th>
                    <th>IVA info.</th>
                  </tr>
                </thead>
                <tbody>
                  {baseProducts.map((p: any) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td className="tabular">{p.costUnits ?? '—'}</td>
                      <td className="tabular">{p.costValue != null ? fmt(p.costValue) : '—'}</td>
                      <td className="tabular">
                        {p.costUnits > 0 && p.costValue != null ? fmt(Math.round(p.costValue / p.costUnits)) : 'Sin valorar'}
                      </td>
                      <td className="tabular">{s.taxRates?.[p.id] != null ? `${fmtNum(s.taxRates[p.id] / 100)}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'kits' && (
        <section className="panel">
          <h2>Crear kit / combo</h2>
          <p className="muted small-text">
            Los kits compiten en tiempo real por el stock de sus componentes y guardan <code>kitSnapshot</code> al venderse o reservarse en pedidos. Con seguimiento de costos activo, la salida valora cada componente por su costo promedio; si algún componente no tiene valoración registrada, el costo queda pendiente y no se inventa.
          </p>
          <div className="two-col">
            <label className="field">
              Nombre del combo
              <input value={kitName} onChange={(e) => setKitName(e.target.value)} placeholder="Ej: Combo cafetería" />
            </label>
            <label className="field">
              Precio del combo (COP)
              <input type="number" min="0" value={kitPrice} onChange={(e) => setKitPrice(e.target.value)} />
            </label>
            <label className="field">
              Componente 1
              <select value={kitCompA} onChange={(e) => setKitCompA(e.target.value)}>
                {baseProducts.map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Cantidad componente 1
              <input type="number" min="1" value={kitQtyA} onChange={(e) => setKitQtyA(e.target.value)} />
            </label>
            <label className="field">
              Componente 2 (opcional)
              <select value={kitCompB} onChange={(e) => setKitCompB(e.target.value)}>
                <option value="">Ninguno</option>
                {baseProducts.map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Cantidad componente 2
              <input type="number" min="1" value={kitQtyB} onChange={(e) => setKitQtyB(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const ok = act((v) => {
                const newId = Math.max(0, ...v.products.map((p: any) => p.id)) + 1;
                const kit = [{id: Number(kitCompA), qty: Number(kitQtyA)}];
                if (kitCompB) kit.push({id: Number(kitCompB), qty: Number(kitQtyB)});
                E.saveProduct(v, {id: newId, name: kitName, price: Number(kitPrice), kit});
                return `Kit #${newId} "${kitName}" creado.`;
              });
              if (ok) {
                setKitName('');
                setKitPrice('');
              }
            }}
          >
            Crear kit
          </button>
        </section>
      )}
    </div>
  );
}
