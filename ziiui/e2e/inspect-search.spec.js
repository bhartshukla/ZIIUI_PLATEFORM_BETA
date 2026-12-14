import { test, expect } from '@playwright/test';

test('component search keeps matches in its dropdown without changing the page', async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const path of ['/', '/ai.html', '/docs.html']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const search = page.locator('#searchInput');
    const autocomplete = page.locator('#searchAutocomplete');
    const results = page.locator('#searchAutocompleteResults .search-autocomplete__item');

    await expect(search).toBeVisible();
    const catalogCards = page.locator('#componentGrid .component-card');
    const initialCardCount = await catalogCards.count();
    await search.fill('h');
    await expect(results.first()).toBeVisible();
    await expect(catalogCards).toHaveCount(initialCardCount);
    await search.press('ArrowDown');
    await expect(results.nth(0)).toHaveClass(/is-highlighted/);
    await search.press('ArrowDown');
    await expect(results.nth(1)).toHaveClass(/is-highlighted/);
    const originalPath = new URL(page.url()).pathname;
    await search.press('Enter');
    await expect(autocomplete).toBeVisible();
    await expect(results.first()).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(originalPath);
    expect(new URL(page.url()).searchParams.has('component')).toBe(false);

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.locator('#searchInput').fill('zz-no-component-matches-this');
    await expect(autocomplete).toBeVisible();
    await expect(page.locator('#searchAutocompleteEmpty')).toBeVisible();
    await expect(results).toHaveCount(0);
  }

  expect(errors).toEqual([]);
});

test('AI chat answers questions without a selected component and keeps follow-up context', async ({ page }) => {
  const requests = [];
  await page.route('**/api/ai', async (route) => {
    const payload = route.request().postDataJSON();
    requests.push(payload);
    const answer = requests.length === 1
      ? 'The library has hover and scroll animation components.'
      : 'Micro Hover is the component that reacts to a keyword hover.';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ choices: [{ message: { content: answer } }] })
    });
  });

  await page.goto('/');
  await page.locator('#aiFab').click();
  await expect(page.locator('#aiMode')).toHaveCount(0);
  await expect(page.locator('#aiSend')).toContainText('Send');
  const prompt = page.locator('#aiPrompt');
  await expect(prompt).toBeEnabled();
  await prompt.fill('What kinds of effects are in the library?');
  await prompt.press('Enter');
  await expect(page.locator('#aiMsgs .ai-msg.ai').last())
    .toContainText('The library has hover and scroll animation components.');

  await prompt.fill('Which one reacts to hovering over a word?');
  await prompt.press('Enter');
  await expect(page.locator('#aiMsgs .ai-msg.ai').last())
    .toContainText('Micro Hover is the component that reacts to a keyword hover.');
  expect(requests).toHaveLength(2);
  expect(requests[1].messages).toContainEqual({ role: 'user', content: 'What kinds of effects are in the library?' });
  expect(requests[1].messages).toContainEqual({
    role: 'assistant', content: 'The library has hover and scroll animation components.'
  });
});

test('AI chat applies an edit request to the selected component', async ({ page }) => {
  let requestCount = 0;
  await page.route('**/api/ai', async (route) => {
    requestCount += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        choices: [{ message: { content: requestCount === 1
          ? 'Micro Hover creates a photo burst when a keyword is hovered.'
          : '<!doctype html><html><head><style>body{color:#fff}</style></head><body><main><h1>Micro Hover AI draft</h1></main></body></html>' } }]
      })
    });
  });

  await page.goto('/?component=microhover', { waitUntil: 'domcontentloaded' });
  await page.locator('#aiFab').click();
  const prompt = page.locator('#aiPrompt');
  await expect(prompt).toBeEnabled();
  await prompt.fill('What does this component do?');
  await prompt.press('Enter');
  await expect(page.locator('#aiMsgs .ai-msg.ai').last())
    .toContainText('Micro Hover creates a photo burst');

  await prompt.fill('Update the title color while preserving the hover animation.');
  await prompt.press('Enter');
  await expect(page.locator('#aiModal')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#aiCodeEditor')).toHaveValue(/Micro Hover AI draft/);
  await expect(page.locator('#aiModalStatus')).toContainText('original component preserved');
});
