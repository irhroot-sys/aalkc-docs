// Smoke test: opens every document type, checks for script errors and for
// content that overflows an A4 page body. Run: node tests/smoke.js
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  const ids = await page.evaluate(() => AALKC.DOCS.map((d) => d.id));
  let failed = 0;
  for (const id of ids) {
    await page.evaluate((i) => { location.hash = '#/new/' + i; }, id);
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({
      pages: document.querySelectorAll('#pages .page').length,
      overflow: [...document.querySelectorAll('.pg-body')].filter((b) => b.scrollHeight > b.clientHeight + 1).length,
    }));
    const ok = r.pages > 0 && r.overflow === 0;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} (${r.pages} page${r.pages === 1 ? '' : 's'})`);
  }
  if (errors.length) { failed++; console.log('Script errors:\n' + errors.join('\n')); }
  console.log(`${ids.length} document types, ${failed} failed`);
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
