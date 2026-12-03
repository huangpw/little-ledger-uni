const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browserPath, dependency, readWebPagesConfig } = require('./runtime.cjs');
const { pages, subPackages = [] } = readWebPagesConfig();
const { chromium } = dependency('playwright');

async function verifyPages() {
  const all = [
    ...pages.map(page => page.path),
    ...subPackages.flatMap(({ root, pages }) => pages.map(page => root + '/' + page.path))
  ];
  const base = process.env.LEDGER_BASE_URL || 'http://localhost:5173';
  const reportDir = process.env.LEDGER_REPORT_DIR || 'docs/design/verification';
  const browser = await chromium.launch({ headless: true, executablePath: browserPath() });
  const report = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const route of all) {
      errors = [];
      const url = base + '/#/' + route;
      try {
        // Navigate from a blank page to exercise direct entry to each route.
        await page.goto('about:blank');
        await page.goto(url);
        const shell = page.locator('uni-page[data-page="' + route + '"] .page-shell');
        await shell.waitFor({ timeout: 5000 });
        assert.equal(page.url(), url);
        const textLength = (await shell.innerText()).trim().length;
        assert(textLength > 0);
        report.push({ path: route, textLength, errors: [...errors] });
      } catch (error) {
        report.push({ path: route, textLength: 0, errors: [...errors, error.message] });
      }
    }
  } finally {
    await browser.close();
  }
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(reportDir, 'render-report.json'), JSON.stringify(report, null, 2) + '\n');
  const failures = report.filter(item => item.errors.length > 0);
  console.log(JSON.stringify({ routes: report.length, failures }));
  if (failures.length) process.exitCode = 1;
}

verifyPages().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
