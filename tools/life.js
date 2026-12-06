// Living board check: frames of each board a moment apart, errors, and frame time. node tools/life.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1920, height: 1040 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/dist/index.html?nosave' + (process.env.Q ? '&' + process.env.Q : '')); await p.waitForTimeout(800);
  for (let m = 0; m < 3; m++) {
    await p.evaluate((m) => window.__hh.start(m, 0), m); await p.waitForTimeout(400);
    for (let i = 0; i < 4; i++) { await p.screenshot({ path: `/tmp/hh/life_${m}_${i}.png` }); await p.waitForTimeout(350); }
    const L = await p.evaluate(() => { const L = window.__hh.layout(); return { ox: L.ox, oy: L.oy, k: L.k }; }); console.log('map', m, JSON.stringify(L));
    const ft = await p.evaluate(() => new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n < 120) requestAnimationFrame(f); else res((performance.now() - t0) / n); }; requestAnimationFrame(f); }));
    console.log('avg frame ms', ft.toFixed(1));
  }
  console.log('errors', errs); await b.close();
})();
