// HEDGEHOLD - game data: defenders, their upgrade paths, the raiders, the maps and the waves.
// Plain data only (no drawing, no DOM) so it can be lifted into Godot / Unity later as JSON.
'use strict';

// ---- defenders ----
// dmg types: sharp (quills, talons, tongue), blunt (stones, bonks), fire, gust, slime.
// Each upgrade is a list of changes applied on top of the base stats: { set: {...}, add: {...}, mul: {...} }.
const TOWERS = {
  cobble: {
    name: 'Cobble', title: 'Stone Gnome', cost: 300, range: 125, rate: 1.4, dmg: 2, type: 'blunt', shot: 'stone', splash: 34, ground: true,
    blurb: 'Lobs stones that knock over a whole huddle of goblins.',
    paths: [
      [{ n: 'Bigger Boulders', c: 240, d: 'Wider splash, +1 damage', add: { splash: 12, dmg: 1 } },
        { n: 'Rock Rumble', c: 520, d: 'Stones stun for a moment', set: { stun: 0.45 } },
        { n: 'Mountain Heart', c: 1900, d: 'Every 3rd throw is a huge boulder', set: { big: 3 }, add: { dmg: 2 } }],
      [{ n: 'Quick Hands', c: 220, d: 'Throws much faster', mul: { rate: 0.7 } },
        { n: 'Skimming Stones', c: 460, d: 'Stones skip on to 2 more raiders', set: { skip: 2 } },
        { n: 'Avalanche', c: 1700, d: 'Throws 3 stones at once', set: { volley: 3 }, mul: { rate: 0.85 } }],
    ],
  },
  puff: {
    name: 'Puff', title: 'Puffball', cost: 260, range: 82, rate: 1.6, dmg: 1, type: 'gust', shot: 'puff', aoe: true, push: 16, air: true,
    blurb: 'Puffs every raider nearby back up the river. Hits fliers.',
    paths: [
      [{ n: 'Big Breath', c: 280, d: 'Pushes further, longer reach', add: { push: 16, range: 14 } },
        { n: 'Gale', c: 700, d: 'Fliers are blown right back and dazed', set: { gale: true } },
        { n: 'Whirlwind', c: 2300, d: 'Every 7 s a whirlwind carries 8 raiders back', set: { whirl: 7 } }],
      [{ n: 'Spore Cloud', c: 250, d: 'Leaves stinging spores (1 a second)', set: { spores: 3 } },
        { n: 'Sneezy', c: 560, d: 'Puffs much faster', mul: { rate: 0.6 } },
        { n: 'Giant Puff', c: 1800, d: 'Huge puffs: +3 damage, more reach', add: { dmg: 3, range: 25 } }],
    ],
  },
  wick: {
    name: 'Wick', title: 'Ember Sprite', cost: 380, range: 135, rate: 1.0, dmg: 1, type: 'fire', shot: 'ember', burn: 1, air: true,
    blurb: 'Flings embers that keep burning. Hits fliers.',
    paths: [
      [{ n: 'Hotter Flames', c: 340, d: 'Burns twice as hard', add: { burn: 1 } },
        { n: 'Ring of Fire', c: 900, d: 'Every 4 s a fire ring hits everything near', set: { ring: 4 } },
        { n: 'Phoenix Wick', c: 2600, d: 'Rapid embers that pierce 3', mul: { rate: 0.38 }, set: { pierce: 3 } }],
      [{ n: 'Long Flare', c: 300, d: 'More reach, sees sneaky goblins', add: { range: 40 }, set: { see: true } },
        { n: 'Signal Flare', c: 620, d: 'Marked raiders take +1 from every hit', set: { mark: true } },
        { n: 'Lantern Lord', c: 1500, d: 'Defenders in reach attack 20% faster', set: { aura: 0.8 } }],
    ],
  },
  thistle: {
    name: 'Thistle', title: 'Barn Owl', cost: 450, range: 165, rate: 1.3, dmg: 2, type: 'sharp', shot: 'seed', splash: 22, air: true, see: true,
    blurb: 'Drops seed bombs from high up. Sees sneaky goblins and hits fliers.',
    paths: [
      [{ n: 'Night Eyes', c: 260, d: 'More reach; defenders near can see sneaks', add: { range: 30 }, set: { eyes: true } },
        { n: 'Seed Barrage', c: 720, d: 'Drops 3 seed bombs', set: { volley: 3 } },
        { n: 'Storm of Seeds', c: 2400, d: 'Fast and fierce: +2 damage', mul: { rate: 0.45 }, add: { dmg: 2 } }],
      [{ n: 'Sharp Talons', c: 300, d: 'Triple damage to fliers', set: { airK: 3 } },
        { n: 'Swoop', c: 800, d: 'Every 3 s swoops the river, hits 6', set: { swoop: 3, swoopN: 6, swoopD: 3 } },
        { n: 'Great Horned', c: 2100, d: 'Swoops every 1.5 s for 6, hits 12', set: { swoop: 1.5, swoopN: 12, swoopD: 6 } }],
    ],
  },
  burrow: {
    name: 'Burrow', title: 'Mole', cost: 340, range: 72, rate: 1.2, dmg: 3, type: 'blunt', shot: 'bonk', stun: 0.25, ground: true,
    blurb: 'Pops up and bonks raiders on the head. Can dig up acorns.',
    paths: [
      [{ n: 'Tremor', c: 420, d: 'Each bonk hits everyone in reach', set: { aoe: true } },
        { n: 'Earthquake', c: 1200, d: 'Long stuns', set: { stun: 0.8 } },
        { n: 'Molehill Mountain', c: 2800, d: 'Huge bonks: +6 damage, faster', add: { dmg: 6 }, mul: { rate: 0.7 } }],
      [{ n: 'Acorn Digger', c: 400, d: 'Digs up 60 acorns each wave', set: { farm: 60 } },
        { n: 'Treasure Hunter', c: 950, d: 'Digs up 160 acorns each wave', set: { farm: 160 } },
        { n: 'Golden Burrow', c: 2500, d: 'Digs up 420 acorns each wave', set: { farm: 420 } }],
    ],
  },
  lily: {
    name: 'Lily', title: 'Frog', cost: 400, range: 100, rate: 1.5, dmg: 2, type: 'sharp', shot: 'tongue', air: true,
    blurb: 'Lashes out her tongue. Hits fliers and gulps small goblins later.',
    paths: [
      [{ n: 'Gulp', c: 360, d: 'Swallows small raiders whole', set: { gulp: 6 } },
        { n: 'Long Tongue', c: 520, d: 'More reach and faster', add: { range: 45 }, mul: { rate: 0.7 } },
        { n: 'Bullfrog', c: 2000, d: 'Gulps big raiders too; +8 damage', set: { gulp: 40 }, add: { dmg: 8 } }],
      [{ n: 'Lily Pads', c: 300, d: 'Floats lily pads that slow the river', set: { pads: true } },
        { n: 'Croak', c: 620, d: 'Every 4 s a croak dazes all near', set: { croak: 4 } },
        { n: 'Frog Chorus', c: 1600, d: 'Croaks every 2 s and hurts (3)', set: { croak: 2, croakD: 3 } }],
    ],
  },
  shellby: {
    name: 'Shellby', title: 'Snail', cost: 280, range: 92, rate: 1.0, dmg: 0, type: 'slime', shot: 'slime', slow: 0.5, slowT: 3, ground: true,
    blurb: 'Slimes raiders so they slow right down.',
    paths: [
      [{ n: 'Sticky Slime', c: 250, d: 'Slows more, slimes 2 at once', set: { slow: 0.35, multi: 2 } },
        { n: 'Slime Puddles', c: 560, d: 'Globs splash everyone near', set: { splash: 30 } },
        { n: 'Salty Shell', c: 1500, d: 'Slimed raiders take +2 from every hit', set: { soft: 2 } }],
      [{ n: 'Shell Spin', c: 380, d: 'Slime melts shells and armour', set: { melt: true }, add: { dmg: 1 } },
        { n: 'Fizzing Slime', c: 700, d: 'Slime stings (2 a second)', set: { sting: 2 } },
        { n: 'Grand Shell Roll', c: 2000, d: 'Every 8 s rolls up the river: 10 to all', set: { roll: 8 } }],
    ],
  },
};
const TOWER_ORDER = ['cobble', 'puff', 'shellby', 'burrow', 'wick', 'lily', 'thistle'];

