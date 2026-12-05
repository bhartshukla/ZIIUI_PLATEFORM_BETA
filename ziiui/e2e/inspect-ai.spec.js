import { test, expect } from '@playwright/test';

test('check ai.html errors', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/ai.html');
  await page.waitForTimeout(3000);
  console.log('AI HTML ERRORS:', JSON.stringify(errors, null, 2));

  // Check if aiComponentSelect exists
  const selectExists = await page.locator('#aiComponentSelect').count();
  console.log('aiComponentSelect count:', selectExists);

  // Check if search autocomplete initializes
  const searchInput = page.locator('#searchInput');
  await searchInput.click();
  await searchInput.fill('h');
  await page.waitForTimeout(500);
  const autocomplete = page.locator('#searchAutocomplete');
  console.log('Autocomplete hidden after typing:', await autocomplete.evaluate(el => el.hidden));
  console.log('Autocomplete class:', await autocomplete.getAttribute('class'));
  const results = page.locator('#searchAutocompleteResults .search-autocomplete__item').count();
  console.log('Result count:', results);
});
