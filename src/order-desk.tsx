import {useState} from 'react';
import {ClipboardList, Printer, Truck} from 'lucide-react';
import {Badge, EmptyState, fmt} from './components/ui';

export function OrderDesk({
  state: s,
  act,
  activeActor,
}: {
  state: any;
  act: (fn: (v: any) => void | string) => boolean;
  activeActor: string;
}) {
  const G = globalThis as any;
  const P = G.PosIntegrated;
  const [customer, setCustomer] = useState('');
  const [channel, setChannel] = useState('WhatsApp');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [partial, setPartial] = useState(false);
  const [shippingCharge, setShippingCharge] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [shippingAdvance, setShippingAdvance] = useState('0');
  const [shippingOwner, setShippingOwner] = useState('Cliente');
  const [isBackorder, setIsBackorder] = useState(false);
  const [etaDate, setEtaDate] = useState('');

  const [id, setId] = useState(0);
  const [parts, setParts] = useState<any[]>([{method: 'Efectivo', amount: 0}]);
  const [received, setReceived] = useState(0);
  const [approved, setApproved] = useState(false);
  const [creditReason, setCreditReason] = useState('');
  const [reason, setReason] = useState('');
  const activeUser = (s.demoUsers || []).find((u: any) => u.id === activeActor);

  const orders = s.posOrders || [];
  const o = orders.find((x: any) => x.id === id);
  const total = o?.lines.reduce((a: number, l: any) => a + l.qty * l.price, 0) || 0;
  const paidSum = parts.reduce((a, p) => a + (Number(p.amount) || 0), 0);

  function patch(i: number, p: any) {
    setParts((old) => old.map((x, j) => (i === j ? {...x, ...p} : x)));
  }

  function statusTone(st: string) {
    if (st === 'Entregado') return 'success';
    if (st === 'Cancelado') return 'danger';
    if (st === 'Reservado') return 'warning';
    return 'info';
  }

  return (
    <div className="two-col">
      <section className="panel">
        <div className="panel-header">
          <h2>
            <ClipboardList size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
            Nuevo pedido / encargo
          </h2>
        </div>
        <div className="two-col">
          <label className="field">
            Cliente
            <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Nombre o ID de cliente" />
          </label>
          <label className="field">
            Canal
            <select value={channel} onChange={(e) => setChannel(e.target.value)}>
              {['WhatsApp', 'Mostrador', 'Web'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>

        <h3>Cantidades solicitadas</h3>
        {s.products
          .slice()
          .sort((a: any, b: any) => a.id - b.id)
          .map((p: any) => (
            <label className="field" key={p.id}>
              {p.name}
              {p.kit ? ' [Kit]' : ''} · Disponible {G.Envax.available(s, p.id)}
              <input
                type="number"
                min="0"
                value={quantities[p.id] || 0}
                onChange={(e) => setQuantities({...quantities, [p.id]: Number(e.target.value)})}
              />
            </label>
          ))}
        <p className="muted small-text">
          Los kits se reservan por sus componentes (snapshot histórico) y compiten por stock con los productos individuales. Si un faltante
          no está autorizado por el cliente, la reserva se rechaza completa sin descontar inventario.
        </p>

        <label className="check-row">
          <input type="checkbox" checked={partial} onChange={(e) => setPartial(e.target.checked)} />
          Cliente acepta entrega parcial ante faltantes
        </label>

        <h3>
          <Truck size={16} style={{verticalAlign: 'middle', marginRight: 6}} />
          Domicilio y encargo (separados del producto)
        </h3>
        <div className="two-col">
          <label className="field">
            Cargo cliente (COP)
            <input type="number" min="0" value={shippingCharge} onChange={(e) => setShippingCharge(e.target.value)} />
          </label>
          <label className="field">
            Costo real domicilio (COP)
            <input type="number" min="0" value={shippingCost} onChange={(e) => setShippingCost(e.target.value)} />
          </label>
          <label className="field">
            Anticipo flete (COP)
            <input type="number" min="0" value={shippingAdvance} onChange={(e) => setShippingAdvance(e.target.value)} />
          </label>
          <label className="field">
            Responsable domicilio
            <select value={shippingOwner} onChange={(e) => setShippingOwner(e.target.value)}>
              <option>Cliente</option>
              <option>ENVAX</option>
            </select>
          </label>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={isBackorder} onChange={(e) => setIsBackorder(e.target.checked)} />
          Es producto por encargo con fecha estimada
        </label>
        {isBackorder && (
          <label className="field">
            Fecha estimada de entrega
            <input type="date" value={etaDate} onChange={(e) => setEtaDate(e.target.value)} />
          </label>
        )}

        <button
          type="button"
          className="primary"
          onClick={() => {
            const ok = act((v) => {
              const charge = Number(shippingCharge) || 0;
              const cost = Number(shippingCost) || 0;
              const advance = Number(shippingAdvance) || 0;
              if (![charge, cost, advance].every((n) => Number.isSafeInteger(n) && n >= 0)) {
                throw Error('Valores de domicilio inválidos');
              }
              if (advance > cost) throw Error('El anticipo de domicilio no puede superar el costo real');
              if (isBackorder && !etaDate) throw Error('El encargo requiere fecha estimada de entrega');
              const created = P.create(
                v,
                customer,
                channel,
                Object.entries(quantities)
                  .filter(([, q]) => q > 0)
                  .map(([pid, qty]) => ({id: Number(pid), qty})),
                partial,
              );
              const targetOrder = v.posOrders.find((x: any) => x.id === created.id);
              if (targetOrder) {
                if (charge || cost || advance) {
                  targetOrder.delivery = {charge, cost, advance, responsible: shippingOwner};
                }
                if (isBackorder) {
                  targetOrder.backorder = {enabled: true, estimatedDate: etaDate};
                }
                if (targetOrder.delivery || targetOrder.backorder) {
                  v.events.push({
                    type: 'pos.order.details',
                    at: new Date().toISOString(),
                    data: {
                      orderId: created.id,
                      delivery: targetOrder.delivery || null,
                      backorder: targetOrder.backorder || null,
                      operator: v.operator || null,
                      actor: activeActor,
                    },
                  });
                }
              }
              return `Pedido #${created.id} reservado (${created.status}).`;
            });
            if (ok) {
              setQuantities({});
              setPartial(false);
              setCustomer('');
              setShippingCharge('0');
              setShippingCost('0');
              setShippingAdvance('0');
              setIsBackorder(false);
              setEtaDate('');
            }
          }}
        >
          Reservar pedido
        </button>
      </section>

      <section className="panel">
        <h2>Pedidos registrados ({orders.length})</h2>
        {orders.length === 0 ? (
          <EmptyState icon={<ClipboardList size={28} />} title="Sin pedidos aún" description="Reserva un pedido para seguir su pago, preparación y despacho." />
        ) : (
          orders.map((x: any) => (
            <button
              type="button"
              key={x.id}
              className="list-card-btn"
              aria-pressed={id === x.id}
              onClick={() => {
                setId(x.id);
                setParts([{method: 'Efectivo', amount: 0}]);
                setApproved(false);
                setReceived(0);
              }}
            >
              <span>
                #{x.id} · {x.customer} ({x.channel})
              </span>
              <Badge tone={statusTone(x.status)}>{x.status}</Badge>
            </button>
          ))
        )}

        {o && (
          <div style={{display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8, borderTop: '1px solid var(--border)'}}>
            <div className="panel-header">
              <h3>Pedido #{o.id}</h3>
              <Badge tone={statusTone(o.status)}>{o.status}</Badge>
            </div>
            {o.lines.map((l: any) => (
              <div className="line-row" key={l.id}>
                <span className="line-main">
                  {l.name}
                  <small>
                    Asignado: {l.qty} / Solicitado: {l.requested}
                  </small>
                </span>
                {l.qty < l.requested && <Badge tone="warning">Parcial</Badge>}
              </div>
            ))}
            {o.delivery && (
              <p className="muted small-text">
                Domicilio: cargo {fmt(o.delivery.charge)} · costo {fmt(o.delivery.cost)} · anticipo {fmt(o.delivery.advance)} · resp. {o.delivery.responsible}
              </p>
            )}
            {o.backorder?.enabled && (
              <p className="muted small-text">Encargo — ETA: {o.backorder.estimatedDate || 'Por confirmar'}</p>
            )}
            <div className="total-box">
              <span>Total pedido</span>
              <strong>{fmt(total)}</strong>
            </div>

            {o.status === 'Reservado' && (
              <>
                {parts.map((p, i) => (
                  <div className="payment-card" key={i}>
                    <select
                      aria-label="Medio"
                      value={p.method}
                      onChange={(e) => patch(i, {method: e.target.value, reference: '', verified: false})}
                    >
                      {G.Payments.methods.map((m: string) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                    <div className="btn-row">
                      <input
                        style={{flex: 1}}
                        aria-label="Importe"
                        type="number"
                        min="0"
                        value={p.amount}
                        onChange={(e) => patch(i, {amount: Number(e.target.value)})}
                      />
                      <button
                        type="button"
                        onClick={() => patch(i, {amount: Math.max(0, total - paidSum + (Number(p.amount) || 0))})}
                      >
                        Completar saldo
                      </button>
                    </div>
                    {!['Efectivo', 'Crédito ENVAX'].includes(p.method) && (
                      <>
                        <input
                          placeholder="Referencia única"
                          value={p.reference || ''}
                          onChange={(e) => patch(i, {reference: e.target.value})}
                        />
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={!!p.verified}
                            onChange={(e) => patch(i, {verified: e.target.checked})}
                          />
                          Acreditación simulada (foto no acredita)
                        </label>
                      </>
                    )}
                    {parts.length > 1 && (
                      <button type="button" onClick={() => setParts((old) => old.filter((_, j) => j !== i))}>
                        Quitar
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={() => setParts([...parts, {method: 'Efectivo', amount: 0}])}>
                  Agregar medio
                </button>
                <label className="field">
                  Efectivo recibido
                  <input type="number" min="0" value={received} onChange={(e) => setReceived(Number(e.target.value))} />
                </label>
                {parts.some((p) => p.method === 'Crédito ENVAX' && p.amount > 0) && (
                  <div className="payment-card">
                    <label className="check-row">
                      <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
                      Autorización de crédito (rol activo: {activeUser?.name || activeActor}; requiere Propietario)
                    </label>
                    <label className="field">
                      Motivo autorización
                      <input
                        value={creditReason}
                        onChange={(e) => setCreditReason(e.target.value)}
                        placeholder="Ej: Cupo aprobado cliente frecuente"
                      />
                    </label>
                  </div>
                )}
                <div className="btn-row">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      const ok = act((v) => {
                        const usesCredit = parts.some((p) => p.method === 'Crédito ENVAX' && p.amount > 0);
                        let sale: any;
                        if (usesCredit) {
                          if (!approved) throw Error('Crédito requiere autorización explícita del propietario');
                          const target = `sale:${v.sales.length + 1}`;
                          const tok = G.PosAuthorization.approve(
                            v,
                            activeActor,
                            'credit',
                            target,
                            creditReason.trim() || 'Crédito en pedido autorizado en caja',
                          );
                          sale = G.PosAuthorization.execute(v, tok.id, 'credit', target, (d: any) =>
                            P.settle(d, id, parts, true, received),
                          );
                        } else {
                          sale = P.settle(v, id, parts, false, received);
                        }
                        return `Pedido #${id} liquidado (Venta #${sale.id}).`;
                      });
                      if (ok) {
                        setApproved(false);
                        setCreditReason('');
                      }
                    }}
                  >
                    Liquidar pedido
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      act((v) => {
                        P.cancel(v, id);
                        return `Reserva #${id} cancelada y stock liberado.`;
                      })
                    }
                  >
                    Cancelar reserva
                  </button>
                </div>
              </>
            )}

            {['Pagado', 'Preparando', 'Preparado'].includes(o.status) && (
              <>
                <h3>Cancelar pedido pagado</h3>
                <p className="muted small-text">
                  Saldo a reembolsar:{' '}
                  <strong className="tabular">
                    {fmt(total - ((s.receivables || []).find((x: any) => x.saleId === o.saleId)?.balance || 0))}
                  </strong>
                </p>
                <input placeholder="Motivo obligatorio" value={reason} onChange={(e) => setReason(e.target.value)} />
                {parts.map((p, i) => (
                  <div key={i} className="payment-card">
                    <select
                      value={p.method}
                      onChange={(e) => patch(i, {method: e.target.value, reference: '', verified: false})}
                    >
                      {G.Payments.methods
                        .filter((m: string) => m !== 'Crédito ENVAX')
                        .map((m: string) => (
                          <option key={m}>{m}</option>
                        ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      value={p.amount}
                      onChange={(e) => patch(i, {amount: Number(e.target.value)})}
                    />
                    {p.method !== 'Efectivo' && (
                      <>
                        <input
                          placeholder="Referencia de reembolso"
                          value={p.reference || ''}
                          onChange={(e) => patch(i, {reference: e.target.value})}
                        />
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={!!p.verified}
                            onChange={(e) => patch(i, {verified: e.target.checked})}
                          />
                          Confirmación simulada
                        </label>
                      </>
                    )}
                    {parts.length > 1 && (
                      <button type="button" onClick={() => setParts((old) => old.filter((_, j) => j !== i))}>
                        Quitar
                      </button>
                    )}
                  </div>
                ))}
                <div className="btn-row">
                  <button type="button" onClick={() => setParts([...parts, {method: 'Efectivo', amount: 0}])}>
                    Agregar reembolso
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() =>
                      act((v) => {
                        P.cancelPaid(v, id, reason, parts.filter((p) => p.amount !== 0));
                        setReason('');
                        return `Pedido #${id} cancelado con reembolso registrado.`;
                      })
                    }
                  >
                    Confirmar cancelación
                  </button>
                </div>
              </>
            )}

            {['Pagado', 'Preparando', 'Preparado', 'Despachado'].includes(o.status) && (
              <button
                type="button"
                className="success"
                onClick={() =>
                  act((v) => {
                    P.advance(v, id);
                    return `Pedido #${id} avanzado al siguiente estado.`;
                  })
                }
              >
                Avanzar a siguiente estado
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export function SaleHistory({state: s}: {state: any}) {
  const [id, setId] = useState(0);
  const g = globalThis as any;
  const sale = s.sales.find((x: any) => x.id === id);

  return (
    <div className="two-col">
      <section className="panel">
        <h2>Ventas registradas ({s.sales.length})</h2>
        {s.sales.length === 0 ? (
          <EmptyState title="Aún no hay ventas" description="Realiza una venta en el POS para consultar tickets aquí." />
        ) : (
          s.sales
            .slice()
            .reverse()
            .map((x: any) => (
              <button
                type="button"
                key={x.id}
                className="list-card-btn"
                aria-pressed={id === x.id}
                onClick={() => setId(x.id)}
              >
                <span>
                  #{x.id} · {x.register || 'Caja'} · {x.customer || 'Consumidor final'}
                </span>
                <strong className="tabular">{fmt(x.total)}</strong>
              </button>
            ))
        )}
      </section>

      <section className="panel ticket">
        <div className="panel-header">
          <h2>Comprobante no fiscal</h2>
          {sale && <Badge tone={sale.cancelled ? 'danger' : 'info'}>{sale.cancelled ? 'Cancelada' : 'Interno'}</Badge>}
        </div>
        {!sale ? (
          <EmptyState title="Selecciona una venta" description="Aquí podrás visualizar y reimprimir el comprobante interno." />
        ) : (
          <>
            <p className="muted small-text">
              ENVAX · Venta #{sale.id} · {sale.customer || 'Consumidor final'} · {sale.operator || '—'}
            </p>
            {sale.lines.map((l: any) => (
              <div className="line-row" key={l.id}>
                <span>
                  {l.qty} × {l.name}
                </span>
                <strong className="tabular">{fmt(l.qty * l.price)}</strong>
              </div>
            ))}
            <div className="total-box">
              <span>Total</span>
              <strong>{fmt(sale.total)}</strong>
            </div>
            {(sale.payments || []).map((p: any, i: number) => (
              <div className="line-row" key={i}>
                <span>
                  {p.method}
                  {p.reference ? ` (${p.reference})` : ''}
                </span>
                <span className="tabular">{fmt(p.amount)}</span>
              </div>
            ))}
            <p className="small-text">Cambio: {fmt(sale.change || 0)}</p>
            {sale.costTotal != null && (
              <p className="small-text">
                Costo histórico: {fmt(sale.costTotal)} · Margen: {g.PosCosts.margin(sale) != null ? fmt(g.PosCosts.margin(sale)) : 'Requiere IVA info.'}
              </p>
            )}
            <p className="muted small-text">Prototipo · Documento interno no válido como factura fiscal DIAN.</p>
            <button type="button" className="primary no-print" onClick={() => window.print()}>
              <Printer size={16} />
              Imprimir comprobante (HTML)
            </button>
          </>
        )}
      </section>
    </div>
  );
}
