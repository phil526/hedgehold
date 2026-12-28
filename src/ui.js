// HEDGEHOLD v5 UI: painted plaques and buttons (ChatGPT UI kit), title menu, Hall of Heroes, options, board locks,
// next-wave preview, upgrade icons + stat bars, boss cut-in, wave ribbon + acorn shower, storybook results.
const ROLE = { bristle: 'Hero: levels up', cobble: 'Splash vs crowds', puff: 'Blows raiders back', shellby: 'Slows raiders', burrow: 'Bonks, digs acorns', wick: 'Burns groups', lily: 'Tongue, hits fliers', thistle: 'Sees sneaks + fliers' };
// upgrade badge per defender path (index into the painted icon sheet, up_0..up_15)
const UPICON = { cobble: [0, 1], puff: [2, 3], wick: [4, 5], thistle: [7, 6], burrow: [8, 9], lily: [10, 11], shellby: [12, 13] };
const BOSS_THEME = { // boss bar colours: fill, frame inner, light
  tollmaw: ['#e0a03a', '#3a2410', '#ffd27a'], frostqueen: ['#7ccbf0', '#16324a', '#d8f2ff'], boghag: ['#8fbf4a', '#1f3018', '#d4ef9a'],
  tinker: ['#c98a3a', '#33261a', '#f0c27a'], kite: ['#e86a6a', '#2a1a3a', '#ffc2b0'] };

// ---- painted pieces ----
function slice9(im, x, y, w, h, sc, c) { // nine-slice: sc = corner in the source, c = corner on screen
  const iw = im.width, ih = im.height; const sx = [0, sc, iw - sc, iw], sy = [0, sc, ih - sc, ih]; const dx = [x, x + c, x + w - c, x + w], dy = [y, y + c, y + h - c, y + h];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const sw = sx[i + 1] - sx[i], sh = sy[j + 1] - sy[j], dw = dx[i + 1] - dx[i], dh = dy[j + 1] - dy[j]; if (sw > 0 && sh > 0 && dw > 0 && dh > 0) ctx.drawImage(im, sx[i], sy[j], sw, sh, dx[i], dy[j], dw + 0.5, dh + 0.5); }
}
function slice3(im, x, y, w, h, cap) { // three-slice along x (caps keep their shape)
  const iw = im.width, ih = im.height; const c = Math.min(w / 2, h * cap / ih);
  ctx.drawImage(im, 0, 0, cap, ih, x, y, c, h); ctx.drawImage(im, cap, 0, iw - cap * 2, ih, x + c - 0.5, y, w - c * 2 + 1, h); ctx.drawImage(im, iw - cap, 0, cap, ih, x + w - c, y, c, h);
}
const isDark = (c) => { if (!c || c[0] !== '#') return false; const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110; };
function paintedPlaque(x, y, w, h, o) {
  const im = SPR.ui_plaque; if (!im || o.vector || isDark(o.inner)) return false;
  ctx.save(); if (o.sel) { ctx.shadowColor = 'rgba(245,197,66,0.95)'; ctx.shadowBlur = 16; }
  slice9(im, x, y, w, h, 52, Math.min(h * 0.3, w * 0.25, 24)); ctx.restore();
  if (o.inner && o.inner !== '#f3e2c0' && o.inner !== CREAM) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = o.inner; const p = Math.min(h * 0.18, 14); ctx.beginPath(); ctx.roundRect(x + p, y + p, w - p * 2, h - p * 2, 6); ctx.fill(); ctx.restore(); }
  if (o.sel) { ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, Math.min(16, h * 0.3)); ctx.stroke(); ctx.restore(); }
  return true;
}
function woodButton(id, x, y, w, h, label, fn, o) {
  o = o || {}; const down = G.pressed === id; const sel = o.sel; const im = SPR.ui_button;
  ctx.save(); if (sel) { ctx.shadowColor = 'rgba(245,197,66,0.95)'; ctx.shadowBlur = 18; }
  const dy = down ? 2 : 0; if (im) slice3(im, x, y + dy, w, h, 70); else plaque(x, y + dy, w, h, { sel, vector: true }); ctx.restore();
  if (sel) { ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.roundRect(x - 2, y - 2 + dy, w + 4, h + 4, h / 2); ctx.stroke(); ctx.restore(); }
  if (o.disabled) { ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#2a1528'; ctx.beginPath(); ctx.roundRect(x + 4, y + 4 + dy, w - 8, h - 8, h / 2); ctx.fill(); ctx.restore(); }
  outlined(label, x + w / 2, y + h / 2 + dy + 1, o.px || h * 0.36, sel ? GOLD : CREAM, 'center', w - h * 0.9);
  if (o.sub) text(o.sub, x + w / 2, y + h + 11, Math.max(10, h * 0.22), CREAM);
  G.buttons.push({ id, x, y, w, h, fn });
}
const GREY = {};
function greySprite(name) { // a washed-out copy of a sprite for "can't afford" / locked
  if (GREY[name]) return GREY[name]; const im = SPR[name]; if (!im) return null;
  try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); const a = d.data;
    for (let i = 0; i < a.length; i += 4) { const l = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; a[i] = a[i + 1] = a[i + 2] = l * 0.62 + 22; } x.putImageData(d, 0, 0); GREY[name] = c; } catch (e) { GREY[name] = im; }
  return GREY[name];
}
function spriteImg(im, x, y, h, alpha) { if (!im) return; const w = h * im.width / im.height; ctx.save(); if (alpha != null) ctx.globalAlpha = alpha; ctx.drawImage(im, x - w / 2, y - h, w, h); ctx.restore(); }
function foePic(k) { const F = FOES[k]; for (const n of ['foe_' + F.art + '_n', 'foe_' + F.art + '_idle_0', 'foe_' + F.art + '_run_0', 'foe_' + F.art]) if (SPR[n]) return n; return null; }

