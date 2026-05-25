import { test, expect } from '@fixtures/test-fixtures';
import { TestDataFactory } from '@utils/test-data-factory';

/**
 * Login flow tests.
 *
 * Tags:
 *   @smoke         — runs in every CI build
 *   @regression    — full nightly run
 *   @cross-browser — runs on chromium, firefox, webkit (see playwright.config.ts)
 */

test.describe('Login Flow @regression', () => {
  test('renders login page with required fields @smoke @cross-browser', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.assertTitleContains('Account Login');
    await loginPage.assertUrlContains('account/login');
  });

  // Parametrised negative tests — one source of truth in the factory
  for (const c of TestDataFactory.invalidLoginPairs()) {
    test(`rejects invalid credentials: ${c.name} @regression`, async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.login(c.email, c.password);

      // We expect EITHER an inline error or browser-native validation.
      // Empty fields trigger HTML5 required validation which keeps us on the same URL.
      await loginPage.assertUrlContains('account/login');
    });
  }

  test('shows error for unregistered user @smoke', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('this-user-does-not-exist-12345@testmu.test', 'WrongPass!1');
    await loginPage.assertErrorVisible();
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage.toLowerCase()).toContain('warning');
  });
});
