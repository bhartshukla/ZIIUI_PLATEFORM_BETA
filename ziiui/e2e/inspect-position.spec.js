import { test, expect } from '@playwright/test';

test('inspect autocomplete positioning', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2000);

  const searchInput = page.locator('#searchInput');
  const autocomplete = page.locator('#searchAutocomplete');

  await searchInput.click();
  await searchInput.fill('h');
  await page.waitForTimeout(500);

  // Check inline style attribute
  const styleAttr = await autocomplete.getAttribute('style');
  console.log('INLINE STYLE:', styleAttr);

  // Check class attribute
  console.log('CLASS:', await autocomplete.getAttribute('class'));

  // Check all computed positioning styles
  const computed = await autocomplete.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      position: cs.position,
      top: cs.top,
      left: cs.left,
      right: cs.right,
      width: cs.width,
      zIndex: cs.zIndex,
      display: cs.display,
      overflow: cs.overflow,
      maxHeight: cs.maxHeight,
      borderRadius: cs.borderRadius,
      backgroundColor: cs.backgroundColor,
      border: cs.border,
      boxShadow: cs.boxShadow
    };
  });
  console.log('COMPUTED:', JSON.stringify(computed, null, 2));

  // Check parent chain
  const parentChain = await autocomplete.evaluate(el => {
    const chain = [];
    let node = el.parentElement;
    while (node && node !== document.body) {
      chain.push({
        tag: node.tagName,
        id: node.id,
        class: node.className,
        position: getComputedStyle(node).position,
        display: getComputedStyle(node).display,
        overflow: getComputedStyle(node).overflow
      });
      node = node.parentElement;
    }
    return chain;
  });
  console.log('PARENT CHAIN:', JSON.stringify(parentChain, null, 2));

  // Check search input position context
  const searchComputed = await searchInput.evaluate(el => {
    const cs = getComputedStyle(el.parentElement);
    return {
      parentTag: el.parentElement.tagName,
      parentId: el.parentElement.id,
      parentClass: el.parentElement.className,
      parentPosition: cs.position,
      parentDisplay: cs.display,
      ownPosition: getComputedStyle(el).position
    };
  });
  console.log('SEARCH CONTEXT:', JSON.stringify(searchComputed));
});
