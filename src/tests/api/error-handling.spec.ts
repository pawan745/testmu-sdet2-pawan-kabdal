import { test, expect } from '@fixtures/test-fixtures';
import users from '@data/users.json';

/**
 * Negative-path API tests against JSONPlaceholder.
 *
 * These are the tests that catch the bugs nobody else catches.
 * It's easy to assert "200 OK"; it's harder to make sure your API tells the
 * truth when things go wrong. So we cover:
 *   - 404 for non-existent resources
 *   - Empty body shape on 404 (so clients can rely on it)
 *   - Server doesn't 500 on bad input
 *
 * JSONPlaceholder's contract: missing resources → 404 with `{}` body.
 * That's the contract; we assert against it.
 */

test.describe('API: Error handling @regression', () => {
  // Data-driven 404 testing across multiple non-existent IDs
  for (const id of users.nonExistentUserIds) {
    test(`GET /users/${id} returns 404 for non-existent user`, async ({ apiClient }) => {
      const res = await apiClient.get(`/users/${id}`);
      expect(res.status).toBe(404);
    });
  }

  test('GET /posts/{nonExistent} returns 404 with empty object body', async ({ apiClient }) => {
    const res = await apiClient.get('/posts/9999');
    expect(res.status).toBe(404);

    // Contract: JSONPlaceholder returns `{}` for missing resources
    const body = res.body as Record<string, unknown>;
    expect(Object.keys(body)).toHaveLength(0);
  });

  test('GET /unknown route returns 404 gracefully', async ({ apiClient }) => {
    const res = await apiClient.get('/this-path-does-not-exist');
    // Client error expected; response should be JSON-parseable, not a server crash
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  test('POST /posts with empty body still succeeds (lenient contract)', async ({ apiClient }) => {
    // JSONPlaceholder accepts anything on POST. We assert the contract:
    // a 201 + an `id` field, even with minimal input.
    const res = await apiClient.post('/posts', {});
    expect(res.status).toBe(201);
    const body = res.body as { id?: number };
    expect(body.id).toBeDefined();
  });

  test('GET /posts/1/comments returns nested resource', async ({ apiClient }) => {
    // Defensive check on a real subresource — proves the URL routing works
    // even with path segments. Easy to break with naive URL builders.
    const res = await apiClient.get('/posts/1/comments');
    expect(res.status).toBe(200);
    const body = res.body as Array<{ postId: number }>;
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0].postId).toBe(1);
  });
});
