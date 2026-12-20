// HEDGEHOLD - the game: scenes, board drawing, shop and upgrade panel, input (touch, mouse, keyboard, pad, Xbox Edge), effects, saves.
'use strict';
const VERSION = 'v5';
const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const IS_XBOX = /Xbox/i.test(navigator.userAgent);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const INK = '#3a1f3d', CREAM = '#fff1d6', GOLD = '#f5c542';
const SPR = {};

// ---------- save (own key: never touches Toll Breakers' save on the same site) ----------
const SAVE_KEY = 'hedgehold_v1';
let SAVE = { medals: {}, sound: true, music: true, auto: false, played: 0, best: {}, run: null, placed: {}, kills: 0, bosses: 0, starsTotal: 0, stars: {}, life: 0 };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* first run */ }
if (!SAVE.medals || typeof SAVE.medals !== 'object') SAVE.medals = {}; for (const k of ['placed', 'stars']) if (!SAVE[k] || typeof SAVE[k] !== 'object') SAVE[k] = {}; if (!SAVE.best || typeof SAVE.best !== 'object') SAVE.best = {};
function save() { if (params.has('nosave')) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* private mode */ } }

const G = { scene: 'title', t: 0, buttons: [], fx: [], S: null, sel: null, placing: null, speed: 1, mapSel: 0, modeSel: 0, menu: null, menuSel: 0, cur: { x: 300, y: 200, on: false }, hover: null, pressed: null, banner: null, shake: 0, acc: 0, padMode: false, ptr: { x: -1, y: -1 } };
window.__hh = { G, SIM, SAVE };

// ---------- art ----------
function loadSprites(list, done) { const keys = Object.keys(list); let n = 0; if (!keys.length) return done && done(); keys.forEach((k) => { const im = new Image(); im.onload = () => { SPR[k] = im; if (++n === keys.length && done) done(); }; im.onerror = () => { if (++n === keys.length && done) done(); }; im.src = list[k]; }); }
function font(px, w) { return (w || '800') + ' ' + Math.round(px) + 'px "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'; }
function text(s, x, y, px, col, align, w, maxW) { ctx.font = font(px, w); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; if (maxW) ctx.fillText(s, x, y, maxW); else ctx.fillText(s, x, y); }
function outlined(s, x, y, px, col, align, maxW) { ctx.font = font(px); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, px * 0.16); ctx.strokeStyle = INK; if (maxW) { ctx.strokeText(s, x, y, maxW); ctx.fillStyle = col; ctx.fillText(s, x, y, maxW); } else { ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); } }
function plaque(x, y, w, h, o) {
  o = o || {}; if (paintedPlaque(x, y, w, h, o)) return; const r = Math.min(14, h * 0.3);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = o.wood || '#8a5530'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, r * 0.7); ctx.fillStyle = o.sel ? '#ffe3a1' : (o.inner || '#f3e2c0'); ctx.fill();
  if (o.sel) { ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.roundRect(x - 4, y - 4, w + 8, h + 8, r + 3); ctx.stroke(); }
  ctx.restore();
}
function star(x, y, r, fill, lw, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); } }
function sprite(name, x, y, h, o) { // draws a sprite with its feet at (x, y), h tall. o: flip, alpha, clipY (screen y below which nothing is drawn), rot, sx (squash)
  const im = SPR[name]; if (!im) return 0; o = o || {}; const w = h * im.width / im.height;
  ctx.save(); if (o.alpha != null) ctx.globalAlpha = o.alpha; if (o.clipY != null) { ctx.beginPath(); ctx.rect(x - w, y - h * 2, w * 2, o.clipY - (y - h * 2)); ctx.clip(); }
  ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return w;
}
function centered(name, x, y, h, o) { const im = SPR[name]; if (!im) return; o = o || {}; const w = h * im.width / im.height; ctx.save(); if (o.alpha != null) ctx.globalAlpha = o.alpha; ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
function shadow(x, y, rx) { ctx.save(); ctx.fillStyle = 'rgba(40,20,50,0.28)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, 7); ctx.fill(); ctx.restore(); }
function arcadeButton(id, x, y, s, col, icon, fn, label) {
  const down = G.pressed === id; const img = SPR['btn_' + col + (down ? '_down' : '_up')];
  if (img) ctx.drawImage(img, x, y, s, s); else { ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.45, 0, 7); ctx.fillStyle = '#333'; ctx.fill(); }
  ctx.save(); ctx.translate(x + s / 2, y + s / 2 + (down ? 2 : 0) - s * 0.02); ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (icon) icon(s * 0.2); ctx.restore();
  if (label) outlined(label, x + s / 2, y + s + 9, Math.max(11, s * 0.2), CREAM);
  G.buttons.push({ id, x, y, w: s, h: s, fn });
}
const ICON = {
  play: (k) => { ctx.beginPath(); ctx.moveTo(-k * 0.6, -k); ctx.lineTo(k, 0); ctx.lineTo(-k * 0.6, k); ctx.closePath(); ctx.fill(); },
  fast: (k) => { for (const o of [-0.55, 0.45]) { ctx.beginPath(); ctx.moveTo((o - 0.5) * k, -k * 0.8); ctx.lineTo((o + 0.5) * k, 0); ctx.lineTo((o - 0.5) * k, k * 0.8); ctx.closePath(); ctx.fill(); } },
  pause: (k) => { ctx.fillRect(-k * 0.7, -k * 0.8, k * 0.5, k * 1.6); ctx.fillRect(k * 0.2, -k * 0.8, k * 0.5, k * 1.6); },
  back: (k) => { ctx.beginPath(); ctx.moveTo(k * 0.6, -k); ctx.lineTo(-k * 0.6, 0); ctx.lineTo(k * 0.6, k); ctx.stroke(); },
  storm: (k) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * k * 0.35, Math.sin(a) * k * 0.35); ctx.lineTo(Math.cos(a) * k * 1.1, Math.sin(a) * k * 1.1); ctx.stroke(); } },
  roll: (k) => { ctx.beginPath(); ctx.arc(0, 0, k * 0.85, 0.3, Math.PI * 1.75); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * 0.9, -k * 0.1); ctx.lineTo(k * 0.6, -k * 0.75); ctx.lineTo(k * 0.25, -k * 0.2); ctx.fill(); },
};

// ---------- layout ----------
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px'; G.vign = null;
}
window.addEventListener('resize', resize);
function layout() { // board rect + side panel
  const S = G.S; const u = clamp(Math.min(W, H * 1.6) / 1000, 0.62, 1.4); const PW = Math.round(clamp(W * 0.19, 170 * Math.min(1, u * 1.15), 300));
  const mw = S.map.w, mh = S.map.h; const k = Math.min((W - PW) / mw, H / mh); const bw = mw * k, bh = mh * k; const ox = (W - PW - bw) / 2, oy = (H - bh) / 2;
  return { u, PW, k, ox, oy, bw, bh, px: W - PW };
}
const toS = (L, x, y) => [L.ox + x * L.k, L.oy + y * L.k];
const toB = (L, x, y) => [(x - L.ox) / L.k, (y - L.oy) / L.k];

// ---------- scenes ----------
function startGame(mapI, modeI) {
  G.S = SIM.create(mapI, modeI, (Date.now() % 100000) + 3); G.S.auto = SAVE.auto; G.scene = 'play'; G.sel = null; G.placing = null; G.fx = []; G.speed = 1; G.menu = null; G.banner = { s: G.S.map.name.toUpperCase(), sub: MODES[modeI].name + ' · ' + MODES[modeI].waves + ' waves', t: 0 };
  G.help = !SAVE.played; G.acc = 0; G.cutin = null; G.shower = []; G.waveMsg = null; musicPlay(G.S.map.music); SAVE.played = (SAVE.played || 0) + 1; save();
}
function toMaps() { G.scene = 'maps'; G.S = null; G.menu = null; musicPlay('map'); }
function toTitle() { G.scene = 'title'; G.S = null; G.menu = null; G.title = null; }

