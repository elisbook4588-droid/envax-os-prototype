import {useState} from 'react';
import {Download, Upload, History, RotateCcw} from 'lucide-react';
import {Badge, Modal, fmtNum} from './components/ui';

export function SafetyDesk({
  state: s,
  act,
  onRecoverPrevious,
}: {
  state: any;
  act: (fn: (v: any) => void | string) => boolean;
  onRecoverPrevious: () => void;
}) {
  const F = (globalThis as any).PosSafety;
  const [importText, setImportText] = useState('');
  const [previewState, setPreviewState] = useState<any | null>(null);
  const [importError, setImportError] = useState('');
  const [auditFilter, setAuditFilter] = useState('');

  function download() {
    const blob = new Blob([F.backup(s)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'envax-pos-respaldo.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function validateBackup(raw: string) {
    setImportError('');
    try {
      const parsed = F.restore(raw);
      setPreviewState(parsed);
    } catch (e) {
      setPreviewState(null);
      setImportError(e instanceof Error ? e.message : String(e));
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setImportText(text);
      validateBackup(text);
    };
    reader.readAsText(file);
  }

  const events = (s.events || [])
    .slice()
    .reverse()
    .filter((e: any) => !auditFilter.trim() || String(e.type).toLowerCase().includes(auditFilter.toLowerCase()))
    .slice(0, 40);

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      <section className="panel">
        <h2>Inventario y proyección en unidades base</h2>
        <p className="muted small-text">
          Existencia física estimada = disponible + reservado + pagado pendiente de despacho. No equivale a conteo físico verificado.
        </p>
        <div className="table-scroll" tabIndex={0} aria-label="Existencias por producto">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Disponible</th>
                <th>Reservado</th>
                <th>Pagado sin despacho</th>
                <th>Físico estimado</th>
              </tr>
            </thead>
            <tbody>
              {F.inventory(s)
                .slice()
                .sort((a: any, b: any) => a.id - b.id)
                .map((p: any) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td className="tabular">{fmtNum(p.available)}</td>
                  <td className="tabular">{fmtNum(p.reserved)}</td>
                  <td className="tabular">{fmtNum(p.paidPending)}</td>
                  <td className="tabular">
                    <strong>{fmtNum(p.physical)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>Respaldos y recuperación</h2>
          <p className="muted small-text">
            Datos locales de demostración. Todo respaldo inválido se rechaza sin sobrescribir la información actual.
          </p>
          <div className="btn-row">
            <button type="button" className="primary" onClick={download}>
              <Download size={16} />
              Exportar respaldo JSON
            </button>
            <button type="button" onClick={onRecoverPrevious}>
              <RotateCcw size={16} />
              Recuperar snapshot anterior
            </button>
          </div>
          <label className="field">
            Cargar archivo de respaldo (.json)
            <input type="file" accept=".json,application/json" onChange={onFile} />
          </label>
          <label className="field">
            O pegar JSON de respaldo para vista previa
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"format":"envax-pos-backup","version":1,...}'
            />
          </label>
          {importError && <Badge tone="danger">Rechazado: {importError}</Badge>}
          <button type="button" disabled={!importText.trim()} onClick={() => validateBackup(importText)}>
            <Upload size={16} />
            Validar y previsualizar restauración
          </button>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>
              <History size={18} style={{verticalAlign: 'middle', marginRight: 6}} />
              Auditoría local (últimos 40)
            </h2>
          </div>
          <input
            aria-label="Filtrar eventos"
            placeholder="Filtrar por tipo (ej: sale, cash, approval)"
            value={auditFilter}
            onChange={(e) => setAuditFilter(e.target.value)}
          />
          <div style={{maxHeight: 340, overflowY: 'auto'}}>
            {events.map((e: any, i: number) => (
              <div className="line-row" key={i}>
                <span className="line-main">
                  <strong>{e.type}</strong>
                  <small>{e.at}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={!!previewState}
        title="Confirmar restauración de respaldo"
        subtitle="El estado actual se guardará automáticamente como snapshot anterior recuperable."
        onClose={() => setPreviewState(null)}
        footer={
          <>
            <button type="button" onClick={() => setPreviewState(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                const ok = act((v) => {
                  Object.keys(v).forEach((k) => delete v[k]);
                  Object.assign(v, structuredClone(previewState));
                  return 'Respaldo restaurado correctamente (snapshot anterior conservado).';
                });
                if (ok) {
                  setPreviewState(null);
                  setImportText('');
                }
              }}
            >
              Confirmar y restaurar
            </button>
          </>
        }
      >
        {previewState && (
          <div className="kpi-grid">
            <div className="kpi-card">
              <small>Productos</small>
              <strong>{previewState.products?.length ?? 0}</strong>
            </div>
            <div className="kpi-card">
              <small>Ventas</small>
              <strong>{previewState.sales?.length ?? 0}</strong>
            </div>
            <div className="kpi-card">
              <small>Pedidos</small>
              <strong>{previewState.posOrders?.length ?? 0}</strong>
            </div>
            <div className="kpi-card">
              <small>Eventos</small>
              <strong>{previewState.events?.length ?? 0}</strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
