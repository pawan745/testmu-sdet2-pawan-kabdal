import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page, '/index.php?route=account/login');
    this.emailInput = page.locator('#input-email');
    this.passwordInput = page.locator('#input-password');
    this.loginButton = page.locator('input[type="submit"][value="Login"]');
    this.errorAlert = page.locator('.alert-danger');
  }

  async login(email: string, password: string): Promise<void> {
    await this.safeFill(this.emailInput, email);
    await this.safeFill(this.passwordInput, password);
    await this.safeClick(this.loginButton);
  }

  async getErrorMessage(): Promise<string> {
    await this.waitForReady(this.errorAlert, 5000);
    return (await this.errorAlert.textContent())?.trim() ?? '';
  }

  async assertErrorVisible(): Promise<void> {
    await expect(this.errorAlert).toBeVisible();
  }
}
