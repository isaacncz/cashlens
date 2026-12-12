import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { checkCompoundFlow } from './compound-flow.mjs';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
try {
  for (const [width, height] of [[375, 667], [390, 844], [768, 1024], [1024, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await page.goto(process.env.CASHLENS_TEST_URL ?? 'http://localhost:3010/#compounding');
    for (const chapter of ['Year 1', 'Year 2', 'Year 3', 'My plan']) {
      await page.locator('.rs-chapters').getByRole('button', { name: chapter }).click();
      await page.locator('.rs-layer-chart svg').waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const fits = await page.locator('#main-content').evaluate(main =>
        main.scrollHeight <= main.clientHeight + 1 && main.scrollWidth <= main.clientWidth + 1);
      assert.ok(fits, chapter + ' revenue should fit at ' + width + '×' + height);
    }
    await page.close();
  }
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.CASHLENS_TEST_URL ?? 'http://localhost:3010/#compounding');
    await checkCompoundFlow(page, width);
    assert.deepEqual(errors, []);
    console.log(`${width}px: story continuity, product photos, editing, yearly revenue and full planner passed`);
    await page.close();
  }
} finally { await browser.close(); }
