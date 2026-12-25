import {useState} from 'react';
import {ShieldCheck, FileText, Printer, RefreshCw} from 'lucide-react';
import {Badge, EmptyState, Modal, fmt} from './components/ui';

export function ControlDesk({
  state: s,
  act,
}: {
  state: any;
  act: (fn: (v: any) => void | string) => boolean;
}) {
  const g = globalThis as any;
  const [sale, setSale] = useState('');
  const [issuer, setIssuer] = useState('ENVAX Demo');
  const [series, setSeries] = useState('LAB');
  const [format, setFormat] = useState<'thermal80' | 'letter'>('thermal80');
  const [kind, setKind] = useState('invoice');
  const [previewDoc, setPreviewDoc] = useState<{title: string; html: string} | null>(null);

  // Authorization Center
  const [authActor, setAuthActor] = useState('owner-demo');
  const [authAction, setAuthAction] = useState('credit');
  const [authTarget, setAuthTarget] = useState('sale:next');
  const [authReason, setAuthReason] = useState('');

  const selected = s.sales.find((x: any) => String(x.id) === sale);
  const audit = g.FinancialAudit.audit(s);
  let cash: any = null;
  let error = '';
  try {
    if (s.cash?.sessionId) cash = g.CashReconcile.reconcile(s, s.cash.sessionId);
  } catch (e) {
    error = String(e);
  }

  function downloadHtml(d: any) {
    const html = g.PrintLayout.render(d, format);
    const url = URL.createObjectURL(new Blob([html], {type: 'text/html'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${d.id}-${format}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openPreview(d: any) {
    const html = g.PrintLayout.render(d, format);
    setPreviewDoc({title: `${d.id} · ${format === 'thermal80' ? 'Térmico 80 mm' : 'Carta'}`, html});
  }

  const demoUsers = s.demoUsers || [];

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      <div className="two-col">
        <section className="panel">
          <div className="panel-header">
            <h2>Auditoría financiera</h2>
            <Badge tone={audit.ok ? 'success' : 'danger'}>{audit.ok ? 'Íntegra' : `${audit.issues.length} alertas`}</Badge>
          </div>
          <p className="small-text">Ventas auditadas: {audit.sales}</p>
          {audit.issues.map((x: any, i: number) => (
            <div className="line-row" key={i}>
              <span>{x.code}</span>
              <Badge tone="danger">#{x.id}</Badge>
            </div>
          ))}

          <hr style={{border: 0, borderTop: '1px solid var(--border)', width: '100%'}} />

          <h2>Conciliación de caja</h2>
          {error && <p className="muted small-text">{error}</p>}
          {cash ? (
            <div className="kpi-grid">
              <div className="kpi-card">
                <small>Esperado ({cash.type})</small>
                <strong className="tabular">{fmt(cash.expected)}</strong>
              </div>
              <div className="kpi-card">
                <small>Reconstruido</small>
                <strong className="tabular">{fmt(cash.reconstructed)}</strong>
              </div>
              <div className="kpi-card">
                <small>Diferencia libro</small>
                <strong className="tabular" style={{color: cash.ledgerDifference === 0 ? 'var(--success)' : 'var(--danger)'}}>
                  {fmt(cash.ledgerDifference)}
                </strong>
              </div>
              <div className="kpi-card">
                <small>Gastos / Sin clasif.</small>
                <strong className="tabular" style={{fontSize: 15}}>
                  {fmt(cash.expenses)} / {fmt(cash.unclassified)}
                </strong>
              </div>
            </div>
          ) : (
            <p className="muted small-text">Sin sesión activa disponible.</p>
          )}

          <hr style={{border: 0, borderTop: '1px solid var(--border)', width: '100%'}} />

          <div className="panel-header">
            <h2>
              <ShieldCheck size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
              Autorizaciones de un solo uso (demo)
            </h2>
            <Badge tone="warning">Simulación local</Badge>
          </div>
          <p className="muted small-text">
            Tokens de 5 minutos, un solo uso y vinculados a una acción y objetivo exactos. En producción el backend validará identidad y firma.
          </p>
          <div className="two-col">
            <label className="field">
              Autorizador (demo)
              <select value={authActor} onChange={(e) => setAuthActor(e.target.value)}>
                {demoUsers.map((u: any) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.id} ({u.role})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Operación protegida
              <select value={authAction} onChange={(e) => setAuthAction(e.target.value)}>
                {['credit', 'refund', 'cancel', 'expense', 'transfer', 'restore', 'price', 'close'].map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Objetivo
              <input value={authTarget} onChange={(e) => setAuthTarget(e.target.value)} placeholder="Ej: sale:next o backup:restore" />
            </label>
            <label className="field">
              Motivo obligatorio
              <input value={authReason} onChange={(e) => setAuthReason(e.target.value)} placeholder="Ej: Aprobación cliente habitual" />
            </label>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              const ok = act((v) => {
                const tok = g.PosAuthorization.approve(v, authActor, authAction, authTarget, authReason);
                return `Autorización #${tok.id} emitida (${tok.action} → ${tok.target}), vence en 5 min.`;
              });
              if (ok) setAuthReason('');
            }}
          >
            Emitir autorización (5 min)
          </button>
          {(s.approvals || []).slice(-6).reverse().map((a: any) => {
            const expired = Date.now() >= a.expiresAt;
            return (
              <div className="line-row" key={a.id}>
                <span className="line-main">
                  <strong>
                    #{a.id} · {a.action} → {a.target}
                  </strong>
                  <small>
                    {a.actor} · {a.reason}
                  </small>
                </span>
                <Badge tone={a.used ? 'neutral' : expired ? 'danger' : 'success'}>
                  {a.used ? 'Usada' : expired ? 'Vencida' : 'Activa'}
                </Badge>
              </div>
            );
          })}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>
              <FileText size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
              Documentos internos e impresión
            </h2>
          </div>
          <label className="field">
            Venta
            <select value={sale} onChange={(e) => setSale(e.target.value)}>
              <option value="">Seleccione venta</option>
              {s.sales.map((x: any) => (
                <option key={x.id} value={String(x.id)}>
                  #{x.id} · {fmt(x.total)}
                </option>
              ))}
            </select>
          </label>
          <div className="btn-row">
            <button
              type="button"
              disabled={!selected}
              onClick={() =>
                act((v) => {
                  g.PosDocuments.issue(v, selected.id);
                  return 'Comprobante interno generado (idempotente).';
                })
              }
            >
              Generar comprobante
            </button>
            <button
              type="button"
              disabled={!selected}
              onClick={() =>
                act((v) => {
                  g.PosDocuments.issue(v, selected.id, 'delivery_note');
                  return 'Remisión interna generada (idempotente).';
                })
              }
            >
              Generar remisión
            </button>
          </div>
          <label className="field">
            Formato de vista previa
            <select value={format} onChange={(e) => setFormat(e.target.value as 'thermal80' | 'letter')}>
              <option value="thermal80">Térmico 80 mm (POS-80 / POS-90)</option>
              <option value="letter">Carta (impresora HP / red)</option>
            </select>
          </label>
          {(s.documents || [])
            .filter((d: any) => d.saleId === selected?.id)
            .map((d: any) => (
              <div className="payment-card" key={d.id}>
                <div className="panel-header">
                  <strong>{d.id}</strong>
                  <Badge tone="info">No fiscal</Badge>
                </div>
                <div className="btn-row">
                  <button type="button" onClick={() => openPreview(d)}>
                    <Printer size={15} />
                    Vista previa
                  </button>
                  <button type="button" onClick={() => downloadHtml(d)}>
                    Descargar HTML
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      act((v) => {
                        g.PosDocuments.enqueue(v, d.id, v.activeRegister || 'Caja 1');
                        return 'Trabajo encolado (no confirma impresión física).';
                      })
                    }
                  >
                    Encolar impresión
                  </button>
                </div>
              </div>
            ))}

          <h3>Cola de impresión</h3>
          {(s.printJobs || []).length === 0 ? (
            <EmptyState title="Cola vacía" description="Los trabajos enviados se muestran aquí con reintentos." />
          ) : (
            (s.printJobs || []).map((j: any) => (
              <div className="payment-card" key={j.id}>
                <div className="panel-header">
                  <span>
                    <strong>{j.documentId}</strong> · {j.terminal} (intentos: {j.attempts})
                  </span>
                  <Badge tone={j.status === 'submitted' ? 'success' : j.status === 'failed' ? 'danger' : 'warning'}>
                    {j.status}
                  </Badge>
                </div>
                {(j.status === 'queued' || j.status === 'failed') && (
                  <div className="btn-row">
                    <button
                      type="button"
                      onClick={() =>
                        act((v) => {
                          g.PosDocuments.result(v, j.id, j.terminal, 'submitted');
                          return `Trabajo #${j.id} marcado como enviado (simulado, no verifica papel físico).`;
                        })
                      }
                    >
                      Marcar enviado (simulado)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        act((v) => {
                          g.PosDocuments.result(v, j.id, j.terminal, 'failed');
                          return `Fallo registrado en trabajo #${j.id}. Puede reintentarse.`;
                        })
                      }
                    >
                      Simular fallo
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          <hr style={{border: 0, borderTop: '1px solid var(--border)', width: '100%'}} />

          <h3>Solicitudes fiscales de laboratorio (sin DIAN)</h3>
          <p className="muted small-text">No transmite a DIAN, no inventa CUFE ni emite factura válida.</p>
          <div className="two-col">
            <label className="field">
              Emisor de prueba
              <input value={issuer} onChange={(e) => setIssuer(e.target.value)} />
            </label>
            <label className="field">
              Serie de prueba
              <input value={series} onChange={(e) => setSeries(e.target.value)} />
            </label>
          </div>
          <label className="field">
            Tipo de solicitud
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="invoice">Factura electrónica (cola)</option>
              <option value="pos_equivalent">Documento equivalente POS (cola)</option>
            </select>
          </label>
          <button
            type="button"
            disabled={!selected}
            onClick={() =>
              act((v) => {
                g.FiscalBridge.request(v, selected.id, kind, {issuer, series});
                return 'Solicitud fiscal local registrada (no válida ante DIAN).';
              })
            }
          >
            Crear solicitud local
          </button>
          {(s.fiscalJobs || []).map((j: any) => (
            <div className="payment-card" key={j.id}>
              <div className="panel-header">
                <span>
                  <strong>{j.id}</strong> · intentos: {j.attempts}
                </span>
                <Badge tone={j.status === 'simulated_rejected' ? 'danger' : j.status === 'simulated_response' ? 'info' : 'warning'}>
                  {j.status}
                </Badge>
              </div>
              {['queued', 'retry'].includes(j.status) && (
                <div className="btn-row">
                  <button
                    type="button"
                    onClick={() =>
                      act((v) => {
                        g.FiscalBridge.simulate(v, j.id, 'retry');
                        return `Reintento simulado en ${j.id}.`;
                      })
                    }
                  >
                    <RefreshCw size={14} />
                    Reintento
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      act((v) => {
                        g.FiscalBridge.simulate(v, j.id, 'simulated_rejected');
                        return `Rechazo simulado en ${j.id}.`;
                      })
                    }
                  >
                    Simular rechazo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      act((v) => {
                        g.FiscalBridge.simulate(v, j.id, 'simulated_response');
                        return `Respuesta simulada (NO válida ante DIAN) en ${j.id}.`;
                      })
                    }
                  >
                    Simular respuesta
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>
      </div>

      <Modal
        open={!!previewDoc}
        wide
        title={previewDoc?.title || 'Vista previa'}
        subtitle="DOCUMENTO INTERNO — NO ES FACTURA ELECTRÓNICA"
        onClose={() => setPreviewDoc(null)}
        footer={
          <button type="button" className="primary" onClick={() => setPreviewDoc(null)}>
            Cerrar vista previa
          </button>
        }
      >
        {previewDoc && (
          <iframe
            title="Vista previa documento"
            className="preview-frame"
            sandbox=""
            srcDoc={previewDoc.html}
          />
        )}
      </Modal>
    </div>
  );
}
