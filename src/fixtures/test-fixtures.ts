import { test as base, expect, APIRequestContext, request as pwRequest } from '@playwright/test';
import { HomePage, LoginPage, RegisterPage, SearchResultsPage } from '@pages/index';
import { ApiClient } from '@utils/api-client';
import { config } from '@config/config';

/**
 * Custom fixtures.
 *
 * Why fixtures:
 * - Tests just declare `({ homePage }) => {...}` — no setup boilerplate
 * - Lifecycle is automatic; each test gets a fresh fixture
 * - The whole framework's API surface is right here, one file. New engineer
 *   joining the team reads this and knows what's available.
 */
type Fixtures = {
  homePage: HomePage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  searchResultsPage: SearchResultsPage;
  apiClient: ApiClient;
  apiRequest: APIRequestContext;
};

export const test = base.extend<Fixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },

  searchResultsPage: async ({ page }, use) => {
    await use(new SearchResultsPage(page));
  },

  // Separate API request context so API tests don't need a browser
  apiRequest: async ({}, use) => {
    const ctx = await pwRequest.newContext({
      baseURL: config.apiBaseUrl,
      extraHTTPHeaders: { 'Content-Type': 'application/json' },
    });
    await use(ctx);
    await ctx.dispose();
  },

  apiClient: async ({ apiRequest }, use) => {
    await use(new ApiClient(apiRequest));
  },
});

export { expect };
