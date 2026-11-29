const fs=require('fs'),{dependency,browserPath}=require('./runtime.cjs'),{chromium}=dependency('playwright');
(async()=>{const b=await chromium.launch({headless:true,executablePath:browserPath()}),p=await b.newPage({viewport:{width:390,height:844}}),policy=JSON.parse(fs.readFileSync('scripts/spacing-policy.json'));let bad=[];
for(const [file,entry] of Object.entries(policy)){
 const mode=file.match(/ledger-record-(\w+)/)?.[1],route=mode?'pages/record/index?type='+mode:file.replace('.uvue','');await p.goto((process.env.LEDGER_BASE_URL||'http://localhost:5173')+'/#/'+route);await p.reload();await p.locator('.ledger-shell').waitFor();
 for(const [name,rules]of Object.entries(entry.rules)){
  const el=p.locator('.'+name).first();if(!await el.count())continue;
  const measured=await el.evaluate((e,rules)=>{const st=getComputedStyle(e), rect=e.getBoundingClientRect();if(!rect.width||!rect.height)return [];return Object.entries(rules).filter(([,v])=>v==='$page'||v==='$card').filter(([k])=>Math.abs(parseFloat(st.getPropertyValue(k))-12)>0.1).map(([k])=>[k,st.getPropertyValue(k)])},rules);if(measured.length)bad.push({file,name,measured});
 }
}
const result={layouts:Object.keys(policy).length,spacingPx:12,mismatches:bad};
fs.mkdirSync('docs/design/verification',{recursive:true});fs.writeFileSync('docs/design/verification/spacing.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));if(bad.length)process.exitCode=1;await b.close()})();