// ---------- input ----------
const KEYS = {}; const PAD = { prev: {}, ax: 0, ay: 0, rep: {} };
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { /* not Edge */ }
const DIRK = { ArrowUp: 'up', KeyW: 'up', GamepadDPadUp: 'up', ArrowDown: 'down', KeyS: 'down', GamepadDPadDown: 'down', ArrowLeft: 'left', KeyA: 'left', GamepadDPadLeft: 'left', ArrowRight: 'right', KeyD: 'right', GamepadDPadRight: 'right' };
window.addEventListener('keydown', (e) => {
  audioInit(); const k = e.code && e.code !== 'Unidentified' ? e.code : e.key; const key = e.key;
  if (/^Gamepad/.test(key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) e.preventDefault();
  const dir = DIRK[k] || DIRK[key]; if (dir) { KEYS[dir] = true; }
  if (e.repeat) return;
  if (/^Gamepad/.test(key) || dir) G.padMode = true;
  if (key === 'GamepadA' || k === 'Enter' || k === 'NumpadEnter') press('a');
  else if (key === 'GamepadB' || k === 'Escape' || k === 'Backspace') press('b');
  else if (key === 'GamepadMenu' || k === 'KeyP') press('start');
  else if (key === 'GamepadX' || k === 'Space') press('x');
  else if (key === 'GamepadY' || k === 'KeyF') press('y');
  else if (key === 'GamepadRightTrigger' || k === 'KeyG') press('rt');
  else if (key === 'GamepadLeftShoulder' || k === 'KeyQ') press('lb');
  else if (key === 'GamepadRightShoulder' || k === 'KeyE') press('rb');
  else if (key === 'GamepadView' || k === 'Tab') press('view');
  else if (k === 'Comma') press('up1'); else if (k === 'Period') press('up2'); else if (k === 'Delete' || k === 'KeyX') press('sell');
  else if (k === 'KeyM') { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }
  else if (/^Digit[1-8]$/.test(k)) press('shop' + (+k.slice(5) - 1));
  else if (dir) press(dir);
});
window.addEventListener('keyup', (e) => { const k = e.code && e.code !== 'Unidentified' ? e.code : e.key; const dir = DIRK[k] || DIRK[e.key]; if (dir) KEYS[dir] = false; });
if (IS_XBOX) { history.pushState({ hh: 1 }, ''); window.addEventListener('popstate', () => { history.pushState({ hh: 1 }, ''); press('b'); }); document.body.classList.add('xbox'); }
function pollPad(dt) {
  const pads = navigator.getGamepads ? (globalThis.TrocaderoPad?.read() ?? navigator.getGamepads()) : []; let p = null; for (const q of pads) if (q && q.connected) { p = q; break; }
  if (!p) { PAD.ax = PAD.ay = 0; return; }
  const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const map = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, rt: 7, view: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };
  for (const n in map) { const v = b(map[n]); if (v && !PAD.prev[n]) { audioInit(); G.padMode = true; press(n); } PAD.prev[n] = v; if (['up', 'down', 'left', 'right'].includes(n)) KEYS['pad' + n] = v; }
  const ax = Math.abs(p.axes[0]) > 0.2 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.2 ? p.axes[1] : 0; PAD.ax = ax; PAD.ay = ay; if (ax || ay) G.padMode = true;
  if (G.scene !== 'play' || G.menu) { const dir = Math.abs(ax) > 0.6 ? (ax > 0 ? 'right' : 'left') : Math.abs(ay) > 0.6 ? (ay > 0 ? 'down' : 'up') : null; if (dir !== PAD.stickDir) { if (dir) press(dir); PAD.stickDir = dir; } }
}
function moveCursor(dt) { // the controller / keyboard cursor in play
  if (G.scene !== 'play' || G.menu) return; let vx = PAD.ax, vy = PAD.ay;
  if (KEYS.left || KEYS.padleft) vx -= 1; if (KEYS.right || KEYS.padright) vx += 1; if (KEYS.up || KEYS.padup) vy -= 1; if (KEYS.down || KEYS.paddown) vy += 1;
  if (!vx && !vy) { G.cur.hold = 0; return; } G.cur.hold = (G.cur.hold || 0) + dt; G.cur.on = true;
  const sp = Math.min(W, H) * (0.55 + Math.min(1.2, G.cur.hold) * 0.9); const l = Math.max(1, Math.hypot(vx, vy));
  G.cur.x = clamp(G.cur.x + vx / l * sp * dt * Math.min(1, Math.hypot(vx, vy)), 4, W - 4); G.cur.y = clamp(G.cur.y + vy / l * sp * dt * Math.min(1, Math.hypot(vx, vy)), 4, H - 4);
}
function press(btn) {
  if (G.scene === 'title') return titlePress(btn);
  if (G.scene === 'hall') return hallPress(btn);
  if (G.scene === 'options') return optPress(btn);
  if (G.scene === 'maps') return mapsPress(btn);
  if (G.scene !== 'play') return;
  if (G.menu) return menuPress(btn);
  const S = G.S;
  if (btn === 'start') return openPause();
  if (btn === 'a') { G.cur.on = true; return tapAt(G.cur.x, G.cur.y); }
  if (btn === 'b') { if (G.placing) { G.placing = null; sfx('back'); } else if (G.sel) { G.sel = null; sfx('back'); } else openPause(); return; }
  if (btn === 'x') return goButton();
  if (btn === 'y') { if (SIM.heroStorm(S)) sfx('chime'); return; }
  if (btn === 'rt') { if (SIM.heroRoll(S)) sfx('chime'); return; }
  if (btn === 'lb' || btn === 'rb') { const list = shopList(); let i = G.placing ? list.indexOf(G.placing) : -1; i = btn === 'rb' ? (i + 1) % list.length : (i - 1 + list.length) % list.length; pickShop(list[i], true); return; }
  if (/^shop/.test(btn)) { const list = shopList(); const k = list[+btn.slice(4)]; if (k) pickShop(k, true); return; }
  if (btn === 'view') { if (G.sel) { SIM.cycleTarget(G.sel); sfx('tick'); } return; }
  if (btn === 'up1' || btn === 'up2') { if (G.sel) doUpgrade(G.sel, btn === 'up1' ? 0 : 1); return; }
  if (btn === 'sell') { if (G.sel) doSell(G.sel); return; }
}
function goButton() { const S = G.S; if (S.state === 'build') { SIM.startWave(S); G.help = false; sfx('chime'); } else if (S.state === 'wave') { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; sfx('tick'); } }
function shopList() { return ['bristle'].concat(TOWER_ORDER); }
function pickShop(k, pad) { const S = G.S; if (k === 'bristle' && S.hero) { sfx('back'); return; } if (S.cash < SIM.costOf(S, k)) { sfx('back'); G.broke = 0.6; G.brokeK = k; return; } G.placing = k; G.sel = null; sfx('tick'); if (pad || G.padMode) { G.cur.on = true; const L = layout(); if (G.cur.x > L.px) { G.cur.x = L.ox + L.bw * 0.5; G.cur.y = L.oy + L.bh * 0.3; } } }
function doUpgrade(t, p) { if (SIM.upgrade(G.S, t, p)) { sfx('chime'); addFx({ k: 'rise', x: t.x, y: t.y - 40, s: 'UPGRADED!', t: 0, life: 1 }); for (let i = 0; i < 6; i++) addFx({ k: 'star', x: t.x + (Math.random() - 0.5) * 50, y: t.y - 30 - Math.random() * 30, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 40, t: 0, life: 0.7 }); } else sfx('back'); }
function doSell(t) { const v = SIM.sellValue(t); SIM.sell(G.S, t); G.sel = null; sfx('coin'); addFx({ k: 'rise', x: t.x, y: t.y - 30, s: '+' + v, t: 0, life: 1, col: GOLD }); addFx({ k: 'poof', x: t.x, y: t.y - 20, t: 0, life: 0.5 }); }
function tapAt(x, y) { // one tap / click / A press anywhere
  for (let i = G.buttons.length - 1; i >= 0; i--) { const b = G.buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return true; } }
  if (G.scene !== 'play' || G.menu) return false;
  const L = layout(); if (x > L.px) return false; const [bx, by] = toB(L, x, y); const S = G.S;
  if (G.placing) { const k = G.placing; const t = SIM.place(S, k, bx, by); if (t) { sfx('land'); sfx('tick'); addFx({ k: 'dust', x: bx, y: by, t: 0, life: 0.5 }); if (k === 'bristle') sfx('yell_bristle'); G.placing = null; G.sel = t; G.selT = G.t; } else { sfx('back'); G.badT = 0.4; } return true; }
  let best = null, bd = 40; for (const t of S.towers) { const d = Math.hypot(t.x - bx, t.y - 30 - by); if (d < bd) { bd = d; best = t; } }
  if (best) { G.sel = best; G.selT = G.t; sfx('tick'); } else if (G.sel) { G.sel = null; }
  return true;
}
const PTR = { down: false, id: null, sx: 0, sy: 0, fromShop: null };
cv.addEventListener('pointerdown', (e) => {
  audioInit(); const x = e.offsetX, y = e.offsetY; PTR.down = true; PTR.id = e.pointerId; PTR.sx = x; PTR.sy = y; G.ptr.x = x; G.ptr.y = y; if (e.pointerType !== 'mouse' || true) G.cur.on = false; G.padMode = false;
  for (let i = G.buttons.length - 1; i >= 0; i--) { const b = G.buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { G.pressed = b.id; PTR.btn = b; PTR.downT = G.t; PTR.longTip = false; if (b.shop) PTR.fromShop = b.shop; return; } }
  PTR.btn = null; PTR.fromShop = null; tapAt(x, y);
});
cv.addEventListener('pointermove', (e) => { G.ptr.x = e.offsetX; G.ptr.y = e.offsetY; G.ptrSeen = true; if (e.pointerType === 'mouse') { G.padMode = false; G.cur.on = false; }
  if (PTR.down && PTR.fromShop && Math.hypot(e.offsetX - PTR.sx, e.offsetY - PTR.sy) > 14 && G.placing !== PTR.fromShop) { pickShop(PTR.fromShop); G.dragPlace = true; PTR.btn = null; G.pressed = null; } });
