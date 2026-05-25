import { Page, Locator, expect } from '@playwright/test';
import { logger } from '@utils/logger';

/**
 * BasePage: parent of every page object.
 *
 * Holds the things every page needs but no test should ever call directly:
 * - The `page` reference
 * - Common navigation
 * - Wait helpers that abstract over Playwright's many flavours of "wait"
 *
 * Page-specific selectors and actions live in subclasses. Tests interact
 * with subclasses only, never with `page` or raw selectors.
 */
export abstract class BasePage {
  protected readonly page: Page;
  protected readonly url: string;

  constructor(page: Page, url: string = '/') {
    this.page = page;
    this.url = url;
  }

  /** Navigate to this page's canonical URL */
  async goto(): Promise<void> {
    logger.info('Navigating', { page: this.constructor.name, url: this.url });
    await this.page.goto(this.url, { waitUntil: 'domcontentloaded' });
  }

  /** Wait for a locator to be ready (visible + stable). Custom wait that's reusable. */
  protected async waitForReady(locator: Locator, timeout = 10_000): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout });
  }

  /** Safe click that scrolls into view first — handles the lazy-load case the playground has */
  protected async safeClick(locator: Locator): Promise<void> {
    await locator.scrollIntoViewIfNeeded();
    await locator.click();
  }

  /** Safe fill that clears first. Avoids the "value appended to existing text" gotcha. */
  protected async safeFill(locator: Locator, value: string): Promise<void> {
    await locator.waitFor({ state: 'visible' });
    await locator.fill(''); // explicit clear
    await locator.fill(value);
  }

  /** Custom assertion: page title contains expected text */
  async assertTitleContains(expectedSubstring: string): Promise<void> {
    await expect(this.page).toHaveTitle(new RegExp(expectedSubstring, 'i'));
  }

  /**
   * Custom assertion: URL contains expected path.
   *
   * Tolerates URL-encoded forward slashes — the playground returns URLs like
   * `?route=product%2Fsearch` (encoded) but we want to assert with the readable
   * form `product/search`. Both pass.
   */
  async assertUrlContains(expectedSubstring: string): Promise<void> {
    // Replace '/' with a regex group that matches either '/' or '%2F'
    const tolerant = expectedSubstring.replace(/\//g, '(?:/|%2F)');
    await expect(this.page).toHaveURL(new RegExp(tolerant));
  }

  /** Capture screenshot with a meaningful name (used in failure hooks) */
  async takeScreenshot(name: string): Promise<Buffer> {
    return this.page.screenshot({ fullPage: true, path: `test-results/screenshots/${name}.png` });
  }
}
