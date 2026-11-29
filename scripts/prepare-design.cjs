const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('./runtime.cjs').dependency('playwright');
const postcss = require('../node_modules/postcss');
const tailwind = require('../node_modules/tailwindcss');
(async () => {
 const browser=await chromium.launch({headless:true,executablePath:require('./runtime.cjs').browserPath()});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 for(let n=1;n<=35;n++) {
  const file=path.join(__dirname,`../docs/design/reference/_${n}.html`); if(!fs.existsSync(file))continue;
  let html=fs.readFileSync(file,'utf8');
  const ctx={tailwind:{}}; const match=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('tailwind.config'));
  if(match)vm.runInNewContext(match[1],ctx);
  const config=ctx.tailwind.config || {};config.content=[{raw:html,extension:'html'}];config.corePlugins={preflight:true};
  const result=await postcss([tailwind(config)]).process('@tailwind base; @tailwind utilities;',{from:undefined});
  html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link[^>]*>/g,'');
  html=html.replace('<body',`<style>${result.css}</style><body`);
  await page.setContent(html,{waitUntil:'domcontentloaded'});
  const tree=await page.evaluate(()=>{
   const properties=['display','position','top','right','bottom','left','z-index','width','height','min-width','min-height','max-width','max-height','flex-direction','flex-wrap','flex-grow','flex-shrink','flex-basis','align-items','align-self','justify-content','gap','row-gap','column-gap','grid-template-columns','grid-column','grid-row','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','background-color','background-image','color','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius','box-shadow','opacity','overflow','overflow-x','overflow-y','font-size','font-weight','font-family','line-height','letter-spacing','text-align','text-decoration-line','white-space','transform','object-fit','box-sizing'];
   const rules=[];
   function collect(rs){for(const r of rs){if(r.selectorText&&!r.selectorText.includes(':hover')&&!r.selectorText.includes(':active')&&!r.selectorText.includes(':focus')&&!r.selectorText.includes('::')&&!r.selectorText.includes('.dark '))rules.push(r);else if(r.cssRules&&(!r.conditionText||!r.conditionText.includes('min-width')))collect(r.cssRules)}}
   for(const sheet of document.styleSheets)try{collect(sheet.cssRules)}catch{}
   function parse(el){
    if(el.nodeType===3)return {text:el.textContent};
    if(el.nodeType!==1||['SCRIPT','STYLE','LINK','META','DEFS'].includes(el.tagName))return null;
    const computed=getComputedStyle(el), authored={};
    for(const r of rules)try{if(el.matches(r.selectorText))for(const p of r.style)authored[p]=r.style.getPropertyValue(p)}catch{}
    for(const p of el.style)authored[p]=el.style.getPropertyValue(p);
    const css={};for(const p of properties) {
      if(['font-size','font-weight','line-height','letter-spacing','text-align','color','font-family'].includes(p)||authored[p]!=null||(p==='background-image'&&authored.background!=null)||(/^(padding|margin|border)-/.test(p)&&Object.keys(authored).some(a=>a===p.split('-')[0]||p.startsWith(a+'-'))))css[p]=computed.getPropertyValue(p);
    }
    for(const p of ['width','height','min-width','min-height','max-width','max-height','top','right','bottom','left','flex-basis'])if(authored[p]&&(/%$/.test(authored[p])||['auto','none','100vh','100vw'].includes(authored[p])))css[p]=authored[p];
    return {tag:el.tagName.toLowerCase(),attrs:Object.fromEntries([...el.attributes].map(a=>[a.name,a.value])),css,authored,rect:{x:el.getBoundingClientRect().x,y:el.getBoundingClientRect().y,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height},svg:el.tagName.toLowerCase()==='svg'?el.outerHTML:null,children:el.tagName.toLowerCase()==='svg'?[]:[...el.childNodes].map(parse).filter(Boolean)}
   }
   return parse(document.body)
  });
  fs.mkdirSync(path.join(__dirname,'design-data'),{recursive:true});fs.writeFileSync(path.join(__dirname,`design-data/${n}.json`),JSON.stringify(tree));
  fs.writeFileSync(path.join(__dirname,`design-data/${n}.html`),html);
  console.log('Prepared',n);
 }
 await browser.close();
})();
