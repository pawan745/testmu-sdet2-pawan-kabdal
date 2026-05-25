import { test, expect } from '@fixtures/test-fixtures';
import { TestDataFactory } from '@utils/test-data-factory';

test.describe('Home page & search @smoke', () => {
  test('home page loads with searchable header @cross-browser', async ({ homePage }) => {
    await homePage.goto();
    expect(await homePage.isLoaded()).toBe(true);
  });

  // Data-driven product search
  for (const data of TestDataFactory.productSearches()) {
    test(`search "${data.query}" returns results @regression`, async ({
      homePage,
      searchResultsPage,
    }) => {
      await homePage.goto();
      await homePage.searchProduct(data.query);
      await searchResultsPage.assertHasResults(data.expectedMinResults);

      const firstTitle = await searchResultsPage.getFirstResultTitle();
      expect(firstTitle.length).toBeGreaterThan(0);
    });
  }

  test('search for nonsense yields no/zero results', async ({
    homePage,
    searchResultsPage,
  }) => {
    await homePage.goto();
    await homePage.searchProduct('zzz-no-such-product-xyz-9876');

    // The playground returns a "No product" message OR zero results.
    // Both are acceptable; we just assert no results > 0.
    await searchResultsPage.assertUrlContains('product/search');
    const count = await searchResultsPage.getResultCount();
    expect(count).toBe(0);
  });
});
