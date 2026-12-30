const { chromium } = require('playwright-core');
(async()=>{
  const browser = await chromium.launch({executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome', headless:true, args:['--no-sandbox','--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const page = await browser.newPage({viewport:{width:1600,height:1000}, deviceScaleFactor:1});
  const errs=[]; page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); }); page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  await page.goto('http://localhost:8899/index.html',{waitUntil:'load'});
  await page.waitForTimeout(2500);
  console.log('title',await page.title());
  console.log('boot',await page.locator('#boot').getAttribute('class'));
  console.log('nav count',await page.locator('.nav-item').count());
  console.log('view html len',(await page.locator('#viewRoot').innerHTML()).length);
  console.log('errors',errs);
  await page.screenshot({path:'shots/01-command.png'});
  await browser.close();
})();