// the one hero: Bristle levels up from the damage done near her
const HERO = {
  key: 'bristle', name: 'Bristle', title: 'Hero Hedgehog', cost: 520, range: 125, rate: 0.55, dmg: 1, type: 'sharp', shot: 'quill', air: true,
  blurb: 'Your hero. Levels up as the fight goes on and learns two big moves.',
  xpTo: [0, 0, 40, 120, 260, 480, 800, 1250, 1850, 2600, 3600], // xp needed for level 2..10
  levels: [null, null,
    { d: 'Faster quills', mul: { rate: 0.8 } },
    { d: 'QUILL STORM unlocked', set: { storm: 1 } },
    { d: 'Longer reach', add: { range: 25 } },
    { d: '+1 damage', add: { dmg: 1 } },
    { d: 'Quills pierce 2', set: { pierce: 2 } },
    { d: 'HEDGEHOG ROLL unlocked', set: { roll: 1 } },
    { d: 'Faster again', mul: { rate: 0.75 } },
    { d: 'Sees sneaks, x2 vs fliers', set: { see: true, airK: 2 } },
    { d: '+2 damage, bigger storm', add: { dmg: 2 }, set: { storm: 2 } }],
};

// ---- raiders ----
// hp, speed (board px a second), bounty (acorns), leak (lanterns lost), r = drawn size
const FOES = {
  goblin: { name: 'Toll Goblin', hp: 3, spd: 46, bounty: 3, leak: 1, r: 44, art: 'goblin' },
  scamp: { name: 'Scamp', hp: 2, spd: 82, bounty: 3, leak: 1, r: 38, art: 'goblin', tint: 'scamp' },
  imp: { name: 'Bog Imp', hp: 4, spd: 66, bounty: 4, leak: 1, r: 40, art: 'imp', air: true },
  sneak: { name: 'Mist Goblin', hp: 5, spd: 54, bounty: 5, leak: 1, r: 44, art: 'goblin', hidden: true },
  mossback: { name: 'Mossback', hp: 11, spd: 36, bounty: 7, leak: 2, r: 52, art: 'mossback', shell: true },
  ropegob: { name: 'Rope Goblin', hp: 7, spd: 52, bounty: 6, leak: 1, r: 48, art: 'ropegob', dash: true },
  shaman: { name: 'Toadstool Shaman', hp: 14, spd: 38, bounty: 10, leak: 2, r: 58, art: 'shaman', heal: true },
  ogre: { name: 'Shield Ogre', hp: 32, spd: 30, bounty: 16, leak: 4, r: 64, art: 'ogre', armour: 2 },
  troll: { name: 'River Troll', hp: 60, spd: 27, bounty: 22, leak: 8, r: 74, art: 'troll', split: ['mossback', 'mossback', 'goblin', 'goblin'] },
  // bosses (one each at the last wave of a difficulty; they bring helpers when hurt)
  tollmaw: { name: 'Old Tollmaw', hp: 320, spd: 16, bounty: 300, leak: 999, r: 118, art: 'tollmaw', boss: true, calls: 'goblin', bell: true },
  boghag: { name: 'The Bog Hag', hp: 1400, spd: 15, bounty: 500, leak: 999, r: 112, art: 'boghag', boss: true, calls: 'imp', bubble: true },
  frostqueen: { name: 'Frost Troll Queen', hp: 300, spd: 15, bounty: 400, leak: 999, r: 118, art: 'frostqueen', boss: true, calls: 'mossback', freeze: true },
  tinker: { name: 'The Tinker King', hp: 1600, spd: 14, bounty: 500, leak: 999, r: 116, art: 'tinker', boss: true, calls: 'ropegob', armour: 2 },
  kite: { name: 'Grumbold on a Kite', hp: 3200, spd: 18, bounty: 800, leak: 999, r: 120, art: 'kite', boss: true, calls: 'imp', air: true },
};

