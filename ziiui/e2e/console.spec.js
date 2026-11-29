import { test, expect } from '@playwright/test';

test('library page has no console errors', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/');
  await page.waitForTimeout(3000);
  expect(errors).toEqual([]);
});

test('mapped gallery videos load and advance in Chromium', async ({ page }) => {
  await page.goto('/');
  const videos = page.locator('#componentGrid .component-card-video');
  const mappings = await videos.evaluateAll((items) => items.map((video) => ({
    id: video.closest('.component-card').dataset.id,
    src: video.dataset.src
  })));
  expect(mappings.length).toBeGreaterThan(0);
  mappings.forEach(({ id, src }) => expect(src).toBe(`./assets/videos/${id}.mp4`));

  for (let index = 0; index < await videos.count(); index++) {
    const video = videos.nth(index);
    await video.scrollIntoViewIfNeeded();
    await expect.poll(() => video.evaluate((item) => item.readyState >= 2), { timeout: 20000 }).toBe(true);
    await video.evaluate((item) => item.play());
    const startTime = await video.evaluate((item) => item.currentTime);
    await expect.poll(() => video.evaluate((item, start) => item.currentTime > start, startTime), { timeout: 5000 }).toBe(true);
  }
});

test('component detail switches Preview and Code in one container without mapped promo videos', async ({ page }) => {
  await page.goto('/?component=blockreveal');
  const viewer = page.locator('#componentViewContainer');
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('#frame')).toBeVisible();
  await expect(page.locator('#componentMotionVideo')).toHaveCount(0);
  await expect(page.locator('.component-motion-preview')).toHaveCount(0);
  await expect(page.locator('#componentDetail video')).toHaveCount(0);

  await page.locator('#viewTabCode').click();
  await expect(viewer.locator('#previewView')).toBeHidden();
  await expect(viewer.locator('#codeView')).toBeVisible();
  await expect(viewer.locator('#code-out')).toContainText('DOCTYPE');
  await expect(page.locator('#componentViewContainer')).toHaveCount(1);
  await expect(page.locator('#componentDetail video')).toHaveCount(0);

  await page.locator('#viewTabPreview').click();
  await expect(viewer.locator('#previewView')).toBeVisible();
  await expect(viewer.locator('#codeView')).toBeHidden();

  await page.goto('/');
  await page.locator('.component-card[data-id="splitsection"] .code-btn').click();
  await expect(page.locator('#componentDetail')).toBeVisible();
  await expect(page.locator('#componentViewContainer #codeView')).toBeVisible();
});

test('gallery video preview responds to desktop hover and mobile tap', async ({ browser, page }) => {
  await page.goto('/');
  const desktopCard = page.locator('#componentGrid .component-card').first();
  const desktopVideo = desktopCard.locator('.component-card-video');
  await desktopVideo.evaluate((video) => video.pause());
  await desktopCard.hover();
  await expect.poll(() => desktopVideo.evaluate((video) => !video.paused)).toBe(true);

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  try {
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto('/');
    const mobileCard = mobilePage.locator('#componentGrid .component-card').first();
    const mobileVideo = mobileCard.locator('.component-card-video');
    await mobileVideo.evaluate((video) => video.pause());
    await mobileCard.locator('.component-card-art').tap();
    await expect.poll(() => mobileVideo.evaluate((video) => !video.paused)).toBe(true);
    await expect(mobilePage.locator('#componentDetail')).toBeHidden();
  } finally {
    await mobileContext.close();
  }
});