function ptrUp(e) {
  if (!PTR.down || e.pointerId !== PTR.id) return; PTR.down = false; const x = e.offsetX, y = e.offsetY;
  if (PTR.longTip) { PTR.btn = null; PTR.longTip = false; G.tipK = null; }
  if (PTR.btn) { const b = PTR.btn; if (x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 8 && y <= b.y + b.h + 8) b.fn(); PTR.btn = null; }
  else if (G.dragPlace && G.placing) { const L = layout(); if (x < L.px) tapAt(x, y); }
  G.dragPlace = false; G.pressed = null; PTR.fromShop = null;
}
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- menus (pause, results) ----------
function openPause() { G.menu = { kind: 'pause', items: () => [['CARRY ON', () => { G.menu = null; }], ['START AGAIN', () => startGame(G.S.mapI, G.S.modeI)], ['AUTO-START WAVES: ' + (SAVE.auto ? 'ON' : 'OFF'), () => { SAVE.auto = !SAVE.auto; G.S.auto = SAVE.auto; save(); }], ['SOUND: ' + (SAVE.sound ? 'ON' : 'OFF'), () => { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }], ['MUSIC: ' + (SAVE.music ? 'ON' : 'OFF'), () => { SAVE.music = !SAVE.music; setMusicOn(SAVE.music); save(); }], ['QUIT TO MAPS', () => toMaps()], ...(ARCADE ? [['BACK TO ARCADE', goToArcade]] : [])] }; G.menuSel = 0; sfx('tick'); }
function menuPress(btn) {
  const items = G.menu.items(); if (G.menu.kind === 'result') { if (btn === 'left' || btn === 'up') btn = 'up'; else if (btn === 'right' || btn === 'down') btn = 'down'; } if (btn === 'up') { G.menuSel = (G.menuSel + items.length - 1) % items.length; sfx('tick'); } else if (btn === 'down') { G.menuSel = (G.menuSel + 1) % items.length; sfx('tick'); }
  else if (btn === 'a' || btn === 'x') { sfx('chime'); items[G.menuSel][1](); } else if ((btn === 'b' || btn === 'start') && G.menu.kind === 'pause') { G.menu = null; sfx('back'); }
}
function drawMenu() {
  const u = clamp(Math.min(W, H) / 700, 0.7, 1.3); const items = G.menu.items(); ctx.fillStyle = 'rgba(40,16,40,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = 420 * u, ih = 52 * u, h = items.length * (ih + 10 * u) + 90 * u + (G.menu.head ? 120 * u : 0); const x = W / 2 - w / 2; let y = H / 2 - h / 2;
  plaque(x, y, w, h, { wood: '#6b3f2a' });
  if (G.menu.head) { G.menu.head(x, y, w, u); y += 120 * u; }
  outlined(G.menu.title || 'PAUSED', W / 2, y + 40 * u, 30 * u, GOLD); y += 80 * u;
  items.forEach((it, i) => { const yy = y + i * (ih + 10 * u); const sel = i === G.menuSel && (G.padMode || !IS_TOUCH); plaque(x + 30 * u, yy, w - 60 * u, ih, { sel }); text(it[0], W / 2, yy + ih / 2, 18 * u, INK);
    G.buttons.push({ id: 'm' + i, x: x + 30 * u, y: yy, w: w - 60 * u, h: ih, fn: () => { G.menuSel = i; sfx('chime'); it[1](); } }); });
}

// ---------- map select ----------
function mapsPress(btn) {
  if (btn === 'left') { G.mapSel = (G.mapSel + MAPS.length - 1) % MAPS.length; sfx('tick'); }
  else if (btn === 'right') { G.mapSel = (G.mapSel + 1) % MAPS.length; sfx('tick'); }
  else if (btn === 'up') { G.modeSel = (G.modeSel + 2) % 3; sfx('tick'); }
  else if (btn === 'down') { G.modeSel = (G.modeSel + 1) % 3; sfx('tick'); }
  else if (btn === 'a' || btn === 'x' || btn === 'start') tryStart(G.mapSel, G.modeSel);
  else if (btn === 'b') { sfx('back'); toTitle(); }
}
const MEDAL_COL = ['#c98a4b', '#d9dde6', GOLD];
function tryStart(i, j) { if (mapLocked(i)) { sfx('back'); G.lockShake = { i, t: G.t }; return; } sfx('chime'); startGame(i, j); }
function drawMaps() {
  const u = clamp(Math.min(W / 1100, H / 650), 0.5, 1.4); cover(MAPS[G.mapSel || 0].img, 0.55); vignette();
  outlined('CHOOSE A BOARD', W / 2, 44 * u, 36 * u, GOLD);
  const n = MAPS.length; const cw = Math.min(440 * u, (W - 60) / n - 30), ch = cw * 0.57; const gx = W / 2 - (n * cw + (n - 1) * 30) / 2, gy = 90 * u;
  MAPS.forEach((m, i) => { const x = gx + i * (cw + 30); const sel = i === G.mapSel; plaque(x - 8, gy - 8, cw + 16, ch + 70 * u, { sel, wood: '#6b3f2a' });
    const im = SPR[m.img]; if (im) { const sh = im.width * ch / cw; ctx.drawImage(im, 0, (im.height - sh) / 2, im.width, sh, x, gy, cw, ch); } outlined(m.name.toUpperCase(), x + cw / 2, gy + ch + 22 * u, 22 * u, sel ? GOLD : CREAM); text(m.tag, x + cw / 2, gy + ch + 46 * u, 14 * u, '#5a3a2a');
    const locked = mapLocked(i);
    MODES.forEach((md, j) => { const got = SAVE.medals[m.key + '-' + md.key]; const mx = x + cw - 24 * u - (2 - j) * 40 * u, my = gy + 50 * u; const im = SPR['ui_medal_' + j];
      if (im) spriteImg(got ? im : greySprite('ui_medal_' + j), mx, my, 46 * u, got ? 1 : 0.45); else { ctx.beginPath(); ctx.arc(mx, my - 20 * u, 14 * u, 0, 7); ctx.fillStyle = got ? MEDAL_COL[j] : 'rgba(40,20,40,0.45)'; ctx.fill(); } });
    const best = SAVE.best[m.key + '-' + MODES[G.modeSel].key]; if (best && !locked) { const s = (SAVE.medals[m.key + '-' + MODES[G.modeSel].key] ? 'Cleared ' : 'Best: wave ') + (SAVE.medals[m.key + '-' + MODES[G.modeSel].key] ? MODES[G.modeSel].name : best + ' / ' + MODES[G.modeSel].waves);
      ctx.save(); ctx.font = font(12 * u); const tw = ctx.measureText(s).width + 16; ctx.fillStyle = 'rgba(40,16,40,0.72)'; ctx.beginPath(); ctx.roundRect(x + 8, gy + ch - 30 * u, tw, 22 * u, 8); ctx.fill(); ctx.restore(); text(s, x + 8 + tw / 2, gy + ch - 19 * u, 12 * u, GOLD); }
    if (locked) { const sh = G.lockShake && G.lockShake.i === i ? Math.sin((G.t - G.lockShake.t) * 40) * 6 * Math.max(0, 1 - (G.t - G.lockShake.t) * 2) : 0; ctx.save(); ctx.fillStyle = 'rgba(30,10,30,0.55)'; ctx.fillRect(x, gy, cw, ch); ctx.restore();
      const im = SPR.ui_lock; if (im) spriteImg(im, x + cw / 2 + sh, gy + ch * 0.66, ch * 0.5); outlined('Beat Meadow Lane first', x + cw / 2, gy + ch * 0.84, 15 * u, CREAM, 'center', cw - 16); }
    G.buttons.push({ id: 'map' + i, x, y: gy, w: cw, h: ch + 60 * u, fn: () => { if (G.mapSel === i && !IS_TOUCH) { tryStart(i, G.modeSel); } else { G.mapSel = i; sfx('tick'); } } }); });
  const my = gy + ch + 90 * u; const bw = Math.min(250 * u, (W - 80) / 3 - 16), bh = 74 * u; const bx0 = W / 2 - (3 * bw + 2 * 24) / 2;
  MODES.forEach((md, j) => { const x = bx0 + j * (bw + 24); const sel = j === G.modeSel; plaque(x, my, bw, bh, { sel }); text(md.name.toUpperCase(), x + bw / 2, my + 26 * u, 22 * u, INK); text(md.waves + ' waves · ' + md.lives + ' lanterns', x + bw / 2, my + 52 * u, 13 * u, '#6a4a3a');
    if (SAVE.medals[MAPS[G.mapSel].key + '-' + md.key] && SPR['ui_medal_' + j]) spriteImg(SPR['ui_medal_' + j], x + bw - 20 * u, my + bh * 0.62, 38 * u);
    G.buttons.push({ id: 'mode' + j, x, y: my, w: bw, h: bh, fn: () => { G.modeSel = j; sfx('tick'); } }); });
  const s = Math.round(88 * u); arcadeButton('go', W / 2 - s / 2, my + bh + 16 * u, s, mapLocked(G.mapSel) ? 'dark' : 'green', ICON.play, () => tryStart(G.mapSel, G.modeSel), 'PLAY');
  arcadeButton('mback', 14, 14, Math.round(58 * u), 'dark', ICON.back, () => { sfx('back'); toTitle(); });
  if (!IS_TOUCH) text(G.padMode ? 'D-PAD: CHOOSE   A: PLAY   B: BACK' : 'ARROWS: CHOOSE   ENTER: PLAY   ESC: BACK', W / 2, H - 16 * u, 13 * u, CREAM);
}
function cover(name, dim) { const im = SPR[name]; if (!im) { ctx.fillStyle = '#2a1528'; ctx.fillRect(0, 0, W, H); return; } const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
  const m = MAPS.find((q) => q.img === name); if (m) { ctx.save(); ctx.translate((W - im.width * k) / 2, (H - im.height * k) / 2); ctx.scale(k, k); lifeStep(1 / 60, m); drawLifeUnder(m); drawLifeOver(m); ctx.restore(); } if (dim) { ctx.fillStyle = 'rgba(40,16,40,' + dim + ')'; ctx.fillRect(0, 0, W, H); } }
