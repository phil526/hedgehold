// Living boards: the baked prop loops from tools/animprops.py (trees, brambles, flowers, reeds, water, flags,
// lanterns, the mill wheel, swaying grass patches) plus wind light rolling over the grass, cloud shadows,
// lamp and campfire glow, and a few painted critters (robins, ducks, tumbling leaves, fireflies).
// Everything here is visual only: it never touches the rules in sim.js.
const LIFE = { off: /[?&]nolife/.test(location.search), key: null, birds: [], leaves: [], ducks: [], flies: [], embers: [], birdT: 3, leafT: 1, clouds: [], glowC: {}, wind: null };
const LIFE_F = 16;
function lifeRand(a, b) { return a + Math.random() * (b - a); }
function lifeReset(map) {
  LIFE.key = map.key; LIFE.birds = []; LIFE.leaves = []; LIFE.embers = []; LIFE.birdT = lifeRand(2, 5); LIFE.leafT = lifeRand(0.5, 2);
  LIFE.ducks = map.riverPts ? [{ d: 0.12, v: 9, ph: 0 }, { d: 0.78, v: 7, ph: 2.1 }] : [];
  LIFE.flies = []; if (map.theme === 'dusk') for (let i = 0; i < 26; i++) LIFE.flies.push({ x: lifeRand(40, 1500), y: lifeRand(40, 990), a: lifeRand(0, 7), s: lifeRand(0.4, 1), ph: lifeRand(0, 7) });
  LIFE.clouds = map.theme === 'dusk' ? [] : [{ x: lifeRand(0, 1536), y: 260, r: 320 }, { x: lifeRand(0, 1536), y: 760, r: 380 }];
}
function riverAt(map, d) { // point along the river polyline, d in 0..1
  const P = map.riverPts; let tot = 0; const seg = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); tot += l; }
  let r = (d % 1) * tot; for (let i = 0; i < seg.length; i++) { if (r <= seg[i]) { const k = r / seg[i]; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; } r -= seg[i]; }
  return P[P.length - 1];
}
function lifeStep(dt, map) {
  if (LIFE.key !== map.key) lifeReset(map);
  // slow device? after a few seconds drop the grass patches, wind light and cloud shadows (props and critters stay)
  if (!LIFE.lite && !LIFE.judged) { LIFE.ft = (LIFE.ft || 0) + dt; LIFE.fn = (LIFE.fn || 0) + 1; if (LIFE.fn >= 240) { LIFE.judged = true; if (LIFE.ft / LIFE.fn > 0.03 || /lite/.test(location.search)) LIFE.lite = true; } }
  // robins now and then, sometimes in a little group
  LIFE.birdT -= dt; if (LIFE.birdT <= 0) { LIFE.birdT = lifeRand(7, 14); const dir = Math.random() < 0.5 ? 1 : -1; const y = lifeRand(120, 900); const n = Math.random() < 0.35 ? 3 : 1;
    for (let i = 0; i < n; i++) LIFE.birds.push({ x: dir > 0 ? -80 - i * 70 : 1616 + i * 70, y: y + (i ? lifeRand(-60, 60) : 0), dir, v: lifeRand(150, 190), ph: lifeRand(0, 4), dy: lifeRand(-14, 14) }); }
  for (const b of LIFE.birds) { b.x += b.dir * b.v * dt; b.y += b.dy * dt; b.ph += dt; }
  LIFE.birds = LIFE.birds.filter((b) => b.x > -300 && b.x < 1840);
  // leaves tumbling across on the breeze
  LIFE.leafT -= dt; if (LIFE.leafT <= 0) { LIFE.leafT = lifeRand(1.6, 3.6); LIFE.leaves.push({ x: -30, y: lifeRand(30, 990), v: lifeRand(45, 80), s: lifeRand(14, 22), rot: lifeRand(0, 6), vr: lifeRand(-3, 3), ph: lifeRand(0, 7), k: Math.floor(lifeRand(0, 6)) }); }
  for (const l of LIFE.leaves) { l.ph += dt; const gust = 0.6 + 0.6 * Math.max(0, Math.sin(G.t * 0.5 + 1)); l.x += l.v * gust * dt; l.y += Math.sin(l.ph * 1.7) * 18 * dt; l.rot += l.vr * dt * gust; }
  LIFE.leaves = LIFE.leaves.filter((l) => l.x < 1580);
  for (const d of LIFE.ducks) { d.d = (d.d + d.v * dt / 1100) % 1; d.ph += dt; }
  for (const f of LIFE.flies) { f.ph += dt; f.a += Math.sin(f.ph * 0.7) * dt; f.x += Math.cos(f.a) * 14 * f.s * dt; f.y += Math.sin(f.a) * 10 * f.s * dt; if (f.x < 20 || f.x > 1516 || f.y < 20 || f.y > 1004) f.a += Math.PI; }
  for (const c of LIFE.clouds) { c.x += 12 * dt; if (c.x - c.r > 1536) { c.x = -c.r; c.y = lifeRand(150, 900); } }
  // embers from campfires
  for (const g of ANIMS[map.key] ? ANIMS[map.key].glow : []) if (g[3] === 'fire' && Math.random() < dt * 5) LIFE.embers.push({ x: g[0] + lifeRand(-8, 8), y: g[1] - 4, vx: lifeRand(-6, 6), vy: lifeRand(-38, -22), t: 0, life: lifeRand(0.9, 1.6) });
  for (const e of LIFE.embers) { e.t += dt; e.x += (e.vx + Math.sin(e.t * 5) * 6) * dt; e.y += e.vy * dt; }
  LIFE.embers = LIFE.embers.filter((e) => e.t < e.life);
  critStep(dt, map);
}
function lifeGlowSprite(col) { // soft round light, made once per colour
  if (LIFE.glowC[col]) return LIFE.glowC[col]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(' + col + ',0.9)'); g.addColorStop(0.35, 'rgba(' + col + ',0.35)'); g.addColorStop(1, 'rgba(' + col + ',0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (LIFE.glowC[col] = c);
}
// drawn in board space (ctx already moved and scaled), straight over the painting, under everything else
function drawLifeUnder(map) {
  const A = ANIMS[map.key]; if (!A || LIFE.off) return;
  if (!/noprops/.test(location.search)) for (const p of A.props) { if (p.grass && LIFE.lite) continue; const im = SPR[p.img]; if (!im) continue; const f = Math.floor((G.t / p.per + p.ph) * LIFE_F) % LIFE_F; ctx.drawImage(im, f * p.w, 0, p.w, p.h, p.x, p.y, p.w, p.h); }
  // wind light rolling over the grass
  const gm = SPR['gmask_' + map.key]; if (gm && !LIFE.lite && !/nowind/.test(location.search)) {
    if (!LIFE.wind) { LIFE.wind = document.createElement('canvas'); LIFE.wind.width = 384; LIFE.wind.height = 256; }
    const w = LIFE.wind, x = w.getContext('2d'); LIFE.wf = (LIFE.wf || 0) + 1; if (LIFE.wf % 3 === 1) { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 384, 256);
    for (let i = 0; i < 2; i++) { const cx = ((G.t * 16 + i * 300) % 640) - 128; const g = x.createLinearGradient(cx - 70, 0, cx + 70, 60); g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.5, 'rgba(255,240,190,1)'); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 384, 256); }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(gm, 0, 0, 384, 256); }
    ctx.save(); ctx.globalAlpha = map.theme === 'dusk' ? 0.06 : 0.1; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(w, 0, 0, map.w, map.h); ctx.restore();
  }
  // slow cloud shadows
  if (!LIFE.lite) for (const c of LIFE.clouds) { ctx.save(); ctx.globalAlpha = 0.1; ctx.translate(c.x, c.y); ctx.scale(1, 0.6); ctx.drawImage(lifeGlowSprite('30,40,20'), -c.r, -c.r, c.r * 2, c.r * 2); ctx.restore(); }
  // ducks paddling down the mill stream (they duck under the bridge)
  for (const d of LIFE.ducks) { const [x, y] = riverAt(map, d.d); if (map.bridges && map.bridges.some((b) => Math.abs(b[1] - y) < 72)) continue;
    const dab = Math.sin(d.ph * 0.6) > 0.82; centered(dab ? 'map_duck_1' : 'map_duck_0', x + Math.sin(d.ph * 1.3) * 4, y + Math.sin(d.ph * 2) * 1.5, 46, { flip: Math.sin(d.ph * 0.25) > 0 }); }
  // leaves (with a faint shadow so they read as lifted by the breeze)
  for (const l of LIFE.leaves) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#20301a'; ctx.beginPath(); ctx.ellipse(l.x + 6, l.y + 14, l.s * 0.4, l.s * 0.18, 0, 0, 7); ctx.fill(); ctx.restore(); centered('fx_leaf_' + l.k, l.x, l.y, l.s, { rot: l.rot }); }
  drawCritters(false);
  // bird shadows sit on the ground
  for (const b of LIFE.birds) { ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#20301a'; ctx.beginPath(); ctx.ellipse(b.x - b.dir * 10, b.y + 70, 16, 6, 0, 0, 7); ctx.fill(); ctx.restore(); }
}
// drawn after towers and raiders: lights, fireflies, embers and the birds overhead
function drawLifeOver(map) {
  const A = ANIMS[map.key]; if (!A || LIFE.off) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, kind] of A.glow) {
    const fl = kind === 'fire' ? 0.75 + 0.25 * Math.sin(G.t * 13) * Math.sin(G.t * 7.3 + 1) : kind === 'lamp' ? 0.88 + 0.12 * Math.sin(G.t * 9 + x) * Math.sin(G.t * 3.1) : 0.9 + 0.1 * Math.sin(G.t * 1.3);
    const rr = r * (kind === 'fire' ? 1.1 + 0.08 * Math.sin(G.t * 11) : 1); ctx.globalAlpha = (kind === 'fire' ? 0.55 : map.theme === 'dusk' ? 0.5 : 0.32) * fl;
    ctx.drawImage(lifeGlowSprite(kind === 'fire' ? '255,150,60' : '255,205,120'), x - rr * 1.6, y - rr * 1.6, rr * 3.2, rr * 3.2);
  }
  for (const e of LIFE.embers) { ctx.globalAlpha = 0.9 * (1 - e.t / e.life); ctx.fillStyle = '#ffb34a'; ctx.beginPath(); ctx.arc(e.x, e.y, 1.8, 0, 7); ctx.fill(); }
  for (const f of LIFE.flies) { const on = 0.5 + 0.5 * Math.sin(f.ph * 2.2 + f.a); ctx.globalAlpha = 0.25 + 0.6 * on; ctx.drawImage(lifeGlowSprite('230,255,120'), f.x - 9, f.y - 9, 18, 18); }
  ctx.restore();
  drawCritters(true);
  for (const b of LIFE.birds) { const fr = 1 + Math.floor(b.ph * 9) % 3; centered('fx_bird_' + fr, b.x, b.y + Math.sin(b.ph * 3) * 4, 40, { flip: b.dir > 0 }); }
}

