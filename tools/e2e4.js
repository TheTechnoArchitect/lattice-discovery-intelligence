const { chromium } = require('playwright-core');
const assert = require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errs=[]; page.on('console',m=>{if(m.type()==='error') errs.push(m.text())}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 const log=(...a)=>console.log(...a);
 await page.goto('http://localhost:8899/index.html#experiments',{waitUntil:'load'}); await page.waitForTimeout(1300);
 let e0=await page.evaluate(()=>({view:Lattice.state.view, rows:document.querySelectorAll('.opt-row').length, sel:document.querySelectorAll('.opt-row.selected').length, auto:Lattice.state.experiment.auto, budget:Lattice.state.experiment.budget, proposals:Lattice.state.experiment.proposals?.length, pstats:[...document.querySelectorAll('.opt-p-stats b')].map(x=>x.textContent), cost:document.querySelector('.opt-sel .os-cost')?.textContent}));
 log('exp init',e0); assert(e0.rows>0 && e0.sel>0);
 // click first check to toggle -> manual
 const id=await page.locator('.opt-row').first().getAttribute('data-opt-row');
 await page.locator('.opt-row').first().locator('.opt-check').click(); await page.waitForTimeout(300);
 log('manual toggle',await page.evaluate(()=>({auto:Lattice.state.experiment.auto, selected:[...Lattice.state.experiment.selected], chip:[...document.querySelectorAll('.opt-grid .chip')].map(x=>x.textContent)})));
 // budget change
 await page.locator('#optBudget').fill('3.0'); await page.waitForTimeout(400);
 log('budget 3.0 manual',await page.locator('.opt-p-stats b').allInnerTexts());
 // auto
 await page.locator('[data-opt-auto]').first().click(); await page.waitForTimeout(400);
 const eauto=await page.evaluate(()=>({auto:Lattice.state.experiment.auto,sel:Lattice.state.experiment.selected.size, stats:[...document.querySelectorAll('.opt-p-stats b')].map(x=>x.textContent)}));
 log('auto build 3.0',eauto); assert(eauto.auto);
 // weight change
 await page.evaluate(()=>{const el=document.querySelector('[data-opt-weight="eig"]'); el.value=60; el.dispatchEvent(new Event('input',{bubbles:true}));}); await page.waitForTimeout(400);
 log('eig weight 60 sel',await page.evaluate(()=>Lattice.state.experiment.selected.size));
 // deselect all? send to discovery currently selected cost <=3
 await page.locator('[data-opt-send]').click(); await page.waitForTimeout(1200);
 log('sent -> discovery',await page.evaluate(()=>({view:Lattice.state.view, queue:Lattice.state.discovery?.queue?.length, nextCost:Lattice.state.discovery?.nextBest?.costM, queued:Lattice.state.discovery?.nextBest?.queued, cand:Lattice.state.discovery?.nextBest?.candidateId, state:document.querySelector('.disc-state-card')?.innerText.slice(0,100).replace(/\n/g,' | ')})));
 // Run one UI cycle
 const t0=Date.now(); await page.locator('#discRun').click(); await page.waitForTimeout(3300);
 const hist=await page.evaluate(()=>({cycle:Lattice.state.discovery.cycle, len:Lattice.state.discovery.history.length, last:Lattice.state.discovery.history.at(-1)&&{outcome:Lattice.state.discovery.history.at(-1).outcome,cand:Lattice.state.discovery.history.at(-1).candidateId,anomaly:Lattice.state.discovery.history.at(-1).anomaly,eig:Lattice.state.discovery.history.at(-1).eigBits,cost:Lattice.state.discovery.history.at(-1).costM}, ledger:document.querySelectorAll('.disc-table tbody tr').length, cmp:document.getElementById('discCompareChip')?.textContent, btns:[...document.querySelectorAll('.disc-view .btn')].map(b=>({t:b.innerText.trim(),d:b.disabled}))}));
 log('after 1 cycle',hist,'elapsed',Date.now()-t0); assert(hist.len===1 && hist.ledger===1);
 await page.screenshot({path:'shots/discovery-after.png'});
 // run 3 cycles
 await page.locator('#discRun3').click(); await page.waitForTimeout(8000);
 const hist2=await page.evaluate(()=>({cycle:Lattice.state.discovery.cycle, len:Lattice.state.discovery.history.length, outcomes:Lattice.state.discovery.history.map(h=>h.outcome), spent:Lattice.state.discovery.spentM, eig:Lattice.state.discovery.history.reduce((s,h)=>s+h.eigBits,0), compareRows:[...document.querySelectorAll('.cmp-row')].map(r=>r.innerText.replace(/\n/g,' | ')), next:document.querySelector('.nb-main')?.innerText.replace(/\n/g,' | ')}));
 log('after 3 more',hist2);
 await page.screenshot({path:'shots/discovery-after4.png'});
 // reset
 await page.locator('#discReset').click(); await page.waitForTimeout(600);
 log('reset',await page.evaluate(()=>({cycle:Lattice.state.discovery.cycle,len:Lattice.state.discovery.history.length,spent:Lattice.state.discovery.spentM, empty:!!document.querySelector('.disc-empty')})));
 // commercial
 await page.locator('[data-nav="commercial"]').click(); await page.waitForTimeout(700);
 let c0=await page.evaluate(()=>({view:Lattice.state.view, seg:Lattice.state.commercial.segment, sel:Lattice.state.commercial.selectedId, rows:document.querySelectorAll('.comm-table tbody tr').length, dots:document.querySelectorAll('.comm-dot').length, detail:document.querySelector('.comm-d-id')?.textContent, npv:document.querySelector('.comm-npv')?.textContent, score:document.querySelector('.csr-num')?.textContent}));
 log('comm init',c0); assert(c0.rows===10 && c0.dots===12);
 const oldScore=c0.score;
 await page.locator('[data-comm-seg="grid"]').click(); await page.waitForTimeout(500);
 let c1=await page.evaluate(()=>({seg:Lattice.state.commercial.segment, sel:Lattice.state.commercial.selectedId, segName:document.querySelector('.comm-seg-bar .eyebrow')?.innerText, top:document.querySelector('.comm-seg-facts > div:last-child b')?.textContent, detail:document.querySelector('.comm-d-id')?.textContent}));
 log('comm segment',c1);
 // row click
 const rowId=await page.locator('.comm-table tbody tr').nth(3).getAttribute('data-comm-row'); await page.locator('.comm-table tbody tr').nth(3).click(); await page.waitForTimeout(400);
 log('row click',rowId,'->',await page.locator('.comm-d-id').innerText()); assert((await page.locator('.comm-d-id').innerText())===rowId);
 // dot click via JS dispatch (avoid overlap)
 const dotId=await page.locator('.comm-dot').nth(4).getAttribute('data-comm-id'); await page.locator('.comm-dot').nth(4).click({force:true}); await page.waitForTimeout(400);
 log('dot click',dotId,'->',await page.locator('.comm-d-id').innerText());
 // open in lab
 const selId=await page.locator('.comm-d-id').innerText(); await page.locator('[data-comm-lab]').click(); await page.waitForTimeout(800);
 log('open in lab',selId,'->',await page.evaluate(()=>({view:Lattice.state.view,classId:Lattice.state.lab.classId,cand:Lattice.candidates.find(c=>c.id===document.querySelector('.comm-d-id')?.textContent)?.id, formula:document.getElementById('labFormula')?.textContent, expected:Lattice.candidateById.get(Lattice.state.lab.sourceId)?.formula})));
 // verify via class of selected
 log('ERRORS',errs); assert(errs.length===0);
 await browser.close();
})();
