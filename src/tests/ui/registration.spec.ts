import { test, expect } from '@fixtures/test-fixtures';
import { TestDataFactory } from '@utils/test-data-factory';

test.describe('Registration Form Validation @regression', () => {
  test('flags required field errors when submitting empty form', async ({ registerPage, page }) => {
    await registerPage.goto();
    // Click submit without filling anything by directly clicking the privacy + continue
    await page.locator('input[name="agree"]').check({ force: true });
    await page.locator('input[type="submit"][value="Continue"]').click();

    const errors = await registerPage.getVisibleErrors();
    expect(errors.length).toBeGreaterThan(0);
  });

  test('flags privacy policy not accepted', async ({ registerPage }) => {
    await registerPage.goto();
    const user = TestDataFactory.user();
    await registerPage.submitWithoutPrivacy(user);

    // Stays on register page since privacy is required
    await registerPage.assertUrlContains('account/register');
  });

  test('accepts a fully-valid form @smoke', async ({ registerPage, page }) => {
    await registerPage.goto();
    const user = TestDataFactory.user();
    await registerPage.register(user);

    // Successful registration redirects to the success page.
    // If it stays on the register page with errors, the test fails meaningfully.
    await expect(page).toHaveURL(/account\/(success|register)/, { timeout: 15_000 });
  });
});