// ---- title: painted logo, living line-up, a goblin scout, a real menu ----
// Played from the Trocadero Arcade website (phil526.github.io): the title and pause menus then offer
// BACK TO ARCADE, which opens the arcade's home page. Hidden on the Claude link and elsewhere (?arcade shows it anywhere).
const ARCADE = /^(phil526\.github\.io|(www\.)?trocaderoarcade\.com)$/.test(location.hostname) || new URLSearchParams(location.search).has('arcade');
const goToArcade = () => { setTimeout(() => { location.href = (/trocaderoarcade\.com$/.test(location.hostname) ? location.origin + '/' : 'https://www.trocaderoarcade.com/'); }, 200); };
const TITLE_CAST = ['cobble', 'puff', 'shellby', 'burrow', 'bristle', 'wick', 'lily', 'thistle'];
function titleItems() {
  const run = SAVE.run && MAPS[SAVE.run.mapI] ? SAVE.run : null; const out = [['PLAY', () => { sfx('chime'); toMaps(); }]];
  if (run) out.push(['CONTINUE', () => { sfx('chime'); continueRun(); }, MAPS[run.mapI].name + ' · ' + MODES[run.modeI].name + ' · wave ' + (run.wave + 1)]);
  out.push(['HALL OF HEROES', () => { sfx('chime'); G.scene = 'hall'; }]); out.push(['OPTIONS', () => { sfx('chime'); G.scene = 'options'; G.optSel = 0; }]);
  if (ARCADE) out.push(['BACK TO ARCADE', () => { sfx('chime'); goToArcade(); }]); return out;
}
function titlePress(btn) {
  const it = titleItems(); G.tsel = clamp(G.tsel || 0, 0, it.length - 1);
  if (btn === 'up') { G.tsel = (G.tsel + it.length - 1) % it.length; sfx('tick'); } else if (btn === 'down') { G.tsel = (G.tsel + 1) % it.length; sfx('tick'); }
  else if (btn === 'a' || btn === 'x' || btn === 'start') it[G.tsel][1]();
}
function drawTitleV5() {
  const u = clamp(Math.min(W / 1100, H / 650), 0.5, 1.5); cover(MAPS[G.mapSel || 0].img, 0.22 + 0.04 * Math.sin(G.t)); vignette();
  // logo
  const lg = SPR.ui_logo; const lw = Math.min(W * 0.62, 700 * u, H * 0.34 * 947 / 340); const lh = lg ? lw * lg.height / lg.width : 0; const ly = H * 0.03 + Math.sin(G.t * 1.4) * 3 * u;
  if (lg) { ctx.save(); ctx.translate(W / 2, ly + lh / 2); ctx.rotate(Math.sin(G.t * 0.9) * 0.008); ctx.drawImage(lg, -lw / 2, -lh / 2, lw, lh); ctx.restore(); } else outlined('HEDGEHOLD', W / 2, H * 0.2, 96 * u, GOLD);
  outlined('Hold the lane. Stop the goblin raid!', W / 2, ly + lh + 16 * u, 19 * u, CREAM);
  // the line-up does its idle moves
  const gy = H * 0.92, step = Math.min(120 * u, W / 9); const T = G.title || (G.title = { scout: -0.15, popT: -1, thrower: 0, rock: null, next: 2 + Math.random() * 2, ko: null });
  TITLE_CAST.forEach((k, i) => { const x = W / 2 + (i - 3.5) * step; const big = k === 'bristle'; const busy = T.thrower === i && T.popT >= 0 && T.popT < 0.6;
    const fake = { anim: busy ? 0.3 : 0, id: i * 3 }; let name = TPOSE[k](fake); if (k === 'puff' && !busy) name = 'hero_puff_idle_' + (Math.floor(G.t * 4) % 4);
    const hop = k === 'puff' ? Math.abs(Math.sin(G.t * 3)) * 10 * u : k === 'lily' ? Math.max(0, Math.sin(G.t * 1.7 + 1)) * 8 * u : 0;
    const fl = k === 'wick' ? 1 + Math.sin(G.t * 9) * 0.03 : 1; const air = k === 'thistle' ? 6 * u + Math.sin(G.t * 2) * 4 * u : 0;
    shadow(x, gy, 30 * u * (big ? 1.3 : 1)); sprite(name, x, gy - hop - air, (big ? 112 : 84) * u * fl); T['x' + i] = x; });
  // a goblin scout sneaks along the bottom; every few seconds a defender pops it
  const sx = T.scout * W, sy = H * 0.985; const dt = 1 / 60;
  if (!T.ko) { T.scout += dt * 0.045; T.next -= dt; if (T.scout > 1.12) T.scout = -0.12;
    if (T.next <= 0 && T.scout > 0.08 && T.scout < 0.92 && !T.rock) { let best = 0, bd = 1e9; TITLE_CAST.forEach((k, i) => { const d = Math.abs(T['x' + i] - sx); if (d < bd && k !== 'bristle') { bd = d; best = i; } }); T.thrower = best; T.popT = 0; T.rock = { x0: T['x' + best], y0: gy - 60 * u, t: 0 }; sfx('twang'); } }
  if (T.popT >= 0) T.popT += dt;
  if (T.rock) { const r = T.rock; r.t += dt * 2.2; const k = Math.min(1, r.t); const tx = sx + 50 * u * k, ty = sy - 20 * u; const x = lerp(r.x0, tx, k), y = lerp(r.y0, ty, k) - Math.sin(k * Math.PI) * 120 * u;
    const shot = { cobble: 'fx_rock', thistle: 'fx_seed' }[TITLE_CAST[T.thrower]] || 'fx_rock'; centered(shot, x, y, 22 * u, { rot: r.t * 10 });
    if (k >= 1) { T.rock = null; T.ko = { t: 0, x: sx, y: sy }; sfx('goblin'); sfx('coin'); } }
  if (T.ko) { const k = T.ko.t / 0.7; T.ko.t += dt; sprite(SPR.foe_goblin_ko ? 'foe_goblin_ko' : 'foe_goblin_n', T.ko.x, T.ko.y - Math.sin(k * Math.PI) * 30 * u, 54 * u, { flip: true, alpha: 1 - k * k });
    centered('fx_smoke_' + Math.min(3, Math.floor(k * 4)), T.ko.x, T.ko.y - 30 * u, 50 * u, { alpha: 1 - k }); for (let i = 0; i < 4; i++) star(T.ko.x + Math.cos(i * 1.6) * 40 * k * u, T.ko.y - 40 * u - Math.sin(i * 1.6) * 30 * k * u, 6 * u, GOLD, 1.2, k * 5);
    if (k >= 1) { T.ko = null; T.scout = -0.12; T.next = 3 + Math.random() * 3; } }
  else if (T.scout > -0.1 && T.scout < 1.1) sprite('foe_goblin_run_' + (Math.floor(G.t * 7) % 2), sx, sy, 54 * u, { flip: true });
  // menu
  const it = titleItems(); G.tsel = clamp(G.tsel || 0, 0, it.length - 1); const bw = Math.min(320 * u, W * 0.6), bh = Math.round(clamp(42 * u, 34, 56)), gap = 9 * u;
  const total = it.reduce((a, q) => a + bh + gap + (q[2] ? 13 * u : 0), -gap); const top = ly + lh + 34 * u, bottom = gy - 112 * u; let by = Math.max(top, Math.min(H * 0.38, bottom - total));
  it.forEach((q, i) => { const sel = i === G.tsel && (G.padMode || !IS_TOUCH); woodButton('t' + i, W / 2 - bw / 2, by, bw, bh, q[0], () => { G.tsel = i; q[1](); }, { sel, sub: q[2] }); by += bh + gap + (q[2] ? 13 * u : 0); });
  if (!IS_TOUCH) text(G.padMode ? 'D-PAD: CHOOSE   A: OK' : 'ARROWS: CHOOSE   ENTER: OK', W / 2, H - 10 * u, 11 * u, 'rgba(255,241,214,0.75)');
  text(VERSION, W - 30, H - 14, 12, 'rgba(255,241,214,0.6)');
}
function continueRun() { const r = SAVE.run; if (!r) return toMaps(); const S = SIM.restore(r); G.S = S; G.mapSel = r.mapI; G.modeSel = r.modeI; S.auto = SAVE.auto; G.scene = 'play'; G.sel = null; G.placing = null; G.fx = []; G.speed = 1; G.menu = null; G.acc = 0; G.help = false;
  G.banner = { s: S.map.name.toUpperCase(), sub: 'Carry on from wave ' + (S.wave + 1), t: 0 }; G.cutin = null; G.shower = []; musicPlay(S.map.music); }

