const { chromium } = require('playwright-core');
const assert = require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errs=[]; page.on('console',m=>{if(m.type()==='error') errs.push(m.text())}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 const log=(...a)=>console.log(...a);
 await page.goto('http://localhost:8899/index.html#knowledge',{waitUntil:'load'}); await page.waitForTimeout(1600);
 log('kg init',await page.evaluate(()=>({view:Lattice.state.view, nodes:Lattice.graph.nodes.length, edges:Lattice.graph.edges.length, canvas:[document.getElementById('kgCanvas').width,document.getElementById('kgCanvas').height], title:document.querySelector('.kg-detail-title')?.textContent, filters:document.querySelectorAll('.kg-chip').length, kgRunning:Lattice._kg.running})));
 // canvas screenshot pixels
 await page.screenshot({path:'shots/knowledge-live.png'});
 // filter class off: nodes drawn? check set size + screenshot count via kg
 const before=await page.evaluate(()=>({filters:[...Lattice._kg.filters]}));
 await page.locator('[data-kg-filter="finding"]').click(); await page.waitForTimeout(300);
 log('filter finding off',await page.evaluate(()=>({filters:[...Lattice._kg.filters], shown:Lattice._kg.nodes.filter((n,i)=>Lattice._kg.isNodeShown(i)).length})));
 await page.locator('[data-kg-filter="finding"]').click(); await page.waitForTimeout(200);
 await page.locator('[data-kg-contra="1"]').click(); await page.waitForTimeout(350);
 log('contradictions only',await page.evaluate(()=>({contra:Lattice._kg.contradiction, conflicts:Lattice._kg._conflicts.size})));
 await page.screenshot({path:'shots/knowledge-contra.png'});
 await page.locator('[data-kg-contra="1"]').click();
 // zoom
 const z0=await page.evaluate(()=>Lattice._kg.zoom); await page.locator('[data-kg-zoom="in"]').click(); await page.waitForTimeout(200); const z1=await page.evaluate(()=>Lattice._kg.zoom); log('zoom',z0,z1); assert(z1>z0);
 await page.locator('[data-kg-zoom="reset"]').click(); await page.waitForTimeout(200);
 // select hypotheses via candidates list in side? click a node by projected position
 const node=await page.evaluate(()=>{const kg=Lattice._kg; const ix=kg.byId.get('hyp:H-03'); return {x:kg.screen[ix*3], y:kg.screen[ix*3+1]};});
 log('hyp node screen',node);
 // click side linked material first
 await page.locator('#kgDetail .kg-linked').first().click(); await page.waitForTimeout(350);
 log('linked material detail',await page.locator('.kg-detail-title').innerText(), await page.locator('.kg-detail-code').innerText());
 assert(await page.locator('.kg-detail-code').innerText());
 await page.locator('.build, [data-kg-select="find:NVL-P-001"]').first().click().catch(()=>{});
 // click conflict item link
 await page.locator('.kco-links button').first().click(); await page.waitForTimeout(350);
 log('finding detail',await page.locator('.kg-detail-title').innerText(), await page.locator('.kg-detail-code').innerText());
 log('conflicts card text', (await page.locator('#kgConflicts').innerText()).slice(0,100).replace(/\n/g,' | '));
 // Design experiment button from finding maybe none; select hypothesis through pub link if present
 // use gap click -> universe
 const gapText=await page.locator('.kg-gap').first().innerText(); await page.locator('.kg-gap').first().click(); await page.waitForTimeout(1500);
 log('gap -> view',await page.evaluate(()=>({view:Lattice.state.view, classes:[...Lattice.state.filters.classes], count:document.getElementById('uniCount')?.textContent})), gapText.replace(/\n/g,' | '));
 // go knowledge fresh, design experiment
 await page.locator('[data-nav="knowledge"]').click(); await page.waitForTimeout(1500);
 // ensure selected hypothesis with design button: select through side if linked material. click kg detail? Use pub? easier: evaluate L._kgUpdateDetail with hyp
 const hasDesign=await page.locator('#kgDetail [data-kg-design]').count();
 log('has design on initial',hasDesign);
 if(!hasDesign){
   // select hypothesis H-04 through pub? use hypothesis switch via detail? click node in canvas via projected
   const hn=await page.evaluate(()=>{const kg=Lattice._kg; const ix=kg.byId.get('hyp:H-04'); return {x:kg.screen[ix*3], y:kg.screen[ix*3+1]};});
   await page.mouse.click(hn.x,hn.y); await page.waitForTimeout(400);
   log('after hyp node click',await page.locator('.kg-detail-code').innerText().catch(()=>'none'));
 }
 log('design buttons',await page.locator('#kgDetail [data-kg-design]').count());
 if(await page.locator('#kgDetail [data-kg-design]').count()){
   await page.locator('#kgDetail [data-kg-design]').click(); await page.waitForTimeout(600);
   log('after design ->',await page.evaluate(()=>({view:Lattice.state.view, exp:!!Lattice.state.experiment, selHyp:Lattice.state.experiment?.selectedHyp, filter:Lattice.state.experiment?.filterHyp, focus:document.querySelector('.opt-focus')?.innerText.replace(/\n/g,' ')})));
 }
 log('ERRORS',errs); assert(errs.length===0);
 await browser.close();
})();
