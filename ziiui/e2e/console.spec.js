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
  const header = viewer.locator('.component-view-header');
  await expect(viewer).toBeVisible();
  await expect(header.locator('#pname')).toHaveText('Block Reveal Animation');
  await expect(header.locator('.view-toggle')).toHaveCount(1);
  await expect(header.locator('.view-tab')).toHaveCount(2);
  await expect(header.locator('#previewOpenWindow')).toBeVisible();
  await expect(header.locator('.preview-controls > *')).toHaveCount(2);
  await expect(header.locator('.preview-controls > *').nth(0)).toHaveAttribute('id', 'previewOpenWindow');
  await expect(header.locator('.preview-controls > *').nth(1)).toHaveAttribute('id', 'viewToggle');
  await expect(viewer.locator('#frame')).toBeVisible();
  await expect(page.locator('#previewFullscreen, #stageExitFs')).toHaveCount(0);
  await expect(page.locator('#componentMotionVideo')).toHaveCount(0);
  await expect(page.locator('.component-motion-preview')).toHaveCount(0);
  await expect(page.locator('#componentDetail video')).toHaveCount(0);

  expect(await header.locator('.view-toggle').evaluate((el) => getComputedStyle(el, '::before').transitionDuration)).toBe('0.18s');
  await page.locator('#viewTabCode').click();
  await expect(viewer.locator('#previewView')).toBeHidden();
  await expect(viewer.locator('#codeView')).toBeVisible();
  await expect(header.locator('.view-toggle')).toBeVisible();
  await expect(header.locator('#previewOpenWindow')).toBeVisible();
  await expect(header.locator('.view-toggle')).toHaveAttribute('data-active', 'code');
  await expect.poll(async () => header.locator('.view-toggle').evaluate((el) => getComputedStyle(el, '::before').transform)).not.toBe('none');
  await expect(viewer.locator('#code-out')).toContainText('DOCTYPE');
  await expect(page.locator('#componentViewContainer')).toHaveCount(1);
  await expect(page.locator('#componentDetail video')).toHaveCount(0);

  await page.locator('#viewTabPreview').click();
  await expect(viewer.locator('#previewView')).toBeVisible();
  await expect(viewer.locator('#codeView')).toBeHidden();
  await expect(header.locator('.view-toggle')).toHaveAttribute('data-active', 'preview');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#viewTabCode').click();
  await expect(header.locator('.view-toggle')).toHaveAttribute('data-active', 'code');
  const capsule = await header.locator('.view-toggle').evaluate((el) => ({
    duration: getComputedStyle(el, '::before').transitionDuration,
    transform: getComputedStyle(el, '::before').transform,
  }));
  expect(capsule.duration).toBe('0s');
  expect(capsule.transform).not.toBe('none');

  await page.goto('/');
  await page.locator('.component-card[data-id="splitsection"] .code-btn').click();
  await expect(page.locator('#componentDetail')).toBeVisible();
  await expect(page.locator('#componentViewContainer #codeView')).toBeVisible();
});

test('all pages have two-word ZiiUI titles and resolve the shared JPEG favicon', async ({ page }) => {
  const pages = [
    { path: '/', title: 'Library ZiiUI' },
    { path: '/ai.html', title: 'Editor ZiiUI' },
    { path: '/context.html', title: 'Context ZiiUI' },
    { path: '/docs.html', title: 'Docs ZiiUI' },
    { path: '/404.html', title: 'Error ZiiUI' },
  ];

  for (const entry of pages) {
    await page.goto(entry.path);
    await expect(page).toHaveTitle(entry.title);
    const favicon = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(favicon).toBe('./favicon_ziiui.jpeg');
    const response = await page.evaluate(async (href) => {
      const result = await fetch(href);
      return { status: result.status, type: result.headers.get('content-type') };
    }, favicon);
    expect(response.status).toBe(200);
    expect(response.type).toContain('image/jpeg');
  }

  await page.goto('/?component=blockreveal');
  await expect(page).toHaveTitle('Library ZiiUI');
  await page.goto('/?component=unknown-component');
  await expect(page).toHaveTitle('Error ZiiUI');
});

test('component detail remains compact and usable across desktop, tablet, and mobile', async ({ page }) => {
  await page.goto('/?component=hero-section');

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 }
  ]) {
    await page.setViewportSize(viewport);
    const layout = await page.evaluate(() => {
      const detail = document.querySelector('#componentDetail');
      const content = document.querySelector('#componentDetailContent');
      const toolbar = document.querySelector('.detail-toolbar');
      const viewer = document.querySelector('#componentViewContainer');
      const stage = document.querySelector('#previewStage');
      const previewControls = document.querySelector('.preview-controls');
      const tabs = document.querySelector('.view-toggle');
      return {
        detailWidth: detail.clientWidth,
        contentWidth: content.clientWidth,
        contentScrollWidth: content.scrollWidth,
        toolbarWidth: toolbar.clientWidth,
        toolbarScrollWidth: toolbar.scrollWidth,
        viewerWidth: viewer.clientWidth,
        stageWidth: stage.clientWidth,
        previewControlsRight: previewControls.getBoundingClientRect().right,
        viewerRight: viewer.getBoundingClientRect().right,
        tabsWidth: tabs.clientWidth,
        tabsRight: tabs.getBoundingClientRect().right,
        contentRight: content.getBoundingClientRect().right
      };
    });

    expect(layout.detailWidth).toBeGreaterThan(0);
    expect(layout.contentScrollWidth).toBeLessThanOrEqual(layout.contentWidth + 1);
    expect(layout.toolbarScrollWidth).toBeLessThanOrEqual(layout.toolbarWidth + 1);
    expect(layout.stageWidth).toBeGreaterThan(layout.viewerWidth * 0.9);
    expect(layout.previewControlsRight).toBeLessThanOrEqual(layout.viewerRight + 1);
    expect(layout.tabsRight).toBeLessThanOrEqual(layout.contentRight + 1);
  }
});

test('sidebar All Components returns to the complete gallery and keeps drawer controls independent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?component=hero-section');
  await page.locator('#menuToggle').click();
  await expect(page.locator('#sidePanel')).toHaveClass(/open/);

  const search = page.locator('#searchInput');
  await search.fill('Divide Hero');
  await page.locator('#sidebarAllComponents').click();

  await expect(page.locator('#catalogSection')).toBeVisible();
  await expect(page.locator('#componentDetail')).toBeHidden();
  await expect(search).toHaveValue('');
  await expect(page.locator('#sidePanel')).not.toHaveClass(/open/);
  expect(new URL(page.url()).searchParams.has('component')).toBe(false);
  await expect(page.locator('#categoryFilters .category-filter[data-category="All"]'))
    .toHaveAttribute('aria-pressed', 'true');

  const more = page.locator('#seeMore');
  for (let count = 0; count < 10 && await more.isVisible(); count++) {
    await more.click();
  }
  const expectedCount = Number(await page.locator('#categoryFilters [data-category="All"] .category-count').textContent());
  await expect(page.locator('#componentGrid .component-card')).toHaveCount(expectedCount);

  await page.locator('#menuToggle').click();
  await expect(page.locator('#sidePanel')).toHaveClass(/open/);
  await page.locator('#sideClose').click();
  await expect(page.locator('#sidePanel')).not.toHaveClass(/open/);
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