// ---- Hall of Heroes ----
function hallPress(btn) { if (btn === 'b' || btn === 'a' || btn === 'start') { sfx('back'); toTitle(); } }
function drawHall() {
  const u = clamp(Math.min(W / 1100, H / 650), 0.5, 1.4); cover(MAPS[G.mapSel || 0].img, 0.55); vignette();
  outlined('HALL OF HEROES', W / 2, 40 * u, 34 * u, GOLD);
  const bk = SPR.ui_book; const bw = Math.min(W - 40, 1000 * u), bh = Math.min(H - 130 * u, bw * 0.5); const bx = W / 2 - bw / 2, by = 72 * u;
  if (bk) ctx.drawImage(bk, bx, by, bw, bh); else plaque(bx, by, bw, bh, {});
  const pw = bw * 0.34, lx = bx + bw * 0.12, rx = bx + bw * 0.545, top = by + bh * 0.12; const rowH = (bh * 0.62) / MAPS.length;
  // left page: medals per board
  text('MEDALS', lx + pw / 2, top + 4, 17 * u, '#6b3f2a');
  MAPS.forEach((m, i) => { const y = top + 26 * u + i * rowH; text(m.name, lx + 4, y + rowH * 0.32, 15 * u, INK, 'left'); MODES.forEach((md, j) => { const key = m.key + '-' + md.key; const got = SAVE.medals[key]; const mx = lx + pw * 0.2 + j * pw * 0.3, my = y + rowH * 0.92;
    const im = SPR['ui_medal_' + j]; const mh = Math.min(rowH * 0.55, 46 * u); if (im) spriteImg(got ? im : greySprite('ui_medal_' + j), mx, my, mh, got ? 1 : 0.35); text(SAVE.best[key] ? 'wave ' + SAVE.best[key] : '-', mx + mh * 0.55, my - mh * 0.45, 11 * u, '#6a4a3a', 'left'); }); });
  // right page: totals and favourite defender
  text('YOUR RECORD', rx + pw / 2, top + 4, 17 * u, '#6b3f2a');
  const medals = Object.keys(SAVE.medals).filter((k) => SAVE.medals[k]).length; const placed = SAVE.placed || {}; const fav = Object.keys(placed).sort((a, b) => placed[b] - placed[a])[0];
  const lines = [['Games played', SAVE.played || 0], ['Raiders stopped', SAVE.kills || 0], ['Bosses beaten', SAVE.bosses || 0], ['Medals', medals + ' / ' + MAPS.length * 3], ['Best stars', SAVE.starsTotal ? SAVE.starsTotal : 0]];
  lines.forEach((l, i) => { const y = top + 34 * u + i * 26 * u; text(l[0], rx + 6, y, 14 * u, INK, 'left'); text(String(l[1]), rx + pw - 6, y, 15 * u, '#6b3f2a', 'right'); });
  if (fav) { const y = top + 34 * u + lines.length * 26 * u + 16 * u; const st = fav === 'bristle' ? HERO : TOWERS[fav]; if (st) { text('Favourite: ' + st.name + ' (' + placed[fav] + ' placed)', rx + pw / 2, y, 13 * u, INK); sprite(towerPic(fav), rx + pw / 2, Math.min(by + bh * 0.9, y + 80 * u), Math.min(70 * u, by + bh * 0.9 - y - 14 * u)); } }
  woodButton('hback', W / 2 - 110 * u, Math.min(H - 54 * u, by + bh + 10 * u), 220 * u, 44 * u, 'BACK', () => { sfx('back'); toTitle(); }, { sel: G.padMode || !IS_TOUCH });
}

