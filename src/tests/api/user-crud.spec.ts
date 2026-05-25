import { test, expect } from '@fixtures/test-fixtures';
import { validateSchema } from '@utils/schema-validator';
import schemas from '@data/api-schemas.json';
import users from '@data/users.json';

/**
 * API CRUD tests against jsonplaceholder.typicode.com
 *
 * JSONPlaceholder is a real, public API. We don't need a mock — using a real backend
 * tests real network conditions (timeouts, JSON parsing, status codes).
 *
 * Note: JSONPlaceholder fakes write operations (POST/PUT/PATCH/DELETE return success
 * but don't actually persist). This is documented behaviour and intentional — it
 * lets us assert on response shape and contract without polluting shared state.
 * In a real product, the same tests would run against an isolated test environment.
 *
 * Response-time SLO: every assertion includes durationMs < 3000ms.
 * This catches regressions when a backend gets slower without breaking functionally.
 */

const RESPONSE_TIME_SLO_MS = 3000;

test.describe('API: Users — read operations @smoke @regression', () => {
  test('GET /users — list users, validate schema and SLO', async ({ apiClient }) => {
    const res = await apiClient.get('/users');

    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const validation = validateSchema(schemas.userList, res.body);
    expect(validation.valid, validation.errorMessage).toBe(true);

    const list = res.body as Array<{ id: number }>;
    expect(list.length).toBeGreaterThan(0);
  });

  test('GET /users/{id} — fetch one user, validate schema', async ({ apiClient }) => {
    const res = await apiClient.get(`/users/${users.knownUserIds[0]}`);

    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const validation = validateSchema(schemas.user, res.body);
    expect(validation.valid, validation.errorMessage).toBe(true);

    const user = res.body as { id: number; email: string };
    expect(user.id).toBe(users.knownUserIds[0]);
    expect(user.email).toMatch(/@/);
  });

  // Data-driven READ tests — proves the parametrised pattern across multiple inputs
  for (const id of users.knownUserIds) {
    test(`GET /users/${id} returns matching id`, async ({ apiClient }) => {
      const res = await apiClient.get(`/users/${id}`);
      expect(res.status).toBe(200);
      const body = res.body as { id: number };
      expect(body.id).toBe(id);
    });
  }
});

test.describe('API: Posts CRUD @smoke @regression', () => {
  test('GET /posts — list posts validates list schema', async ({ apiClient }) => {
    const res = await apiClient.get('/posts');
    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const validation = validateSchema(schemas.postList, res.body);
    expect(validation.valid, validation.errorMessage).toBe(true);
  });

  // Data-driven CREATE tests
  for (const post of users.newPosts) {
    test(`POST /posts — create "${post.title.slice(0, 30)}..."`, async ({ apiClient }) => {
      const res = await apiClient.post('/posts', post);

      expect(res.status).toBe(201);
      expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

      const validation = validateSchema(schemas.createdPost, res.body);
      expect(validation.valid, validation.errorMessage).toBe(true);

      const body = res.body as { id: number; title: string; body: string; userId: number };
      expect(body.id).toBeDefined();
      expect(body.title).toBe(post.title);
      expect(body.body).toBe(post.body);
      expect(body.userId).toBe(post.userId);
    });
  }

  test('PUT /posts/{id} — full update returns echoed body', async ({ apiClient }) => {
    const res = await apiClient.put(`/posts/${users.updatePost.id}`, users.updatePost);
    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const body = res.body as { id: number; title: string };
    expect(body.id).toBe(users.updatePost.id);
    expect(body.title).toBe(users.updatePost.title);
  });

  test('PATCH /posts/{id} — partial update', async ({ apiClient }) => {
    const res = await apiClient.patch('/posts/1', users.patchPost);
    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);

    const body = res.body as { title: string };
    expect(body.title).toBe(users.patchPost.title);
  });

  test('DELETE /posts/{id} — returns 200', async ({ apiClient }) => {
    const res = await apiClient.delete('/posts/1');
    expect(res.status).toBe(200);
    expect(res.durationMs).toBeLessThan(RESPONSE_TIME_SLO_MS);
  });
});
