// Screenshots + smoke test in the cloud browser. node tools/shot.js [w] [h] [touch]
const { chromium } = require('playwright');
(async () => {
  const w = +(process.argv[2] || 1280), h = +(process.argv[3] || 720), touch = process.argv[4] === 'touch';
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + process.cwd() + '/dist/index.html?nosave'); await p.waitForTimeout(1200);
  await p.screenshot({ path: '/tmp/hh/t_title.png' });
  await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/hh/t_maps.png' });
  await p.evaluate((m) => window.__hh.start(m, 1), +(process.env.MAP || 0)); await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/hh/t_play0.png' });
  // place some defenders through the real tap path
  const res = await p.evaluate(() => { const H = window.__hh; const G = H.G; const L = H.layout(); const S = G.S; S.cash = 5000; const out = [];
    const spots = [['bristle', 520, 560], ['cobble', 250, 400], ['wick', 760, 420], ['thistle', 1060, 420], ['shellby', 420, 330], ['lily', 1200, 560], ['puff', 640, 640], ['burrow', 150, 520]];
    for (const [k, x, y] of spots) { G.placing = k; H.tap(L.ox + x * L.k, L.oy + y * L.k); out.push(k + ':' + (S.towers.length)); }
    return out.join(' '); });
  console.log('placed', res);
  await p.evaluate(() => { const G = window.__hh.G; G.sel = G.S.towers[1]; }); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/hh/t_sel.png' });
  await p.evaluate(() => { const G = window.__hh.G; G.sel = null; window.__hh.press('x'); }); await p.waitForTimeout(9000);
  await p.screenshot({ path: '/tmp/hh/t_wave.png' });
  const st = await p.evaluate(() => { const S = window.__hh.G.S; return { wave: S.wave, foes: S.foes.length, kills: S.stats.kills, lives: S.lives, cash: S.cash, state: S.state }; }); console.log(st);
  // jump ahead to a boss to check drawing
  await p.evaluate(() => { const H = window.__hh; const S = H.G.S; S.state='build'; S.foes=[]; S.q=[]; S.wave = 8; H.SIM.startWave(S); }); await p.waitForTimeout(7000); await p.screenshot({ path: '/tmp/hh/t_w9.png' });
  await p.evaluate(() => { const H = window.__hh; const S = H.G.S; S.foes=[]; S.q=[]; S.wave = 19; S.state = 'build'; H.SIM.startWave(S); S.q.forEach((e) => e.t *= 0.2); H.G.speed = 3; }); await p.waitForTimeout(6000);
  await p.screenshot({ path: '/tmp/hh/t_boss.png' });
  console.log('errors', errs.slice(0, 5)); await b.close();
})();