// ---- options ----
function optItems() { return [
  ['SOUND: ' + (SAVE.sound ? 'ON' : 'OFF'), () => { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }],
  ['MUSIC: ' + (SAVE.music ? 'ON' : 'OFF'), () => { SAVE.music = !SAVE.music; setMusicOn(SAVE.music); save(); }],
  ['AUTO-START WAVES: ' + (SAVE.auto ? 'ON' : 'OFF'), () => { SAVE.auto = !SAVE.auto; save(); }],
  ['BOARD LIFE: ' + ['FULL', 'LIGHT', 'OFF'][SAVE.life || 0], () => { SAVE.life = ((SAVE.life || 0) + 1) % 3; applyLife(); save(); }],
  ['BACK', () => toTitle()]]; }
function applyLife() { const l = SAVE.life || 0; LIFE.off = l === 2 || /[?&]nolife/.test(location.search); if (l === 1) LIFE.lite = true; else if (l === 0 && !/[?&]lite/.test(location.search)) LIFE.lite = false; }
function optPress(btn) { const it = optItems(); G.optSel = clamp(G.optSel || 0, 0, it.length - 1);
  if (btn === 'up') { G.optSel = (G.optSel + it.length - 1) % it.length; sfx('tick'); } else if (btn === 'down') { G.optSel = (G.optSel + 1) % it.length; sfx('tick'); }
  else if (btn === 'a' || btn === 'x') { sfx('chime'); it[G.optSel][1](); } else if (btn === 'b' || btn === 'start') { sfx('back'); toTitle(); } }
