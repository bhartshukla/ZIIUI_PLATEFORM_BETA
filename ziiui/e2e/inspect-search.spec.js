import { test, expect } from '@playwright/test';

test('search autocomplete works on all pages', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));

  const pages = ['/', '/ai.html', '/docs.html'];

  for (const path of pages) {
    console.log(`\n=== Testing ${path} ===`);
    await page.goto(path);
    await page.waitForTimeout(2000);

    const searchInput = page.locator('#searchInput');
    const autocomplete = page.locator('#searchAutocomplete');
    const results = page.locator('#searchAutocompleteResults');
    const clearBtn = page.locator('#searchClearBtn');
    const closeIcons = page.locator('.search i.ri-close-line');

    // Check element has the class
    const hasClass = await autocomplete.evaluate(el => el.classList.contains('search-autocomplete'));
    console.log(`Has search-autocomplete class: ${hasClass}`);

    // Type 'h'
    await searchInput.click();
    await searchInput.fill('h');
    await page.waitForTimeout(500);

    const autoHidden = await autocomplete.evaluate(el => el.hidden);
    const autoClass = await autocomplete.getAttribute('class');
    const resultsHtml = await results.innerHTML();
    const resultCount = await results.locator('.search-autocomplete__item').count();
    const searchRect = await searchInput.evaluate(el => el.getBoundingClientRect());
    const autoRect = await autocomplete.evaluate(el => el.getBoundingClientRect());
    const autoComputed = await autocomplete.evaluate(el => {
      const cs = getComputedStyle(el);
      return { position: cs.position, display: cs.display, top: cs.top, left: cs.left, width: cs.width };
    });

    console.log(`Typed 'h': hidden=${autoHidden}, class=${autoClass}, results=${resultCount}`);
    console.log(`Search rect: ${JSON.stringify(searchRect)}`);
    console.log(`Auto rect: ${JSON.stringify(autoRect)}`);
    console.log(`Auto computed: ${JSON.stringify(autoComputed)}`);

    // Check dropdown is below search input (not off-screen)
    const isBelow = autoRect.top >= searchRect.bottom;
    const isAligned = Math.abs(autoRect.left - searchRect.left) < 5;
    console.log(`Dropdown below search: ${isBelow}, aligned left: ${isAligned}`);

    // Check result names contain expected matches
    const resultNames = await results.locator('.search-autocomplete__item-name').allTextContents();
    console.log(`Results: ${resultNames}`);
    const hasHoverSection = resultNames.some(n => n.includes('Hover Section') || n.includes('Micro Hover') || n.includes('Snake Hover') || n.includes('Divide Hero'));
    console.log(`Has Hover-related results for 'h': ${hasHoverSection}`);

    // Clear
    await clearBtn.click();
    await page.waitForTimeout(300);
    console.log(`After clear: input='${await searchInput.inputValue()}', hidden=${await autocomplete.evaluate(el => el.hidden)}, clearBtnHidden=${await clearBtn.evaluate(el => el.hidden)}`);

    // Type 'scroll'
    await searchInput.fill('scroll');
    await page.waitForTimeout(500);
    const scrollResults = await results.locator('.search-autocomplete__item-name').allTextContents();
    console.log(`Scroll results: ${scrollResults}`);
    const hasSplitScroll = scrollResults.some(n => n.includes('Split Scroll'));
    console.log(`Has Split Scroll for 'scroll': ${hasSplitScroll}`);

    // Type 'menu'
    await searchInput.fill('menu');
    await page.waitForTimeout(500);
    const menuResults = await results.locator('.search-autocomplete__item-name').allTextContents();
    console.log(`Menu results: ${menuResults}`);
    const hasBlockReveal = menuResults.some(n => n.includes('Block Reveal') || n.includes('Reveal Menu'));
    console.log(`Has menu results for 'menu': ${hasBlockReveal}`);

    // Type unmatched query
    await searchInput.fill('xyzzy nothing');
    await page.waitForTimeout(500);
    const emptyHidden = await page.locator('#searchAutocompleteEmpty').evaluate(el => el.hidden);
    const noResults = await results.locator('.search-autocomplete__item').count();
    console.log(`No-match: emptyHidden=${emptyHidden}, noResults=${noResults}`);
  }

  console.log(`\nALL ERRORS: ${JSON.stringify(errors)}`);
  expect(errors).toEqual([]);
});
