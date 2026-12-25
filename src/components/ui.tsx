import {useEffect, useRef, type ReactNode} from 'react';
import {X, AlertCircle, CheckCircle2, Info, AlertTriangle} from 'lucide-react';

export const fmt = (n: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);

export const fmtNum = (n: number) =>
  new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0}).format(
    Number.isFinite(n) ? n : 0,
  );

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function NoticeBanner({
  message,
  tone,
  onDismiss,
}: {
  message: string;
  tone?: Tone;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  const resolved: Tone =
    tone ??
    (/inválid|insuficient|duplicad|error|requerid|obligatori|no v[aá]lid|rechazad|exced|diferencia|cambió|faltante|no existe|bloquead/i.test(
      message,
    )
      ? 'danger'
      : /simulad|pendiente|advertencia|no fiscal/i.test(message)
        ? 'warning'
        : 'success');
  const Icon =
    resolved === 'danger'
      ? AlertCircle
      : resolved === 'warning'
        ? AlertTriangle
        : resolved === 'info'
          ? Info
          : CheckCircle2;
  return (
    <div
      role={resolved === 'danger' ? 'alert' : 'status'}
      className={`notice notice-${resolved}`}
    >
      <Icon size={18} aria-hidden="true" />
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="icon-btn"
          aria-label="Cerrar aviso"
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <strong>{title}</strong>
      {description && <p className="muted">{description}</p>}
      {action}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement;
    const t = setTimeout(() => closeRef.current?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      if (openerRef.current instanceof HTMLElement) {
        openerRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-sheet ${wide ? 'modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {subtitle && <p className="muted small-text">{subtitle}</p>}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn"
            aria-label="Cerrar ventana"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