function drawOptions() {
  const u = clamp(Math.min(W / 1100, H / 650), 0.5, 1.4); cover(MAPS[G.mapSel || 0].img, 0.55); vignette(); outlined('OPTIONS', W / 2, 44 * u, 34 * u, GOLD);
  const it = optItems(); const bw = Math.min(420 * u, W - 40), bh = Math.round(clamp(50 * u, 38, 62)); const y0 = Math.max(80 * u, H / 2 - it.length * (bh + 12 * u) / 2);
  it.forEach((q, i) => woodButton('o' + i, W / 2 - bw / 2, y0 + i * (bh + 12 * u), bw, bh, q[0], () => { G.optSel = i; sfx('chime'); q[1](); }, { sel: i === G.optSel && (G.padMode || !IS_TOUCH), px: bh * 0.33 }));
  text('Board life = moving grass, birds and creatures. Use LIGHT or OFF on slow devices.', W / 2, Math.min(H - 20 * u, y0 + it.length * (bh + 12 * u) + 16 * u), 13 * u, CREAM);
}

// ---- board lock ----
function mapLocked(i) { if (params.has('unlock')) return false; const m = MAPS[i]; if (m.key !== 'hollow') return false;
  const any = (k) => MODES.some((md) => SAVE.medals[k + '-' + md.key] || SAVE.best[k + '-' + md.key]); return !MODES.some((md) => SAVE.medals['meadow-' + md.key]) && !any('hollow'); }

// ---- next-wave preview (side panel, above GO) ----
function drawWavePreview(L, x, y, w, h) {
  const S = G.S; const pv = SIM.peekWave(S); if (!pv) return; const u = L.u;
  paintedPlaque(x, y, w, h, { inner: '#fff1d6' }) || plaque(x, y, w, h, { inner: CREAM });
  text((S.state === 'build' ? 'NEXT: WAVE ' : 'THEN: WAVE ') + pv.n, x + w / 2, y + h * 0.25, Math.min(12 * u, h * 0.15), '#6b3f2a');
  const list = pv.list.slice(0, pv.boss ? 3 : 4); if (pv.boss) list.push({ k: pv.boss, n: 1, boss: true });
  const cw = (w - 24) / Math.max(3, list.length); const fy = y + h * 0.74;
  list.forEach((e, i) => { const cx = x + 12 + cw * (i + 0.5); const F = FOES[e.k]; const pic = foePic(e.k); const sh = Math.min(h * 0.44, cw * 0.85) * (e.boss ? 1.1 : 1);
    if (pic) sprite(pic, cx, fy - (F.air ? 6 : 0), sh, { flip: true, alpha: F.hidden ? 0.6 : 1 });
    const tag = e.boss ? 'BOSS' : F.air ? 'FLY' : F.hidden ? 'SNEAK' : F.armour || F.shell ? 'ARMOUR' : F.heal ? 'HEALS' : F.split ? 'SPLITS' : '';
    outlined(e.boss ? '!' : 'x' + e.n, cx + cw * 0.28, fy - 4, Math.min(12 * u, cw * 0.26), e.boss ? '#ff8a6a' : CREAM);
    if (tag) { ctx.save(); ctx.font = font(Math.min(9 * u, cw * 0.17)); const tw = ctx.measureText(tag).width + 6; ctx.fillStyle = e.boss ? '#b8362a' : F.air ? '#3a6ab0' : F.hidden ? '#6a5a8a' : '#6b4a2a'; ctx.beginPath(); ctx.roundRect(cx - tw / 2, fy + 1, tw, Math.min(12 * u, cw * 0.22), 4); ctx.fill(); ctx.restore(); text(tag, cx, fy + 1 + Math.min(6 * u, cw * 0.11), Math.min(9 * u, cw * 0.17), '#fff8ec'); } });
}

