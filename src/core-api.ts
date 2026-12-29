export type CoreUser = {
  id: number;
  name: string;
  organization_id: number | null;
  site_id: number | null;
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
  };
}
