const assert=require('node:assert'),fs=require('node:fs');
const {dependency,browserPath}=require(process.cwd()+'/scripts/runtime.cjs');
const {chromium}=dependency('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:browserPath()});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const base=(process.env.LEDGER_BASE_URL || 'http://localhost:5173').replace(/\/$/,'');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/#/pages/record/index?type=expense');
 await page.locator('.record-tab').first().waitFor();
 const url=page.url(), history=await page.evaluate(()=>window.history.length);
 async function tab(name){await page.locator('.record-tab').filter({hasText:name}).click();}
 // Components compile to a single root view rather than a custom HTML element.
 const expense=page.locator('.ledger-record-expense'),income=page.locator('.s17-1'),transfer=page.locator('.s18-1');
 await expense.locator('.ledger-record-amount-input input').fill('12');
 await expense.locator('[data-field="note-input"] input').fill('午餐草稿');
 await tab('收入');assert(await income.isVisible());assert(!await expense.isVisible());
 await income.locator('.ledger-record-amount-input input').fill('98');
 await tab('转账');assert(await transfer.isVisible());
 await transfer.locator('.ledger-record-amount-input input').fill('20');
 await tab('支出');assert.equal(await expense.locator('.ledger-record-amount-input input').inputValue(),'12');assert.equal(await expense.locator('[data-field="note-input"] input').inputValue(),'午餐草稿');
 await tab('收入');assert.equal(await income.locator('.ledger-record-amount-input input').inputValue(),'98');
 await tab('转账');assert.equal(await transfer.locator('.ledger-record-amount-input input').inputValue(),'20');
 assert.equal(page.url(),url);assert.equal(await page.evaluate(()=>window.history.length),history);
 await transfer.locator('.ledger-record-submit').click();await page.waitForURL('**/pages/ledger/index');
 let data=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-ledger.data.v1')));
 assert.equal(data.transactions[0].kind,'transfer');assert.equal(data.transactions[0].amount,20);
 for (const [mode,label,marker] of [['income','收入','工资薪酬'],['expense','支出','餐饮美食']]){
  await page.goto(base+'/#/pages/record/index?type='+mode);
  await page.reload();
  await page.locator('.record-tab-active').waitFor();assert.equal(await page.locator('.record-tab-active').innerText(),label);
  const content=page.locator(mode==='income'?'.s17-1':'.ledger-record-expense');
  await content.getByText(marker,{exact:true}).waitFor();
  await content.locator('.ledger-record-amount-input input').fill('3');
  if(mode==='expense')await content.locator('[data-field="note-input"] input').fill('测试支出备注');
  await content.locator('.ledger-record-submit').click();await page.waitForURL('**/pages/ledger/index');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-ledger.data.v1')));
  assert.equal(saved.transactions[0].kind,mode);assert.equal(saved.transactions[0].amount,3);
  if(mode==='expense')assert.equal(saved.transactions[0].note,'测试支出备注');
 }
 await page.goto(base+'/#/pages/record/index');await page.reload();await page.locator('.record-tab').first().waitFor();
 await page.screenshot({path:'docs/design/verification/record-tabs.png'});
 assert.deepEqual(errors,[]);
 const report={tabs:3,singleRoute:true,preservedDrafts:true,queryEntry:true,savedTypes:['expense','income','transfer'],noteSaved:true,errors};
 fs.writeFileSync('docs/design/verification/record-tabs.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
