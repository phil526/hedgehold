// Headless balance bot: picks good spots (most river within reach), buys a mix, upgrades evenly, uses Bristle's moves.
// node tools/bot.js [map] [mode] [seed] [skill 0..1]
const SIM = require('../src/sim.js'); const D = require('../src/data.js');
const mapI = +(process.argv[2] || 0), modeI = +(process.argv[3] || 0), seed = +(process.argv[4] || 7), skill = +(process.argv[5] || 1);
const S = SIM.create(mapI, modeI, seed);
const samples = []; for (let d = 0; d < S.path.len; d += 12) samples.push(SIM.at(S.path, d));
function bestSpot(k) { const st = k === 'bristle' ? D.HERO : D.TOWERS[k]; let best = null, bv = -1;
  for (let x = S.map.bounds[0] + 10; x < S.map.bounds[2]; x += 18) for (let y = S.map.bounds[1] + 30; y < S.map.bounds[3]; y += 18) { if (!SIM.canPlace(S, k, x, y)) continue;
    let v = 0; for (const p of samples) if (Math.hypot(p.x - x, p.y - y) < st.range * 0.9) v++; v += (S.R() - 0.5) * (1 - skill) * 30; if (v > bv) { bv = v; best = [x, y]; } }
  return best; }
const plan = ['cobble', 'bristle', 'cobble', 'wick', 'shellby', 'thistle', 'burrow', 'cobble', 'lily', 'wick', 'puff', 'thistle', 'cobble', 'wick', 'thistle', 'lily', 'cobble', 'wick'];
const upPlan = { cobble: [1, 0, 1, 1, 0, 1], wick: [0, 0, 1, 0, 0], thistle: [0, 0, 1, 1, 0], shellby: [0, 0, 1, 1], burrow: [1, 1, 1, 0, 0], lily: [0, 1, 0, 0, 0], puff: [1, 1, 0, 0] };
let pi = 0;
function spend() {
  for (let g = 0; g < 40; g++) {
    // alternate: build when we have few, otherwise upgrade the weakest-upgraded defender
    const towers = S.towers.filter((t) => t.k !== 'bristle'); const nUp = towers.reduce((a, t) => a + t.up[0] + t.up[1], 0);
    const wantBuild = pi < plan.length && (towers.length < 4 || nUp >= towers.length * 1.2);
    if (wantBuild) { const k = plan[pi]; if (k === 'bristle' && S.hero) { pi++; continue; } if (S.cash < SIM.costOf(S, k)) return; const sp = bestSpot(k); if (sp && SIM.place(S, k, sp[0], sp[1])) { pi++; continue; } pi++; continue; }
    let best = null, bc = 1e9; for (const t of towers) { const n = t.up[0] + t.up[1]; const pl = upPlan[t.k]; if (!pl || n >= pl.length) continue; const p = pl[n]; if (!SIM.canUp(S, t, p)) continue; const c = SIM.upCost(S, t, p); if (c < bc) { bc = c; best = [t, p]; } }
    if (best) { if (S.cash < bc) return; SIM.upgrade(S, best[0], best[1]); continue; }
    if (pi < plan.length) { const k = plan[pi]; if (S.cash < SIM.costOf(S, k)) return; const sp = bestSpot(k); if (sp) SIM.place(S, k, sp[0], sp[1]); pi++; continue; }
    return;
  }
}
let n = 0; const log = [];
while (S.state !== 'won' && S.state !== 'lost' && n < 400000) {
  if (S.state === 'build') { spend(); SIM.startWave(S); log.push(`w${S.wave} cash${S.cash} lives${S.lives} towers${S.towers.length}`); }
  SIM.step(S, 1 / 30); if (S.hero) { SIM.heroStorm(S); SIM.heroRoll(S); } S.ev.length = 0; n++;
  if (process.env.BOSS && n % 300 === 0) { const b = S.foes.find((f) => f.boss); if (b) console.log('t', Math.round(S.t), b.k, 'hp', Math.round(b.hp), 'd', Math.round(b.d), '/', Math.round(S.path.len), 'stun towers', S.towers.filter((t) => t.stun > 0).length); }
  if (S.state === 'build' && S.wave % 5 === 0 && process.env.LOG) log.push(`  after w${S.wave}: lives ${S.lives} leaks ${S.stats.leaks}`);
}
console.log(D.MAPS[mapI].key, D.MODES[modeI].key, 'skill', skill, '->', S.state, 'wave', S.wave, 'lives', S.lives, 'leaks', S.stats.leaks, 'kills', S.stats.kills, Math.round(S.t / 60) + 'min');
if (process.env.TOW) console.log(S.towers.map((t) => t.k + (t.k === 'bristle' ? ' L' + t.lvl : ' ' + t.up.join('/')) + ' dmg' + Math.round(t.dmg)).join(' | '));
if (process.env.LOG) console.log(log.join('\n'));