// ---------- little creatures in the grass (painted sheet: cr_* sprites, all facing right) ----------
// walkers sit, nibble, hop and scurry between open grass spots; flyers flutter, buzz and dart above.
function critSpot(map, near, r) { const sp = (ANIMS[map.key] || {}).spots || []; if (!sp.length) return [lifeRand(80, 1450), lifeRand(80, 950)];
  if (near) { const c = sp.filter((p) => Math.hypot(p[0] - near[0], p[1] - near[1]) < r); if (c.length) return c[Math.floor(Math.random() * c.length)]; }
  return sp[Math.floor(Math.random() * sp.length)]; }
function critReset(map) {
  const dusk = map.theme === 'dusk'; const C = []; const add = (k, n) => { for (let i = 0; i < n; i++) { const [x, y] = critSpot(map); C.push({ k, x, y, tx: x, ty: y, st: 'rest', t: lifeRand(0.5, 4), ph: lifeRand(0, 7), dir: Math.random() < 0.5 ? 1 : -1, hop: 0, h0: 0 }); } };
  if (!dusk) { add('bfly_o', 2); add('bfly_b', 2); add('bee', 2); add('lady', 3); add('hop', 3); add('drag', map.riverPts ? 2 : 1); add('mouse', 1); add('rab', 2); }
  else { add('bfly_b', 2); add('lady', 2); add('hop', 2); add('mouse', 2); add('rab', 2); }
  LIFE.crit = C; LIFE.critKey = map.key;
}
function critStep(dt, map) {
  if (!SPR.cr_rab_0) return; if (LIFE.critKey !== map.key) critReset(map);
  const foes = G.S && G.scene === 'play' ? G.S.foes : [];
  for (const c of LIFE.crit) {
    c.ph += dt; c.t -= dt;
    const fly = c.k === 'bfly_o' || c.k === 'bfly_b' || c.k === 'bee' || c.k === 'drag';
    if (fly) {
      if (c.t <= 0) { const far = c.k === 'drag' ? 220 : c.k === 'bee' ? 160 : 260; const [x, y] = critSpot(map, [c.x, c.y], far); c.tx = x; c.ty = y; c.st = c.st === 'rest' ? 'go' : (Math.random() < 0.35 ? 'rest' : 'go'); c.t = c.st === 'rest' ? lifeRand(2, 5) : lifeRand(1.5, 4); }
      if (c.st === 'go') { const sp = c.k === 'drag' ? 160 : c.k === 'bee' ? 70 : 42; const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
        if (d > 3) { const wob = c.k === 'drag' ? 0 : Math.sin(c.ph * (c.k === 'bee' ? 9 : 4)) * 0.8; c.x += (dx / d * sp + -dy / d * sp * wob) * dt; c.y += (dy / d * sp + dx / d * sp * wob) * dt; if (Math.abs(dx) > 2) c.dir = dx > 0 ? 1 : -1; } else c.st = 'rest'; }
      continue;
    }
    // ground creatures: run away from raiders that come close
    const scare = foes.some((f) => !f.air && Math.hypot(f.x - c.x, f.y - c.y) < (c.k === 'rab' ? 140 : 90));
    if (c.st === 'hop' || c.st === 'run' || c.st === 'crawl') {
      const sp = c.st === 'run' ? 120 : c.st === 'crawl' ? 9 : c.k === 'rab' ? 140 : 110; const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, sp * dt); c.x += dx / d * s; c.y += dy / d * s; if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1; if (c.st === 'hop') c.hop = Math.sin(Math.PI * Math.min(1, 1 - d / Math.max(1, c.h0))) * (c.k === 'rab' ? 22 : 26); }
      else { c.hop = 0; c.st = (c.k === 'rab' || c.k === 'hop') && c.chain > 0 ? 'chain' : 'rest'; c.t = c.st === 'chain' ? 0.12 : lifeRand(1.5, 5); if (c.chain) c.chain--; }
    }
    if ((c.st === 'rest' || c.st === 'alert') && (c.t <= 0 || scare)) {
      const far = c.k === 'rab' ? 120 : c.k === 'mouse' ? 160 : c.k === 'lady' ? 40 : 80; let [x, y] = critSpot(map, [c.x, c.y], scare ? far * 2 : far);
      if (scare) { let best = -1; for (let i = 0; i < 6; i++) { const q = critSpot(map, [c.x, c.y], far * 2); const dm = Math.min(...foes.map((f) => Math.hypot(f.x - q[0], f.y - q[1]))); if (dm > best) { best = dm; x = q[0]; y = q[1]; } } }
      if (c.k === 'rab' && !scare && c.st === 'rest' && Math.random() < 0.4) { c.st = 'alert'; c.t = lifeRand(1.2, 2.5); continue; }
      if (c.k === 'lady' && !scare && Math.random() < 0.7) { const a = lifeRand(0, 7); x = c.x + Math.cos(a) * 18; y = c.y + Math.sin(a) * 10; c.st = 'crawl'; }
      else c.st = c.k === 'mouse' ? 'run' : 'hop';
      if (c.k === 'lady' && c.st === 'hop') c.st = 'flyhop';
      c.tx = x; c.ty = y; c.h0 = Math.hypot(x - c.x, y - c.y); if ((c.k === 'rab' || c.k === 'hop') && c.st === 'hop') c.chain = c.k === 'rab' ? Math.floor(lifeRand(1, 3)) : 0;
      if (c.st === 'flyhop') c.st = 'hop';
    }
    if (c.st === 'chain' && c.t <= 0) { const [x, y] = critSpot(map, [c.x, c.y], 90); c.st = 'hop'; c.tx = x; c.ty = y; c.h0 = Math.hypot(x - c.x, y - c.y); }
  }
}
const CRIT_H = { bfly_o: 34, bfly_b: 34, bee: 24, lady: 16, drag: 44, hop: 26, mouse: 28, rab: 52 };
const CRIT_PX = { bfly_o: 70, bfly_b: 70, bee: 56, lady: 44, drag: 80, hop: 60, mouse: 60, rab: 104 };
function critPic(c) {
  const k = c.k;
  if (k === 'bfly_o' || k === 'bfly_b') { const seq = c.st === 'rest' ? [0, 0, 1, 2, 2, 1] : [0, 1, 2, 1]; return 'cr_' + k + '_' + seq[Math.floor(c.ph * (c.st === 'rest' ? 3 : 12)) % seq.length]; }
  if (k === 'bee' || k === 'drag') return 'cr_' + k + '_' + (Math.floor(c.ph * 22) % 2);
  if (k === 'lady') return c.st === 'hop' ? 'cr_lady_1' : 'cr_lady_0';
  if (k === 'hop') return c.st === 'hop' ? 'cr_hop_1' : 'cr_hop_0';
  if (k === 'mouse') return c.st === 'run' ? 'cr_mouse_1' : 'cr_mouse_0';
  if (k === 'rab') return c.st === 'hop' ? 'cr_rab_2' : c.st === 'alert' ? 'cr_rab_1' : (Math.sin(c.ph * 0.5) > 0.2 ? 'cr_rab_3' : 'cr_rab_0');
  return 'cr_' + k + '_0';
}
function drawCritters(flyers) {
  if (!LIFE.crit || !SPR.cr_rab_0) return;
  for (const c of LIFE.crit) {
    const fly = c.k === 'bfly_o' || c.k === 'bfly_b' || c.k === 'bee' || c.k === 'drag'; if (fly !== flyers) continue;
    const h = CRIT_H[c.k]; const lift = fly ? (c.st === 'rest' && c.k !== 'drag' && c.k !== 'bee' ? 2 : 18 + Math.sin(c.ph * 2.3) * 5) : c.hop;
    ctx.save(); ctx.globalAlpha = fly ? 0.12 : 0.22; ctx.fillStyle = '#20301a'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, h * 0.32, h * 0.12, 0, 0, 7); ctx.fill(); ctx.restore();
    const im = SPR[critPic(c)]; if (!im) continue; const sc = h / CRIT_PX[c.k]; const w = im.width * sc, hh = im.height * sc; ctx.save(); ctx.translate(c.x, c.y - lift); if (c.dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -hh, w, hh); ctx.restore();
  }
}
