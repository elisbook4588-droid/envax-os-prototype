import {useEffect, useRef, useState, type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {
  ShoppingCart,
  Users,
  Wallet,
  Banknote,
  ClipboardList,
  Receipt,
  ShieldAlert,
  FileCheck2,
  Package,
  Archive,
  Search,
  Plus,
  Minus,
  PauseCircle,
  PlayCircle,
  Wifi,
  WifiOff,
  CreditCard,
} from 'lucide-react';
import {createLocalRepository} from './storage';
import './engine/core.js';
import './engine/sessions.js';
import './engine/cash-pro.js';
import './engine/payments.js';
import './engine/transaction.js';
import './engine/pos-complete.js';
import './engine/pos-integrated.js';
import './engine/pos-safety.js';
import './engine/documents.js';
import './engine/tax-preview.js';
import './engine/costs.js';
import './engine/financial-audit.js';
import './engine/cash-reconcile.js';
import './engine/authorization.js';
import './engine/fiscal-bridge.js';
import './engine/print-layout.js';
import {CatalogDesk} from './catalog-desk';
import {ControlDesk} from './control-desk';
import {SafetyDesk} from './safety-desk';
import {OrderDesk, SaleHistory} from './order-desk';
import {CashDesk} from './cash-desk';
import {Badge, EmptyState, Modal, NoticeBanner, fmt} from './components/ui';
import {createCoreApi, type CoreProduct, type CoreUser} from './core-api';
import {checkCashLink, commitCoreDraft, type Pricing} from './core-checkout';
import './style.css';
import './design.css';

const CORE_LOGIN_URL = (import.meta.env.VITE_ENVAX_CORE_API_TARGET || 'http://127.0.0.1:18000').replace(/\/$/, '');

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  barcode?: string;
  brand?: string;
  presentation?: string;
  attributes?: Record<string, string>;
  tiers?: {min: number; price: number}[];
  complements?: number[];
  kit?: {id: number; qty: number}[];
  stockRoot?: number | null;
  stockFactor?: number;
  coreSku?: string;
};

type Customer = {
  id: string;
  name: string;
  kind: string;
  segment: string;
  priceList: string;
  taxId: string;
  phone: string;
  active: boolean;
  coreCustomerNumber?: string;
};

type DemoUser = {id: string; name: string; role: 'owner' | 'supervisor' | 'cashier'; active: boolean};

type State = {
  demoUsers?: DemoUser[];
  approvals?: {id: number; actor: string; action: string; target: string; reason: string; expiresAt: number; used: boolean}[];
  customers?: Customer[];
  products: Product[];
  cart: Record<number, number>;
  cash: {base: number; total: number; closed: boolean; sessionId?: number; coreSessionId?: number} | null;
  sales: unknown[];
  events: unknown[];
  parked?: {id: number; label: string; register: string; cart: Record<number, number>}[];
};

type Part = {method: string; amount: number; reference?: string; verified?: boolean};

const DEFAULT_DEMO_USERS: DemoUser[] = [
  {id: 'owner-demo', name: 'Propietario (demo)', role: 'owner', active: true},
  {id: 'sup-demo', name: 'Supervisor (demo)', role: 'supervisor', active: true},
  {id: 'cash-demo', name: 'Cajero (demo)', role: 'cashier', active: true},
];

const G = globalThis as any;
const E = G.Envax;
const key = 'envax-lab-v02';
const repository = createLocalRepository<State>(
  key,
  () => {
    const base = E.initial() as State;
    base.demoUsers = DEFAULT_DEMO_USERS;
    base.products.push({
      id: 99, name: 'Vaso 7 oz integración (FICTICIO)', price: 4500, stock: 25,
      barcode: 'ENVAXLOCAL0001', presentation: 'Unidad', coreSku: 'ENVAX-LOCAL-VASO-7OZ',
    });
    base.customers = [{
      id: 'ENVAX-LOCAL-001', name: 'Cliente de integración (FICTICIO)', kind: 'person',
      segment: 'general', priceList: '', taxId: '', phone: '', active: true,
      coreCustomerNumber: 'ENVAX-LOCAL-001',
    }];
    return base;
  },
  (value) => {
    const validated = G.PosSafety.validate(value) as State;
    if (!Array.isArray(validated.demoUsers) || validated.demoUsers.length === 0) {
      validated.demoUsers = DEFAULT_DEMO_USERS;
    }
    if (!validated.products.some((product) => product.id === 99)) {
      validated.products.push({
        id: 99, name: 'Vaso 7 oz integración (FICTICIO)', price: 4500, stock: 25,
        barcode: 'ENVAXLOCAL0001', presentation: 'Unidad', coreSku: 'ENVAX-LOCAL-VASO-7OZ',
      });
    }
    validated.customers ||= [];
    if (!validated.customers.some((row) => row.id === 'ENVAX-LOCAL-001')) {
      validated.customers.push({
        id: 'ENVAX-LOCAL-001', name: 'Cliente de integración (FICTICIO)', kind: 'person',
        segment: 'general', priceList: '', taxId: '', phone: '', active: true,
        coreCustomerNumber: 'ENVAX-LOCAL-001',
      });
    }
    return validated;
  },
);

