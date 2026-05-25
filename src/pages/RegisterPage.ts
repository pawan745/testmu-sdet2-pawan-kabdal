import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { UserData } from '@utils/test-data-factory';

export class RegisterPage extends BasePage {
  private readonly firstName: Locator;
  private readonly lastName: Locator;
  private readonly email: Locator;
  private readonly telephone: Locator;
  private readonly password: Locator;
  private readonly confirmPassword: Locator;
  private readonly privacyPolicy: Locator;
  private readonly continueButton: Locator;
  private readonly fieldErrors: Locator;

  constructor(page: Page) {
    super(page, '/index.php?route=account/register');
    this.firstName = page.locator('#input-firstname');
    this.lastName = page.locator('#input-lastname');
    this.email = page.locator('#input-email');
    this.telephone = page.locator('#input-telephone');
    this.password = page.locator('#input-password');
    this.confirmPassword = page.locator('#input-confirm');
    this.privacyPolicy = page.locator('input[name="agree"]');
    this.continueButton = page.locator('input[type="submit"][value="Continue"]');
    this.fieldErrors = page.locator('.text-danger');
  }

  async fillForm(user: UserData): Promise<void> {
    await this.safeFill(this.firstName, user.firstName);
    await this.safeFill(this.lastName, user.lastName);
    await this.safeFill(this.email, user.email);
    await this.safeFill(this.telephone, user.telephone);
    await this.safeFill(this.password, user.password);
    await this.safeFill(this.confirmPassword, user.password);
  }

  async submit(acceptPrivacy = true): Promise<void> {
    if (acceptPrivacy) {
      // The playground uses Bootstrap's custom-control-input pattern where the real
      // <input> is hidden behind a <label>. force:true bypasses the label intercept;
      // semantically equivalent to a user clicking the visible checkbox UI.
      await this.privacyPolicy.check({ force: true });
    }
    await this.safeClick(this.continueButton);
  }

  async register(user: UserData): Promise<void> {
    await this.fillForm(user);
    await this.submit(true);
  }

  /**
   * Submit without accepting privacy — used to test validation error path
   */
  async submitWithoutPrivacy(user: UserData): Promise<void> {
    await this.fillForm(user);
    await this.submit(false);
  }

  async getVisibleErrors(): Promise<string[]> {
    const errors = await this.fieldErrors.allTextContents();
    return errors.map((e) => e.trim()).filter((e) => e.length > 0);
  }

  async assertOnRegisterPage(): Promise<void> {
    await expect(this.firstName).toBeVisible();
  }
}
