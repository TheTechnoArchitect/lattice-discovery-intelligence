const { chromium } = require('playwright-core');
const assert = require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errs=[]; page.on('console',m=>{if(m.type()==='error') errs.push(m.text())}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 const log=(...a)=>console.log(...a);
 await page.goto('http://localhost:8899/index.html#lab',{waitUntil:'load'}); await page.waitForTimeout(1600);
 let l=await page.evaluate(()=>({view:Lattice.state.view,formula:document.getElementById('labFormula').textContent,canvas:[document.getElementById('labStruct').width,document.getElementById('labStruct').height],lev:document.querySelectorAll('[data-lever]').length,metrics:document.querySelectorAll('.lab-big-metric').length,fit:document.querySelector('.lab-fit-score')?.innerText}));
 log('lab init',l); assert(l.canvas[0]>200 && l.lev>=4);
 // move lever 0 to max
 await page.evaluate(()=>{const el=document.querySelector('[data-lever="0"]'); el.value=el.max; el.dispatchEvent(new Event('input',{bubbles:true}));}); await page.waitForTimeout(500);
 let l2=await page.evaluate(()=>({formula:document.getElementById('labFormula').textContent,energy:document.querySelector('.lab-big-metric .lbm-val')?.innerText,alerts:[...document.querySelectorAll('.lab-alert')].map(e=>e.innerText.slice(0,80))}));
 log('lever changed',l2); assert(l2.formula!==l.formula);
 // implausible brief
 await page.locator('#bt_energy').fill('520'); await page.waitForTimeout(300);
 await page.locator('#bt_cycle').fill('5000'); await page.waitForTimeout(300);
 await page.locator('#bt_cost').fill('50'); await page.waitForTimeout(400);
 const guard=await page.locator('#labFit .callout').innerText(); log('guard',guard.slice(0,220).replace(/\n/g,' | '));
 assert(/constrained|exceeds|below|ceiling|No /i.test(guard));
 // optimize
 await page.locator('#labOptimize').click(); await page.waitForTimeout(600);
 log('after optimize',await page.evaluate(()=>({optimized:Lattice.state.lab.optimized, formula:document.getElementById('labFormula').textContent, fit:document.querySelector('.lab-fit-score')?.innerText, toast:document.querySelector('.toast:last-child')?.innerText.slice(0,100)})));
 // queue
 const beforeQ=await page.evaluate(()=>Lattice.state.experiment?.custom?.length||0);
 await page.locator('#labQueue').click(); await page.waitForTimeout(400);
 const afterQ=await page.evaluate(()=>Lattice.state.experiment?.custom?.length||0); log('queue custom',beforeQ,afterQ); assert(afterQ===beforeQ+1);
 // reset
 await page.locator('#labReset').click(); await page.waitForTimeout(400);
 // load candidate
 const nearBefore=await page.locator('.lab-near-main').first().innerText(); await page.locator('.lab-near-main').first().click(); await page.waitForTimeout(500);
 log('loaded near',nearBefore.replace(/\n/g,' | '),'->',await page.locator('#labFormula').innerText());
 // class select
 await page.locator('#labClass').selectOption('SUL'); await page.waitForTimeout(600);
 log('class SUL',await page.evaluate(()=>({classId:Lattice.state.lab.classId,formula:document.getElementById('labFormula').textContent,lev:document.querySelectorAll('[data-lever]').length,canvas:[document.getElementById('labStruct').width,document.getElementById('labStruct').height]})));
 await page.screenshot({path:'shots/lab-after.png'});

 // --- hypotheses
 await page.locator('[data-nav="hypotheses"]').click(); await page.waitForTimeout(700);
 log('hyp init',await page.evaluate(()=>({rows:document.querySelectorAll('.hyp-row').length, detail:document.querySelector('.hyp-detail-code')?.textContent, score:document.querySelector('.hyp-score b')?.textContent})));
 const firstCode=await page.locator('.hyp-row .hyp-code').first().innerText();
 await page.evaluate(()=>{const el=document.querySelector('[data-hyp-weight="impact"]'); el.value=60; el.dispatchEvent(new Event('input',{bubbles:true}));}); await page.waitForTimeout(300);
 const firstAfter=await page.locator('.hyp-row .hyp-code').first().innerText(); log('weight impact 60',firstCode,'->',firstAfter);
 // filter contested
 await page.locator('[data-hyp-filter="Contested"]').click(); await page.waitForTimeout(250);
 log('contested rows',await page.locator('.hyp-row').count()); await page.locator('.hyp-row').first().click(); await page.waitForTimeout(200);
 log('selected detail',await page.locator('.hyp-detail-code').innerText());
 // all + synthesize
 await page.locator('[data-hyp-filter="all"]').click(); await page.waitForTimeout(200);
 const n0=await page.locator('.hyp-row').count(); await page.locator('[data-action="hyp-synthesize"]').click(); await page.waitForTimeout(500);
 const n1=await page.locator('.hyp-row').count(); log('synthesize',n0,'->',n1, 'selected',await page.locator('.hyp-detail-code').innerText()); assert(n1>n0);
 // design experiment
 await page.locator('[data-hyp-design]').click(); await page.waitForTimeout(600);
 log('hyp design ->',await page.evaluate(()=>({view:Lattice.state.view, hyp:Lattice.state.experiment?.selectedHyp, focus:document.querySelector('.opt-focus')?.innerText.replace(/\n/g,' ').slice(0,90), rows:document.querySelectorAll('.opt-row').length})));
 // back to hypothesis via nav, test evidence graph
 await page.locator('[data-nav="hypotheses"]').click(); await page.waitForTimeout(500);
 await page.locator('[data-hyp-graph]').click(); await page.waitForTimeout(1000);
 log('hyp graph ->',await page.evaluate(()=>({view:Lattice.state.view, sel:Lattice.state.kg?.selected, detail:document.querySelector('.kg-detail-code')?.textContent})));
 await page.screenshot({path:'shots/knowledge-from-hyp.png'});
 log('ERRORS',errs); assert(errs.length===0);
 await browser.close();
})();
