const { chromium } = require('playwright-core');
const assert = require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.HOME+'/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errs=[]; page.on('console',m=>{if(m.type()==='error') errs.push(m.text())}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 const log=(...a)=>console.log(...a);
 await page.goto('http://localhost:8899/index.html',{waitUntil:'load'}); await page.waitForTimeout(1500);
 // --- search + drawer + brief
 await page.locator('[data-action="open-search"]').click(); await page.waitForTimeout(250);
 await page.locator('#globalSearch').fill('H-03'); await page.waitForTimeout(250);
 log('search results',await page.locator('.sr-item').count(), await page.locator('#searchResults').innerText().then(t=>t.slice(0,80).replace(/\n/g,' | ')));
 await page.locator('#globalSearch').fill('NVL-55'); await page.waitForTimeout(250);
 const srCount=await page.locator('.sr-item').count(); log('candidate search results',srCount);
 if(srCount){ await page.locator('.sr-item').first().click(); await page.waitForTimeout(500);
   const drawer=await page.evaluate(()=>({open:!!document.querySelector('.drawer.open'), formula:document.querySelector('.drawer-formula')?.textContent, canvas:[document.getElementById('drawerStruct')?.width,document.getElementById('drawerStruct')?.height], metrics:document.querySelectorAll('.drawer-metrics > div').length}));
   log('drawer',drawer);
   assert(drawer.open && drawer.canvas[0]>300);
   await page.locator('.drawer [data-action="close-drawer"]').last().click(); await page.waitForTimeout(350);
 }
 await page.locator('#topbar [data-action="open-brief"]').click(); await page.waitForTimeout(350);
 log('brief',await page.locator('.brief-title').innerText(), await page.locator('.brief-kpi .bk-num').allInnerTexts(), 'value',await page.locator('.brief-value b').innerText());
 await page.locator('.brief-btn.dark').click(); await page.waitForTimeout(250);

 // --- universe
 await page.locator('[data-nav="universe"]').click(); await page.waitForTimeout(1500);
 let u=await page.evaluate(()=>{const r=Lattice._uniRenderer; return {count:document.getElementById('uniCount').textContent,use2D:r.use2D,yaw:r.yaw,dist:r.dist,labels:[...document.querySelectorAll('.cluster-label')].filter(e=>parseFloat(e.style.opacity)>0).length,zones:[...document.querySelectorAll('.zone-anchor')].filter(e=>e.style.display!=='none').length}});
 log('universe init',u);
 assert(u.use2D===false && u.labels>0 && u.zones>0);
 // class filter
 await page.locator('[data-class-toggle="LRO"]').click(); await page.waitForTimeout(200);
 log('after class off',await page.locator('#uniCount').innerText());
 assert((await page.locator('#uniCount').innerText())!=='10,000');
 await page.locator('#uniClear').click(); await page.waitForTimeout(150);
 // energy slider
 await page.evaluate(()=>{const el=document.querySelector('[data-uni-filter="energyMin"]'); el.value=450; el.dispatchEvent(new Event('input',{bubbles:true}));}); await page.waitForTimeout(200);
 const cE=await page.locator('#uniCount').innerText(); log('energy>=450',cE); assert(cE!=='10,000');
 await page.locator('#uniClear').click(); await page.waitForTimeout(150);
 // validated toggle
 await page.locator('[data-uni-toggle="onlyValidated"]').click(); await page.waitForTimeout(200);
 const cV=await page.locator('#uniCount').innerText(); log('validated only',cV); assert(parseInt(cV.replace(/,/g,''))>0 && parseInt(cV.replace(/,/g,''))<1000);
 await page.locator('#uniClear').click(); await page.waitForTimeout(150);
 // mode, color
 await page.locator('[data-uni-mode="property"]').click(); await page.waitForTimeout(500);
 log('mode property',await page.evaluate(()=>({mode:Lattice._uniRenderer.mode,axis:document.getElementById('uniAxisLabels').classList.contains('show'),lines:Lattice._uniRenderer.lineCount})));
 await page.locator('[data-uni-color="potential"]').click(); await page.waitForTimeout(200);
 await page.locator('[data-uni-mode="universe"]').click(); await page.locator('[data-uni-color="status"]').click(); await page.waitForTimeout(400);
 // canvas drag & wheel
 const before=await page.evaluate(()=>({yaw:Lattice._uniRenderer.yaw,pitch:Lattice._uniRenderer.pitch,dist:Lattice._uniRenderer.dist}));
 await page.mouse.move(900,480); await page.mouse.down(); await page.mouse.move(1010,520,{steps:8}); await page.mouse.up(); await page.waitForTimeout(200);
 await page.mouse.move(900,480); await page.mouse.wheel(0,-450); await page.waitForTimeout(300);
 const after=await page.evaluate(()=>({yaw:Lattice._uniRenderer.yaw,pitch:Lattice._uniRenderer.pitch,dist:Lattice._uniRenderer.dist}));
 log('cam before/after',before,after); assert(after.yaw!==before.yaw && after.dist<before.dist);
 await page.locator('[data-action="uni-reset-view"]').click(); await page.waitForTimeout(400);
 const reset=await page.evaluate(()=>({yaw:Lattice._uniRenderer.yaw,pitch:Lattice._uniRenderer.pitch,dist:Lattice._uniRenderer.dist})); log('cam reset',reset); assert(Math.abs(reset.dist-7.25)<0.02);
 // click a point: find candidate projected in free center area
 const pt=await page.evaluate(()=>{
   const r=Lattice._uniRenderer, rect=document.getElementById('uniCanvas').getBoundingClientRect();
   r.autoRotate=false; r.draw();
   let best=null;
   for(let i=0;i<r.N;i+=7){ const c=r.candidates[i]; if(c.status!=='Validated') continue; const x=r.proj[i*3],y=r.proj[i*3+1],z=r.proj[i*3+2]; if(z>0 && x>600&&x<1150&&y>200&&y<760){ best={x,y,id:c.id,ix:i,ox:rect.x,oy:rect.y}; break; } }
   r.autoRotate=true;
   return best;
 });
 log('click target',pt);
 if(pt){ await page.evaluate(()=>{Lattice._uniRenderer.autoRotate=false;}); await page.mouse.click(pt.x+pt.ox, pt.y+pt.oy); await page.waitForTimeout(500); await page.evaluate(()=>{Lattice._uniRenderer.autoRotate=true;});
   const sel=await page.evaluate(()=>({sel:Lattice.state.uni.selectedId,ins:document.querySelector('.uni-insp-id')?.textContent,struct:[document.getElementById('uniStruct')?.width,document.getElementById('uniStruct')?.height]}));
   log('selected',sel); assert(sel.sel && sel.ins===sel.sel && sel.struct[0]>200);
 }
 // full profile button
 if(pt){ await page.locator('#uniInspector [data-candidate]').click(); await page.waitForTimeout(450);
   log('profile from universe',await page.locator('.drawer-formula').innerText()); await page.locator('.drawer [data-action="close-drawer"]').last().click(); await page.waitForTimeout(300);
 }
 // zone
 await page.locator('.zone-anchor').first().click(); await page.waitForTimeout(500);
 log('zone selected',await page.evaluate(()=>({sel:Lattice.state.uni.selectedId,classes:[...Lattice.state.filters.classes],count:document.getElementById('uniCount').textContent,toast:document.querySelector('.toast')?.innerText.slice(0,60)})));
 await page.locator('#uniClear').click(); await page.waitForTimeout(150);
 // collapse
 await page.locator('#uniCollapse').click(); await page.waitForTimeout(350);
 log('collapsed',await page.locator('#uniControls').getAttribute('class'), await page.locator('#uniControls').boundingBox());
 await page.locator('#uniCollapse').click(); await page.waitForTimeout(250);
 // hover
 await page.mouse.move(pt?pt.x:900,pt?pt.y:480); await page.waitForTimeout(350);
 log('hover show',await page.locator('#uniHover').getAttribute('class'));
 await page.screenshot({path:'shots/universe-after.png'});
 log('ERRORS',errs);
 assert(errs.length===0);
 await browser.close();
})();
