// Phone (touch) and Xbox (Edge pad keys) checks. node tools/devices.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  // phone landscape, touch: tap title, tap map + play, tap shop card then the board, tap GO
  let c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  let p = await c.newPage(); p.on('pageerror', (e) => errs.push('phone ' + e.message));
  await p.goto('file://' + process.cwd() + '/dist/index.html?nosave'); await p.waitForTimeout(900);
  await p.screenshot({ path: '/tmp/hh/p_title.png' }); await p.touchscreen.tap(422, 200); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/hh/p_maps.png' });
  const go = await p.evaluate(() => window.__hh.G.buttons.find((b) => b.id === 'go')); await p.touchscreen.tap(go.x + go.w / 2, go.y + go.h / 2); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const H = window.__hh, L = H.layout(); const card = H.G.buttons.find((b) => b.id === 'shopcobble'); return { L, card }; });
  await p.touchscreen.tap(r.card.x + r.card.w / 2, r.card.y + r.card.h / 2); await p.waitForTimeout(200);
  await p.touchscreen.tap(r.L.ox + 300 * r.L.k, r.L.oy + 480 * r.L.k); await p.waitForTimeout(200);
  console.log('phone towers', await p.evaluate(() => window.__hh.G.S.towers.length), 'scene', await p.evaluate(() => window.__hh.G.scene));
  await p.screenshot({ path: '/tmp/hh/p_play.png' });
  const g2 = await p.evaluate(() => window.__hh.G.buttons.find((b) => b.id === 'go')); await p.touchscreen.tap(g2.x + g2.w / 2, g2.y + g2.h / 2); await p.waitForTimeout(6000);
  console.log('phone wave', await p.evaluate(() => { const S = window.__hh.G.S; return [S.wave, S.state, S.stats.kills]; }));
  await p.screenshot({ path: '/tmp/hh/p_wave.png' }); await c.close();
  // Xbox Edge: pad buttons arrive as Gamepad* keys
  c = await b.newContext({ viewport: { width: 1920, height: 1000 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edge/120.0', deviceScaleFactor: 1 });
  p = await c.newPage(); p.on('pageerror', (e) => errs.push('xbox ' + e.message));
  await p.goto('file://' + process.cwd() + '/dist/index.html?nosave'); await p.waitForTimeout(900);
  const key = async (k, hold) => { await p.evaluate((k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k })), k); if (hold) await p.waitForTimeout(hold); await p.evaluate((k) => window.dispatchEvent(new KeyboardEvent('keyup', { key: k })), k); await p.waitForTimeout(120); };
  await key('GamepadA'); await key('GamepadA'); console.log('xbox scene', await p.evaluate(() => window.__hh.G.scene));
  await key('GamepadRightShoulder'); await key('GamepadRightShoulder'); // pick Cobble
  await key('GamepadDPadDown', 350); await key('GamepadDPadRight', 250);
  await key('GamepadA'); console.log('xbox placing', await p.evaluate(() => [window.__hh.G.S.towers.length, window.__hh.G.placing, window.__hh.G.cur.x | 0, window.__hh.G.cur.y | 0]));
  await key('GamepadX'); await p.waitForTimeout(3000); console.log('xbox wave', await p.evaluate(() => window.__hh.G.S.wave));
  await key('GamepadB'); console.log('xbox B -> menu', await p.evaluate(() => !!window.__hh.G.menu), 'url', p.url().slice(-20));
  await p.screenshot({ path: '/tmp/hh/x_pause.png' });
  console.log('errors', errs); await b.close();
})();
