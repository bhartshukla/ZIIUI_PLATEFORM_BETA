# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: console.spec.js >> sidebar All Components returns to the complete gallery and keeps drawer controls independent
- Location: e2e\console.spec.js:152:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.textContent: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#categoryFilters [data-category="All"] .category-count')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main"
  - button "Open navigation" [ref=e3] [cursor=pointer]:
    - generic [aria-hidden] [ref=e4]: 
  - banner [ref=e5]:
    - generic [ref=e6]:
      - link "ziiui home" [ref=e7] [cursor=pointer]:
        - /url: "#"
        - img "ziiui" [ref=e8]
        - generic "This platform is in beta" [ref=e9]: beta
      - generic [ref=e10]:
        - button "Switch to dark theme" [ref=e11] [cursor=pointer]:
          - generic [aria-hidden] [ref=e12]: 
        - link "GitHub repository" [ref=e13] [cursor=pointer]:
          - /url: https://github.com
          - generic [aria-hidden] [ref=e14]: 
  - generic [ref=e15]:
    - complementary [aria-hidden] [ref=e16]:
      - button [ref=e17] [cursor=pointer]:
        - generic [aria-hidden] [ref=e18]: 
      - button [ref=e20] [cursor=pointer]:
        - generic [ref=e21]: All Components
      - search [ref=e23]:
        - generic [aria-hidden]: 
        - searchbox [ref=e24]
        - text: 
      - navigation [ref=e25]:
        - generic [ref=e26]:
          - button [ref=e27] [cursor=pointer]:
            - generic [aria-hidden] [ref=e28]: 
            - generic [ref=e29]: Hero Section
            - button [expanded] [ref=e30]:
              - generic [aria-hidden] [ref=e31]: 
          - button [ref=e33] [cursor=pointer]:
            - generic [ref=e34]: Divide Hero
        - generic [ref=e35]:
          - button [ref=e36] [cursor=pointer]:
            - generic [aria-hidden] [ref=e37]: 
            - generic [ref=e38]: Web
            - button [expanded] [ref=e39]:
              - generic [aria-hidden] [ref=e40]: 
          - button [ref=e42] [cursor=pointer]:
            - generic [ref=e43]: Split Scroll
        - generic [ref=e44]:
          - button [ref=e45] [cursor=pointer]:
            - generic [aria-hidden] [ref=e46]: 
            - generic [ref=e47]: Menus
            - button [expanded] [ref=e48]:
              - generic [aria-hidden] [ref=e49]: 
          - generic [ref=e50]:
            - button [ref=e51] [cursor=pointer]:
              - generic [ref=e52]: Block Reveal Animation
            - button [ref=e53] [cursor=pointer]:
              - generic [ref=e54]: Reveal Menu
        - generic [ref=e55]:
          - button [ref=e56] [cursor=pointer]:
            - generic [aria-hidden] [ref=e57]: 
            - generic [ref=e58]: Interactive
            - button [expanded] [ref=e59]:
              - generic [aria-hidden] [ref=e60]: 
          - generic [ref=e61]:
            - button [ref=e62] [cursor=pointer]:
              - generic [ref=e63]: Draggable Mask
            - button [ref=e64] [cursor=pointer]:
              - generic [ref=e65]: Micro Hover
            - button [ref=e66] [cursor=pointer]:
              - generic [ref=e67]: Hover Section
            - button [ref=e68] [cursor=pointer]:
              - generic [ref=e69]: Snake Hover
            - button [ref=e70] [cursor=pointer]:
              - generic [ref=e71]: Image Trail
            - button [ref=e72] [cursor=pointer]:
              - generic [ref=e73]: Folder Footer
        - generic [ref=e74]:
          - button [ref=e75] [cursor=pointer]:
            - generic [aria-hidden] [ref=e76]: 
            - generic [ref=e77]: Scroll
            - button [expanded] [ref=e78]:
              - generic [aria-hidden] [ref=e79]: 
          - generic [ref=e80]:
            - button [ref=e81] [cursor=pointer]:
              - generic [ref=e82]: List Reveal
            - button [ref=e83] [cursor=pointer]:
              - generic [ref=e84]: Scroll Stand
            - button [ref=e85] [cursor=pointer]:
              - generic [ref=e86]: Scrolling Mask
            - button [ref=e87] [cursor=pointer]:
              - generic [ref=e88]: Pin Rotate Sections
            - button [ref=e89] [cursor=pointer]:
              - generic [ref=e90]: Images Flow
            - button [ref=e91] [cursor=pointer]:
              - generic [ref=e92]: Clip Path Reveal
        - generic [ref=e93]:
          - button [ref=e94] [cursor=pointer]:
            - generic [aria-hidden] [ref=e95]: 
            - generic [ref=e96]: Shader
            - button [expanded] [ref=e97]:
              - generic [aria-hidden] [ref=e98]: 
          - generic [ref=e99]:
            - button [ref=e100] [cursor=pointer]:
              - generic [ref=e101]: Noisy Pixel
            - button [ref=e102] [cursor=pointer]:
              - generic [ref=e103]: Mirror Effect
        - generic [ref=e104]:
          - button [ref=e105] [cursor=pointer]:
            - generic [aria-hidden] [ref=e106]: 
            - generic [ref=e107]: Footer
            - button [expanded] [ref=e108]:
              - generic [aria-hidden] [ref=e109]: 
          - generic [ref=e110]:
            - button [ref=e111] [cursor=pointer]:
              - generic [ref=e112]: Sticky Footer
            - button [ref=e113] [cursor=pointer]:
              - generic [ref=e114]: Editorial Footer
            - button [ref=e115] [cursor=pointer]:
              - generic [ref=e116]: Folder Footer
        - generic [ref=e117]:
          - button [ref=e118] [cursor=pointer]:
            - generic [aria-hidden] [ref=e119]: 
            - generic [ref=e120]: Text
            - button [expanded] [ref=e121]:
              - generic [aria-hidden] [ref=e122]: 
          - generic [ref=e123]:
            - button [ref=e124] [cursor=pointer]:
              - generic [ref=e125]: Text Effect
            - button [ref=e126] [cursor=pointer]:
              - generic [ref=e127]: Custom Variants
            - button [ref=e128] [cursor=pointer]:
              - generic [ref=e129]: Text Roll
            - button [ref=e130] [cursor=pointer]:
              - generic [ref=e131]: Text Roll (custom)
            - button [ref=e132] [cursor=pointer]:
              - generic [ref=e133]: Text Scramble
            - button [ref=e134] [cursor=pointer]:
              - generic [ref=e135]: Text Shimmer
            - button [ref=e136] [cursor=pointer]:
              - generic [ref=e137]: Shimmer Wave
            - button [ref=e138] [cursor=pointer]:
              - generic [ref=e139]: Shimmer Wave (colour)
      - navigation [ref=e140]:
        - link [ref=e141] [cursor=pointer]:
          - /url: ai.html
          - generic [aria-hidden] [ref=e142]: 
          - text: AI Editor
        - link [ref=e143] [cursor=pointer]:
          - /url: docs.html
          - generic [aria-hidden] [ref=e144]: 
          - text: Docs
    - main [ref=e145]:
      - region "Components" [ref=e146]:
        - generic [ref=e147]:
          - generic [ref=e148]:
            - heading "Components" [level=1] [ref=e149]
            - paragraph [ref=e150]: Explore creative interfaces, interactions and motion effects.
          - generic [ref=e151]:
            - button "Featured" [ref=e153] [cursor=pointer]:
              - generic [aria-hidden] [ref=e155]: 
            - group "Component gallery view" [ref=e156]:
              - button [pressed] [ref=e157] [cursor=pointer]:
                - generic [aria-hidden] [ref=e158]: 
              - button [ref=e159] [cursor=pointer]
        - separator [aria-hidden] [ref=e160]
        - navigation "Filter components by category" [ref=e161]:
          - button "All" [pressed] [ref=e162] [cursor=pointer]: 
          - button "Hero Section" [ref=e164] [cursor=pointer]: 
          - button "Web" [ref=e166] [cursor=pointer]: 
          - button "Menus" [ref=e168] [cursor=pointer]: 
          - button "Interactive" [ref=e170] [cursor=pointer]: 
          - button "Scroll" [ref=e172] [cursor=pointer]: 
          - button "Shader" [ref=e174] [cursor=pointer]: 
          - button "Footer" [ref=e176] [cursor=pointer]: 
          - button "Text" [ref=e178] [cursor=pointer]: 
        - generic "Component gallery" [ref=e181]:
          - region "Split Scroll component card" [ref=e182] [cursor=pointer]:
            - generic [ref=e185]:
              - button "Preview Split Scroll" [ref=e186]:
                - generic [aria-hidden] [ref=e187]: 
                - text: Preview
              - button "View code for Split Scroll" [ref=e188]:
                - generic [aria-hidden] [ref=e189]: 
                - text: View Code
          - region "Divide Hero component card" [ref=e190] [cursor=pointer]:
            - generic [ref=e193]:
              - button "Preview Divide Hero" [ref=e194]:
                - generic [aria-hidden] [ref=e195]: 
                - text: Preview
              - button "View code for Divide Hero" [ref=e196]:
                - generic [aria-hidden] [ref=e197]: 
                - text: View Code
          - region "Block Reveal Animation component card" [ref=e198] [cursor=pointer]:
            - generic [ref=e201]:
              - button "Preview Block Reveal Animation" [ref=e202]:
                - generic [aria-hidden] [ref=e203]: 
                - text: Preview
              - button "View code for Block Reveal Animation" [ref=e204]:
                - generic [aria-hidden] [ref=e205]: 
                - text: View Code
          - region "Reveal Menu component card" [ref=e206] [cursor=pointer]:
            - generic [ref=e209]:
              - button "Preview Reveal Menu" [ref=e210]:
                - generic [aria-hidden] [ref=e211]: 
                - text: Preview
              - button "View code for Reveal Menu" [ref=e212]:
                - generic [aria-hidden] [ref=e213]: 
                - text: View Code
          - region "Draggable Mask component card" [ref=e214] [cursor=pointer]:
            - generic [ref=e217]:
              - button "Preview Draggable Mask" [ref=e218]:
                - generic [aria-hidden] [ref=e219]: 
                - text: Preview
              - button "View code for Draggable Mask" [ref=e220]:
                - generic [aria-hidden] [ref=e221]: 
                - text: View Code
          - region "Micro Hover component card" [ref=e222] [cursor=pointer]:
            - generic [ref=e225]:
              - button "Preview Micro Hover" [ref=e226]:
                - generic [aria-hidden] [ref=e227]: 
                - text: Preview
              - button "View code for Micro Hover" [ref=e228]:
                - generic [aria-hidden] [ref=e229]: 
                - text: View Code
          - region "Hover Section component card" [ref=e230] [cursor=pointer]:
            - generic [ref=e233]:
              - button "Preview Hover Section" [ref=e234]:
                - generic [aria-hidden] [ref=e235]: 
                - text: Preview
              - button "View code for Hover Section" [ref=e236]:
                - generic [aria-hidden] [ref=e237]: 
                - text: View Code
          - region "Snake Hover component card" [ref=e238] [cursor=pointer]:
            - generic [ref=e241]:
              - button "Preview Snake Hover" [ref=e242]:
                - generic [aria-hidden] [ref=e243]: 
                - text: Preview
              - button "View code for Snake Hover" [ref=e244]:
                - generic [aria-hidden] [ref=e245]: 
                - text: View Code
          - region "Image Trail component card" [ref=e246] [cursor=pointer]:
            - generic [ref=e249]:
              - button "Preview Image Trail" [ref=e250]:
                - generic [aria-hidden] [ref=e251]: 
                - text: Preview
              - button "View code for Image Trail" [ref=e252]:
                - generic [aria-hidden] [ref=e253]: 
                - text: View Code
          - region "Sticky Footer component card" [ref=e254] [cursor=pointer]:
            - generic [ref=e257]:
              - button "Preview Sticky Footer" [ref=e258]:
                - generic [aria-hidden] [ref=e259]: 
                - text: Preview
              - button "View code for Sticky Footer" [ref=e260]:
                - generic [aria-hidden] [ref=e261]: 
                - text: View Code
          - region "Editorial Footer component card" [ref=e262] [cursor=pointer]:
            - generic [ref=e265]:
              - button "Preview Editorial Footer" [ref=e266]:
                - generic [aria-hidden] [ref=e267]: 
                - text: Preview
              - button "View code for Editorial Footer" [ref=e268]:
                - generic [aria-hidden] [ref=e269]: 
                - text: View Code
          - region "Folder Footer component card" [ref=e270] [cursor=pointer]:
            - generic [ref=e273]:
              - button "Preview Folder Footer" [ref=e274]:
                - generic [aria-hidden] [ref=e275]: 
                - text: Preview
              - button "View code for Folder Footer" [ref=e276]:
                - generic [aria-hidden] [ref=e277]: 
                - text: View Code
          - region "Text Effect component card" [ref=e278] [cursor=pointer]:
            - generic [ref=e281]:
              - button "Preview Text Effect" [ref=e282]:
                - generic [aria-hidden] [ref=e283]: 
                - text: Preview
              - button "View code for Text Effect" [ref=e284]:
                - generic [aria-hidden] [ref=e285]: 
                - text: View Code
          - region "Custom Variants component card" [ref=e286] [cursor=pointer]:
            - generic [ref=e289]:
              - button "Preview Custom Variants" [ref=e290]:
                - generic [aria-hidden] [ref=e291]: 
                - text: Preview
              - button "View code for Custom Variants" [ref=e292]:
                - generic [aria-hidden] [ref=e293]: 
                - text: View Code
          - region "Text Roll component card" [ref=e294] [cursor=pointer]:
            - generic [ref=e297]:
              - button "Preview Text Roll" [ref=e298]:
                - generic [aria-hidden] [ref=e299]: 
                - text: Preview
              - button "View code for Text Roll" [ref=e300]:
                - generic [aria-hidden] [ref=e301]: 
                - text: View Code
          - region "Text Roll (custom) component card" [ref=e302] [cursor=pointer]:
            - generic [ref=e305]:
              - button "Preview Text Roll (custom)" [ref=e306]:
                - generic [aria-hidden] [ref=e307]: 
                - text: Preview
              - button "View code for Text Roll (custom)" [ref=e308]:
                - generic [aria-hidden] [ref=e309]: 
                - text: View Code
          - region "Text Scramble component card" [ref=e310] [cursor=pointer]:
            - generic [ref=e313]:
              - button "Preview Text Scramble" [ref=e314]:
                - generic [aria-hidden] [ref=e315]: 
                - text: Preview
              - button "View code for Text Scramble" [ref=e316]:
                - generic [aria-hidden] [ref=e317]: 
                - text: View Code
          - region "Text Shimmer component card" [ref=e318] [cursor=pointer]:
            - generic [ref=e321]:
              - button "Preview Text Shimmer" [ref=e322]:
                - generic [aria-hidden] [ref=e323]: 
                - text: Preview
              - button "View code for Text Shimmer" [ref=e324]:
                - generic [aria-hidden] [ref=e325]: 
                - text: View Code
          - region "Shimmer Wave component card" [ref=e326] [cursor=pointer]:
            - generic [ref=e329]:
              - button "Preview Shimmer Wave" [ref=e330]:
                - generic [aria-hidden] [ref=e331]: 
                - text: Preview
              - button "View code for Shimmer Wave" [ref=e332]:
                - generic [aria-hidden] [ref=e333]: 
                - text: View Code
          - region "Shimmer Wave (colour) component card" [ref=e334] [cursor=pointer]:
            - generic [ref=e337]:
              - button "Preview Shimmer Wave (colour)" [ref=e338]:
                - generic [aria-hidden] [ref=e339]: 
                - text: Preview
              - button "View code for Shimmer Wave (colour)" [ref=e340]:
                - generic [aria-hidden] [ref=e341]: 
                - text: View Code
          - region "List Reveal component card" [ref=e342] [cursor=pointer]:
            - generic [ref=e345]:
              - button "Preview List Reveal" [ref=e346]:
                - generic [aria-hidden] [ref=e347]: 
                - text: Preview
              - button "View code for List Reveal" [ref=e348]:
                - generic [aria-hidden] [ref=e349]: 
                - text: View Code
          - region "Scroll Stand component card" [ref=e350] [cursor=pointer]:
            - generic [ref=e353]:
              - button "Preview Scroll Stand" [ref=e354]:
                - generic [aria-hidden] [ref=e355]: 
                - text: Preview
              - button "View code for Scroll Stand" [ref=e356]:
                - generic [aria-hidden] [ref=e357]: 
                - text: View Code
          - region "Scrolling Mask component card" [ref=e358] [cursor=pointer]:
            - generic [ref=e361]:
              - button "Preview Scrolling Mask" [ref=e362]:
                - generic [aria-hidden] [ref=e363]: 
                - text: Preview
              - button "View code for Scrolling Mask" [ref=e364]:
                - generic [aria-hidden] [ref=e365]: 
                - text: View Code
          - region "Pin Rotate Sections component card" [ref=e366] [cursor=pointer]:
            - generic [ref=e369]:
              - button "Preview Pin Rotate Sections" [ref=e370]:
                - generic [aria-hidden] [ref=e371]: 
                - text: Preview
              - button "View code for Pin Rotate Sections" [ref=e372]:
                - generic [aria-hidden] [ref=e373]: 
                - text: View Code
          - region "Images Flow component card" [ref=e374] [cursor=pointer]:
            - generic [ref=e377]:
              - button "Preview Images Flow" [ref=e378]:
                - generic [aria-hidden] [ref=e379]: 
                - text: Preview
              - button "View code for Images Flow" [ref=e380]:
                - generic [aria-hidden] [ref=e381]: 
                - text: View Code
          - region "Clip Path Reveal component card" [ref=e382] [cursor=pointer]:
            - generic [ref=e385]:
              - button "Preview Clip Path Reveal" [ref=e386]:
                - generic [aria-hidden] [ref=e387]: 
                - text: Preview
              - button "View code for Clip Path Reveal" [ref=e388]:
                - generic [aria-hidden] [ref=e389]: 
                - text: View Code
          - region "Noisy Pixel component card" [ref=e390] [cursor=pointer]:
            - generic [ref=e393]:
              - button "Preview Noisy Pixel" [ref=e394]:
                - generic [aria-hidden] [ref=e395]: 
                - text: Preview
              - button "View code for Noisy Pixel" [ref=e396]:
                - generic [aria-hidden] [ref=e397]: 
                - text: View Code
          - region "Mirror Effect component card" [ref=e398] [cursor=pointer]:
            - generic [ref=e401]:
              - button "Preview Mirror Effect" [ref=e402]:
                - generic [aria-hidden] [ref=e403]: 
                - text: Preview
              - button "View code for Mirror Effect" [ref=e404]:
                - generic [aria-hidden] [ref=e405]: 
                - text: View Code
        - text:  
      - text:          
      - status [ref=e406]
  - button "Edit current component with AI" [ref=e407] [cursor=pointer]
  - text:              