function vignette() { if (!G.vign) { const v = document.createElement('canvas'); v.width = 256; v.height = 256; const c = v.getContext('2d'); const g = c.createRadialGradient(128, 128, 60, 128, 128, 182); g.addColorStop(0, 'rgba(40,16,40,0)'); g.addColorStop(1, 'rgba(40,16,40,0.5)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); G.vign = v; } ctx.drawImage(G.vign, 0, 0, W, H); }

// ---------- title ----------
function drawTitle() {
  const u = clamp(Math.min(W / 1100, H / 650), 0.5, 1.5); cover(MAPS[G.mapSel || 0].img, 0.25 + 0.05 * Math.sin(G.t)); vignette();
  const bob = Math.sin(G.t * 1.5) * 4 * u;
  ctx.save(); ctx.translate(W / 2, H * 0.24 + bob); ctx.rotate(-0.025); outlined('HEDGEHOLD', 0, 0, 96 * u, GOLD); ctx.restore();
  outlined('Hold the lane. Stop the goblin raid!', W / 2, H * 0.24 + 70 * u, 22 * u, CREAM);
  const cast = ['hero_cobble', 'hero_puff', 'hero_shellby', 'hero_burrow', 'hero_bristle', 'hero_wick', 'hero_lily', 'hero_thistle'];
  const gy = H * 0.78, step = Math.min(130 * u, W / 9);
  cast.forEach((n, i) => { const x = W / 2 + (i - 3.5) * step; const big = n === 'hero_bristle'; const hop = Math.max(0, Math.sin(G.t * 3 + i * 0.8)) * 10 * u; shadow(x, gy, 34 * u * (big ? 1.3 : 1)); sprite(n, x, gy - hop, (big ? 130 : 96) * u); });
  const foes = ['foe_goblin_run_0', 'foe_imp_idle_0', 'foe_mossback_run_0']; foes.forEach((n, i) => { const x = ((G.t * 60 * u + i * 260 * u) % (W + 300 * u)) - 150 * u; sprite(Math.floor(G.t * 6) % 2 ? n.replace('_0', '_1') : n, x, H * 0.95, 60 * u, { flip: true }); });
  if (Math.floor(G.t * 1.6) % 2 === 0) outlined(IS_TOUCH ? 'TAP TO PLAY' : G.padMode ? 'PRESS A TO PLAY' : 'CLICK OR PRESS ENTER', W / 2, H * 0.5, 26 * u, CREAM);
  text(VERSION, W - 30, H - 14, 12, 'rgba(255,241,214,0.6)');
  G.buttons.push({ id: 'title', x: 0, y: 0, w: W, h: H, fn: () => { audioInit(); sfx('chime'); toMaps(); } });
}

// ---------- effects ----------
function addFx(f) { G.fx.push(f); if (G.fx.length > 400) G.fx.shift(); }
function eventsToFx() {
  const S = G.S; for (const e of S.ev) {
    switch (e.k) {
      case 'hit': if (e.type !== 'fire' || Math.random() < 0.3) for (let i = 0; i < (e.amt >= 3 ? 2 : 1); i++) addFx({ k: 'star', x: e.f.x + (Math.random() - 0.5) * 16, y: e.f.y - e.f.F.r * 0.55 - (e.f.air ? 24 : 0), vx: (Math.random() - 0.5) * 80, vy: -50 - Math.random() * 50, t: 0, life: 0.45 }); if (e.type === 'blunt') sfx('stone'); else if (e.type === 'sharp') sfx('reed'); break;
      case 'ko': addFx({ k: 'ko', f: e.f, x: e.f.x, y: e.f.y, air: e.f.air, t: 0, life: 0.55 }); addFx({ k: 'poof', x: e.f.x, y: e.f.y - e.f.F.r * 0.4 - (e.f.air ? 24 : 0), t: 0, life: 0.5 }); sfx(e.f.k === 'imp' ? 'imp' : e.f.F.boss || e.f.k === 'troll' || e.f.k === 'ogre' ? 'troll' : 'goblin'); sfx('coin'); if (e.f.boss) { G.shake = 0.6; G.banner = { s: e.f.F.name.toUpperCase() + ' BEATEN!', t: 0 }; sfx('crown'); SAVE.bosses = (SAVE.bosses || 0) + 1; } break;
      case 'leak': addFx({ k: 'rise', x: Math.min(e.f.x, S.map.w - 60), y: e.f.y - 50, s: '-' + e.n, t: 0, life: 1.1, col: '#ff8a6a' }); sfx('poof'); G.leakT = 0.6; break;
      case 'splash': addFx({ k: e.kind === 'seed' ? 'seedpop' : 'dust', x: e.x, y: e.y, r: e.r, t: 0, life: 0.5 }); if (e.kind === 'stone') { addFx({ k: 'splashw', x: e.x, y: e.y, t: 0, life: 0.5 }); sfx('splash'); } else sfx('seed'); break;
      case 'shoot': { const t = e.t; const snd = { cobble: 'twang', wick: 'flare', thistle: 'owl', bristle: 'whoosh', shellby: 'hop' }[t.k]; if (snd && Math.random() < (t.k === 'bristle' ? 0.35 : 0.8)) sfx(snd); if (e.big) G.shake = 0.25; break; }
      case 'puff': addFx({ k: 'gust', x: e.t.x, y: e.t.y - 20, r: e.t.st.range, t: 0, life: 0.45 }); sfx('puff'); break;
      case 'bonk': addFx({ k: 'dust', x: e.x, y: e.y, t: 0, life: 0.4 }); sfx('drop'); break;
      case 'tongue': addFx({ k: 'tongue', from: e.t, x: e.x, y: e.y, t: 0, life: 0.22 }); sfx('hop'); break;
      case 'gulp': addFx({ k: 'rise', x: e.t.x, y: e.t.y - 60, s: 'GULP!', t: 0, life: 0.9, col: '#b6e36a' }); break;
      case 'ring': addFx({ k: 'ring', x: e.t.x, y: e.t.y - 15, r: e.t.st.range * 0.75, t: 0, life: 0.6 }); sfx('fire'); break;
      case 'whirl': addFx({ k: 'whirl', x: e.t.x, y: e.t.y, r: e.t.st.range * 1.6, t: 0, life: 1.1 }); sfx('wind'); break;
      case 'swoop': addFx({ k: 'swoop', list: e.list, from: e.t, t: 0, life: 0.7 }); sfx('owl'); break;
      case 'croak': addFx({ k: 'croak', x: e.t.x, y: e.t.y - 20, r: e.t.st.range, t: 0, life: 0.6 }); sfx('troll'); break;
      case 'roll': case 'heroRoll': sfx('rope'); sfx('wood'); break;
      case 'storm': addFx({ k: 'storm', x: e.t.x, y: e.t.y - 25, n: e.n, r: e.r, t: 0, life: 0.6 }); G.shake = 0.3; sfx('split'); sfx('yell_bristle'); break;
      case 'heal': addFx({ k: 'healfx', x: e.f.x, y: e.f.y - 30, t: 0, life: 0.8 }); break;
      case 'bell': addFx({ k: 'croak', x: e.f.x, y: e.f.y - 60, r: 150, t: 0, life: 0.8, col: '#f5c542' }); G.shake = 0.35; sfx('crown'); break;
      case 'freeze': addFx({ k: 'croak', x: e.f.x, y: e.f.y - 60, r: 135, t: 0, life: 0.9, col: '#bfe6ff' }); sfx('ice'); break;
      case 'bubbleUp': sfx('splash'); break; case 'bubble': sfx('poof'); break;
      case 'roar': G.shake = 0.4; sfx('troll'); addFx({ k: 'rise', x: e.f.x, y: e.f.y - e.f.F.r - 20, s: 'HELP, LADS!', t: 0, life: 1.4, col: '#ffcf8a' }); break;
      case 'boss': bossCutin(e.f); musicPlay('boss'); sfx('troll'); break;
      case 'place': SAVE.placed[e.t.k] = (SAVE.placed[e.t.k] || 0) + 1; break;
      case 'level': addFx({ k: 'rise', x: e.t.x, y: e.t.y - 70, s: 'LEVEL ' + e.t.lvl + '!', t: 0, life: 1.4, col: GOLD }); sfx('crown'); if (HERO.levels[e.t.lvl] && HERO.levels[e.t.lvl].set && (HERO.levels[e.t.lvl].set.storm === 1 || HERO.levels[e.t.lvl].set.roll)) G.banner = { s: HERO.levels[e.t.lvl].d, sub: 'Bristle learned a new move', t: 0 }; break;
      case 'dig': addFx({ k: 'rise', x: e.t.x, y: e.t.y - 60, s: '+' + e.n, t: 0, life: 1.4, col: GOLD, acorn: true }); break;
      case 'wave': if (!e.boss) musicPlay(S.map.music); break;
      case 'waveDone': sfx('coin'); waveRibbon(layout(), e.n, e.bonus + e.farm); if (S.state === 'build' && e.n < S.mode.waves) { SAVE.run = SIM.snapshot(S); save(); } if (G.speed > 1 && !S.auto) G.speed = 1; if (MUS.cur && MUS.cur.name === 'boss') musicPlay(S.map.music); break;
      case 'won': endGame(true); break;
      case 'lost': endGame(false); break;
      case 'clank': if (Math.random() < 0.3) { addFx({ k: 'rise', x: e.f.x, y: e.f.y - e.f.F.r, s: 'CLANK', t: 0, life: 0.6, col: '#d9dde6', small: true }); sfx('stone'); } break;
    }
  }
  S.ev.length = 0;
}
function endGame(won) {
  const S = G.S; const key = S.map.key + '-' + S.mode.key; if (won) { SAVE.medals[key] = true; } SAVE.best[key] = Math.max(SAVE.best[key] || 0, won ? S.mode.waves : S.wave - 1); save();
  sfx(won ? 'win' : 'lose'); G.speed = 1;
  const stars = starsFor(S, won); const sk = S.map.key + '-' + S.mode.key; if (stars > (SAVE.stars[sk] || 0)) { SAVE.starsTotal = (SAVE.starsTotal || 0) + stars - (SAVE.stars[sk] || 0); SAVE.stars[sk] = stars; }
  SAVE.kills = (SAVE.kills || 0) + S.stats.kills; SAVE.run = null; save();
  G.menu = { kind: 'result', won, stars, t: 0, towers: S.towers.slice(), title: won ? 'THE HEDGE IS SAFE!' : 'THE RAIDERS GOT THROUGH', items: () => won ? [['PLAY ANOTHER BOARD', () => toMaps()], ['PLAY AGAIN', () => startGame(S.mapI, S.modeI)]] : [['TRY AGAIN', () => startGame(S.mapI, S.modeI)], ['BACK TO BOARDS', () => toMaps()]],
    head: (x, y, w, u) => { if (won) { const c = MEDAL_COL[S.modeI]; ctx.beginPath(); ctx.arc(W / 2, y + 66 * u, 44 * u, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); centered('acorn', W / 2, y + 66 * u, 56 * u); sprite('hero_bristle_cheer', W / 2 - 120 * u, y + 115 * u, 90 * u); sprite('hero_cobble_cheer', W / 2 + 120 * u, y + 115 * u, 84 * u); }
      else { sprite('foe_goblin_laugh', W / 2, y + 112 * u, 100 * u, { flip: true }); }
      text((won ? S.mode.name + ' medal · ' : 'Reached wave ' + S.wave + ' · ') + S.stats.kills + ' raiders stopped', W / 2, y + 128 * u, 15 * u, CREAM); } };
  G.menuSel = 0;
}

// ---------- board drawing ----------
const POSE = { // which picture a raider shows
  goblin: (f) => f.k === 'scamp' ? 'foe_goblin_scared' : 'foe_goblin_run_' + (Math.floor(f.phase * (f.mv || 30) / 14) % 2),
  imp: (f) => 'foe_imp_idle_' + (Math.floor(f.phase * 6) % 2),
  mossback: (f) => 'foe_mossback_run_' + (Math.floor(f.phase * (f.mv || 30) / 14) % 2),
  troll: (f) => 'foe_troll_run_' + (Math.floor(f.phase * (f.mv || 30) / 14) % 2),
  ropegob: (f) => f.dashT > 0 ? 'foe_ropegob_swing' : 'foe_ropegob_n',
  shaman: (f) => f.specT > 1.5 ? 'foe_shaman_heal' : 'foe_shaman_n',
  ogre: (f) => f.hitT > 0 ? 'foe_ogre_block' : 'foe_ogre_n',
  tollmaw: (f) => f.hitT > 0.1 ? 'foe_tollmaw_ouch' : f.specT > 7.6 ? 'foe_tollmaw_roar' : 'foe_tollmaw_idle_' + (Math.floor(f.phase * 3) % 2),
  frostqueen: (f) => f.hitT > 0.1 ? 'foe_frostqueen_ouch' : f.specT > 7 ? 'foe_frostqueen_roar' : 'foe_frostqueen_n',
  boghag: (f) => f.hitT > 0.1 ? 'foe_boghag_ouch' : f.specT > 8.6 ? 'foe_boghag_cast' : 'foe_boghag_n',
  tinker: (f) => f.hitT > 0.1 ? 'foe_tinker_ouch' : 'foe_tinker_walk_' + (Math.floor(f.phase * 3) % 2),
  kite: (f) => f.hitT > 0.1 ? 'foe_kite_ouch' : 'foe_kite_walk_' + (Math.floor(f.phase * 2) % 2),
};
const TPOSE = { // defender pictures: idle frames + attack frame
  bristle: (t) => t.anim > 0 ? 'hero_bristle_cheer' : 'hero_bristle_idle_' + (Math.floor(G.t * 4 + t.id) % 4),
  cobble: (t) => t.anim > 0 ? 'hero_cobble_cheer' : 'hero_cobble_idle_' + (Math.floor(G.t * 4 + t.id) % 4),
  puff: (t) => t.anim > 0 ? 'hero_puff_cheer' : 'hero_puff_idle_' + (Math.floor(G.t * 4 + t.id) % 4),
  wick: (t) => t.anim > 0 ? 'hero_wick_cheer' : 'hero_wick_idle_' + (Math.floor(G.t * 5 + t.id) % 4),
  thistle: (t) => 'hero_thistle_flap_' + (Math.floor(G.t * (t.anim > 0 ? 14 : 7) + t.id) % 4),
  burrow: (t) => t.anim > 0 ? 'hero_burrow_cheer' : 'hero_burrow',
  lily: (t) => t.anim > 0 ? 'hero_lily_tongue' : 'hero_lily',
  shellby: (t) => t.anim > 0 ? 'hero_shellby_cheer' : 'hero_shellby',
};
const THEIGHT = { bristle: 84, cobble: 80, puff: 70, wick: 76, thistle: 82, burrow: 74, lily: 74, shellby: 76 }; const FS = 1.35; // characters are drawn a bit bigger than the map's own scale so they read clearly
function towerPic(k) { return k === 'thistle' ? 'hero_thistle' : 'hero_' + k; }

function drawBoard(L) {
  const S = G.S, k = L.k; const im = SPR[S.map.img];
  ctx.fillStyle = '#2a1528'; ctx.fillRect(0, 0, W, H); if (im) ctx.drawImage(im, L.ox, L.oy, L.bw, L.bh); ctx.fillStyle = 'rgba(40,16,40,0.05)'; ctx.fillRect(L.ox, L.oy, L.bw, L.bh);
  ctx.save(); ctx.translate(L.ox, L.oy); ctx.scale(k, k);
  drawLifeUnder(S.map);
  // lily pads on the water
  for (const p of S.pads) centered('lilypad', p.x, p.y, 20, { alpha: Math.min(1, p.t) });
  for (const sp of S.spores) { ctx.save(); ctx.globalAlpha = 0.18 * Math.min(1, sp.t); ctx.fillStyle = '#d6e39a'; ctx.beginPath(); ctx.arc(sp.x, sp.y - 10, sp.r, 0, 7); ctx.fill(); ctx.restore(); }
  // range rings under everything
  const ring = (x, y, r, ok) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = ok ? 'rgba(255,248,230,0.18)' : 'rgba(220,60,40,0.22)'; ctx.fill(); ctx.lineWidth = 2 / k * 1.2; ctx.setLineDash([8, 6]); ctx.strokeStyle = ok ? 'rgba(255,248,230,0.85)' : 'rgba(255,120,90,0.9)'; ctx.stroke(); ctx.restore(); };
  if (G.sel) ring(G.sel.x, G.sel.y - 10, G.sel.st.range, true);
  // sort everything by y so nearer things draw on top
  const list = [];
  for (const t of S.towers) list.push({ y: t.y, f: () => drawTower(t) });
  for (const f of S.foes) list.push({ y: f.y + (f.air ? 30 : 0), f: () => drawFoe(f, L) });
  for (const r of S.rolls) list.push({ y: r.y, f: () => { const sp = r.kind === 'hedgehog' ? 'hero_bristle' : 'hero_shellby_roll'; shadow(r.x, r.y, 18); centered(sp, r.x, r.y - 18, 38, { rot: -G.t * 14 }); } });
  for (const fx of G.fx) if (fx.k === 'ko') list.push({ y: fx.y, f: () => drawKo(fx) });
  list.sort((a, b) => a.y - b.y).forEach((e) => e.f());
  for (const o of S.shots) drawShot(o);
  drawLifeOver(S.map);
  drawFx(L);
  // placing ghost
  if (G.placing) {
    const px = G.cur.on ? G.cur.x : G.ptr.x, py = G.cur.on ? G.cur.y : G.ptr.y;
    if (px >= 0 && px < L.px) { const [bx, by] = toB(L, px, py); const ok = SIM.canPlace(S, G.placing, bx, by); const st = G.placing === 'bristle' ? HERO : TOWERS[G.placing];
      ring(bx, by - 10, st.range, ok); shadow(bx, by, 20); sprite(towerPic(G.placing), bx, by, THEIGHT[G.placing], { alpha: 0.75 }); }
  }
  ctx.restore();
}
function drawTower(t) {
  const h = THEIGHT[t.k]; const air = t.k === 'thistle' ? 14 + Math.sin(G.t * 2 + t.id) * 3 : 0; const sel = G.sel === t;
  // a little painted mound to stand on
  ctx.save(); ctx.fillStyle = sel ? 'rgba(245,197,66,0.55)' : 'rgba(60,40,30,0.25)'; ctx.beginPath(); ctx.ellipse(t.x, t.y, 30, 10, 0, 0, 7); ctx.fill(); ctx.restore();
  shadow(t.x, t.y, 24);
  const name = t.stun > 0 ? 'hero_' + (t.k === 'thistle' ? 'thistle' : t.k) + '_dizzy' : TPOSE[t.k](t);
  const sq = t.anim > 0 ? 1 + Math.sin(t.anim * 20) * 0.05 : 1 + Math.sin(G.t * 3 + t.id) * 0.015;
  sprite(name, t.x, t.y - air, h, { flip: t.face < 0, sy: sq, sx: 2 - sq });
  if (t.frozen && t.stun > 0) { ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#cfefff'; ctx.beginPath(); ctx.ellipse(t.x, t.y - h * 0.45, h * 0.45, h * 0.55, 0, 0, 7); ctx.fill(); ctx.restore(); }
  // upgrade pips
  const pips = t.k === 'bristle' ? null : t.up; if (pips && (pips[0] || pips[1])) {
    ctx.save(); ctx.font = font(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = pips[0] + '-' + pips[1]; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(s, t.x, t.y + 10); ctx.fillStyle = GOLD; ctx.fillText(s, t.x, t.y + 10); ctx.restore(); }
  if (t.k === 'bristle') { ctx.save(); ctx.font = font(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = 'Lv ' + t.lvl; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(s, t.x, t.y + 10); ctx.fillStyle = GOLD; ctx.fillText(s, t.x, t.y + 10); ctx.restore(); }
}
function drawFoe(f, L) {
  const S = G.S; const F = f.F; const r = F.r * FS; const lift = f.air ? 26 + Math.sin(f.phase * 3) * 4 : 0; const art = F.art;
  let name = (POSE[art] || POSE.goblin)(f); if (f.stun > 0 && !f.boss && SPR['foe_' + art + '_ouch']) name = 'foe_' + art + '_ouch'; if (!SPR[name]) name = 'foe_' + art + '_n'; if (!SPR[name]) name = 'foe_' + art;
  const size = f.k === 'scamp' ? r * 0.95 : r; const see = !f.hidden || S.towers.some((t) => Math.hypot(t.x - f.x, t.y - f.y) <= t.st.range && (t.st.see || false));
  const alpha = f.hidden ? (see ? 0.75 : 0.38) : 1;
  if (f.air) shadow(f.x, f.y, r * 0.3);
  const flip = f.dir > 0; const bob = f.air ? 0 : Math.abs(Math.sin(f.phase * 8)) * 1.5;
  if (f.hitT > 0) { ctx.save(); }
  if (!f.air) shadow(f.x, f.y, r * 0.28);
  sprite(name, f.x, f.y - lift - bob, size, { flip, alpha });
  if (f.hitT > 0) ctx.restore();
  if (f.hidden) centered('fx_mist', f.x, f.y - r * 0.4, r * 0.9, { alpha: 0.35 + Math.sin(f.phase * 2) * 0.1 });
  if (f.bubble > 0 && SPR.fx_bubble) centered('fx_bubble', f.x, f.y - r * 0.5, r * 1.2, { alpha: 0.7 });
  if (f.slowT > 0) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#9fd36a'; ctx.beginPath(); ctx.ellipse(f.x, f.y - 2, r * 0.28, r * 0.09, 0, 0, 7); ctx.fill(); ctx.restore(); }
  if (f.burnT > 0 && Math.floor(G.t * 10) % 2) { ctx.save(); ctx.fillStyle = 'rgba(255,140,40,0.85)'; ctx.beginPath(); ctx.arc(f.x + Math.sin(f.phase * 9) * 6, f.y - lift - r * 0.75, 3.5, 0, 7); ctx.fill(); ctx.restore(); }
  if (f.stun > 0 && !f.boss) for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1; star(f.x + Math.cos(a) * 12, f.y - lift - r * 0.95 + Math.sin(a) * 3, 3.5, GOLD); }
  if (f.hp < f.max && !f.boss) { const bw = Math.max(26, r * 0.6), y = f.y - lift - size * 1.02 - 4; ctx.fillStyle = INK; ctx.fillRect(f.x - bw / 2 - 1.5, y - 1.5, bw + 3, 7); ctx.fillStyle = '#4b2b3a'; ctx.fillRect(f.x - bw / 2, y, bw, 4); ctx.fillStyle = f.hp / f.max > 0.5 ? '#9bd35a' : f.hp / f.max > 0.25 ? '#f5c542' : '#ef6a4a'; ctx.fillRect(f.x - bw / 2, y, bw * f.hp / f.max, 4); }
}
function drawKo(fx) { const f = fx.f; const k = fx.t / fx.life; const name = SPR['foe_' + f.F.art + '_ko'] ? 'foe_' + f.F.art + '_ko' : 'foe_' + f.F.art + '_n'; sprite(name, fx.x, fx.y - (fx.air ? 26 : 0) - Math.sin(k * Math.PI) * 18 + (fx.air ? k * 26 : 0), f.F.r * FS * (f.k === 'scamp' ? 0.95 : 1), { flip: f.dir > 0, alpha: 1 - k * k }); }
function drawShot(o) {
  if (o.kind === 'stone') { shadow(o.tx + (o.x - o.tx) * 0, o.ty, 6); centered('fx_rock', o.x, o.y, o.big ? 26 : 15, { rot: o.t * 12 }); return; }
  if (o.kind === 'seed') { centered('fx_seed', o.x, o.y, 18, { rot: o.t * 8 }); return; }
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.ang || 0);
  if (o.kind === 'quill') { ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.strokeStyle = '#f3e2c0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(10, 0); ctx.stroke(); }
  else if (o.kind === 'ember') { const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 10); g.addColorStop(0, '#fff4b0'); g.addColorStop(0.4, '#ffae3a'); g.addColorStop(1, 'rgba(240,90,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(240,106,34,0.5)'; ctx.beginPath(); ctx.ellipse(-9, 0, 9, 3.5, 0, 0, 7); ctx.fill(); }
  else if (o.kind === 'slime') { ctx.fillStyle = '#9fd36a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 7, 5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e4f7b8'; ctx.beginPath(); ctx.arc(-2, -1.5, 1.8, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawFx(L) {
  for (const f of G.fx) {
    const k = f.t / f.life;
    if (f.k === 'star') star(f.x + f.vx * f.t, f.y + f.vy * f.t + 60 * f.t * f.t, 5.5 * (1 - k * 0.6), GOLD, 1.2, f.t * 6);
    else if (f.k === 'poof') { const n = Math.min(3, Math.floor(k * 4)); centered('fx_smoke_' + n, f.x, f.y - k * 10, 30 + k * 18, { alpha: 1 - k }); }
    else if (f.k === 'dust') { const n = Math.min(3, Math.floor(k * 4)); centered('fx_dust_' + n, f.x, f.y - 6, 30 + k * 16, { alpha: 1 - k }); }
    else if (f.k === 'splashw') centered('fx_splash', f.x, f.y - 8, 26 + k * 14, { alpha: 1 - k });
    else if (f.k === 'seedpop') centered('fx_seedpop', f.x, f.y - 6, 30 + k * 10, { alpha: 1 - k });
    else if (f.k === 'gust') { ctx.save(); ctx.globalAlpha = (1 - k) * 0.55; ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + k * 0.6), 0, 7); ctx.stroke(); ctx.restore(); }
    else if (f.k === 'ring') { ctx.save(); ctx.globalAlpha = 1 - k; const g = ctx.createRadialGradient(f.x, f.y, f.r * k * 0.7, f.x, f.y, f.r * (0.3 + k * 0.7)); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.8, 'rgba(255,150,40,0.55)'); g.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + k * 0.7), 0, 7); ctx.fill(); ctx.restore(); }
    else if (f.k === 'croak') { ctx.save(); ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = f.col || '#b6e36a'; ctx.lineWidth = 4; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * Math.min(1, k * 1.3 + i * 0.2), 0, 7); ctx.stroke(); } ctx.restore(); }
    else if (f.k === 'whirl') { centered('fx_gust', f.x, f.y - 30, 70, { alpha: 1 - k, rot: f.t * 9 }); ctx.save(); ctx.globalAlpha = (1 - k) * 0.4; ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * k, 0, 7); ctx.stroke(); ctx.restore(); }
    else if (f.k === 'tongue') { const t = f.from; const mx = t.x + 14 * t.face, my = t.y - 28; const e = Math.sin(k * Math.PI); ctx.save(); ctx.strokeStyle = '#e86a8a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + (f.x - mx) * e, my + (f.y - my) * e); ctx.stroke(); ctx.restore(); }
    else if (f.k === 'swoop') { ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = 'rgba(255,248,236,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); f.list.forEach((p, i) => i ? ctx.lineTo(p.x, p.y - 30) : ctx.moveTo(p.x, p.y - 30)); ctx.stroke(); ctx.restore(); const p = f.list[Math.min(f.list.length - 1, Math.floor(k * f.list.length))]; if (p) centered('hero_thistle_flap_' + (Math.floor(G.t * 16) % 4), p.x, p.y - 40, 46); }
    else if (f.k === 'storm') { ctx.save(); ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < f.n; i++) { const a = i / f.n * Math.PI * 2; const r0 = f.r * k, r1 = r0 + 14; ctx.globalAlpha = 1 - k * 0.6; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.6); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1 * 0.6); ctx.stroke(); } ctx.restore(); }
    else if (f.k === 'healfx') centered('fx_heal', f.x, f.y - k * 20, 26, { alpha: 1 - k });
    else if (f.k === 'rise') { ctx.save(); ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4; ctx.font = font(f.small ? 12 : 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = INK; const y = f.y - k * 28; ctx.strokeText(f.s, f.x, y); ctx.fillStyle = f.col || CREAM; ctx.fillText(f.s, f.x, y); if (f.acorn) centered('acorn', f.x - ctx.measureText(f.s).width / 2 - 12, y, 18); ctx.restore(); }
  }
}
function updateFx(dt) { for (const f of G.fx) f.t += dt; G.fx = G.fx.filter((f) => f.t < f.life); }

