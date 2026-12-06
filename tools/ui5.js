// v5 UI screenshots: node tools/ui5.js [w] [h] [touch]  -> /tmp/hh/u5_*.png
const { chromium } = require('playwright');
(async () => {
  const w = +(process.argv[2] || 1280), h = +(process.argv[3] || 720), touch = process.argv[4] === 'touch'; const tag = process.env.TAG || '';
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/music|CORS|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + process.cwd() + '/dist/index.html?nosave'); await p.waitForTimeout(1500);
  const shot = async (n) => p.screenshot({ path: '/tmp/hh/u5_' + tag + n + '.png' });
  await p.waitForTimeout(4000); await shot('title');
  await p.evaluate(() => { window.__hh.G.scene = 'hall'; }); await p.waitForTimeout(300); await shot('hall');
  await p.evaluate(() => { window.__hh.G.scene = 'options'; }); await p.waitForTimeout(300); await shot('options');
  await p.evaluate(() => { window.__hh.G.scene = 'maps'; window.__hh.G.mapSel = 2; }); await p.waitForTimeout(300); await shot('maps');
  await p.evaluate(() => window.__hh.start(0, 1)); await p.waitForTimeout(3500);
  const res = await p.evaluate(() => { const H = window.__hh; const G = H.G; const L = H.layout(); const S = G.S; S.cash = 5000; const out = [];
    for (const [k, x, y] of [['bristle', 520, 560], ['cobble', 250, 400], ['wick', 760, 420], ['thistle', 1060, 420]]) { G.placing = k; H.tap(L.ox + x * L.k, L.oy + y * L.k); out.push(S.towers.length); }
    S.cash = 180; G.sel = null; G.placing = null; return out.join(','); });
  console.log('placed', res);
  await p.mouse.move(w - 60, 200); await p.waitForTimeout(400); await shot('play');
  await p.evaluate(() => { const G = window.__hh.G; G.S.cash = 3000; G.sel = G.S.towers[1]; G.S.towers[1].up = [2, 0]; G.S.towers[1].st = window.__hh.SIM.statsOf(G.S.towers[1]); }); await p.waitForTimeout(300); await shot('upg');
  await p.evaluate(() => { const G = window.__hh.G; G.S.towers[1].up = [3, 2]; G.S.towers[1].st = window.__hh.SIM.statsOf(G.S.towers[1]); }); await p.waitForTimeout(300); await shot('upg2');
  await p.evaluate(() => { const G = window.__hh.G; G.sel = null; window.__hh.press('x'); G.speed = 3; }); await p.waitForTimeout(9000);
  await p.waitForFunction(() => window.__hh.G.S.state === 'build', null, { timeout: 30000 }).catch(() => {}); await p.mouse.move(400, 400); await p.evaluate(() => { const H = window.__hh; H.G.waveMsg = null; H.ribbon(); }); await p.waitForTimeout(350); await shot('ribbon');
  await p.evaluate(() => { const H = window.__hh; const S = H.G.S; S.foes = []; S.q = []; S.wave = 19; S.state = 'build'; H.SIM.startWave(S); S.q.forEach((e) => e.t = e.k === 'tollmaw' ? 0 : e.t + 30); S.q.sort((a, b) => a.t - b.t); H.G.speed = 1; }); await p.waitForTimeout(700); await shot('cutin');
  await p.waitForTimeout(2500); await shot('bossbar');
  const run = await p.evaluate(() => JSON.stringify(window.__hh.SAVE.run || null).slice(0, 120)); console.log('run', run);
  await p.evaluate(() => { const S = window.__hh.G.S; S.lives = 92; S.ev.push({ k: 'won' }); }); await p.waitForTimeout(1500); await shot('result');
  await p.evaluate(() => { window.__hh.G.menu = null; const S = window.__hh.G.S; S.ev.push({ k: 'lost' }); }); await p.waitForTimeout(1200); await shot('lost');
  console.log('errors', errs.slice(0, 5)); await b.close();
})();
