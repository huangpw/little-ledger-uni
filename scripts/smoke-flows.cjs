const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { browserPath, dependency } = require('./runtime.cjs');
const { chromium } = dependency('playwright');

async function smokeFlows() {
  const browser = await chromium.launch({ headless: true, executablePath: browserPath() });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const base = (process.env.LEDGER_BASE_URL || 'http://localhost:5173') + '/#/';
    const errors = [];
    const shell = page.locator('.page-shell');
    page.on('pageerror', error => errors.push(error.message));

    async function goto(route) {
      await page.goto(base + route);
      await shell.waitFor();
    }

    await goto('pages/index/index');
    await shell.locator('[data-design-id="reminderBtn"]').click();
    await page.waitForURL('**/pkg/message/index');
    await shell.getByText('消息中心', { exact: true }).waitFor();

    await goto('pages/index/index');
    await shell.getByText('记一笔', { exact: true }).click();
    await page.waitForURL('**/record/index?type=expense');
    const expense = page.locator('[data-record-mode="expense"]');
    await expense.locator('.amount-input input').fill('12.50');
    await expense.getByText('保存支出', { exact: true }).click();
    await page.waitForURL('**/ledger/index');
    await shell.getByText('−¥12.50', { exact: true }).waitFor();
    let data = await page.evaluate(() => JSON.parse(localStorage.getItem('little-ledger.data.v1')));
    assert.equal(data.transactions[0].amount, 12.5);
    await page.reload();
    await shell.getByText('−¥12.50', { exact: true }).waitFor();

    const drawer = page.locator('.bill-overlay');
    await shell.getByText('−¥12.50', { exact: true }).click();
    await page.waitForURL('**/pages/ledger/index');
    await drawer.getByText('−¥12.50', { exact: true }).waitFor();
    await drawer.locator('[data-design-id="closeDrawerBtn"]').click();
    await drawer.waitFor({ state: 'detached' });

    await shell.locator('.navbar-action[aria-label="搜索"]').click();
    await page.waitForURL('**/pkg/ledger/search');
    await shell.locator('[data-field="searchInput"] input').waitFor();
    await shell.getByText('星巴克咖啡', { exact: true }).click();
    await page.waitForURL('**/pages/ledger/index?detail=preview');
    await drawer.getByText('星巴克燕麦拿铁', { exact: true }).waitFor();
    await drawer.locator('[data-design-id="closeDrawerBtn"]').click();
    await page.waitForURL('**/pkg/ledger/search');

    await goto('pkg/manage/budget/index');
    await shell.getByText('调整总预算', { exact: true }).click();
    const budgetModal = page.locator('[data-design-id="budgetModal"]');
    await budgetModal.locator('[data-field="inputBudgetVal"] input').fill('9000');
    await budgetModal.getByText('确认更新预算', { exact: true }).click();
    await shell.getByText('9,000.00', { exact: true }).waitFor();

    await goto('pkg/wish/deposit');
    await shell.locator('[data-field="deposit-input"] input').fill('200');
    await shell.locator('[data-design-id="btn-label"]').click();
    data = await page.evaluate(() => JSON.parse(localStorage.getItem('little-ledger.data.v1')));
    assert.equal(data.wishes[0].saved, 7000);
    await page.waitForURL('**/wish/detail');
    await shell.getByText('富士 XT-5 微单相机', { exact: false }).first().waitFor();
    assert((await shell.innerText()).includes('7,000'));

    await goto('pages/profile/index');
    await shell.getByText('我的账户', { exact: true }).click();
    await page.waitForURL('**/account/index');

    await goto('pkg/auth/login');
    await shell.locator('[data-design-id="tab-sms"]').click();
    await shell.locator('[data-field="sms-input"] input').waitFor();
    await shell.getByText('忘记密码？', { exact: true }).click();
    await page.waitForURL('**/auth/reset');

    assert.deepEqual(errors, []);
    const report = { passed: 10, errors };
    const reportDir = process.env.LEDGER_REPORT_DIR || 'docs/design/verification';
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(path.join(reportDir, 'flows.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
  } finally {
    await browser.close();
  }
}

smokeFlows().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
