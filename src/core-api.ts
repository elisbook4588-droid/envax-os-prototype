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

export class CoreApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'CoreApiError';
  }
}

export function createCoreApi(fetcher: typeof fetch = fetch, baseUrl = '/api/v1') {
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
  };
}
