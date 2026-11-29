const fs=require('fs'),path=require('path');
const {chromium}=require('./runtime.cjs').dependency('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:require('./runtime.cjs').browserPath()});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:5173/#/pages/index/index');await page.waitForTimeout(1800);
 console.log((await page.locator('body').innerText()).slice(0,2000));console.log('ERRORS',errors);
 await page.screenshot({path:'/tmp/ledger-home.png',fullPage:true});
 fs.mkdirSync('docs/design/verification',{recursive:true});
 const all=JSON.parse(fs.readFileSync('pages.json')).pages,report=[];
 for (const p of all){
  const before=errors.length;await page.goto('http://localhost:5173/#/'+p.path);await page.waitForTimeout(400);
  const text=await page.locator('body').innerText();const item={path:p.path,textLength:text.length,errors:errors.slice(before)};
  report.push(item);console.log(JSON.stringify(item));
 }
 fs.writeFileSync('docs/design/verification/render-report.json',JSON.stringify(report,null,2));
 await browser.close();
})();
