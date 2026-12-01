const fs = require('node:fs');
const path = require('node:path');
const { dependency, browserPath } = require('./runtime.cjs');
const { chromium } = dependency('playwright');
const { PAGE_SPACE_RPX, CARD_SPACE_RPX } = require('./spacing.cjs');
const { DESIGN_WIDTH, RPX_WIDTH } = require('./style-units.cjs');
const policy = require('./spacing-policy.json');

async function verifySpacing() {
  const browser = await chromium.launch({ headless: true, executablePath: browserPath() });
  try {
    const page = await browser.newPage({ viewport: { width: DESIGN_WIDTH, height: 844 } });
    const base = process.env.LEDGER_BASE_URL || 'http://localhost:5173';
    const mismatches = [];

    for (const [file, { rules }] of Object.entries(policy)) {
      const mode = file.match(/^pkg\/record\/components\/(expense|income|transfer)-form\.uvue$/)?.[1];
      const isBillDrawer = file === 'pages/ledger/components/bill-drawer.uvue';
      const route = isBillDrawer ? 'pages/ledger/index?detail=preview' : mode ? 'pkg/record/index?type=' + mode : file.replace('.uvue', '');
      await page.goto(base + '/#/' + route);
      await page.reload();
      await page.locator('.page-shell').waitFor();
      if (isBillDrawer) await page.locator('.bill-content').waitFor();
      const checks = new Map();
      for (const { selector, ...declarations } of Object.values(rules)) {
        if (!selector) continue;
        for (const [property, value] of Object.entries(declarations)) {
          if (value === '$page' || value === '$card') {
            const expectedRpx = value === '$page' ? PAGE_SPACE_RPX : CARD_SPACE_RPX;
            const expected = expectedRpx * DESIGN_WIDTH / RPX_WIDTH;
            checks.set(selector + ':' + property, { selector, property, expected });
          }
        }
      }
      for (const { selector, property, expected } of checks.values()) {
        const observed = await page.locator('.' + selector).evaluateAll((elements, property) =>
          elements.filter(element => {
            const { width, height } = element.getBoundingClientRect();
            return width > 0 && height > 0;
          }).map(element => getComputedStyle(element).getPropertyValue(property)),
          property
        );
        const failures = observed.filter(value => Math.abs(parseFloat(value) - expected) > 0.1 || !value);
        if (failures.length) mismatches.push({ file, selector, property, expected, observed: failures });
      }
    }

    const result = { layouts: Object.keys(policy).length, spacingRpx: PAGE_SPACE_RPX, mismatches };
    const reportDir = process.env.LEDGER_REPORT_DIR || 'docs/design/verification';
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(path.join(reportDir, 'spacing.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result));
    if (mismatches.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

verifySpacing().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
