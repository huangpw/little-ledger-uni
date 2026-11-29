const fs=require('fs'),assert=require('assert');
const {chromium}=require('./runtime.cjs').dependency('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:require('./runtime.cjs').browserPath()}),p=await b.newPage({viewport:{width:390,height:844}});
 p.setDefaultTimeout(8000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const base='http://localhost:5173/#/pages/';
 const goto=async route=>{await p.goto(base+route);await p.waitForTimeout(500)};
 const click=async(action,label)=>{
  const pages=JSON.parse(fs.readFileSync('docs/design/coverage.json'));const current=pages.find(x=>p.url().endsWith(x.path));
  const c=current.actions.find(x=>x.action===action&&(!label||x.label.includes(label)));assert(c,'missing '+action+' '+label);
  await p.locator('.'+c.element).click();await p.waitForTimeout(650);
 };
 await goto('index/index');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
 await click('go:21');assert(p.url().endsWith('record/index?type=expense'));
 await p.locator('.ledger-record-expense .ledger-record-amount-input input').fill('12.50');
 await p.locator('.ledger-record-expense .ledger-record-submit').click();await p.waitForTimeout(700);assert(p.url().endsWith('ledger/index'));
 assert((await p.locator('body').innerText()).includes('12.50'),'new expense visible');
 let data=await p.evaluate(()=>JSON.parse(localStorage.getItem('little-ledger.data.v1')));assert(data.transactions[0].amount===12.5);
 await p.reload();await p.waitForTimeout(500);assert((await p.locator('body').innerText()).includes('12.50'),'persisted expense');
 await goto('budget/index');await click('budget');await p.locator('[data-field="inputBudgetVal"] input').fill('9000');await click('save:budget');await p.waitForTimeout(500);assert((await p.locator('body').innerText()).includes('9,000.00'));
 await goto('wish/deposit');await p.locator('[data-field="deposit-input"] input').fill('200');await click('save:deposit');
 data=await p.evaluate(()=>JSON.parse(localStorage.getItem('little-ledger.data.v1')));assert(data.wishes[0].saved===7000);assert((await p.locator('body').innerText()).includes('7,000'));
 await goto('profile/index');await click('go:11');assert(p.url().endsWith('account/index'));
 await goto('auth/login');await click('loginmode:sms');assert(await p.locator('[data-field="sms-input"] input').isVisible());
 await click('go:35');assert(p.url().endsWith('auth/reset'));
 console.log(JSON.stringify({passed:['navigation','native amount input','save expense','persistence','budget','wish deposit','profile accounts','login tabs'],errors}));
 fs.writeFileSync('docs/design/verification/flows.json',JSON.stringify({passed:8,errors},null,2));await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
