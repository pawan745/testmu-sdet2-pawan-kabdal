import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class SearchResultsPage extends BasePage {
  private readonly resultItems: Locator;
  private readonly resultsHeading: Locator;
  private readonly noResultsMessage: Locator;

  constructor(page: Page) {
    super(page, '/index.php?route=product/search');
    this.resultItems = page.locator('.product-thumb');
    this.resultsHeading = page.locator('#content h1').first();
    this.noResultsMessage = page.locator('#content p').filter({ hasText: /no product/i });
  }

  async getResultCount(): Promise<number> {
    // Wait briefly — results render after navigation
    await this.page.waitForLoadState('domcontentloaded');
    return this.resultItems.count();
  }

  async assertHasResults(min: number = 1): Promise<void> {
    await expect(this.resultItems.first()).toBeVisible({ timeout: 10_000 });
    const count = await this.resultItems.count();
    expect(count).toBeGreaterThanOrEqual(min);
  }

  async assertNoResults(): Promise<void> {
    await expect(this.noResultsMessage).toBeVisible();
  }

  async getFirstResultTitle(): Promise<string> {
    const first = this.resultItems.first();
    await first.waitFor({ state: 'visible' });
    const title = await first.locator('.title a, h4 a').first().textContent();
    return title?.trim() ?? '';
  }
}
