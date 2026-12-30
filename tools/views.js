const { chromium } = require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}, deviceScaleFactor:1});
 const errs=[]; page.on('console',m=>{if(m.type()==='error') errs.push(m.text())}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 await page.goto('http://localhost:8899/index.html',{waitUntil:'load'}); await page.waitForTimeout(1700);
 const views=['command','universe','knowledge','lab','hypotheses','experiments','commercial','discovery'];
 for(const v of views){
  errs.length=0;
  await page.locator(`[data-nav="${v}"]`).click();
  await page.waitForTimeout(v==='universe'?1800:v==='knowledge'?1400:900);
  const meta=await page.evaluate(()=>({view:Lattice.state.view,title:document.title,rootH:document.querySelector('#viewRoot').scrollHeight,rootW:document.querySelector('#viewRoot').scrollWidth,clientW:document.querySelector('#viewRoot').clientWidth,clientH:document.querySelector('#viewRoot').clientHeight,canvases:[...document.querySelectorAll('#viewRoot canvas')].map(c=>({id:c.id,w:c.width,h:c.height,css:[c.clientWidth,c.clientHeight],cls:c.className})),svgs:document.querySelectorAll('#viewRoot svg').length,buttons:document.querySelectorAll('#viewRoot button').length}));
  console.log(v, JSON.stringify(meta), 'errors:', errs.slice());
  await page.screenshot({path:`shots/view-${v}.png`});
 }
 await browser.close();
})();
