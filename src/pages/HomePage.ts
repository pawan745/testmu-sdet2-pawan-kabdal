import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * HomePage — landing page of ecommerce-playground.lambdatest.io
 *
 * Selector strategy: prefer role-based and visible-text selectors over CSS/XPath.
 * The playground doesn't have data-testid attributes (it's a real-world demo, which
 * is the point — it lets us show we can handle messy selectors gracefully).
 * For a greenfield app we'd push the team to add data-testid.
 */
export class HomePage extends BasePage {
  private readonly searchInput: Locator;
  private readonly myAccountMenu: Locator;
  private readonly loginLink: Locator;
  private readonly registerLink: Locator;

  constructor(page: Page) {
    super(page, '/');
    // The visible search bar in the header — first() because there are mobile/desktop variants
    this.searchInput = page.locator('input[name="search"]').first();
    this.myAccountMenu = page.getByRole('link', { name: /my account/i }).first();
    this.loginLink = page.getByRole('link', { name: /^login$/i }).first();
    this.registerLink = page.getByRole('link', { name: /register/i }).first();
  }

  /**
   * Search by typing + Enter. Avoids dependency on the search-button selector
   * (the playground has multiple submit buttons, some hidden in mobile menus).
   * Pressing Enter is also more representative of real user behaviour.
   */
  async searchProduct(query: string): Promise<void> {
    await this.safeFill(this.searchInput, query);
    await this.searchInput.press('Enter');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openLogin(): Promise<void> {
    await this.myAccountMenu.hover();
    await this.safeClick(this.loginLink);
  }

  async openRegister(): Promise<void> {
    await this.myAccountMenu.hover();
    await this.safeClick(this.registerLink);
  }

  async isLoaded(): Promise<boolean> {
    return this.searchInput.isVisible();
  }
}