// ---------- HUD: top plaques, side panel, hero moves ----------
function drawHUD(L) {
  const S = G.S, u = L.u;
  // top-left: lanterns, acorns, wave
  const ph = 40 * u; let x = L.ox + 10, y = L.oy + 8; if (L.oy < 4) y = 8;
  x += 16 * u; y += 4;
  const chip = (w, icon, ih, draw, shake) => { const sx = shake ? Math.sin(G.t * 60) * 4 * shake : 0; plaque(x + sx, y, w, ph, {}); draw(x + sx, y); const im = SPR[icon];
    if (im) { const s = ih * (shake ? 1 + shake * 0.25 : 1); const iw = s * im.width / im.height; ctx.drawImage(im, x + sx - iw * 0.45, y + ph / 2 - s / 2, iw, s); } x += w + 26 * u; };
  const lk = G.leakT > 0 ? G.leakT / 0.6 : 0;
  chip(104 * u, 'ui_heart', 44 * u, (cx, cy) => text(String(S.lives), cx + 60 * u, cy + ph / 2 + 1, 20 * u, lk ? '#c0392b' : INK), lk);
  chip(126 * u, 'ui_sack', 48 * u, (cx, cy) => text(String(S.cash), cx + 70 * u, cy + ph / 2 + 1, 20 * u, G.broke > 0 ? '#c0392b' : INK), G.broke > 0 ? G.broke : 0);
  chip(146 * u, 'ui_sign', 48 * u, (cx, cy) => text('WAVE ' + Math.max(1, S.wave) + ' / ' + S.mode.waves, cx + 82 * u, cy + ph / 2 + 1, 16 * u, INK));
  // boss bar
  const boss = S.foes.find((f) => f.boss && f.alive); if (boss) drawBossBar(L, boss);
  // hero moves (bottom-left)
  const h = S.hero; if (h && (h.st.storm || h.st.roll)) { const s = Math.round(70 * u); let hx = L.ox + 14, hy = Math.min(H, L.oy + L.bh) - s - 28 * u;
    const move = (id, ready, cd, max, icon, fn, label) => { arcadeButton(id, hx, hy, s, ready ? 'orange' : 'dark', icon, fn, label); if (!ready) { ctx.save(); ctx.fillStyle = 'rgba(40,16,40,0.5)'; ctx.beginPath(); ctx.moveTo(hx + s / 2, hy + s / 2); ctx.arc(hx + s / 2, hy + s / 2, s * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cd / max); ctx.fill(); ctx.restore(); } hx += s + 14 * u; };
    if (h.st.storm) move('storm', h.storm <= 0, h.storm, SIM.STORM_CD, ICON.storm, () => { if (SIM.heroStorm(S)) sfx('chime'); else sfx('back'); }, IS_TOUCH ? 'STORM' : G.padMode ? 'Y STORM' : 'F STORM');
    if (h.st.roll) move('hroll', h.roll <= 0, h.roll, SIM.ROLL_CD, ICON.roll, () => { if (SIM.heroRoll(S)) sfx('chime'); else sfx('back'); }, IS_TOUCH ? 'ROLL' : G.padMode ? 'RT ROLL' : 'G ROLL'); }
  drawPanel(L);
  // banners
  if (G.banner) { const b = G.banner; b.t += 0; const k = b.t; const a = k < 0.3 ? k / 0.3 : k > 2.4 ? Math.max(0, 1 - (k - 2.4) / 0.5) : 1; if (k > 2.9) G.banner = null; else { ctx.save(); ctx.globalAlpha = a; const cx = L.ox + L.bw / 2; outlined(b.s, cx, L.oy + L.bh * 0.3, 40 * u, GOLD, 'center', L.bw - 40); if (b.sub) outlined(b.sub, cx, L.oy + L.bh * 0.3 + 40 * u, 20 * u, CREAM); ctx.restore(); } }
  drawRibbon(L); drawCutin(L);
  if (G.help && S.state === 'build' && !G.menu) { const msg = IS_TOUCH ? 'Tap a defender on the right, then tap the grass beside the path to place it. Tap GO to send in the goblins.' : G.padMode ? 'LB / RB picks a defender, move the cursor, A places it. X sends the goblins.' : 'Click a defender on the right, then click the grass beside the path (keys 1-8). SPACE sends the goblins.';
    const w = Math.min(L.bw - 40, 620 * u); const bx = L.ox + L.bw / 2 - w / 2, by = L.oy + L.bh - 120 * u; plaque(bx, by, w, 70 * u, { inner: CREAM }); wrapText(msg, L.ox + L.bw / 2, by + 35 * u, w - 60, 15 * u); }
  // the pad / keyboard cursor
  if (G.cur.on && !G.menu) { const cx = G.cur.x, cy = G.cur.y; ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(6, 16); ctx.lineTo(11, 26); ctx.lineTo(15, 24); ctx.lineTo(10, 14); ctx.lineTo(18, 14); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
}
function heart(x, y, r, col) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, r * 0.9); ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
function wrapText2(s, x, y, maxW, px, col) { ctx.font = font(px, '700'); if (ctx.measureText(s).width <= maxW) return text(s, x, y, px, col, 'center', '700'); const words = s.split(' '); let a = '', i = 0; for (; i < words.length; i++) { const t = a ? a + ' ' + words[i] : words[i]; if (ctx.measureText(t).width > maxW && a) break; a = t; } text(a, x, y - px * 0.55, px, col, 'center', '700', maxW); text(words.slice(i).join(' '), x, y + px * 0.6, px, col, 'center', '700', maxW); }
function wrapText(s, x, y, maxW, px, col) { ctx.font = font(px); const words = s.split(' '); const lines = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; } lines.push(line); lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * px * 1.25, px, col || INK)); }

