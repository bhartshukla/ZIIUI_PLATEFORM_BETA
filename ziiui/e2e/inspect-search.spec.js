import { test, expect } from '@playwright/test';

test('component search shows matches, supports arrow selection, and explains empty results on every page', async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const path of ['/', '/ai.html', '/docs.html']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const search = page.locator('#searchInput');
    const autocomplete = page.locator('#searchAutocomplete');
    const results = page.locator('#searchAutocompleteResults .search-autocomplete__item');

    await expect(search).toBeVisible();
    await search.fill('h');
    await expect(results.first()).toBeVisible();
    await search.press('ArrowDown');
    await expect(results.nth(0)).toHaveClass(/is-highlighted/);
    await search.press('ArrowDown');
    await expect(results.nth(1)).toHaveClass(/is-highlighted/);
    await search.press('Enter');
    await expect.poll(() => new URL(page.url()).searchParams.has('component')).toBe(true);

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.locator('#searchInput').fill('zz-no-component-matches-this');
    await expect(autocomplete).toBeVisible();
    await expect(page.locator('#searchAutocompleteEmpty')).toBeVisible();
    await expect(results).toHaveCount(0);
  }

  expect(errors).toEqual([]);
});