// ---- upgrade stat bars ----
const STAT_ROWS = [['dmg', 'Power', 6, false], ['rate', 'Speed', 3, true], ['range', 'Reach', 260, false], ['splash', 'Splash', 80, false]];
function statBars(t, p, x, y, w, u) { // before / after bars for the stats the next upgrade changes. Returns rows drawn
  const now = t.st; const up = t.up.slice(); up[p]++; const nxt = SIM.statsOf({ k: t.k, up, lvl: t.lvl }); let n = 0;
  for (const [k, lab, max, inv] of STAT_ROWS) { const a = now[k] || 0, b = nxt[k] || 0; if (Math.abs(a - b) < 1e-6 || n >= 2) continue; const va = inv ? (a ? 1 / a : 0) : a, vb = inv ? (b ? 1 / b : 0) : b;
    const yy = y + n * 13 * u; text(lab, x, yy, 10 * u, '#6a4a3a', 'left'); const bx = x + 40 * u, bw = w - 44 * u; ctx.fillStyle = 'rgba(58,31,61,0.18)'; ctx.fillRect(bx, yy - 3 * u, bw, 7 * u);
    ctx.fillStyle = '#7bc043'; ctx.fillRect(bx, yy - 3 * u, bw * Math.min(1, vb / max), 7 * u); ctx.fillStyle = GOLD; ctx.fillRect(bx, yy - 3 * u, bw * Math.min(1, va / max), 7 * u); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(bx, yy - 3 * u, bw, 7 * u); n++; }
  return n;
}

