// HEDGEHOLD - the rules: raiders walking the river, defenders choosing targets, shots, damage, acorns, waves.
// No drawing and no DOM here (runs headless in node for tests and the balance bot). Events for sound/effects go into S.ev.
'use strict';
const SIM = (() => {
  const D = typeof module !== 'undefined' ? require('./data.js') : { TOWERS, TOWER_ORDER, HERO, FOES, MAPS, MODES, WAVES, waveMix, hpScale };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const price = (S, c) => Math.round(c * S.mode.price / 5) * 5;

  function makePath(pts) {
    const P = pts.map((p) => ({ x: p[0], y: p[1] })); const cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i]));
    return { P, cum, len: cum[cum.length - 1] };
  }
  function at(path, d) { // point on the route d px from the start
    const { P, cum } = path; d = Math.max(0, Math.min(path.len, d)); let i = 1; while (i < P.length - 1 && cum[i] < d) i++;
    const a = P[i - 1], b = P[i], seg = cum[i] - cum[i - 1] || 1, k = (d - cum[i - 1]) / seg;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  function nearestOnPath(path, x, y) { // distance from the route and the d of the closest point
    let best = 1e9, bd = 0; const { P, cum } = path;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
      const k = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l2)); const px = a.x + vx * k, py = a.y + vy * k; const dd = Math.hypot(x - px, y - py);
      if (dd < best) { best = dd; bd = cum[i - 1] + Math.sqrt(l2) * k; } }
    return { dist: best, d: bd };
  }

  function create(mapI, modeI, seed) {
    const map = D.MAPS[mapI], mode = D.MODES[modeI];
    let s = (seed || 7) >>> 0; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    return { map, mode, mapI, modeI, path: makePath(map.pts), R, seed: seed || 7, t: 0, waveT: 0, wave: 0, state: 'build', lives: mode.lives, cash: mode.cash + (map.cashBonus || 0),
      foes: [], towers: [], shots: [], pads: [], spores: [], rolls: [], q: [], ev: [], nid: 1, hero: null, stats: { kills: 0, leaks: 0, spent: 0 }, auto: false };
  }

  // ---- defenders ----
  function statsOf(t) {
    const base = t.k === 'bristle' ? D.HERO : D.TOWERS[t.k]; const st = Object.assign({}, base); delete st.paths; delete st.levels;
    const apply = (u) => { if (!u) return; if (u.add) for (const k in u.add) st[k] = (st[k] || 0) + u.add[k]; if (u.mul) for (const k in u.mul) st[k] = (st[k] || 1) * u.mul[k]; if (u.set) Object.assign(st, u.set); };
    if (t.k === 'bristle') { for (let l = 2; l <= t.lvl; l++) apply(D.HERO.levels[l]); }
    else for (let p = 0; p < 2; p++) for (let i = 0; i < t.up[p]; i++) apply(base.paths[p][i]);
    return st;
  }
  function canPlace(S, k, x, y) {
    const b = S.map.bounds; if (x < b[0] || y < b[1] + 20 || x > b[2] || y > b[3]) return false;
    if (nearestOnPath(S.path, x, y).dist < 50) return false;
    if (S.map.riverPts && nearestOnPath(S.river || (S.river = makePath(S.map.riverPts)), x, y).dist < 76) return false;
    for (const t of S.towers) if (Math.hypot(t.x - x, t.y - y) < 46) return false;
    return true;
  }
  function costOf(S, k) { return price(S, k === 'bristle' ? D.HERO.cost : D.TOWERS[k].cost); }
  function place(S, k, x, y) {
    if (k === 'bristle' && S.hero) return null; const c = costOf(S, k); if (S.cash < c || !canPlace(S, k, x, y)) return null;
    S.cash -= c; const t = { id: S.nid++, k, x, y, up: [0, 0], cool: 0.3, spent: c, target: 'first', dmg: 0, kills: 0, lvl: 1, xp: 0, stun: 0, specT: {}, anim: 0, face: 1 };
    t.st = statsOf(t); S.towers.push(t); if (k === 'bristle') { S.hero = t; t.storm = 0; t.roll = 0; } S.stats.spent += c; S.ev.push({ k: 'place', t }); return t;
  }
  function upCost(S, t, p) { if (t.k === 'bristle') return null; const u = D.TOWERS[t.k].paths[p][t.up[p]]; return u ? price(S, u.c) : null; }
  function canUp(S, t, p) { // one path can reach tier 3, the other stops at tier 2
    if (t.k === 'bristle' || t.up[p] >= 3) return false; return !(t.up[p] + 1 === 3 && t.up[1 - p] === 3);
  }
  function blockedBy(t, p) { return t.k !== 'bristle' && t.up[p] === 2 && t.up[1 - p] === 3; }
  function upgrade(S, t, p) {
    if (!canUp(S, t, p)) return false; const c = upCost(S, t, p); if (c == null || S.cash < c) return false;
    S.cash -= c; t.spent += c; S.stats.spent += c; t.up[p]++; t.st = statsOf(t); S.ev.push({ k: 'upgrade', t, p }); return true;
  }
  function sellValue(t) { return Math.round(t.spent * 0.7); }
  function sell(S, t) { S.cash += sellValue(t); S.towers = S.towers.filter((o) => o !== t); if (t === S.hero) S.hero = null; S.ev.push({ k: 'sell', t }); }
  const MODES_T = ['first', 'last', 'strong', 'close'];
  function cycleTarget(t) { t.target = MODES_T[(MODES_T.indexOf(t.target) + 1) % MODES_T.length]; }

  // ---- raiders ----
  function spawn(S, k, d, hpK) {
    const F = D.FOES[k]; const hp = Math.round(F.hp * (hpK || 1) * 10) / 10;
    const f = { id: S.nid++, k, F, hp, max: hp, d: d || 0, spd: F.spd * (S.map.spdK || 1), slowT: 0, slowK: 1, stun: 0, burn: 0, burnT: 0, sting: 0, stingT: 0, soft: 0, softT: 0, mark: 0,
      air: !!F.air, hidden: !!F.hidden, boss: !!F.boss, off: (S.R() - 0.5) * 14, hitT: 0, x: 0, y: 0, bubble: 0, dashT: 0, dashCd: 1 + S.R() * 2, specT: 3 + S.R() * 3, calls: [0.75, 0.5, 0.25], melted: false, phase: S.R() * 6, alive: true, padT: 0 };
    S.foes.push(f); if (f.boss) S.ev.push({ k: 'boss', f }); return f;
  }
  function startWave(S) {
    if (S.state !== 'build') return false; S.wave++; S.state = 'wave'; S.waveT = 0; const n = S.wave; const hpK = D.hpScale(n) * S.mode.hpK;
    const groups = D.waveMix(n, S.seed + S.mapI * 31); S.q = [];
    for (const g of groups) for (let i = 0; i < g[1]; i++) S.q.push({ k: g[0], t: g[3] + i * g[2], hpK });
    const boss = S.map.bosses[n]; if (boss && n <= S.mode.waves) S.q.push({ k: boss, t: 6, hpK: S.mode.hpK });
    S.q.sort((a, b) => a.t - b.t); S.ev.push({ k: 'wave', n, boss: !!boss }); return true;
  }

  function seesHidden(S, t) {
    if (t.st.see) return true;
    for (const o of S.towers) if (o.k === 'thistle' && o.st.eyes && Math.hypot(o.x - t.x, o.y - t.y) <= o.st.range) return true;
    return false;
  }
  function canHit(S, t, f, see) { if (!f.alive) return false; if (f.air && !t.st.air) return false; if (f.hidden && !see) return false; if (t.st.ground && f.air) return false; return true; }
  function pickTarget(S, t, range) {
    const see = seesHidden(S, t); let best = null, bv = -1e9; const r = range || t.st.range;
    for (const f of S.foes) { if (!canHit(S, t, f, see)) continue; const dd = Math.hypot(f.x - t.x, f.y - t.y); if (dd > r + f.F.r * 0.25) continue;
      const v = t.target === 'first' ? f.d : t.target === 'last' ? -f.d : t.target === 'strong' ? f.max * 1000 + f.d : -dd; if (v > bv) { bv = v; best = f; } }
    return best;
  }
  function inRange(S, t, r, any) { const see = seesHidden(S, t); return S.foes.filter((f) => (any ? f.alive && (!f.hidden || see) : canHit(S, t, f, see)) && Math.hypot(f.x - t.x, f.y - t.y) <= r + f.F.r * 0.25); }

  function hurt(S, f, amt, type, src, extra) {
    if (!f.alive) return 0;
    if (f.bubble > 0 && type !== 'slime') { f.bubble--; S.ev.push({ k: 'bubble', f }); return 0; }
    if (extra && extra.melt) f.melted = true;
    if (amt <= 0) return 0;
    if (f.mark) amt += 1; if (f.softT > 0) amt += f.soft;
    if (f.F.shell && !f.melted && type === 'sharp') amt *= 0.5;
    if (f.F.armour && !f.melted && type !== 'blunt' && type !== 'fire') amt = Math.max(0, amt - f.F.armour);
    if (amt <= 0) { S.ev.push({ k: 'clank', f }); return 0; }
    amt = Math.min(amt, f.hp); f.hp -= amt; f.hitT = 0.18;
    if (src) { src.dmg += amt; if (src !== S.hero && S.hero && Math.hypot(src.x - S.hero.x, src.y - S.hero.y) < 260) giveXp(S, amt * 0.2); if (src === S.hero) giveXp(S, amt); }
    S.ev.push({ k: 'hit', f, type, amt });
    if (f.hp <= 0.001) kill(S, f, src);
    return amt;
  }
  function kill(S, f, src) {
    f.alive = false; f.hp = 0; S.cash += f.F.bounty; S.stats.kills++; if (src) src.kills++; S.ev.push({ k: 'ko', f });
    if (f.F.split) f.F.split.forEach((k, i) => { const c = spawn(S, k, Math.max(0, f.d - 8 - i * 12), f.max / f.F.hp); c.off = (i - 1.5) * 8; c.x = f.x; c.y = f.y; });
  }
  function giveXp(S, a) { const h = S.hero; if (!h) return; h.xp += a; while (h.lvl < 10 && h.xp >= D.HERO.xpTo[h.lvl + 1]) { h.lvl++; h.st = statsOf(h); S.ev.push({ k: 'level', t: h }); } }

  // ---- shots ----
  function shoot(S, t, f, opt) {
    const st = t.st; const o = Object.assign({ id: S.nid++, kind: st.shot, x: t.x, y: t.y - 40, fid: f.id, tx: f.x, ty: f.y - f.F.r * 0.55, t: 0, src: t, dmg: st.dmg, type: st.type, splash: st.splash || 0, stun: st.stun || 0, burn: st.burn || 0, pierce: st.pierce || 1, skip: st.skip || 0, slow: st.slow, slowT: st.slowT, hits: [], air: f.air }, opt || {});
    if (o.kind === 'stone') { // lob to where the raider will be
      const lead = 0.55; const fut = at(S.path, f.d + f.spd * f.slowK * lead); o.tx = fut.x; o.ty = fut.y + f.off * 0.5; o.dur = lead; o.sx = o.x; o.sy = o.y; }
    o.spd = { quill: 620, ember: 420, seed: 380, slime: 360, stone: 0 }[o.kind] || 400;
    S.shots.push(o); return o;
  }
  function land(S, o, f) { // apply a shot's effect on arrival
    const src = o.src; const st = src.st;
    const hitOne = (g) => {
      if (o.kind === 'slime') { g.slowT = Math.max(g.slowT, o.slowT || 3); g.slowK = Math.min(g.slowK === 1 ? 1 : g.slowK, o.slow || 0.5); g.slowK = o.slow || 0.5; if (st.soft) { g.soft = st.soft; g.softT = 4; } if (st.sting) { g.sting = st.sting; g.stingT = 3; } hurt(S, g, o.dmg, 'slime', src, { melt: st.melt }); if (g.boss) g.slowK = Math.max(g.slowK, 0.75); return; }
      if (o.kind === 'ember') { g.burn = Math.max(g.burn, o.burn); g.burnT = 3; if (st.mark) g.mark = 1; }
      const k = (g.air && st.airK) ? st.airK : 1; hurt(S, g, o.dmg * k, o.type, src);
      if (o.stun && !g.boss) g.stun = Math.max(g.stun, o.stun);
    };
    if (o.splash) { S.ev.push({ k: 'splash', x: o.x, y: o.y, r: o.splash, kind: o.kind }); for (const g of S.foes) if (g.alive && (!g.air || o.kind !== 'stone') && Math.hypot(g.x - o.x, g.y - g.F.r * 0.3 - o.y) <= o.splash + g.F.r * 0.3) hitOne(g); }
    else if (f) hitOne(f);
  }
  function stepShots(S, dt) {
    const byId = {}; for (const f of S.foes) byId[f.id] = f;
    for (const o of S.shots) {
      o.t += dt; const f = byId[o.fid];
      if (o.kind === 'stone') { const k = Math.min(1, o.t / o.dur); o.x = o.sx + (o.tx - o.sx) * k; o.y = o.sy + (o.ty - o.sy) * k - Math.sin(k * Math.PI) * 70; o.k = k;
        if (k >= 1) { o.y = o.ty; land(S, o, null); o.dead = true;
          if (o.skip > 0) { const near = S.foes.filter((g) => g.alive && !g.air && Math.hypot(g.x - o.x, g.y - o.y) < 120).sort((a, b) => b.d - a.d)[0]; if (near) { const n = shoot(S, o.src, near, { skip: o.skip - 1, x: o.x, y: o.y, dmg: o.dmg }); n.sx = o.x; n.sy = o.y; n.dur = 0.3; } } }
        continue; }
      if (f && f.alive) { o.tx = f.x; o.ty = f.y - f.F.r * 0.55 - (f.air ? 26 : 0); }
      const dx = o.tx - o.x, dy = o.ty - o.y, l = Math.hypot(dx, dy), step = o.spd * dt; o.ang = Math.atan2(dy, dx);
      if (l <= step + 6) {
        o.x = o.tx; o.y = o.ty;
        if (o.splash) { land(S, o, null); o.dead = true; continue; }
        if (f && f.alive) { land(S, o, f); o.hits.push(f.id); o.pierce--; }
        if (o.pierce > 0 && f) { // carry on to the next raider
          const nx = S.foes.filter((g) => g.alive && !o.hits.includes(g.id) && canHit(S, o.src, g, true) && Math.hypot(g.x - o.x, g.y - o.y) < 140).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
          if (nx) { o.fid = nx.id; continue; } }
        o.dead = true;
      } else { o.x += dx / l * step; o.y += dy / l * step; }
      if (o.t > 3) o.dead = true;
    }
    S.shots = S.shots.filter((o) => !o.dead);
  }

  // ---- one tick ----
  function step(S, dt) {
    if (S.state === 'won' || S.state === 'lost') return;
    S.t += dt;
    if (S.state === 'wave') { S.waveT += dt; while (S.q.length && S.q[0].t <= S.waveT) { const e = S.q.shift(); spawn(S, e.k, 0, e.hpK); } }
    // raiders
    for (const f of S.foes) {
      if (!f.alive) continue; f.hitT = Math.max(0, f.hitT - dt); f.phase += dt;
      if (f.burnT > 0) { f.burnT -= dt; f.burnAcc = (f.burnAcc || 0) + f.burn * dt; if (f.burnAcc >= 1) { f.burnAcc -= 1; hurt(S, f, 1, 'fire', null); } }
      if (f.stingT > 0) { f.stingT -= dt; f.stingAcc = (f.stingAcc || 0) + f.sting * dt; if (f.stingAcc >= 1) { f.stingAcc -= 1; hurt(S, f, 1, 'slime', null); } }
      if (f.softT > 0) f.softT -= dt;
      if (!f.alive) continue;
      if (f.slowT > 0) { f.slowT -= dt; if (f.slowT <= 0) f.slowK = 1; }
      let v = f.spd * f.slowK; if (f.padT > 0) { f.padT -= dt; v *= f.boss ? 0.85 : 0.6; }
      if (f.F.dash) { f.dashCd -= dt; if (f.dashCd <= 0) { f.dashT = 0.7; f.dashCd = 3; S.ev.push({ k: 'dash', f }); } if (f.dashT > 0) { f.dashT -= dt; v *= 2.6; } }
      if (f.stun > 0) { f.stun -= dt; v = 0; }
      f.d += v * dt; f.mv = v;
      const p = at(S.path, f.d); const nx = -Math.sin(p.ang), ny = Math.cos(p.ang); f.x = p.x + nx * f.off; f.y = p.y + ny * f.off; f.dir = Math.cos(p.ang) >= 0 ? 1 : -1;
      // abilities
      if (f.F.heal) { f.specT -= dt; if (f.specT <= 0) { f.specT = 2; let any = false; for (const g of S.foes) if (g.alive && !g.boss && g.hp < g.max && Math.hypot(g.x - f.x, g.y - f.y) < 75) { g.hp = Math.min(g.max, g.hp + Math.max(2, g.max * 0.12)); any = true; S.ev.push({ k: 'healed', f: g }); } if (any) S.ev.push({ k: 'heal', f }); } }
      if (f.boss) {
        const fr = f.hp / f.max; while (f.calls.length && fr <= f.calls[0]) { f.calls.shift(); S.ev.push({ k: 'roar', f }); for (let i = 0; i < 6; i++) { const c = spawn(S, f.F.calls, Math.max(0, f.d - 30 - i * 16), S.mode.hpK * D.hpScale(S.wave)); c.x = f.x; c.y = f.y; } }
        f.specT -= dt;
        if (f.specT <= 0) {
          f.specT = f.F.bubble ? 10 : 12;
          if (f.F.bell || f.F.freeze) { const r = f.F.bell ? 150 : 135; let n = 0; for (const t of S.towers) if (Math.hypot(t.x - f.x, t.y - f.y) < r) { t.stun = f.F.bell ? 1.8 : 2.5; t.frozen = !!f.F.freeze; n++; } S.ev.push({ k: f.F.bell ? 'bell' : 'freeze', f, n }); }
          if (f.F.bubble) { f.bubble = 10; S.ev.push({ k: 'bubbleUp', f }); }
        }
      }
      if (f.d >= S.path.len) { f.alive = false; f.leaked = true; const l = f.boss ? S.lives : Math.ceil(f.hp / f.max * f.F.leak) || 1; S.lives -= l; S.stats.leaks += l; S.ev.push({ k: 'leak', f, n: l }); }
    }
    // pads (Lily) slow whoever wades through
    for (const pd of S.pads) { pd.t -= dt; for (const f of S.foes) if (f.alive && !f.air && Math.abs(f.d - pd.d) < 22) f.padT = 0.4; }
    S.pads = S.pads.filter((p) => p.t > 0);
    for (const sp of S.spores) { sp.t -= dt; sp.acc += dt; if (sp.acc >= 1) { sp.acc -= 1; for (const f of S.foes) if (f.alive && !f.air && Math.hypot(f.x - sp.x, f.y - sp.y) < sp.r) hurt(S, f, 1, 'gust', sp.src); } }
    S.spores = S.spores.filter((p) => p.t > 0);
    // rolling shells / hedgehog rolls travel back up the river and hit everyone once
    for (const r of S.rolls) { r.d -= r.v * dt; const p = at(S.path, r.d); r.x = p.x; r.y = p.y; for (const f of S.foes) if (f.alive && !f.air && !r.hit.has(f.id) && Math.abs(f.d - r.d) < 26) { r.hit.add(f.id); hurt(S, f, r.dmg, 'blunt', r.src); if (!f.boss) f.stun = Math.max(f.stun, 0.4); } if (r.d <= 0) r.dead = true; }
    S.rolls = S.rolls.filter((r) => !r.dead);
    // defenders
    for (const t of S.towers) {
      t.anim = Math.max(0, t.anim - dt); if (t.stun > 0) { t.stun -= dt; if (t.stun <= 0) t.frozen = false; continue; }
      const st = t.st; let rate = st.rate;
      for (const o of S.towers) if (o.k === 'wick' && o.st.aura && o !== t && Math.hypot(o.x - t.x, o.y - t.y) <= o.st.range) { rate *= o.st.aura; break; }
      // timed specials
      const spec = (key, every, fn) => { t.specT[key] = (t.specT[key] || every * 0.5) - dt; if (t.specT[key] <= 0) { if (fn() !== false) t.specT[key] = every; else t.specT[key] = 0.25; } };
      if (st.ring) spec('ring', st.ring, () => { const all = inRange(S, t, st.range * 0.75, true); if (!all.length) return false; all.forEach((f) => { hurt(S, f, 3, 'fire', t); f.burn = Math.max(f.burn, st.burn); f.burnT = 3; }); S.ev.push({ k: 'ring', t }); t.anim = 0.3; });
      if (st.whirl) spec('whirl', st.whirl, () => { const all = inRange(S, t, st.range * 1.6, true).filter((f) => !f.boss).sort((a, b) => b.d - a.d).slice(0, 8); if (!all.length) return false; all.forEach((f) => { f.d = Math.max(0, f.d - 180); f.stun = 0.6; }); S.ev.push({ k: 'whirl', t, n: all.length }); t.anim = 0.4; });
      if (st.swoop) spec('swoop', st.swoop, () => { const list = S.foes.filter((f) => f.alive).sort((a, b) => b.d - a.d).slice(0, st.swoopN); if (!list.length) return false; list.forEach((f) => hurt(S, f, st.swoopD * (f.air ? (st.airK || 1) : 1), 'sharp', t)); S.ev.push({ k: 'swoop', t, list: list.map((f) => ({ x: f.x, y: f.y })) }); t.anim = 0.5; });
      if (st.croak) spec('croak', st.croak, () => { const all = inRange(S, t, st.range, true); if (!all.length) return false; all.forEach((f) => { if (!f.boss) f.stun = Math.max(f.stun, 0.55); if (st.croakD) hurt(S, f, st.croakD, 'gust', t); }); S.ev.push({ k: 'croak', t }); t.anim = 0.35; });
      if (st.roll) spec('roll', st.roll, () => { if (!S.foes.some((f) => f.alive && !f.air)) return false; S.rolls.push({ d: S.path.len, v: 380, dmg: 10, src: t, hit: new Set(), kind: 'shell' }); S.ev.push({ k: 'roll', t }); t.anim = 0.5; });
      if (st.pads) spec('pads', 6, () => { const pt = nearestOnPath(S.path, t.x, t.y); if (pt.dist > st.range) return false; const d = pt.d + (S.R() - 0.5) * 60; S.pads.push({ d, t: 12, ...at(S.path, d) }); if (S.pads.length > 12) S.pads.shift(); });
      // the main attack
      t.cool -= dt; if (t.cool > 0) continue;
      if (st.farm && !st.dmg) continue;
      if (st.shot === 'puff') {
        const all = inRange(S, t, st.range); if (!all.length) continue; t.cool = rate; t.anim = 0.3; S.ev.push({ k: 'puff', t });
        for (const f of all) { hurt(S, f, st.dmg, 'gust', t); if (!f.boss) f.d = Math.max(0, f.d - st.push * (f.air && st.gale ? 3 : 1)); if (f.air && st.gale && !f.boss) f.stun = Math.max(f.stun, 0.6); }
        if (st.spores) S.spores.push({ x: t.x, y: t.y, r: st.range, t: st.spores, acc: 0, src: t });
        continue;
      }
      if (st.shot === 'bonk') {
        const tg = pickTarget(S, t); if (!tg) continue; t.cool = rate; t.anim = 0.3; t.face = tg.x >= t.x ? 1 : -1;
        const list = st.aoe ? inRange(S, t, st.range) : [tg]; S.ev.push({ k: 'bonk', t, x: tg.x, y: tg.y });
        for (const f of list) { hurt(S, f, st.dmg, 'blunt', t); if (!f.boss) f.stun = Math.max(f.stun, st.stun || 0); }
        continue;
      }
      if (st.shot === 'tongue') {
        const tg = pickTarget(S, t); if (!tg) continue; t.cool = rate; t.anim = 0.35; t.face = tg.x >= t.x ? 1 : -1; S.ev.push({ k: 'tongue', t, x: tg.x, y: tg.y - tg.F.r * 0.4 - (tg.air ? 22 : 0) });
        if (st.gulp && !tg.boss && !tg.F.armour && tg.hp <= st.gulp) { S.ev.push({ k: 'gulp', t, f: tg }); hurt(S, tg, tg.hp + 99, 'blunt', t); }
        else hurt(S, tg, st.dmg * (tg.air && st.airK ? st.airK : 1), 'sharp', t);
        continue;
      }
      const tg = pickTarget(S, t); if (!tg) continue;
      t.cool = rate; t.anim = 0.25; t.face = tg.x >= t.x ? 1 : -1;
      if (st.shot === 'slime') { const n = st.multi || 1; const list = [tg].concat(S.foes.filter((f) => f !== tg && canHit(S, t, f, seesHidden(S, t)) && Math.hypot(f.x - t.x, f.y - t.y) < st.range && f.slowT <= 0).slice(0, n - 1)); list.forEach((f) => shoot(S, t, f)); S.ev.push({ k: 'shoot', t }); continue; }
      const vol = st.volley || 1; const big = st.big && ((t.n = (t.n || 0) + 1) % st.big === 0);
      for (let i = 0; i < vol; i++) {
        const o = shoot(S, t, tg); if (vol > 1) { o.tx += (i - (vol - 1) / 2) * 22; o.ty += (S.R() - 0.5) * 16; }
        if (big) { o.dmg *= 4; o.splash = (o.splash || 30) * 1.7; o.stun = 1; o.big = true; }
      }
      S.ev.push({ k: 'shoot', t, big });
    }
    stepShots(S, dt);
    S.foes = S.foes.filter((f) => f.alive || false);
    if (S.hero) { const h = S.hero; h.storm = Math.max(0, h.storm - dt); h.roll = Math.max(0, h.roll - dt); }
    if (S.lives <= 0) { S.lives = 0; S.state = 'lost'; S.ev.push({ k: 'lost' }); return; }
    if (S.state === 'wave' && !S.q.length && !S.foes.length) endWave(S);
  }
  function endWave(S) {
    const n = S.wave; const bonus = 100 + n * 6; S.cash += bonus; let farm = 0; for (const t of S.towers) if (t.st.farm) { farm += t.st.farm; S.ev.push({ k: 'dig', t, n: t.st.farm }); } S.cash += farm;
    S.ev.push({ k: 'waveDone', n, bonus, farm }); S.state = 'build'; S.shots = []; S.rolls = [];
    if (n >= S.mode.waves) { S.state = 'won'; S.ev.push({ k: 'won' }); }
  }
  // the hero's big moves
  const STORM_CD = 35, ROLL_CD = 50;
  function heroStorm(S) { const h = S.hero; if (!h || !h.st.storm || h.storm > 0) return false; h.storm = STORM_CD; h.anim = 0.6;
    const n = h.st.storm === 2 ? 32 : 16; const r = h.st.range * 1.7; let hit = 0;
    for (const f of S.foes) if (f.alive && Math.hypot(f.x - h.x, f.y - h.y) < r) { hurt(S, f, h.st.dmg * 2 + (h.st.storm === 2 ? 6 : 3), 'sharp', h); hit++; }
    S.ev.push({ k: 'storm', t: h, n, r }); return true; }
  function heroRoll(S) { const h = S.hero; if (!h || !h.st.roll || h.roll > 0) return false; h.roll = ROLL_CD; h.anim = 0.6;
    S.rolls.push({ d: S.path.len, v: 520, dmg: 25 + h.lvl * 5, src: h, hit: new Set(), kind: 'hedgehog' }); S.ev.push({ k: 'heroRoll', t: h }); return true; }


  // ---- next-wave preview and a between-waves save (for CONTINUE) ----
  function peekWave(S) { // what the next wave holds: [{k, n}] biggest first, plus the boss key
    const n = S.wave + 1; if (n > S.mode.waves) return null; const cnt = {};
    for (const g of D.waveMix(n, S.seed + S.mapI * 31)) cnt[g[0]] = (cnt[g[0]] || 0) + g[1];
    const list = Object.keys(cnt).map((k) => ({ k, n: cnt[k] })).sort((a, b) => b.n * D.FOES[b.k].hp - a.n * D.FOES[a.k].hp);
    return { n, list, boss: S.map.bosses[n] || null };
  }
  function snapshot(S) {
    return { v: 1, mapI: S.mapI, modeI: S.modeI, seed: S.seed, wave: S.wave, lives: S.lives, cash: S.cash, stats: Object.assign({}, S.stats),
      towers: S.towers.map((t) => ({ k: t.k, x: t.x, y: t.y, up: t.up ? t.up.slice() : null, target: t.target, kills: t.kills, spent: t.spent, lvl: t.lvl, xp: t.xp, face: t.face })) };
  }
  function restore(o) {
    const S = create(o.mapI, o.modeI, o.seed); S.wave = o.wave; S.lives = o.lives; S.cash = o.cash; Object.assign(S.stats, o.stats || {});
    for (const q of o.towers || []) { const keep = S.cash; S.cash = 1e9; const t = place(S, q.k, q.x, q.y); S.cash = keep; if (!t) continue;
      if (q.up) t.up = q.up.slice(); if (q.lvl) { t.lvl = q.lvl; t.xp = q.xp || 0; } t.target = q.target || t.target; t.kills = q.kills || 0; t.spent = q.spent || t.spent; if (q.face) t.face = q.face; t.st = statsOf(t); }
    S.stats.spent = (o.stats && o.stats.spent) || S.stats.spent; S.ev.length = 0; return S;
  }
  return { peekWave, snapshot, restore, create, step, startWave, place, canPlace, costOf, upgrade, upCost, canUp, blockedBy, sell, sellValue, cycleTarget, statsOf, heroStorm, heroRoll, at, nearestOnPath, STORM_CD, ROLL_CD, price };
})();
if (typeof module !== 'undefined') module.exports = SIM;