// ---- maps ----
// pts = the raiders' route along the river (board px of the painted map). keep = where the hedge folk live (the end).
const MAPS = [
  { key: 'wend', name: 'The Wend', tag: 'Winding river · Beginner', img: 'board_wend', w: 1318, h: 742, music: 'area0', bounds: [26, 34, 1292, 712],
    pts: [[-40, 388], [20, 386], [65, 388], [110, 394], [160, 402], [205, 416], [255, 428], [300, 427], [350, 411], [400, 397], [445, 399], [495, 406], [545, 414], [595, 422], [640, 419], [690, 396], [732, 374], [780, 358], [832, 358], [880, 374], [919, 386], [979, 411], [1039, 422], [1099, 411], [1152, 396], [1232, 378], [1299, 372], [1360, 372]],
    bosses: { 20: 'tollmaw', 30: 'boghag', 40: 'kite' } },
  { key: 'beyond', name: 'Beyond the Wend', tag: 'Straight run · Hard', img: 'board_beyond', w: 1368, h: 770, music: 'area3', bounds: [30, 40, 1336, 736], hard: true,
    pts: [[-40, 404], [60, 404], [180, 406], [300, 410], [420, 409], [540, 408], [660, 410], [780, 413], [900, 417], [1020, 415], [1140, 412], [1260, 406], [1410, 404]],
    bosses: { 20: 'frostqueen', 30: 'tinker', 40: 'kite' } },
];

