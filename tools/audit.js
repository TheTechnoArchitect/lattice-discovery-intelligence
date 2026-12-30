// Full-page audit: layout integrity, typography, contrast, canvases, mobile, brief, search.
const { chromium } = require('playwright-core');
const EXE = process.env.CHROME_PATH || process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';

function lum(rgb) {
  const a = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function parse(c) {
  const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const p = m[1].split(',').map(x => parseFloat(x));
  return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 };
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await page.goto('http://localhost:8899/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(2200);

  await page.addScriptTag({ content: `
    window.__audit = function(){
      const out = { overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                    tinyText: [], lowContrast: [], clipped: [], nEls: document.querySelectorAll('*').length };
      function bgOf(el){
        let n = el;
        while (n && n !== document.documentElement){
          const c = getComputedStyle(n).backgroundColor;
          const m = c.match(/rgba?\\(([^)]+)\\)/);
          if (m){ const p = m[1].split(',').map(parseFloat); const a = p.length>3?p[3]:1; if (a > 0.5) return p.slice(0,3); }
          n = n.parentElement;
        }
        return [6,16,14];
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      while (walker.nextNode()){
        const t = walker.currentNode; if (!t.nodeValue.trim()) continue;
        const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
        const fs = parseFloat(cs.fontSize);
        if (fs < 9.5 && t.nodeValue.trim().length > 1) out.tinyText.push([el.className && el.className.toString().slice(0,40), fs, t.nodeValue.trim().slice(0,30)]);
        const m = cs.color.match(/rgba?\\(([^)]+)\\)/);
        if (m){
          const fg = m[1].split(',').map(parseFloat).slice(0,3);
          const bg = bgOf(el);
          const L1 = (function(a){return a.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)})})(fg);
          const L2 = (function(a){return a.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)})})(bg);
          const l1 = 0.2126*L1[0]+0.7152*L1[1]+0.0722*L1[2], l2 = 0.2126*L2[0]+0.7152*L2[1]+0.0722*L2[2];
          const cr = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
          if (cr < 2.6 && fs < 16) out.lowContrast.push([(el.className||'').toString().slice(0,30), t.nodeValue.trim().slice(0,32), cr.toFixed(2), cs.color]);
        }
      }
      // clipped text: scrollWidth exceeds clientWidth on non-scrollable elements holding text
      document.querySelectorAll('h1,h2,h3,h4,p,span,b,div,td,th,li').forEach(el=>{
        if (el.children.length > 2) return;
        const cs = getComputedStyle(el);
        if (cs.overflow === 'visible' && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && el.textContent.trim()){
          const r = el.getBoundingClientRect(); if (r.right > window.innerWidth + 1) out.clipped.push([(el.className||'').toString().slice(0,30), el.textContent.trim().slice(0,40), el.scrollWidth, el.clientWidth]);
        }
      });
      return out;
    };` });

  const views = ['command', 'universe', 'knowledge', 'lab', 'hypotheses', 'experiments', 'commercial', 'discovery'];
  for (const v of views) {
    await page.locator(`[data-nav="${v}"]`).click();
    await page.waitForTimeout(v === 'universe' ? 1700 : v === 'knowledge' ? 1200 : 700);
    const a = await page.evaluate(() => window.__audit());
    const cvs = await page.evaluate(() => [...document.querySelectorAll('#viewRoot canvas')].map(c => {
      let nonblank = null;
      try { if (c.classList.contains('uni-canvas') || c.id === 'kgCanvas') return { id: c.id, w: c.width, h: c.height }; } catch (e) {}
      try { const ctx = c.getContext('2d'); if (ctx) { const d = ctx.getImageData(0, 0, c.width, c.height).data; let nz = 0; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) nz++; nonblank = nz / (d.length / (4 * 97)); } } catch (e) {}
      return { id: c.id, w: c.width, h: c.height, cov: nonblank };
    }));
    console.log(`\n== ${v}: overflowX=${a.overflowX} els=${a.nEls} tiny=${a.tinyText.length} lowContrast=${a.lowContrast.length} clipped=${a.clipped.length}`);
    if (a.tinyText.length) console.log('  tiny:', JSON.stringify(a.tinyText.slice(0, 6)));
    if (a.lowContrast.length) console.log('  lowC:', JSON.stringify(a.lowContrast.slice(0, 8)));
    if (a.clipped.length) console.log('  clip:', JSON.stringify(a.clipped.slice(0, 6)));
    console.log('  canvases:', JSON.stringify(cvs));
  }

  // brief + search
  await page.locator('[data-nav="command"]').click(); await page.waitForTimeout(500);
  await page.locator('[data-action="open-brief"]').first().click(); await page.waitForTimeout(600);
  const b = await page.evaluate(() => { const el = document.querySelector('.brief'); if (!el) return null; const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, top: r.top, scrollH: el.scrollHeight, clientH: el.clientHeight, text: el.innerText.length, hOverflow: el.scrollWidth - el.clientWidth }; });
  console.log('\nBRIEF', JSON.stringify(b));
  await page.screenshot({ path: 'shots/audit-brief.png' });
  await page.locator('[data-action="close-brief"]').click(); await page.waitForTimeout(300);
  await page.keyboard.press('Meta+K'); await page.waitForTimeout(500);
  const s1 = await page.evaluate(() => ({ open: !!document.querySelector('.search-modal, #searchModal, [data-search-input]'), inputs: document.querySelectorAll('input').length }));
  console.log('SEARCH open', JSON.stringify(s1));
  await page.keyboard.type('LLZO'); await page.waitForTimeout(500);
  const s2 = await page.evaluate(() => document.querySelectorAll('.sr-row, .search-row, [data-search-row]').length);
  console.log('SEARCH results', s2);
  await page.screenshot({ path: 'shots/audit-search.png' });
  await page.keyboard.press('Escape');

  // mobile
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const merr = []; m.on('pageerror', e => merr.push(e.message));
  await m.goto('http://localhost:8899/index.html', { waitUntil: 'load' }); await m.waitForTimeout(2000);
  for (const v of ['command', 'universe', 'experiments', 'discovery']) {
    await m.evaluate(v => { location.hash = v; }, v); await m.waitForTimeout(1300);
    const r = await m.evaluate(() => ({ ov: document.documentElement.scrollWidth - document.documentElement.clientWidth, vw: window.innerWidth, h: document.documentElement.scrollHeight }));
    console.log('MOBILE', v, JSON.stringify(r));
    await m.screenshot({ path: `shots/mobile-${v}.png` });
  }
  console.log('mobile errors', merr);
  console.log('\nERRORS', errs);
  await browser.close();
})();