// ---- boss cut-in, themed bar ----
function bossCutin(f) { G.cutin = { f, t: 0 }; sfx('crown'); }
function drawCutin(L) {
  const c = G.cutin; if (!c) return; const k = c.t; if (k > 2.4) { G.cutin = null; return; } const u = L.u;
  const inK = Math.min(1, k / 0.25), outK = k > 2 ? (k - 2) / 0.4 : 0; const slide = (1 - inK) * -1 + outK * 1.2; const cx = L.ox + L.bw / 2 + slide * L.bw, cy = L.oy + L.bh * 0.42;
  ctx.save(); ctx.globalAlpha = 0.55 * (1 - outK) * inK; ctx.fillStyle = '#1a0a1a'; ctx.fillRect(L.ox, cy - 110 * u, L.bw, 220 * u); ctx.restore();
  const bw = Math.min(L.bw * 0.8, 640 * u), bh = bw * 0.55; const im = SPR.ui_burst; const sh = 1 + Math.sin(k * 30) * 0.01 * (k < 0.6 ? 1 : 0);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sh, sh); ctx.rotate(-0.03); if (im) ctx.drawImage(im, -bw / 2, -bh / 2, bw, bh); ctx.restore();
  const art = c.f.F.art; const pic = ['foe_' + art + '_roar', 'foe_' + art + '_cast', 'foe_' + art + '_n', 'foe_' + art + '_idle_0', 'foe_' + art + '_walk_0'].find((n) => SPR[n]);
  if (pic) sprite(pic, cx - bw * 0.2, cy + bh * 0.36, bh * 0.82, { flip: false });
  outlined(c.f.F.name.toUpperCase(), cx + bw * 0.16, cy - bh * 0.08, Math.min(34 * u, bw * 0.06), '#ff7a4a', 'center', bw * 0.5);
  outlined('is coming down the lane!', cx + bw * 0.16, cy + bh * 0.12, Math.min(17 * u, bw * 0.032), CREAM, 'center', bw * 0.5);
}
function drawBossBar(L, boss) {
  const u = L.u; const th = BOSS_THEME[boss.F.art] || ['#ef6a4a', '#3a1f3d', '#ffd0b0']; const bw = Math.min(L.bw * 0.5, 520 * u), bx = L.ox + L.bw / 2 - bw / 2, by = L.oy + L.bh - 40 * u;
  plaque(bx - 12, by - 28 * u, bw + 24, 52 * u, { wood: '#6b3f2a', inner: th[1], vector: true });
  outlined(boss.F.name.toUpperCase(), bx + bw / 2 + 20 * u, by - 12 * u, 15 * u, th[2]);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx + 40 * u, by + 2, bw - 44 * u, 12 * u); const g = ctx.createLinearGradient(0, by, 0, by + 12 * u); g.addColorStop(0, th[2]); g.addColorStop(0.5, th[0]); g.addColorStop(1, th[0]);
  ctx.fillStyle = g; ctx.fillRect(bx + 40 * u, by + 2, (bw - 44 * u) * boss.hp / boss.max, 12 * u); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(bx + 40 * u, by + 2, bw - 44 * u, 12 * u);
  for (const q of [0.75, 0.5, 0.25]) { ctx.fillStyle = INK; ctx.fillRect(bx + 40 * u + (bw - 44 * u) * q - 1, by + 2, 2, 12 * u); }
  if (boss.bubble > 0) { ctx.fillStyle = 'rgba(160,220,255,0.75)'; ctx.fillRect(bx + 40 * u, by + 2, (bw - 44 * u) * Math.min(1, boss.bubble / 10), 4 * u); }
  const pic = ['foe_' + boss.F.art + '_n', 'foe_' + boss.F.art + '_idle_0', 'foe_' + boss.F.art + '_walk_0'].find((n) => SPR[n]); if (pic) { ctx.save(); ctx.beginPath(); ctx.arc(bx + 18 * u, by - 2 * u, 24 * u, 0, 7); ctx.fillStyle = th[1]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = th[0]; ctx.stroke(); ctx.clip(); sprite(pic, bx + 18 * u, by + 30 * u, 66 * u); ctx.restore(); }
}

// ---- wave-clear ribbon + acorn shower (screen space) ----
function waveRibbon(L, n, bonus) { G.waveMsg = { s: 'WAVE ' + n + ' HELD', sub: '+' + bonus, t: 0 }; G.shower = G.shower || [];
  const cx = L.ox + L.bw / 2, cy = L.oy + L.bh * 0.22; for (let i = 0; i < 14; i++) G.shower.push({ x: cx + (Math.random() - 0.5) * 220 * L.u, y: cy + 30 * L.u, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, r: Math.random() * 6, t: 0, life: 1.4 + Math.random() * 0.4 }); }
function drawRibbon(L) {
  const u = L.u; if (G.shower && G.shower.length) { const dt = 1 / 60; for (const p of G.shower) { p.t += dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; centered('acorn', p.x, p.y, 20 * u, { rot: p.r + p.t * 6, alpha: Math.min(1, (p.life - p.t) * 3) }); } G.shower = G.shower.filter((p) => p.t < p.life); }
  const b = G.waveMsg; if (b) { const k = b.t; if (k > 2.3) G.waveMsg = null; else { const a = k > 1.8 ? 1 - (k - 1.8) / 0.5 : Math.min(1, k * 5); const sc = k < 0.2 ? 0.6 + k * 2 : 1;
    const cx = L.ox + L.bw / 2, cy = L.oy + L.bh * 0.22; const im = SPR.ui_ribbon; const rw = Math.min(L.bw * 0.6, 420 * u), rh = im ? rw * im.height / im.width : 60 * u;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(sc, sc); if (im) ctx.drawImage(im, -rw / 2, -rh / 2, rw, rh); outlined(b.s, 0, -rh * 0.1, Math.min(26 * u, rh * 0.28), '#fff1d6', 'center', rw * 0.62);
    if (b.sub) { centered('acorn', -24 * u, rh * 0.52, 24 * u); outlined(b.sub, 14 * u, rh * 0.52, 20 * u, GOLD, 'left'); } ctx.restore(); } }

}

