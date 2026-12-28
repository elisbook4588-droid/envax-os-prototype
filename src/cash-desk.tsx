import {useState} from 'react';
import {Wallet, ArrowLeftRight, Calculator, RotateCcw} from 'lucide-react';
import {Badge, fmt, fmtNum} from './components/ui';

export function CashDesk({
  state: s,
  act,
}: {
  state: any;
  act: (fn: (v: any) => void | string) => boolean;
}) {
  const g = globalThis as any;
  const C = g.CashPro;
  const P = g.PosComplete;
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState('Gasto');
  const [target, setTarget] = useState('Caja 2');
  const [support, setSupport] = useState('');
  const [movementRef, setMovementRef] = useState('');
  const [q, setQ] = useState<number[]>(() => C.denominations.map(() => 0));
  const [sale, setSale] = useState(0);
  const [product, setProduct] = useState(0);
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState('Efectivo');
  const [ref, setRef] = useState('');
  const [verified, setVerified] = useState(false);

  const selected = s.sales.find((x: any) => x.id === sale);
  const payment = {method, amount: Number(amount), reference: ref, verified};
  const counted = q.reduce((a, x, i) => a + x * C.denominations[i], 0);
  const report = s.cash ? C.report(structuredClone(s)) : null;

  let reconcile: any = null;
  if (s.cash?.sessionId) {
    try {
      reconcile = g.CashReconcile.reconcile(s, s.cash.sessionId);
    } catch {
      reconcile = null;
    }
  }
  const ledgerOk =
    !!reconcile &&
    reconcile.ledgerDifference === 0 &&
    reconcile.issues.every((i: string) => i === 'Diferencia de efectivo físico en cierre');

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      {report && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <small>Estado / Informe</small>
            <strong>
              {report.type} · #{s.cash.sessionId}
            </strong>
            <Badge tone={s.cash.closed ? 'neutral' : 'success'}>
              {s.cash.closed ? 'Cerrada' : 'Abierta'}
            </Badge>
          </div>
          <div className="kpi-card">
            <small>Base inicial (inmutable)</small>
            <strong className="tabular">{fmt(report.base)}</strong>
          </div>
          <div className="kpi-card">
            <small>Efectivo esperado</small>
            <strong className="tabular">{fmt(report.expected)}</strong>
          </div>
          <div className="kpi-card">
            <small>Conciliación libro</small>
            <strong className="tabular">{reconcile ? fmt(reconcile.reconstructed) : '—'}</strong>
            {reconcile && (
              <Badge tone={ledgerOk ? 'success' : 'danger'}>
                {ledgerOk ? 'Conciliada' : `Dif libro: ${fmt(reconcile.ledgerDifference)}`}
              </Badge>
            )}
          </div>
        </div>
      )}

      <div className="two-col">
        <section className="panel">
          <div className="panel-header">
            <h2>
              <Wallet size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
              Movimientos y traslados
            </h2>
          </div>
          <label className="field">
            Importe (COP)
            <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="field">
            Motivo / justificación
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Obligatorio para movimientos, diferencias y devoluciones" />
          </label>
          <label className="field">
            Soporte documental (referencia)
            <input value={support} onChange={(e) => setSupport(e.target.value)} placeholder="Ej: Recibo #104 / Comprobante" />
          </label>
          <div className="two-col">
            <label className="field">
              Concepto
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {['Gasto', 'Nómina', 'Flete', 'Domicilio', 'Anticipo', 'Retiro', 'Pago proveedor', 'Otro ingreso', 'Otro egreso'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Referencia única del movimiento
              <input value={movementRef} onChange={(e) => setMovementRef(e.target.value)} placeholder="Ej: MOV-001" />
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              const ok = act((v) => {
                g.CashReconcile.movement(v, {
                  kind: category === 'Otro ingreso' ? 'in' : 'out',
                  amount: Number(amount),
                  category,
                  reason,
                  support,
                  reference: movementRef,
                });
                return `Movimiento ${category} por ${fmt(Number(amount))} registrado.`;
              });
              if (ok) {
                setAmount('');
                setMovementRef('');
                setSupport('');
              }
            }}
          >
            Registrar movimiento
          </button>

          <hr style={{border: 0, borderTop: '1px solid var(--border)', width: '100%'}} />

          <div className="btn-row" style={{alignItems: 'flex-end'}}>
            <label className="field" style={{flex: 1}}>
              Caja destino para traslado
              <select value={target} onChange={(e) => setTarget(e.target.value)}>
                {['Caja 1', 'Caja 2', 'Caja externa'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() =>
                act((v) => {
                  P.run(v, (d: any) => C.transfer(d, target, Number(amount), reason));
                  return `Traslado de ${fmt(Number(amount))} hacia ${target}.`;
                })
              }
            >
              <ArrowLeftRight size={16} />
              Trasladar efectivo
            </button>
          </div>

          <h3>
            <Calculator size={16} style={{verticalAlign: 'middle', marginRight: 6}} />
            Arqueo por denominaciones
          </h3>
          <div className="denom-grid">
            {C.denominations.map((n: number, i: number) => (
              <label className="field" key={n}>
                {fmt(n)}
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={q[i]}
                  onChange={(e) => setQ((old) => old.map((x, j) => (j === i ? Math.max(0, Number(e.target.value)) : x)))}
                />
              </label>
            ))}
          </div>
          <div className="total-box">
            <span>Conteo físico</span>
            <strong>{fmt(counted)}</strong>
          </div>
          {report && (
            <p className="muted small-text">
              Diferencia estimada vs esperado:{' '}
              <strong style={{color: counted - report.expected === 0 ? 'var(--success)' : 'var(--danger)'}}>
                {fmt(counted - report.expected)}
              </strong>
            </p>
          )}
          <button
            type="button"
            className="primary"
            disabled={!s.cash || s.cash.closed}
            onClick={() =>
              act((v) => {
                P.run(v, (d: any) => C.close(d, q, reason));
                return `Caja cerrada con arqueo (${fmt(counted)}).`;
              })
            }
          >
            Cerrar con arqueo (Informe Z)
          </button>
        </section>

        <section className="panel">
          <h2>
            <RotateCcw size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
            Abonos y devoluciones
          </h2>
          <label className="field">
            Venta
            <select
              value={sale}
              onChange={(e) => {
                setSale(Number(e.target.value));
                setProduct(0);
              }}
            >
              <option value={0}>Seleccione venta</option>
              {s.sales.map((x: any) => (
                <option key={x.id} value={x.id}>
                  #{x.id} · {fmt(x.total)}
                  {x.cancelled ? ' (Cancelada)' : ''}
                </option>
              ))}
            </select>
          </label>
          <p className="muted small-text">
            Saldo crédito pendiente:{' '}
            <strong className="tabular">{fmt((s.receivables || []).find((x: any) => x.saleId === sale)?.balance || 0)}</strong>
          </p>
          <label className="field">
            Medio
            <select
              value={method}
              onChange={(e) => {
                setMethod(e.target.value);
                setVerified(false);
                setRef('');
              }}
            >
              {g.Payments.methods
                .filter((x: string) => x !== 'Crédito ENVAX')
                .map((x: string) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
          </label>
          {method !== 'Efectivo' && (
            <>
              <label className="field">
                Referencia única
                <input value={ref} onChange={(e) => setRef(e.target.value)} />
              </label>
              <label className="check-row">
                <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
                Confirmación simulada (foto no acredita pago)
              </label>
            </>
          )}
          <button
            type="button"
            onClick={() =>
              act((v) => {
                P.collect(v, sale, payment);
                return `Abono registrado por ${fmt(Number(amount))}.`;
              })
            }
          >
            Registrar abono (importe de tesorería)
          </button>

          <hr style={{border: 0, borderTop: '1px solid var(--border)', width: '100%'}} />

          <div className="two-col">
            <label className="field">
              Producto a devolver
              <select value={product} onChange={(e) => setProduct(Number(e.target.value))}>
                <option value={0}>Seleccione</option>
                {selected?.lines.map((x: any) => (
                  <option key={x.id} value={x.id}>
                    {x.name} (×{x.qty})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Cantidad
              <input type="number" min="1" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
            </label>
          </div>
          <button
            type="button"
            onClick={() =>
              act((v) => {
                const ret = P.refund(v, sale, product, qty, reason, payment);
                return `Devolución registrada (${fmt(ret.amount)}).`;
              })
            }
          >
            Devolver (motivo de tesorería)
          </button>

          <h3>Informe {report?.type || '—'} y conciliación</h3>
          {report ? (
            <div className="kpi-card">
              <p className="small-text">
                Base: {fmt(report.base)} · Esperado: {fmt(report.expected)} · Diferencia física:{' '}
                {report.difference != null ? fmt(report.difference) : 'Sin cierre'}
              </p>
              <p className="small-text">
                Ventas: {fmtNum(report.sales.length)} · Movimientos: {fmtNum(report.operations.length)}
              </p>
              {reconcile && (
                <p className="small-text">
                  Gastos clasificados: {fmt(reconcile.expenses)} · Sin clasificar: {fmt(reconcile.unclassified)}
                </p>
              )}
            </div>
          ) : (
            <p className="muted small-text">Sin sesión activa.</p>
          )}

          <h3>Historial de sesiones</h3>
          {(s.sessions || []).length === 0 ? (
            <p className="muted small-text">Aún no hay sesiones registradas.</p>
          ) : (
            (s.sessions || []).map((x: any) => (
              <div className="line-row" key={x.sessionId}>
                <span className="line-main">
                  <strong>
                    #{x.sessionId} · {x.register}
                  </strong>
                  <small>Operador: {x.operator}</small>
                </span>
                <Badge tone={x.closed ? 'neutral' : 'success'}>{x.closed ? 'Cerrada' : 'Abierta'}</Badge>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
