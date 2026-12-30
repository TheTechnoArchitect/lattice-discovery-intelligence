const { chromium } = require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const reqs=[]; page.on('request', r=>reqs.push(r.url().slice(0,120)));
 await page.goto('file:///workspace/lattice-discovery/index.html',{waitUntil:'load'}); await page.waitForTimeout(3000);
 for (const v of ['command','universe','knowledge','lab','hypotheses','experiments','commercial','discovery']){ await page.evaluate(v=>location.hash=v,v); await page.waitForTimeout(800); }
 console.log('requests:', reqs.length, reqs.filter(u=>!u.startsWith('file://')&&!u.startsWith('data:')&&!u.startsWith('blob:')));
 console.log('total reqs sample', reqs.slice(0,5));
 await browser.close();
})();