function load() {
  return repository.load();
}

const NAV_ITEMS = [
  {id: 'POS', label: 'POS', icon: ShoppingCart},
  {id: 'Catálogo', label: 'Catálogo y costos', icon: Package},
  {id: 'Clientes', label: 'Clientes', icon: Users},
  {id: 'Caja básica', label: 'Caja básica', icon: Wallet},
  {id: 'Tesorería y devoluciones', label: 'Tesorería y arqueo', icon: Banknote},
  {id: 'Pedidos', label: 'Pedidos y encargos', icon: ClipboardList},
  {id: 'Historial y tickets', label: 'Historial y tickets', icon: Receipt},
  {id: 'Control y documentos', label: 'Control y documentos', icon: FileCheck2},
  {id: 'Inventario y respaldo', label: 'Inventario y respaldo', icon: ShieldAlert},
  {id: 'Módulos anteriores', label: 'Módulos anteriores', icon: Archive},
] as const;

function App() {
  const [draft, setDraft] = useState<Customer>({
    id: '',
    name: '',
    kind: 'person',
    segment: 'general',
    priceList: '',
    taxId: '',
    phone: '',
    active: true,
  });
  const [mode, setMode] = useState<'pc' | 'tablet' | 'mobile'>('pc');
  const [page, setPage] = useState<string>('POS');
  const [s, setS] = useState<State>(load);
  const [search, setSearch] = useState('');
  const [amount, setAmount] = useState('');
  const [notice, setNotice] = useState('');
  const [parts, setParts] = useState<Part[]>([{method: 'Efectivo', amount: 0}]);
  const [customer, setCustomer] = useState('');
  const [approved, setApproved] = useState(false);
  const [approvalReason, setApprovalReason] = useState('');
  const [activeActor, setActiveActor] = useState('owner-demo');
  const [operator, setOperator] = useState('Ana');
  const [online, setOnline] = useState(() => navigator.onLine);
  const [coreSession, setCoreSession] = useState<CoreUser | null | undefined>(undefined);
  const [coreUnavailable, setCoreUnavailable] = useState(false);
  const [coreLookupSku, setCoreLookupSku] = useState('');
  const [coreLookup, setCoreLookup] = useState<{product: CoreProduct; available: number} | null>(null);
  const [coreLookupError, setCoreLookupError] = useState('');
  const [coreLookupBusy, setCoreLookupBusy] = useState(false);

  // Modals (zero window.prompt / window.alert!)
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [coreQuoteTotal, setCoreQuoteTotal] = useState<number | null>(null);
  const [parkOpen, setParkOpen] = useState(false);
  const [parkLabel, setParkLabel] = useState('');
  const [parkError, setParkError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const checkoutKeyRef = useRef('');
  const processing = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const cashOpenKeyRef = useRef('');

  useEffect(() => {
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  async function lookupCoreProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCoreLookup(null);
    setCoreLookupError('');
    setCoreLookupBusy(true);
    try {
      const api = createCoreApi();
      const product = await api.productBySku(coreLookupSku);
      const balance = await api.stockBalance(product.id);
      const available = Number(balance.available);
      if (!Number.isFinite(available)) throw new Error('Core devolvió un saldo inválido.');
      setCoreLookup({product, available});
    } catch (error) {
      setCoreLookupError(error instanceof Error ? error.message : 'No se pudo consultar Core.');
    } finally {
      setCoreLookupBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    const api = createCoreApi();
    const checkCoreSession = () => {
      api.session().then((user) => {
        if (!active) return;
        setCoreSession(user);
        setCoreUnavailable(false);
      }).catch(() => {
        if (!active) return;
        setCoreUnavailable(true);
      });
    };

    checkCoreSession();
    window.addEventListener('focus', checkCoreSession);
    return () => {
      active = false;
      window.removeEventListener('focus', checkCoreSession);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2' && page === 'POS') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'F8' && page === 'POS') {
        e.preventDefault();
        openCheckout();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const ext = s as State & {activeRegister?: string; operator?: string};
  const total = E.total(s, customer);
  const paid = parts.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const cash = parts
    .filter((p) => p.method === 'Efectivo')
    .reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const cartCount = Object.values(s.cart).reduce((a, q) => a + q, 0);
  const activeUserObj = (s.demoUsers || DEFAULT_DEMO_USERS).find((u) => u.id === activeActor);

  function patch(i: number, p: Partial<Part>) {
    setParts((old) => old.map((v, j) => (j === i ? {...v, ...p} : v)));
  }

  function act(fn: (v: any) => void | string): boolean {
    try {
      const snapshot = repository.snapshot();
      const v = structuredClone(snapshot.state);
      const result = fn(v);
      G.PosComplete.sync(v);
      repository.save(v, snapshot.raw);
      setS(v);
      setNotice(typeof result === 'string' ? result : 'Operación registrada.');
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
      return false;
    }
  }

  function go(p: string) {
    setS(load());
    setPage(p);
    setAmount('');
    setNotice('');
  }

  function money() {
    if (!amount.trim()) throw Error('Ingrese un importe');
    const n = Number(amount);
    if (!Number.isSafeInteger(n) || n < 0) throw Error('Importe inválido');
    return n;
  }

  function openCheckout() {
    setCheckoutError('');
    setCoreQuoteTotal(null);
    if (!s.cash || s.cash.closed) {
      setNotice('Abra la caja antes de cobrar.');
      go('Caja básica');
      return;
    }
    if (!total) {
      setNotice('Agregue productos al carrito antes de cobrar.');
      return;
    }
    if (parts.length === 1 && parts[0].amount === 0) {
      setParts([{method: parts[0].method, amount: total, reference: parts[0].reference, verified: parts[0].verified}]);
    }
    checkoutKeyRef.current = `pos-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    setCheckoutOpen(true);
  }

  async function confirmCheckout() {
    if (processing.current || !checkoutKeyRef.current) return;
    processing.current = true;
    setSubmitting(true);
    setCheckoutError('');
    const usesCredit = parts.some((p) => p.method === 'Crédito ENVAX' && p.amount > 0);
    let saleResult: any = null;
    try {
      const snapshot = repository.snapshot();
      const v = structuredClone(snapshot.state) as any;
      checkCashLink(s.cash?.coreSessionId, v.cash?.coreSessionId, !!coreSession);
      const corePriceOverrides = new Map<number, Pricing>();
      const receivedVal = cash > 0 ? money() : 0;

      if (coreSession) {
        if (!s.cash?.coreSessionId) throw Error('La caja local no está vinculada a una sesión de Core. Cierre y vuelva a abrir la caja desde este POS.');
        if (usesCredit || parts.some((part) => part.method !== 'Efectivo' && part.amount > 0)) {
          throw Error('La integración de prueba solo registra efectivo. No se autorizan pagos bancarios, QR ni crédito.');
        }
        const selectedCustomer = s.customers?.find((row) => row.id === customer);
        if (!selectedCustomer?.coreCustomerNumber) throw Error('Seleccione el cliente ficticio vinculado con Core.');
        if (cartProducts.some((product) => !product.coreSku)) throw Error('Hay productos sin SKU vinculado a Core.');
        const api = createCoreApi();
        const coreCustomer = await api.customerByNumber(selectedCustomer.coreCustomerNumber);
        const quotedLines = await Promise.all(cartProducts.map(async (product) => {
          const coreProduct = await api.productBySku(product.coreSku!);
          const quote = await api.quoteProductPrice(product.coreSku!, s.cart[product.id], 'COP');
          return {product_id: coreProduct.id, localProductId: product.id, quantity: s.cart[product.id], quote};
        }));
        const coreTotal = quotedLines.reduce((sum, line) => sum + line.quote.line_total, 0);
        if (coreTotal !== (coreQuoteTotal ?? total)) {
          setCoreQuoteTotal(coreTotal);
          setParts([{method: 'Efectivo', amount: coreTotal}]);
          setCheckoutError('Core recalculó el precio. Revisá el total actualizado y confirmá otra vez.');
          return;
        }
        for (const line of quotedLines) {
          const localProduct = v.products.find((product: Product) => product.id === line.localProductId);
          if (!localProduct) throw Error('El producto local vinculado desapareció antes de registrar la venta.');
          const {price, tiers, customerPrices, listPrices, promotions} = localProduct;
          corePriceOverrides.set(localProduct.id, {price, tiers, customerPrices, listPrices, promotions});
          localProduct.price = line.quote.unit_price;
          delete localProduct.tiers;
          delete localProduct.customerPrices;
          delete localProduct.listPrices;
          delete localProduct.promotions;
        }
        const sessionId = s.cash.coreSessionId;
        saleResult = await commitCoreDraft(v, corePriceOverrides, coreTotal, () => {
          if (repository.snapshot().raw !== snapshot.raw) throw Error('El carrito cambió. Actualizá antes de cobrar.');
          const sale = G.Transaction.checkout(v, parts, customer, false, receivedVal, checkoutKeyRef.current);
          G.PosComplete.sync(v);
          return sale;
        }, () => api.captureCashSale({
          cash_session_id: sessionId,
          customer_id: coreCustomer.id,
          currency: 'COP',
          lines: quotedLines.map(({product_id, quantity}) => ({product_id, quantity})),
          payments: [{method: 'cash', amount: coreTotal}],
        }, checkoutKeyRef.current));
        setNotice(`Venta Core ${saleResult.coreSaleNumber} registrada (FICTICIA / local). Efectivo; no hubo pago bancario.`);
      } else if (usesCredit) {
        if (!approved) throw Error('Crédito requiere autorización explícita del propietario');
        const reason = approvalReason.trim() || 'Crédito POS autorizado en caja';
        const target = `sale:${v.sales.length + 1}`;
        const tok = G.PosAuthorization.approve(v, activeActor, 'credit', target, reason);
        saleResult = G.PosAuthorization.execute(v, tok.id, 'credit', target, (d: any) =>
          G.Transaction.checkout(d, parts, customer, true, receivedVal, checkoutKeyRef.current),
        );
      } else {
        saleResult = G.Transaction.checkout(v, parts, customer, false, receivedVal, checkoutKeyRef.current);
      }

      if (!coreSession) G.PosComplete.sync(v);
      repository.save(v, snapshot.raw);
      setS(v);
      checkoutKeyRef.current = '';
      setParts([{method: 'Efectivo', amount: 0}]);
      setAmount('');
      setApproved(false);
      setApprovalReason('');
      setCustomer('');
      setCheckoutOpen(false);
      setCoreQuoteTotal(null);
      if (!coreSession) setNotice(`Venta demo #${saleResult.id} registrada localmente. Cambio: ${fmt(saleResult.change || 0)}`);
    } catch (e) {
      setCheckoutError(e instanceof Error ? e.message : String(e));
    } finally {
      processing.current = false;
      setSubmitting(false);
    }
  }

  function confirmPark() {
    setParkError('');
    const label = parkLabel.trim();
    if (!label) {
      setParkError('Ingrese un nombre para identificar el carrito.');
      return;
    }
    const ok = act((v) => {
      G.PosIntegrated.park(v, label);
      return `Carrito "${label}" suspendido.`;
    });
    if (ok) {
      setParkLabel('');
      setParkOpen(false);
    } else {
      setParkError('No se pudo suspender el carrito (verifique que no esté vacío).');
    }
  }

  function recoverPreviousSnapshot() {
    try {
      const recovered = repository.recover();
      repository.save(recovered);
      setS(recovered);
      setNotice('Snapshot anterior restaurado correctamente.');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    }
  }

  const cartProducts = s.products.filter((p) => s.cart[p.id]);
  const complementIds = Array.from(new Set(cartProducts.flatMap((p) => p.complements || []))).filter(
    (id) => !s.cart[id],
  );
  const complements = complementIds
    .map((id) => s.products.find((p) => p.id === id))
    .filter(Boolean) as Product[];

  return (
    <div className="shell">
      <a className="skip-link" href="#workspace-content">
        Ir al contenido
      </a>
      <header className="app-header">
        <div className="brand-mark">
          <span className="brand-logo" aria-hidden="true">
            E
          </span>
          <strong>
            ENVAX <span>OS</span>
          </strong>
          <Badge tone="info">v1.0 RC1</Badge>
        </div>

        <div className="header-controls">
          <div className="header-meta">
            <Badge tone={online ? 'success' : 'warning'}>
              {online ? <Wifi size={12} /> : <WifiOff size={12} />}
              {online ? 'En línea' : 'Sin red (local)'}
            </Badge>
            <Badge tone={coreSession ? 'success' : coreUnavailable ? 'warning' : 'neutral'}>
              {coreSession
                ? `Core: ${coreSession.name}`
                : coreUnavailable
                  ? 'Core no disponible'
                  : coreSession === null
                    ? 'Core: sin sesión'
                    : 'Core: comprobando'}
            </Badge>
            {!coreSession && !coreUnavailable && coreSession !== undefined && (
              <a className="core-login-link" href={`${CORE_LOGIN_URL}/login`} target="_blank" rel="noreferrer">
                Ingresar a Core
              </a>
            )}
            <Badge tone={s.cash && !s.cash.closed ? 'success' : 'neutral'}>
              {s.cash && !s.cash.closed ? 'Caja abierta' : 'Caja cerrada'}
            </Badge>
          </div>
          <nav className="device-nav" aria-label="Vista de dispositivo">
            {(['pc', 'tablet', 'mobile'] as const).map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {m === 'pc' ? 'PC' : m === 'tablet' ? 'Tableta' : 'Móvil'}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className={`workspace ${mode}`}>
        <aside className="sidebar" aria-label="Navegación principal">
          {NAV_ITEMS.map(({id, label, icon: Icon}) => (
            <button
              type="button"
              key={id}
              className="nav-item"
              aria-pressed={page === id}
              onClick={() => go(id)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <main className="content" id="workspace-content" tabIndex={-1}>
          <div className="page-bar">
            <div>
              <p className="muted small-text">Sucursal principal · Prototipo local (datos ficticios)</p>
              <h1>{page}</h1>
            </div>
            <div className="page-context">
              <label className="context-select">
                <span>Caja</span>
                <select
                  aria-label="Caja activa"
                  value={ext.activeRegister || 'Caja 1'}
                  onChange={(e) => {
                    const id = e.target.value;
                    act((v) => {
                      G.CashPro.init(v);
                      G.Sessions.select(v, id);
                    });
                    setParts([{method: 'Efectivo', amount: 0}]);
                    setAmount('');
                  }}
                >
                  {['Caja 1', 'Caja 2', 'Caja externa'].map((id) => (
                    <option key={id}>{id}</option>
                  ))}
                </select>
              </label>
              <label className="context-select">
                <span>Rol (demo)</span>
                <select
                  aria-label="Rol activo de demostración"
                  value={activeActor}
                  onChange={(e) => setActiveActor(e.target.value)}
                >
                  {(s.demoUsers || DEFAULT_DEMO_USERS).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              <Badge tone="neutral">Operador: {ext.operator || 'Sin identificar'}</Badge>
            </div>
          </div>

          <NoticeBanner message={notice} onDismiss={() => setNotice('')} />

          {page === 'POS' && (
            <div className="pos-grid">
              <section className="panel">
                <div className="panel-header">
                  <h2>Productos</h2>
                  <span className="muted small-text">Atajos: F2 buscar · F8 cobrar</span>
                </div>
                <div className="search-box">
                  <Search size={17} aria-hidden="true" />
                  <input
                    ref={searchRef}
                    aria-label="Buscar producto"
                    placeholder="Buscar por nombre, código, marca o atributo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <form className="core-product-lookup" onSubmit={lookupCoreProduct}>
                  <label htmlFor="core-product-sku">Consultar SKU en Core (solo lectura)</label>
                  <div className="core-product-lookup-row">
                    <input
                      id="core-product-sku"
                      value={coreLookupSku}
                      onChange={(event) => setCoreLookupSku(event.target.value)}
                      placeholder="SKU de Core"
                      autoComplete="off"
                    />
                    <button type="submit" disabled={coreLookupBusy || !coreLookupSku.trim()}>
                      {coreLookupBusy ? 'Consultando…' : 'Consultar'}
                    </button>
                  </div>
                  {coreLookupError && <p role="alert" className="core-product-lookup-error">{coreLookupError}</p>}
                  {coreLookup && (
                    <p role="status" className="core-product-lookup-result">
                      {coreLookup.product.name} · {coreLookup.product.sku} · {coreLookup.available} disponibles en Core
                    </p>
                  )}
                </form>
                <div className="products-grid">
                  {E.search(s, search)
                    .slice()
                    .sort((a: Product, b: Product) => a.id - b.id)
                    .map((p: Product) => {
                    const avail = E.available(s, p.id);
                    const inCart = s.cart[p.id] || 0;
                    return (
                      <button
                        type="button"
                        className="product-card"
                        key={p.id}
                        disabled={avail <= inCart && !p.kit ? true : avail <= 0}
                        onClick={() => act((v) => E.add(v, p.id, 1))}
                      >
                        <strong>{p.name}</strong>
                        <span className="price">{fmt(E.quote(s, p, Math.max(1, inCart), customer))}</span>
                        <div className="chip-row">
                          {p.presentation && <Badge tone="neutral">{p.presentation}</Badge>}
                          {p.kit && <Badge tone="warning">Kit</Badge>}
                          {p.tiers?.length ? <Badge tone="info">Volumen</Badge> : null}
                        </div>
                        <small>{avail} disponibles</small>
                      </button>
                    );
                  })}
                </div>
                {complements.length > 0 && (
                  <div style={{paddingTop: 8, borderTop: '1px solid var(--border)'}}>
                    <small style={{fontWeight: 700}}>Complementos sugeridos:</small>
                    <div className="chip-row" style={{marginTop: 6}}>
                      {complements.map((cp) => (
                        <button
                          type="button"
                          key={cp.id}
                          className="chip-btn"
                          onClick={() => act((v) => E.add(v, cp.id, 1))}
                        >
                          + {cp.name} ({fmt(cp.price)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section className="panel cart-sticky">
                <div className="panel-header">
                  <h2>Carrito</h2>
                  <Badge tone="info">{cartCount} u.</Badge>
                </div>
                <label className="field">
                  Cliente (aplica acuerdos y listas)
                  <input
                    list="customer-options"
                    placeholder="Consumidor final o ID cliente"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                  />
                  <datalist id="customer-options">
                    {(s.customers || [])
                      .filter((c) => c.active !== false)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </datalist>
                </label>

                {cartProducts.length === 0 ? (
                  <EmptyState
                    icon={<ShoppingCart size={28} />}
                    title="Carrito vacío"
                    description="Toca un producto para agregarlo a la venta."
                  />
                ) : (
                  cartProducts.map((p) => (
                    <div className="line-row" key={p.id}>
                      <div className="line-main">
                        <strong>{p.name}</strong>
                        <small className="tabular">
                          {fmt(E.quote(s, p, s.cart[p.id], customer))} × {s.cart[p.id]} ={' '}
                          {fmt(E.quote(s, p, s.cart[p.id], customer) * s.cart[p.id])}
                        </small>
                      </div>
                      <div className="qty-stepper">
                        <button
                          type="button"
                          aria-label={`Quitar ${p.name}`}
                          onClick={() => act((v) => E.add(v, p.id, -1))}
                        >
                          <Minus size={16} />
                        </button>
                        <strong className="tabular">{s.cart[p.id]}</strong>
                        <button
                          type="button"
                          aria-label={`Agregar ${p.name}`}
                          onClick={() => act((v) => E.add(v, p.id, 1))}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}

                <div className="total-box">
                  <span>Total a cobrar</span>
                  <strong>{fmt(total)}</strong>
                </div>

                <button
                  type="button"
                  className="primary"
                  disabled={!total}
                  onClick={openCheckout}
                >
                  <CreditCard size={18} />
                  Cobrar {fmt(total)}
                </button>

                {(!s.cash || s.cash.closed) && (
                  <button type="button" onClick={() => go('Caja básica')}>
                    Abrir caja primero
                  </button>
                )}

                <button
                  type="button"
                  disabled={!total}
                  onClick={() => {
                    setParkError('');
                    setParkLabel('');
                    setParkOpen(true);
                  }}
                >
                  <PauseCircle size={17} />
                  Suspender carrito
                </button>

                {(s.parked || [])
                  .filter((p) => p.register === ext.activeRegister)
                  .map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() =>
                        act((v) => {
                          G.PosIntegrated.resume(v, p.id);
                          return `Carrito "${p.label}" recuperado.`;
                        })
                      }
                    >
                      <PlayCircle size={16} />
                      Recuperar {p.label}
                    </button>
                  ))}
              </section>
            </div>
          )}

          {page === 'Catálogo' && <CatalogDesk state={s} act={act} />}

          {page === 'Clientes' && (
            <div className="two-col">
              <section className="panel">
                <div className="panel-header">
                  <h2>Maestro de clientes ({(s.customers || []).length})</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({id: '', name: '', kind: 'person', segment: 'general', priceList: '', taxId: '', phone: '', active: true})
                    }
                  >
                    <Plus size={16} />
                    Nuevo
                  </button>
                </div>
                {(s.customers || []).length === 0 ? (
                  <EmptyState title="Sin clientes registrados" description="Crea clientes para aplicar listas, acuerdos y crédito." />
                ) : (
                  (s.customers || []).map((c) => (
                    <div className="line-row" key={c.id}>
                      <div className="line-main">
                        <strong>{c.name}</strong>
                        <small>
                          {c.id} · {c.segment} · Lista: {c.priceList || 'General'}
                        </small>
                      </div>
                      <button type="button" onClick={() => setDraft({...c})}>
                        Editar
                      </button>
                    </div>
                  ))
                )}
              </section>

              <section className="panel">
                <h2>{s.customers?.some((c) => c.id === draft.id) ? 'Editar cliente' : 'Nuevo cliente'}</h2>
                {(['id', 'name', 'taxId', 'phone', 'segment', 'priceList'] as const).map((k) => (
                  <label className="field" key={k}>
                    {
                      {
                        id: 'Identificador',
                        name: 'Nombre / Razón social',
                        taxId: 'NIT / Documento',
                        phone: 'Teléfono',
                        segment: 'Segmento',
                        priceList: 'Lista de precios',
                      }[k]
                    }
                    <input
                      value={draft[k]}
                      readOnly={k === 'id' && !!s.customers?.some((c) => c.id === draft.id)}
                      onChange={(e) => setDraft({...draft, [k]: e.target.value})}
                    />
                  </label>
                ))}
                <label className="field">
                  Tipo
                  <select value={draft.kind} onChange={(e) => setDraft({...draft, kind: e.target.value})}>
                    <option value="person">Persona natural</option>
                    <option value="company">Persona jurídica (empresa)</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    act((v) => {
                      E.saveCustomer(v, draft);
                      return `Cliente ${draft.name} guardado.`;
                    })
                  }
                >
                  Guardar cliente
                </button>
              </section>
            </div>
          )}

          {page === 'Caja básica' && (
            <section className="panel" style={{maxWidth: 520}}>
              <div className="panel-header">
                <h2>{s.cash && !s.cash.closed ? 'Caja abierta' : 'Caja cerrada'}</h2>
                <Badge tone={s.cash && !s.cash.closed ? 'success' : 'neutral'}>
                  {ext.activeRegister || 'Caja 1'}
                </Badge>
              </div>
              {s.cash && !s.cash.closed && (
                <div className="total-box">
                  <span>Efectivo esperado</span>
                  <strong>{fmt(s.cash.base + s.cash.total)}</strong>
                </div>
              )}
              <label className="field">
                Operador
                <select value={operator} onChange={(e) => setOperator(e.target.value)}>
                  {['Ana', 'Luis', 'Marta'].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                {s.cash && !s.cash.closed ? 'Conteo físico para relevo' : 'Base de apertura (COP)'}
                <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              {!s.cash || s.cash.closed ? (
                <button
                  type="button"
                  className="primary"
                  onClick={async () => {
                    setNotice('');
                    try {
                      const openingAmount = money();
                      let coreSessionId: number | undefined;
                      if (coreSession) {
                        cashOpenKeyRef.current ||= `pos-cash-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
                        const opened = await createCoreApi().openCashSession(openingAmount, cashOpenKeyRef.current);
                        coreSessionId = opened.session_id;
                      }
                      const ok = act((v) => {
                        G.CashPro.init(v);
                        G.Sessions.open(v, openingAmount, operator);
                        if (v.cash) v.cash.coreSessionId = coreSessionId;
                        return coreSessionId ? `Caja Core #${coreSessionId} abierta (FICTICIA / local).` : `Caja demo abierta con base ${fmt(openingAmount)}.`;
                      });
                      if (ok) {
                        cashOpenKeyRef.current = '';
                        setAmount('');
                      }
                    } catch (error) {
                      setNotice(error instanceof Error ? error.message : 'No se pudo abrir la caja en Core.');
                    }
                  }}
                >
                  Abrir caja
                </button>
              ) : (
                <div className="btn-row">
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      act((v) => {
                        G.Sessions.handoff(v, money(), operator);
                        setAmount('');
                        return `Relevo registrado hacia ${operator}.`;
                      })
                    }
                  >
                    Relevo con conteo
                  </button>
                  <button type="button" onClick={() => go('Tesorería y devoluciones')}>
                    Ir a cierre con arqueo
                  </button>
                </div>
              )}
              <p className="muted small-text">Para cierre definitivo con arqueo por denominaciones use Tesorería y arqueo.</p>
            </section>
          )}

          {page === 'Tesorería y devoluciones' && <CashDesk state={s} act={act} />}
          {page === 'Pedidos' && <OrderDesk state={s} act={act} activeActor={activeActor} />}
          {page === 'Historial y tickets' && <SaleHistory state={s} />}
          {page === 'Control y documentos' && <ControlDesk state={s} act={act} />}
          {page === 'Inventario y respaldo' && (
            <SafetyDesk state={s} act={act} onRecoverPrevious={recoverPreviousSnapshot} />
          )}
          {page === 'Módulos anteriores' && (
            <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
              <NoticeBanner
                tone="warning"
                message="Vista heredada v0.15: comparte la misma clave localStorage (envax-lab-v02). Al regresar a otro módulo se recargará el estado."
              />
              <iframe
                className="legacy-frame"
                title="Módulos anteriores"
                src={import.meta.env.BASE_URL + 'legacy/index.html'}
              />
            </div>
          )}
        </main>
      </div>

      {/* Checkout Confirmation Modal */}
      <Modal
        open={checkoutOpen}
        title="Confirmar cobro"
        subtitle={`Total ${fmt(coreQuoteTotal ?? total)} · ${customer ? `Cliente: ${customer}` : 'Consumidor final'} · Rol: ${activeUserObj?.name || activeActor}`}
        onClose={() => { if (!processing.current) { setCheckoutOpen(false); setCoreQuoteTotal(null); } }}
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => { setCheckoutOpen(false); setCoreQuoteTotal(null); }}>
              Cancelar (conserva carrito)
            </button>
            <button
              type="button"
              className="success"
              disabled={submitting || !total || paid !== (coreQuoteTotal ?? total)}
              onClick={confirmCheckout}
            >
              Confirmar venta
            </button>
          </>
        }
      >
        {checkoutError && <NoticeBanner tone="danger" message={checkoutError} />}
        <div className="total-box">
          <span>Total a pagar</span>
          <strong>{fmt(coreQuoteTotal ?? total)}</strong>
        </div>

        {parts.map((p, i) => (
          <div className="payment-card" key={i}>
            <label className="field">
              Medio de pago
              <select
                value={p.method}
                onChange={(e) => patch(i, {method: e.target.value, reference: '', verified: false})}
              >
                {G.Payments.methods.map((m: string) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <div className="btn-row">
              <label className="field" style={{flex: 1}}>
                Importe (COP)
                <input
                  type="number"
                  min="0"
                  value={p.amount}
                  onChange={(e) => patch(i, {amount: Number(e.target.value)})}
                />
              </label>
              <button
                type="button"
                style={{alignSelf: 'flex-end'}}
                onClick={() => patch(i, {amount: Math.max(0, total - paid + (Number(p.amount) || 0))})}
              >
                Completar saldo
              </button>
            </div>
            {!['Efectivo', 'Crédito ENVAX'].includes(p.method) && (
              <>
                <label className="field">
                  Referencia bancaria única
                  <input value={p.reference || ''} onChange={(e) => patch(i, {reference: e.target.value})} />
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={!!p.verified}
                    onChange={(e) => patch(i, {verified: e.target.checked})}
                  />
                  Acreditación simulada (una foto NO acredita pago)
                </label>
              </>
            )}
            {parts.length > 1 && (
              <button type="button" onClick={() => setParts((old) => old.filter((_, j) => i !== j))}>
                Quitar medio
              </button>
            )}
          </div>
        ))}

        <button type="button" onClick={() => setParts((old) => [...old, {method: 'Efectivo', amount: 0}])}>
          <Plus size={16} />
          Agregar medio de pago
        </button>

        <p className="small-text">
          Saldo pendiente:{' '}
          <strong style={{color: total - paid === 0 ? 'var(--success)' : 'var(--warning)'}}>
            {fmt(total - paid)}
          </strong>
        </p>

        {parts.some((p) => p.method === 'Crédito ENVAX') && (
          <div className="payment-card">
            <label className="check-row">
              <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
              Autorización de crédito (requiere rol Propietario)
            </label>
            <label className="field">
              Motivo autorización
              <input
                value={approvalReason}
                onChange={(e) => setApprovalReason(e.target.value)}
                placeholder="Ej: Cupo aprobado cliente frecuente"
              />
            </label>
          </div>
        )}

        {cash > 0 && (
          <label className="field">
            Efectivo recibido (COP)
            <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            {amount.trim() && Number(amount) >= cash && (
              <small style={{color: 'var(--success)', fontWeight: 700}}>
                Vueltas: {fmt(Number(amount) - cash)}
              </small>
            )}
          </label>
        )}
      </Modal>

      {/* Suspend Cart Modal (replaces native window.prompt) */}
      <Modal
        open={parkOpen}
        title="Suspender carrito"
        subtitle="Guarda temporalmente este carrito en la caja actual para atender otro cliente."
        onClose={() => setParkOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setParkOpen(false)}>
              Cancelar
            </button>
            <button type="button" className="primary" onClick={confirmPark}>
              Suspender
            </button>
          </>
        }
      >
        {parkError && <NoticeBanner tone="danger" message={parkError} />}
        <label className="field">
          Nombre identificador del carrito
          <input
            autoFocus
            value={parkLabel}
            onChange={(e) => setParkLabel(e.target.value)}
            placeholder="Ej: Cliente mesa 2 / Pedido telefónico"
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmPark();
            }}
          />
        </label>
      </Modal>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
try {
  load();
  root.render(<App />);
} catch {
  root.render(
    <main role="alert" style={{maxWidth: 520, margin: '40px auto', padding: 24, background: '#fff', borderRadius: 16}}>
      <h1>Datos locales no disponibles</h1>
      <p>No se han borrado los datos. Exporte una copia para recuperación antes de continuar.</p>
      <button
        type="button"
        className="primary"
        onClick={() => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([localStorage.getItem(key) || ''], {type: 'text/plain'}));
          a.download = 'envax-recuperacion.txt';
          a.click();
        }}
      >
        Exportar datos para recuperación
      </button>
    </main>,
  );
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(console.error),
  );
}