// ---- storybook results ----
function starsFor(S, won) { if (!won) return 0; const k = S.lives / S.mode.lives; return k >= 0.9 ? 3 : k >= 0.5 ? 2 : 1; }
function drawResult() {
  const m = G.menu; const S = G.S; const u = clamp(Math.min(W / 1000, H / 640), 0.5, 1.4); ctx.fillStyle = 'rgba(30,10,30,0.6)'; ctx.fillRect(0, 0, W, H);
  const bk = SPR.ui_book; const bw = Math.min(W - 30, 900 * u, (H - 110 * u) * 2), bh = bw * 0.5; const bx = W / 2 - bw / 2, by = Math.max(10, (H - bh - 80 * u) / 2);
  const op = Math.min(1, (m.t || 0) * 3); m.t = (m.t || 0) + 1 / 60; ctx.save(); ctx.globalAlpha = op; if (bk) ctx.drawImage(bk, bx, by, bw, bh); else plaque(bx, by, bw, bh, {}); ctx.restore();
  const pw = bw * 0.34, lx = bx + bw * 0.12, rx = bx + bw * 0.545, top = by + bh * 0.12;
  // left page: title, stars, numbers
  outlined(m.title, lx + pw / 2, top + 10 * u, Math.min(24 * u, pw * 0.085), m.won ? GOLD : '#ff8a6a', 'center', pw);
  for (let i = 0; i < 3; i++) { const on = i < m.stars; const pop = on ? Math.max(0, Math.min(1, (m.t - 0.3 - i * 0.25) * 5)) : 1; star(lx + pw / 2 + (i - 1) * 48 * u, top + 56 * u - (i === 1 ? 8 * u : 0), 20 * u * (on ? 0.6 + pop * 0.4 : 1), on && pop > 0 ? GOLD : 'rgba(58,31,61,0.2)', 2.5); }
  const rows = [[m.won ? 'Medal' : 'Reached', m.won ? S.mode.name : 'wave ' + S.wave + ' of ' + S.mode.waves], ['Raiders stopped', S.stats.kills], ['Lanterns kept', Math.max(0, S.lives) + ' / ' + S.mode.lives], ['Acorns spent', S.stats.spent]];
  rows.forEach((r, i) => { const y = top + 98 * u + i * 24 * u; text(r[0], lx + 4, y, 14 * u, INK, 'left'); text(String(r[1]), lx + pw - 4, y, 14 * u, '#6b3f2a', 'right'); });
  if (m.won) { const im = SPR['ui_medal_' + S.modeI]; if (im) spriteImg(im, lx + pw * 0.86, top + 74 * u, 54 * u); }
  // right page: defenders used + best defender
  text('DEFENDERS USED', rx + pw / 2, top + 6 * u, 15 * u, '#6b3f2a');
  const used = {}; for (const t of m.towers) used[t.k] = (used[t.k] || 0) + 1; const keys = Object.keys(used); const cols = 4, cw = pw / cols, chh = Math.min(56 * u, bh * 0.2);
  keys.forEach((k, i) => { const cx = rx + cw * (i % cols + 0.5), cy = top + 26 * u + Math.floor(i / cols) * (chh + 6 * u) + chh; sprite(towerPic(k), cx, cy, chh * 0.9); outlined('x' + used[k], cx + cw * 0.3, cy - 6 * u, 12 * u, CREAM); });
  if (!keys.length) text('None!', rx + pw / 2, top + 50 * u, 14 * u, INK);
  const best = m.towers.slice().sort((a, b) => b.kills - a.kills)[0]; if (best && best.kills) { const y = top + 26 * u + Math.ceil(keys.length / cols) * (chh + 6 * u) + 22 * u; const st = best.k === 'bristle' ? HERO : TOWERS[best.k];
    text('STAR DEFENDER', rx + pw / 2, y, 13 * u, '#6b3f2a'); sprite(towerPic(best.k), rx + pw * 0.22, Math.min(by + bh * 0.88, y + 64 * u), Math.min(58 * u, by + bh * 0.88 - y - 8 * u)); text(st.name, rx + pw * 0.62, y + 26 * u, 15 * u, INK); text(best.kills + ' raiders stopped', rx + pw * 0.62, y + 46 * u, 12 * u, '#6a4a3a'); }
  // buttons under the book
  const it = m.items(); const btw = Math.min(250 * u, (W - 40) / it.length - 16), bth = Math.round(clamp(46 * u, 38, 58)); const x0 = W / 2 - (it.length * btw + (it.length - 1) * 16) / 2; const yb = Math.min(H - bth - 8, by + bh + 14 * u);
  it.forEach((q, i) => woodButton('r' + i, x0 + i * (btw + 16), yb, btw, bth, q[0], () => { G.menuSel = i; sfx('chime'); q[1](); }, { sel: i === G.menuSel && (G.padMode || !IS_TOUCH), px: bth * 0.32 }));
}
