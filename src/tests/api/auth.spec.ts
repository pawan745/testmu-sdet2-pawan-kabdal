import { test, expect } from '@playwright/test';
import { request as pwRequest } from '@playwright/test';
import { ApiClient } from '@utils/api-client';

/**
 * Authentication-flow tests against httpbin.org.
 *
 * Why httpbin instead of our project's API:
 * JSONPlaceholder doesn't expose auth endpoints. httpbin.org is the standard
 * public testbed for HTTP auth flows: it has Basic Auth, Bearer, and Digest
 * endpoints that return real 200/401 responses you can write assertions against.
 *
 * In a real product, these tests would point at /api/auth/login on our backend.
 * The PATTERN — assert 200 with valid creds, 401 with invalid, contract on the
 * token shape — is what we're demonstrating here, not the specific URLs.
 */

const RESPONSE_TIME_SLO_MS = 3000;

test.describe('API: Authentication flows @smoke @regression', () => {
  let apiClient: ApiClient;

  test.beforeEach(async () => {
    const ctx = await pwRequest.newContext({
      baseURL: 'https://httpbin.org',
      extraHTTPHeaders: { 'Content-Type': 'application/json' },
    });
    apiClient = new ApiClient(ctx);
  });

  test('Basic auth — valid credentials return 200 + authenticated user', async () => {
    const res = await apiClient.get('/basic-auth/testuser/testpass', {
      // "testuser:testpass" base64-encoded
      Authorization: 'Basic dGVzdHVzZXI6dGVzdHBhc3M=',
    });

    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const body = res.body as { authenticated: boolean; user: string };
    expect(body.authenticated).toBe(true);
    expect(body.user).toBe('testuser');
  });

  test('Basic auth — missing credentials return 401', async () => {
    const res = await apiClient.get('/basic-auth/testuser/testpass');
    expect(res.status).toBe(401);
  });

  test('Basic auth — wrong credentials return 401', async () => {
    const res = await apiClient.get('/basic-auth/testuser/testpass', {
      Authorization: 'Basic d3Jvbmc6Y3JlZHM=', // "wrong:creds"
    });
    expect(res.status).toBe(401);
  });

  test('Bearer token — endpoint echoes token back', async () => {
    const res = await apiClient.get('/bearer', {
      Authorization: 'Bearer fake-test-token-12345',
    });

    expect(res.status).toBe(200);
    const body = res.body as { authenticated: boolean; token: string };
    expect(body.authenticated).toBe(true);
    expect(body.token).toBe('fake-test-token-12345');
  });

  test('Bearer token — missing header returns 401', async () => {
    const res = await apiClient.get('/bearer');
    expect(res.status).toBe(401);
  });
});
