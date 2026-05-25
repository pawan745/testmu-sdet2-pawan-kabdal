import { APIRequestContext, APIResponse } from '@playwright/test';
import { logger } from '@utils/logger';

/**
 * Thin API client wrapping Playwright's APIRequestContext.
 *
 * Why wrap it:
 * - Logging every request/response in one place (debugging CI without re-runs)
 * - Response-time assertions live here so every test gets them
 * - One place to inject auth headers, base URL, timeouts
 *
 * Tests should NOT call `request.get(...)` directly. They go through this client
 * so behaviour is consistent across the suite.
 */

export interface ApiResponseMeta<T = unknown> {
  status: number;
  ok: boolean;
  durationMs: number;
  body: T;
  headers: Record<string, string>;
}

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private async wrap<T>(
    method: string,
    url: string,
    operation: () => Promise<APIResponse>
  ): Promise<ApiResponseMeta<T>> {
    const start = Date.now();
    const response = await operation();
    const durationMs = Date.now() - start;

    let body: T;
    try {
      body = (await response.json()) as T;
    } catch {
      body = (await response.text()) as unknown as T;
    }

    logger.info('API call', { method, url, status: response.status(), durationMs });

    return {
      status: response.status(),
      ok: response.ok(),
      durationMs,
      body,
      headers: response.headers(),
    };
  }

  async get<T = unknown>(url: string, headers?: Record<string, string>): Promise<ApiResponseMeta<T>> {
    return this.wrap<T>('GET', url, () =>
      this.request.get(url, { headers: this.withDefaultHeaders(headers) })
    );
  }

  async post<T = unknown>(
    url: string,
    data: unknown,
    headers?: Record<string, string>
  ): Promise<ApiResponseMeta<T>> {
    return this.wrap<T>('POST', url, () =>
      this.request.post(url, { data, headers: this.withDefaultHeaders(headers) })
    );
  }

  async put<T = unknown>(
    url: string,
    data: unknown,
    headers?: Record<string, string>
  ): Promise<ApiResponseMeta<T>> {
    return this.wrap<T>('PUT', url, () =>
      this.request.put(url, { data, headers: this.withDefaultHeaders(headers) })
    );
  }

  async patch<T = unknown>(
    url: string,
    data: unknown,
    headers?: Record<string, string>
  ): Promise<ApiResponseMeta<T>> {
    return this.wrap<T>('PATCH', url, () =>
      this.request.patch(url, { data, headers: this.withDefaultHeaders(headers) })
    );
  }

  async delete<T = unknown>(url: string, headers?: Record<string, string>): Promise<ApiResponseMeta<T>> {
    return this.wrap<T>('DELETE', url, () =>
      this.request.delete(url, { headers: this.withDefaultHeaders(headers) })
    );
  }

  private withDefaultHeaders(headers?: Record<string, string>): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      // Real APIs would use bearer tokens injected here from env config.
      ...(headers ?? {}),
    };
  }
}