function drawPanel(L) {
  const S = G.S, u = L.u, x0 = L.px, w = L.PW;
  ctx.save(); const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#5a3322'); g.addColorStop(1, '#6b3f2a'); ctx.fillStyle = g; ctx.fillRect(x0, 0, w, H); ctx.fillStyle = INK; ctx.fillRect(x0, 0, 3, H); ctx.restore();
  // bottom buttons: GO / speed and pause
  const bs = Math.round(clamp(w * 0.38, 56, 92)); const by = H - bs - 26 * Math.max(0.8, u);
  const goLbl = S.state === 'build' ? 'GO!' : 'SPEED x' + G.speed; arcadeButton('go', x0 + w * 0.3 - bs / 2, by, bs, S.state === 'build' ? 'green' : 'orange', S.state === 'build' ? ICON.play : ICON.fast, goButton, goLbl + (IS_TOUCH ? '' : G.padMode ? ' (X)' : ' (SPACE)'));
  arcadeButton('pause', x0 + w * 0.78 - bs * 0.35, by + bs * 0.15, Math.round(bs * 0.7), 'dark', ICON.pause, openPause);
  if (G.sel) return drawUpgrades(L, by);
  // shop grid
  outlined('DEFENDERS', x0 + w / 2, 22 * u, 17 * u, GOLD);
  const list = shopList(); const cols = 2, gap = 6, top = 38 * u, cw = (w - 16 - gap) / cols; const rows = Math.ceil(list.length / cols);
  const pvH = SIM.peekWave(S) ? Math.round(clamp((by - top) * 0.17, 46, 86 * u)) : 0; const ch = Math.min(cw * 1.08, (by - top - 22 - pvH - (pvH ? 8 : 0)) / rows - gap);
  if (pvH) drawWavePreview(L, x0 + 8, by - pvH - 22 * Math.max(0.8, u), w - 16, pvH);
  list.forEach((k, i) => { const cx = x0 + 8 + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (ch + gap); const cost = SIM.costOf(S, k); const placed = k === 'bristle' && S.hero; const ok = S.cash >= cost && !placed; const sel = G.placing === k;
    const st = k === 'bristle' ? HERO : TOWERS[k]; plaque(cx, cy, cw, ch, { sel, inner: k === 'bristle' ? '#ffe9b8' : '#f3e2c0' });
    const pic = towerPic(k); if (ch < 72) { // short screens (phones): picture + price only
      if (ok) sprite(pic, cx + cw / 2, cy + ch * 0.72, ch * 0.56); else spriteImg(greySprite(pic), cx + cw / 2, cy + ch * 0.72, ch * 0.56, 0.9);
      if (placed) text('PLACED', cx + cw / 2, cy + ch * 0.82, Math.min(11 * u, ch * 0.16), INK); else { centered('acorn', cx + cw * 0.28, cy + ch * 0.82, ch * 0.18); text(String(cost), cx + cw * 0.6, cy + ch * 0.83, Math.min(13 * u, ch * 0.2), ok ? INK : '#9a3a2a'); }
      G.buttons.push({ id: 'shop' + k, shop: k, x: cx, y: cy, w: cw, h: ch, fn: () => { if (G.placing === k) { G.placing = null; sfx('back'); } else pickShop(k); } }); return; }
    const sh = ch * 0.4; if (ok) sprite(pic, cx + cw / 2, cy + ch * 0.6, sh); else spriteImg(greySprite(pic), cx + cw / 2, cy + ch * 0.6, sh, 0.9);
    text(st.name.toUpperCase(), cx + cw / 2, cy + ch * 0.2, Math.min(11 * u, ch * 0.1, cw * 0.11), ok ? '#6b3f2a' : '#7a6a5a', 'center', '800', cw - 34);
    ctx.save(); if (!ok) ctx.globalAlpha = 0.7; if (!placed) centered('acorn', cx + cw * 0.32, cy + ch * 0.69, ch * 0.12); if (placed) text('PLACED', cx + cw / 2, cy + ch * 0.69, Math.min(11 * u, ch * 0.11), INK); else text(String(cost), cx + cw * 0.58, cy + ch * 0.69, Math.min(13 * u, ch * 0.12), G.broke > 0 && G.brokeK === k ? '#c0392b' : ok ? INK : '#9a3a2a'); ctx.restore();
    text(ROLE[k] || '', cx + cw / 2, cy + ch * 0.81, Math.min(9.5 * u, ch * 0.09, cw * 0.095), '#5a3a2a', 'center', '700', cw - 26);
    text(String(i + 1), cx + 15, cy + ch * 0.2, 9 * u, 'rgba(58,31,61,0.45)');

    G.buttons.push({ id: 'shop' + k, shop: k, x: cx, y: cy, w: cw, h: ch, fn: () => { if (G.placing === k) { G.placing = null; sfx('back'); } else pickShop(k); } });
    if (G.hoverShop === k) G.hoverShopRect = [cx, cy, cw, ch]; });
  // tip for the hovered / chosen defender
  const tipK = G.tipK || G.placing || (G.ptr.x > x0 && !IS_TOUCH ? hoverShopKey() : null);
  if (tipK) { const st = tipK === 'bristle' ? HERO : TOWERS[tipK]; const tw = Math.min(L.px - 20, 320 * u), th = 124 * u; const tx = x0 - tw - 10, ty = 50 * u; plaque(tx, ty, tw, th, { inner: CREAM }); text(st.name.toUpperCase() + ' · ' + st.title, tx + tw / 2, ty + 26 * u, 15 * u, '#6b3f2a', 'center', '800', tw - 40); wrapText(st.blurb, tx + tw / 2, ty + 56 * u, tw - 44, 13 * u);
    const facts = ['Reach ' + Math.round(st.range), 'Power ' + st.dmg, (1 / st.rate).toFixed(1) + ' hits/s']; text(facts.join('  ·  '), tx + tw / 2, ty + 84 * u, 12 * u, '#3a6a2a', 'center', '800', tw - 30);
    const tags = [st.air ? 'Hits fliers' : 'Ground only', st.see ? 'Sees sneaks' : null, st.splash ? 'Splash' : null, st.slow ? 'Slows' : null, st.burn ? 'Burns' : null].filter(Boolean); text(tags.join(' · '), tx + tw / 2, ty + 104 * u, 11 * u, '#6a4a3a', 'center', '700', tw - 30); }
}
function hoverShopKey() { for (const b of G.buttons) if (b.shop && G.ptr.x >= b.x && G.ptr.x <= b.x + b.w && G.ptr.y >= b.y && G.ptr.y <= b.y + b.h) return b.shop; return null; }
function drawUpgrades(L, by) {
  const S = G.S, t = G.sel, u = L.u, x0 = L.px, w = L.PW; const st = t.k === 'bristle' ? HERO : TOWERS[t.k];
  let y = 10 * u;
  arcadeButton('close', x0 + w - 44 * u, y, Math.round(36 * u), 'dark', (k) => { ctx.beginPath(); ctx.moveTo(-k * 0.7, -k * 0.7); ctx.lineTo(k * 0.7, k * 0.7); ctx.moveTo(k * 0.7, -k * 0.7); ctx.lineTo(-k * 0.7, k * 0.7); ctx.stroke(); }, () => { G.sel = null; sfx('back'); });
  sprite(towerPic(t.k), x0 + 40 * u, y + 62 * u, 56 * u); outlined(st.name.toUpperCase(), x0 + 76 * u, y + 22 * u, 17 * u, GOLD, 'left', w - 120 * u); text(st.title, x0 + 76 * u, y + 44 * u, 12 * u, CREAM, 'left'); text('Stopped ' + t.kills, x0 + 76 * u, y + 62 * u, 12 * u, '#e8d3b0', 'left');
  y += 78 * u;
  // target mode
  const tw = w - 16; plaque(x0 + 8, y, tw, 34 * u, {}); text('TARGET: ' + t.target.toUpperCase() + (IS_TOUCH ? '' : G.padMode ? '  (VIEW)' : '  (TAB)'), x0 + w / 2, y + 17 * u, 13 * u, INK);
  G.buttons.push({ id: 'target', x: x0 + 8, y, w: tw, h: 34 * u, fn: () => { SIM.cycleTarget(t); sfx('tick'); } }); y += 42 * u;
  if (t.k === 'bristle') { // hero: level and moves
    const nx = HERO.xpTo[t.lvl + 1]; plaque(x0 + 8, y, tw, 74 * u, {}); text('LEVEL ' + t.lvl + (t.lvl < 10 ? '' : ' (MAX)'), x0 + w / 2, y + 18 * u, 16 * u);
    if (nx) { const k = clamp((t.xp - HERO.xpTo[t.lvl]) / (nx - HERO.xpTo[t.lvl] || 1), 0, 1); ctx.fillStyle = '#c9b38a'; ctx.fillRect(x0 + 20, y + 32 * u, tw - 24, 9 * u); ctx.fillStyle = GOLD; ctx.fillRect(x0 + 20, y + 32 * u, (tw - 24) * k, 9 * u); }
    const nl = HERO.levels[t.lvl + 1]; text(nl ? 'Next: ' + nl.d : 'Fully grown!', x0 + w / 2, y + 56 * u, 12 * u, '#6a4a3a', 'center', '800', tw - 16); y += 82 * u;
  } else for (let p = 0; p < 2; p++) {
    const tier = t.up[p], nxt = st.paths[p][tier]; const can = SIM.canUp(S, t, p); const c = SIM.upCost(S, t, p); const afford = c != null && S.cash >= c; const bh = Math.min(108 * u, (by - y - 70 * u) / 2 - 8 * u);
    plaque(x0 + 8, y, tw, bh, { inner: can && afford ? '#fff1d6' : '#d9c8a6' });
    const ic = SPR['up_' + (UPICON[t.k] || [14, 14])[p]]; const isz = Math.min(40 * u, bh * 0.4); const ix = x0 + 8 + 12 + isz / 2, iy = y + bh * 0.42;
    if (ic) { const im = can ? ic : greySprite('up_' + (UPICON[t.k] || [14, 14])[p]); ctx.drawImage(im, ix - isz / 2, iy - isz / 2, isz, isz); }
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(ix - 12 * u + i * 12 * u, y + bh * 0.78, 4.5 * u, 0, 7); ctx.fillStyle = i < tier ? GOLD : 'rgba(58,31,61,0.2)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
    const tx2 = x0 + 8 + 16 * u + isz, tw2 = x0 + 8 + tw - 16 - tx2, cx2 = tx2 + tw2 / 2;
    text(IS_TOUCH ? '' : G.padMode ? '' : (p ? '.' : ','), x0 + w - 18, y + 12 * u, 12 * u, 'rgba(58,31,61,0.4)');
    if (nxt && can) { text(nxt.n.toUpperCase(), cx2, y + bh * 0.22, Math.min(12 * u, bh * 0.12), INK, 'center', '800', tw2); wrapText2(nxt.d, cx2, y + bh * 0.38, tw2, Math.min(10 * u, bh * 0.1), '#6a4a3a');
      const nb = statBars(t, p, tx2, y + bh * 0.58, tw2, Math.min(u, bh / 100));
      const cyy = y + bh * (nb > 1 ? 0.84 : nb ? 0.78 : 0.72); centered('acorn', cx2 - 22 * u, cyy, 15 * u); text(String(c), cx2 + 6 * u, cyy + 1, 14 * u, afford ? '#2f6a2a' : '#c0392b');
      G.buttons.push({ id: 'up' + p, x: x0 + 8, y, w: tw, h: bh, fn: () => doUpgrade(t, p) }); }
    else if (tier >= 3) { outlined('TOP UPGRADE!', cx2, y + bh * 0.48, 14 * u, GOLD, 'center', tw2); }
    else { const lk = SPR.ui_lock; if (lk) spriteImg(lk, cx2, y + bh * 0.62, bh * 0.42); text(nxt ? nxt.n.toUpperCase() : 'PATH CLOSED', cx2, y + bh * 0.22, Math.min(12 * u, bh * 0.12), '#8a7a6a', 'center', '800', tw2); text('Other path is past tier 2', cx2, y + bh * 0.8, Math.min(9.5 * u, bh * 0.095), '#7a5a4a', 'center', '700', tw2); }
    y += bh + 8 * u;
  }
  // sell
  const sh = 40 * u; const sy = Math.min(y, by - sh - 14); plaque(x0 + 8, sy, tw, sh, { wood: '#7a2a2a', inner: '#f6c9b0' }); text('SELL  +' + SIM.sellValue(t) + (IS_TOUCH || G.padMode ? '' : '  (X)'), x0 + w / 2, sy + sh / 2, 14 * u, '#7a2a2a');
  G.buttons.push({ id: 'sell', x: x0 + 8, y: sy, w: tw, h: sh, fn: () => doSell(t) });
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  pollPad(dt); moveCursor(dt);
  if (PTR.down && PTR.btn && PTR.fromShop && !G.dragPlace && G.t - (PTR.downT || 0) > 0.45) { PTR.longTip = true; G.tipK = PTR.fromShop; G.pressed = null; }
  if (G.scene === 'play' && G.S) {
    if (!G.menu) { G.acc += dt * G.speed; let n = 0; while (G.acc >= 1 / 60 && n < 10) { SIM.step(G.S, 1 / 60); eventsToFx(); G.acc -= 1 / 60; n++; } if (n >= 10) G.acc = 0;
      if (G.S.state === 'build' && G.S.auto && G.S.wave > 0 && !G.menu) SIM.startWave(G.S); updateFx(dt); }
    lifeStep(dt, G.S.map);
    G.shake = Math.max(0, G.shake - dt); G.leakT = Math.max(0, (G.leakT || 0) - dt); G.broke = Math.max(0, (G.broke || 0) - dt);
    if (G.banner) G.banner.t += dt; if (G.waveMsg) G.waveMsg.t += dt; if (G.cutin) G.cutin.t += dt;
    if (G.sel && !G.S.towers.includes(G.sel)) G.sel = null;
  }
  render();
  requestAnimationFrame(frame);
}
function render() {
  G.buttons = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.scene === 'title') { if (window.FSB) FSB.menu(); drawTitleV5(); return; } // full screen button, top right, on the title
  if (G.scene === 'hall') { drawHall(); return; }
  if (G.scene === 'options') { drawOptions(); return; }
  if (G.scene === 'maps') { drawMaps(); return; }
  const L = layout(); ctx.save(); if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 12, (Math.random() - 0.5) * G.shake * 12); drawBoard(L); ctx.restore(); drawHUD(L);
  if (G.menu) { if (G.menu.kind === 'result') drawResult(); else drawMenu(); }
}