// ---- difficulty ----
const MODES = [
  { key: 'easy', name: 'Easy', waves: 20, lives: 150, cash: 700, price: 0.85, hpK: 1 },
  { key: 'medium', name: 'Medium', waves: 30, lives: 100, cash: 650, price: 1, hpK: 1 },
  { key: 'hard', name: 'Hard', waves: 40, lives: 50, cash: 650, price: 1.1, hpK: 1.12 },
];

// ---- waves ----
// hand-made opening waves, then a budget-based mix. Each group: [foe, count, gap seconds, start delay]
const WAVES = [
  [['goblin', 12, 0.95, 0]],
  [['goblin', 22, 0.7, 0]],
  [['goblin', 16, 0.7, 0], ['scamp', 6, 0.8, 4]],
  [['goblin', 30, 0.45, 0]],
  [['imp', 8, 1.0, 0], ['goblin', 14, 0.6, 2]],
  [['goblin', 18, 0.5, 0], ['mossback', 4, 2.0, 3]],
  [['imp', 18, 0.65, 0], ['scamp', 10, 0.5, 6]],
  [['mossback', 8, 1.3, 0], ['ropegob', 6, 1.2, 4]],
  [['goblin', 40, 0.3, 0], ['scamp', 12, 0.4, 5]],
  [['mossback', 10, 0.9, 0], ['imp', 12, 0.7, 3], ['troll', 1, 1, 10]],
  [['sneak', 8, 1.0, 0], ['goblin', 30, 0.35, 2]],
  [['ropegob', 12, 0.8, 0], ['mossback', 12, 0.8, 4]],
  [['shaman', 3, 3, 0], ['mossback', 14, 0.6, 1], ['imp', 16, 0.5, 6]],
  [['sneak', 16, 0.6, 0], ['scamp', 24, 0.35, 3]],
  [['ogre', 3, 3, 0], ['goblin', 40, 0.25, 2], ['ropegob', 10, 0.7, 6]],
];
const UNLOCK = { goblin: 1, scamp: 3, imp: 5, mossback: 6, ropegob: 8, troll: 10, sneak: 11, shaman: 13, ogre: 15 };
const FOE_COST = { goblin: 1, scamp: 1.1, imp: 1.4, sneak: 1.8, mossback: 3.6, ropegob: 2.6, shaman: 6, ogre: 13, troll: 30 };
function waveMix(n, seed) { // n is 1-based. Returns groups as above
  if (n <= WAVES.length) return WAVES[n - 1];
  let s = (seed * 9301 + n * 49297) % 233280; const R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const budget = 70 * Math.pow(1.13, n - WAVES.length); const kinds = Object.keys(UNLOCK).filter((k) => UNLOCK[k] <= n);
  const groups = []; let left = budget, delay = 0;
  const big = n % 5 === 0 ? (n >= 25 ? 'troll' : 'ogre') : null;
  if (big) { const c = Math.max(1, Math.floor(budget * 0.35 / FOE_COST[big])); groups.push([big, c, Math.max(1, 6 - n * 0.1), 0]); left -= c * FOE_COST[big]; delay = 3; }
  while (left > 2 && groups.length < 6) {
    const k = kinds[Math.floor(R() * kinds.length)]; const share = left * (0.3 + R() * 0.4); const c = Math.max(2, Math.floor(share / FOE_COST[k]));
    const gap = Math.max(0.12, Math.min(1.2, 14 / c)); groups.push([k, c, gap, delay]); left -= c * FOE_COST[k]; delay += 2 + R() * 4;
  }
  return groups;
}
// hp grows gently in the late waves so the big upgrades matter
const hpScale = (n) => n <= 20 ? 1 : 1 + (n - 20) * 0.07;

if (typeof module !== 'undefined') module.exports = { TOWERS, TOWER_ORDER, HERO, FOES, MAPS, MODES, WAVES, waveMix, hpScale };
