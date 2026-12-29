export type CoreUser = {
  id: number;
  name: string;
  organization_id: number | null;
  site_id: number | null;
};

export type CoreProduct = {
  id: number;
  sku: string;
  name: string;
  uom: string;
  is_active: boolean;
};

export type CoreCustomer = {id: number; customer_number: string; name: string};
export type CorePriceQuote = {price_tier_id: number; minimum_quantity: number; unit_price: number; quantity: number; line_total: number; currency: string};
export type CoreSaleInput = {
  cash_session_id: number;
  customer_id: number;
  currency: string;
  lines: {product_id: number; quantity: number}[];
  payments: {method: 'cash'; amount: number}[];
};

export class CoreApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'CoreApiError';
  }
}

export function createCoreApi(fetcher: typeof fetch = fetch, baseUrl = '/api/v1') {
  function csrfHeaders(): Record<string, string> {
    if (typeof document === 'undefined') return {};
    const token = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)?.[1];
    return token ? {'X-XSRF-TOKEN': decodeURIComponent(token)} : {};
  }

  async function getJson<T>(path: string): Promise<T> {
    const response = await fetcher(`${baseUrl}${path}`, {
      method: 'GET',
      credentials: 'include',
      headers: {Accept: 'application/json'},
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      throw new CoreApiError(response.status, body?.message || 'Core API request failed.');
    }
    if (!body?.success) {
      throw new CoreApiError(response.status, 'Core API returned an invalid response payload.');
    }
    return body as T;
  }

  async function postJson<T>(path: string, body: unknown, idempotencyKey: string): Promise<T> {
    const response = await fetcher(`${baseUrl}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'Idempotency-Key': idempotencyKey,
        ...csrfHeaders(),
      },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) {
      throw new CoreApiError(response.status, payload?.message || 'Core API request failed.');
    }
    return payload as T;
  }

  return {
    async session(): Promise<CoreUser | null> {
      const response = await fetcher(`${baseUrl}/session`, {
        method: 'GET',
        credentials: 'include',
        headers: {Accept: 'application/json'},
      });

      if (response.status === 401) return null;

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new CoreApiError(response.status, body?.message || 'Core API request failed.');
      }
      if (!body?.success || !body?.user) {
        throw new CoreApiError(response.status, 'Core API returned an invalid session payload.');
      }

      return body.user as CoreUser;
    },

    async productBySku(sku: string): Promise<CoreProduct> {
      const normalizedSku = sku.trim();
      if (!normalizedSku) throw new CoreApiError(422, 'SKU is required.');
      const body = await getJson<{success: true; product: CoreProduct}>(
        `/warehouse/products/${encodeURIComponent(normalizedSku)}`,
      );
      if (!body.product || !Number.isInteger(body.product.id) || body.product.sku !== normalizedSku) {
        throw new CoreApiError(502, 'Core API returned an invalid product payload.');
      }
      return body.product;
    },

    async stockBalance(productId: number): Promise<Record<string, unknown>> {
      if (!Number.isInteger(productId) || productId <= 0) {
        throw new CoreApiError(422, 'A valid Core product ID is required.');
      }
      const body = await getJson<{success: true; balance: Record<string, unknown>}>(
        `/warehouse/products/${productId}/balance`,
      );
      if (!body.balance || typeof body.balance !== 'object') {
        throw new CoreApiError(502, 'Core API returned an invalid stock balance payload.');
      }
      return body.balance;
    },

    async customerByNumber(customerNumber: string): Promise<CoreCustomer> {
      const normalizedNumber = customerNumber.trim();
      if (!normalizedNumber) throw new CoreApiError(422, 'Customer number is required.');
      const body = await getJson<{success: true; customer: CoreCustomer}>(
        `/crm/customers/${encodeURIComponent(normalizedNumber)}`,
      );
      if (!body.customer || !Number.isInteger(body.customer.id) || body.customer.customer_number !== normalizedNumber) {
        throw new CoreApiError(502, 'Core API returned an invalid customer payload.');
      }
      return body.customer;
    },

    async quoteProductPrice(sku: string, quantity: number, currency = 'COP'): Promise<CorePriceQuote> {
      const normalizedSku = sku.trim();
      if (!normalizedSku || !Number.isFinite(quantity) || quantity <= 0) throw new CoreApiError(422, 'SKU and positive quantity are required.');
      const query = new URLSearchParams({quantity: String(quantity), currency});
      const body = await getJson<{success: true; sku: string} & CorePriceQuote>(
        `/pricing/products/${encodeURIComponent(normalizedSku)}/quote?${query.toString()}`,
      );
      if (body.sku !== normalizedSku || !Number.isFinite(body.unit_price) || !Number.isFinite(body.line_total)) {
        throw new CoreApiError(502, 'Core API returned an invalid price quote.');
      }
      return {
        price_tier_id: body.price_tier_id, minimum_quantity: body.minimum_quantity,
        unit_price: body.unit_price, quantity: body.quantity, line_total: body.line_total, currency: body.currency,
      };
    },

    async openCashSession(openingAmount: number, idempotencyKey: string): Promise<{session_id: number; status: string; expected_amount: number}> {
      if (!Number.isSafeInteger(openingAmount) || openingAmount < 0) throw new CoreApiError(422, 'Invalid opening amount.');
      const body = await postJson<{success: true; session_id: number; status: string; expected_amount: number}>(
        '/cash/sessions/open', {opening_amount: openingAmount, currency: 'COP'}, idempotencyKey,
      );
      return {session_id: body.session_id, status: body.status, expected_amount: body.expected_amount};
    },

    async captureCashSale(sale: CoreSaleInput, idempotencyKey: string): Promise<{sale_id: number; sale_number: string; status: string; total_amount: number}> {
      const body = await postJson<{success: true; sale_id: number; sale_number: string; status: string; total_amount: number}>(
        '/sales', sale, idempotencyKey,
      );
      return {sale_id: body.sale_id, sale_number: body.sale_number, status: body.status, total_amount: body.total_amount};
    },
  };
}