// test hooks
window.__hh.ribbon = () => waveRibbon(layout(), G.S.wave, 160);
window.__hh.start = (m, d) => startGame(m || 0, d || 0);
window.__hh.press = press;
window.__hh.tap = tapAt;
window.__hh.layout = () => layout();

// ---------- boot ----------
resize(); setMuted(!SAVE.sound); AU.musicOn = SAVE.music; applyLife();
loadSprites(window.HH_SPRITES || {}, () => { G.loaded = true; outlineAll(); });
// thick ink outline around every character so they read on the busy painted maps (made once at load)
function outlineAll() {
  for (const k of Object.keys(SPR)) { if (!/^(foe_|hero_)/.test(k)) continue; const im = SPR[k]; const r = Math.max(3, Math.round(im.height / 30)); const c = document.createElement('canvas'); c.width = im.width + r * 2; c.height = im.height + r * 2; const x = c.getContext('2d');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.drawImage(im, r + Math.cos(a) * r, r + Math.sin(a) * r); }
    x.globalCompositeOperation = 'source-in'; x.fillStyle = /^foe_/.test(k) ? '#2a1020' : '#3a1f3d'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; x.drawImage(im, r, r); SPR[k] = c; }
}
if (params.has('map')) startGame(clamp(+params.get('map') || 0, 0, MAPS.length - 1), clamp(+params.get('mode') || 0, 0, 2));
requestAnimationFrame(frame);