```

# Test source

```ts
  74  |   expect(capsule.duration).toBe('0s');
  75  |   expect(capsule.transform).not.toBe('none');
  76  | 
  77  |   await page.goto('/');
  78  |   await page.locator('.component-card[data-id="splitsection"] .code-btn').click();
  79  |   await expect(page.locator('#componentDetail')).toBeVisible();
  80  |   await expect(page.locator('#componentViewContainer #codeView')).toBeVisible();
  81  | });
  82  | 
  83  | test('all pages have two-word ZiiUI titles and resolve the shared JPEG favicon', async ({ page }) => {
  84  |   const pages = [
  85  |     { path: '/', title: 'Library ZiiUI' },
  86  |     { path: '/ai.html', title: 'Editor ZiiUI' },
  87  |     { path: '/docs.html', title: 'Docs ZiiUI' },
  88  |     { path: '/404.html', title: 'Error ZiiUI' },
  89  |   ];
  90  | 
  91  |   for (const entry of pages) {
  92  |     await page.goto(entry.path);
  93  |     await expect(page).toHaveTitle(entry.title);
  94  |     const favicon = await page.locator('link[rel="icon"]').getAttribute('href');
  95  |     expect(favicon).toBe('./favicon_ziiui.jpeg');
  96  |     const response = await page.evaluate(async (href) => {
  97  |       const result = await fetch(href);
  98  |       return { status: result.status, type: result.headers.get('content-type') };
  99  |     }, favicon);
  100 |     expect(response.status).toBe(200);
  101 |     expect(response.type).toContain('image/jpeg');
  102 |   }
  103 | 
  104 |   await page.goto('/?component=blockreveal');
  105 |   await expect(page).toHaveTitle('Library ZiiUI');
  106 |   await page.goto('/?component=unknown-component');
  107 |   await expect(page).toHaveTitle('Error ZiiUI');
  108 | });
  109 | 
  110 | test('component detail remains compact and usable across desktop, tablet, and mobile', async ({ page }) => {
  111 |   await page.goto('/?component=hero-section');
  112 | 
  113 |   for (const viewport of [
  114 |     { width: 1440, height: 900 },
  115 |     { width: 768, height: 1024 },
  116 |     { width: 390, height: 844 }
  117 |   ]) {
  118 |     await page.setViewportSize(viewport);
  119 |     const layout = await page.evaluate(() => {
  120 |       const detail = document.querySelector('#componentDetail');
  121 |       const content = document.querySelector('#componentDetailContent');
  122 |       const toolbar = document.querySelector('.detail-toolbar');
  123 |       const viewer = document.querySelector('#componentViewContainer');
  124 |       const stage = document.querySelector('#previewStage');
  125 |       const previewControls = document.querySelector('.preview-controls');
  126 |       const tabs = document.querySelector('.view-toggle');
  127 |       return {
  128 |         detailWidth: detail.clientWidth,
  129 |         contentWidth: content.clientWidth,
  130 |         contentScrollWidth: content.scrollWidth,
  131 |         toolbarWidth: toolbar.clientWidth,
  132 |         toolbarScrollWidth: toolbar.scrollWidth,
  133 |         viewerWidth: viewer.clientWidth,
  134 |         stageWidth: stage.clientWidth,
  135 |         previewControlsRight: previewControls.getBoundingClientRect().right,
  136 |         viewerRight: viewer.getBoundingClientRect().right,
  137 |         tabsWidth: tabs.clientWidth,
  138 |         tabsRight: tabs.getBoundingClientRect().right,
  139 |         contentRight: content.getBoundingClientRect().right
  140 |       };
  141 |     });
  142 | 
  143 |     expect(layout.detailWidth).toBeGreaterThan(0);
  144 |     expect(layout.contentScrollWidth).toBeLessThanOrEqual(layout.contentWidth + 1);
  145 |     expect(layout.toolbarScrollWidth).toBeLessThanOrEqual(layout.toolbarWidth + 1);
  146 |     expect(layout.stageWidth).toBeGreaterThan(layout.viewerWidth * 0.9);
  147 |     expect(layout.previewControlsRight).toBeLessThanOrEqual(layout.viewerRight + 1);
  148 |     expect(layout.tabsRight).toBeLessThanOrEqual(layout.contentRight + 1);
  149 |   }
  150 | });
  151 | 
  152 | test('sidebar All Components returns to the complete gallery and keeps drawer controls independent', async ({ page }) => {
  153 |   await page.setViewportSize({ width: 390, height: 844 });
  154 |   await page.goto('/?component=hero-section');
  155 |   await page.locator('#menuToggle').click();
  156 |   await expect(page.locator('#sidePanel')).toHaveClass(/open/);
  157 | 
  158 |   const search = page.locator('#searchInput');
  159 |   await search.fill('Divide Hero');
  160 |   await page.locator('#sidebarAllComponents').click();
  161 | 
  162 |   await expect(page.locator('#catalogSection')).toBeVisible();
  163 |   await expect(page.locator('#componentDetail')).toBeHidden();
  164 |   await expect(search).toHaveValue('');
  165 |   await expect(page.locator('#sidePanel')).not.toHaveClass(/open/);
  166 |   expect(new URL(page.url()).searchParams.has('component')).toBe(false);
  167 |   await expect(page.locator('#categoryFilters .category-filter[data-category="All"]'))
  168 |     .toHaveAttribute('aria-pressed', 'true');
  169 | 
  170 |   const more = page.locator('#seeMore');
  171 |   for (let count = 0; count < 10 && await more.isVisible(); count++) {
  172 |     await more.click();
  173 |   }
> 174 |   const expectedCount = Number(await page.locator('#categoryFilters [data-category="All"] .category-count').textContent());
      |                                                                                                             ^ Error: locator.textContent: Test timeout of 30000ms exceeded.
  175 |   await expect(page.locator('#componentGrid .component-card')).toHaveCount(expectedCount);
  176 | 
  177 |   await page.locator('#menuToggle').click();
  178 |   await expect(page.locator('#sidePanel')).toHaveClass(/open/);
  179 |   await page.locator('#sideClose').click();
  180 |   await expect(page.locator('#sidePanel')).not.toHaveClass(/open/);
  181 | });
  182 | 
  183 | test('gallery video preview responds to desktop hover and mobile tap', async ({ browser, page }) => {
  184 |   await page.goto('/');
  185 |   const desktopCard = page.locator('#componentGrid .component-card').first();
  186 |   const desktopVideo = desktopCard.locator('.component-card-video');
  187 |   await desktopVideo.evaluate((video) => video.pause());
  188 |   await desktopCard.hover();
  189 |   await expect.poll(() => desktopVideo.evaluate((video) => !video.paused)).toBe(true);
  190 | 
  191 |   const mobileContext = await browser.newContext({
  192 |     viewport: { width: 390, height: 844 },
  193 |     isMobile: true,
  194 |     hasTouch: true
  195 |   });
  196 |   try {
  197 |     const mobilePage = await mobileContext.newPage();
  198 |     await mobilePage.goto('/');
  199 |     const mobileCard = mobilePage.locator('#componentGrid .component-card').first();
  200 |     const mobileVideo = mobileCard.locator('.component-card-video');
  201 |     await mobileVideo.evaluate((video) => video.pause());
  202 |     await mobileCard.locator('.component-card-art').tap();
  203 |     await expect.poll(() => mobileVideo.evaluate((video) => !video.paused)).toBe(true);
  204 |     await expect(mobilePage.locator('#componentDetail')).toBeHidden();
  205 |   } finally {
  206 |     await mobileContext.close();
  207 |   }
  208 | });
  209 | 
```