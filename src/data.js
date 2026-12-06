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
// Clean painted boards (drawn by src/boards.js): one wide cobbled lane through open grass, trees and rocks kept to the edges.
// ctrl = the lane's bends (laid out on 1600 x 900, scaled to the 1536 x 1024 paintings); pts = the smooth route the raiders walk. keep = the hedge gate at the end.
function smoothPath(ctrl, step) { // Catmull-Rom through the bends, sampled about every `step` px
  const out = []; const P = ctrl.map((p) => ({ x: p[0], y: p[1] }));
  for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y) / (step || 18)));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([Math.round(f(p0.x, p1.x, p2.x, p3.x) * 10) / 10, Math.round(f(p0.y, p1.y, p2.y, p3.y) * 10) / 10]); } }
  out.push(ctrl[ctrl.length - 1]); return out;
}
// FIT: routes traced from the painted boards (tools/fitlane.py); falls back to the smoothed guide route
const FIT = {/*FIT*/ meadow: [[-60,213],[20,212],[40,212],[64,211],[87,207],[110,201],[132,201],[155,207],[178,211],[202,214],[226,217],[249,224],[270,234],[289,249],[304,267],[316,287],[324,310],[329,333],[332,357],[333,381],[333,405],[334,429],[334,453],[334,477],[333,500],[331,524],[330,548],[328,572],[326,596],[325,620],[325,644],[325,668],[326,692],[329,716],[334,739],[341,762],[350,784],[363,804],[378,822],[397,838],[417,849],[440,857],[463,862],[487,863],[511,862],[534,857],[557,849],[578,838],[596,823],[611,804],[623,784],[631,761],[636,738],[640,714],[642,690],[643,667],[644,643],[643,619],[643,595],[641,571],[640,547],[640,523],[639,499],[639,475],[639,451],[638,427],[638,403],[640,379],[643,355],[647,332],[654,309],[664,287],[676,267],[692,249],[710,234],[732,223],[754,216],[778,211],[802,211],[825,213],[848,219],[870,228],[890,242],[907,258],[920,278],[930,300],[937,323],[941,346],[944,370],[946,394],[947,418],[947,442],[947,466],[946,490],[945,514],[944,538],[943,562],[943,586],[943,610],[943,634],[944,658],[946,682],[949,705],[954,729],[961,752],[970,773],[984,793],[1000,811],[1019,824],[1041,834],[1064,838],[1088,839],[1111,835],[1134,826],[1153,813],[1170,796],[1182,776],[1192,754],[1198,731],[1203,708],[1206,684],[1208,660],[1209,636],[1209,612],[1208,588],[1207,564],[1207,540],[1206,516],[1206,492],[1207,468],[1208,445],[1211,421],[1216,397],[1223,375],[1234,353],[1248,335],[1267,320],[1288,310],[1311,305],[1335,303],[1359,302],[1383,300],[1406,295],[1428,294],[1451,298],[1474,301],[1498,301],[1518,301],[1596,302]], crossing: [[-60,817],[20,818],[40,818],[63,814],[85,808],[108,808],[130,813],[154,813],[178,809],[200,802],[221,791],[241,777],[257,760],[271,740],[282,719],[290,696],[295,673],[298,649],[300,625],[300,602],[299,578],[298,554],[295,530],[291,506],[287,482],[283,459],[281,435],[280,411],[281,387],[285,364],[291,340],[300,318],[311,297],[325,278],[341,260],[359,244],[379,231],[400,221],[423,214],[447,210],[470,210],[494,213],[517,219],[539,229],[558,242],[576,259],[590,277],[602,298],[611,320],[618,343],[622,367],[625,390],[629,414],[635,437],[643,460],[654,480],[669,499],[687,514],[708,526],[731,533],[754,533],[778,531],[802,529],[826,529],[850,530],[873,532],[897,533],[919,528],[939,516],[956,499],[969,479],[979,457],[986,435],[990,411],[992,387],[994,363],[998,340],[1004,316],[1012,294],[1024,273],[1038,254],[1054,237],[1073,222],[1094,211],[1117,203],[1140,200],[1164,200],[1187,204],[1210,212],[1230,225],[1247,241],[1260,260],[1271,282],[1279,304],[1283,328],[1287,352],[1288,375],[1289,399],[1290,423],[1289,447],[1288,471],[1286,495],[1284,519],[1282,543],[1279,567],[1275,590],[1270,614],[1262,636],[1252,658],[1242,680],[1231,701],[1222,723],[1216,747],[1215,770],[1218,794],[1226,816],[1239,836],[1256,853],[1276,865],[1298,873],[1322,877],[1345,878],[1369,877],[1393,874],[1416,869],[1438,869],[1461,874],[1485,875],[1509,874],[1525,874],[1596,874]], hollow: [[-60,524],[20,524],[40,525],[64,527],[87,525],[111,521],[134,516],[156,507],[177,495],[197,485],[219,482],[243,482],[266,479],[289,473],[309,462],[328,447],[347,433],[368,423],[389,411],[409,401],[431,395],[455,391],[478,389],[502,389],[526,390],[549,393],[572,399],[594,405],[616,415],[638,425],[659,435],[680,447],[700,460],[718,475],[735,492],[751,511],[765,530],[779,549],[792,569],[805,589],[821,607],[838,624],[857,639],[877,650],[899,659],[921,668],[942,677],[965,680],[989,678],[1013,677],[1036,672],[1059,666],[1082,658],[1104,649],[1125,639],[1146,626],[1166,613],[1186,600],[1203,584],[1219,567],[1236,550],[1254,535],[1275,524],[1297,517],[1321,514],[1344,515],[1368,518],[1392,519],[1416,518],[1440,518],[1464,518],[1488,518],[1512,517],[1536,517],[1596,517]], crossing_river: [[818,-20],[834,48],[835,120],[825,192],[812,264],[797,336],[802,408],[814,456],[818,540],[817,624],[803,672],[795,744],[798,816],[813,888],[820,936],[830,1008],[830,1050]], crossing_bridges: [[820,530]], };
const MAPS = [
  { key: 'meadow', name: 'Meadow Lane', tag: 'Long winding lane · Beginner', w: 1536, h: 1024, music: 'area0', bounds: [24, 24, 1512, 1000], land: true, seed: 11, theme: 'meadow',
    ctrl: [[-60, 190], [230, 190], [330, 250], [350, 380], [340, 620], [400, 730], [520, 760], [630, 720], [670, 600], [670, 330], [720, 220], [830, 185], [940, 220], [985, 330], [985, 590], [1030, 700], [1140, 740], [1250, 700], [1290, 590], [1295, 380], [1340, 285], [1450, 265], [1680, 265]],
    bosses: { 20: 'tollmaw', 30: 'boghag', 40: 'kite' } },
  { key: 'crossing', name: 'Mill Crossing', tag: 'Over the mill bridge · Medium', w: 1536, h: 1024, music: 'area2', bounds: [24, 24, 1512, 1000], land: true, seed: 23, theme: 'river',
    ctrl: [[-60, 700], [180, 700], [290, 640], [320, 510], [300, 360], [340, 250], [450, 185], [580, 200], [650, 290], [690, 420], [790, 470], [960, 470], [1050, 400], [1090, 260], [1180, 175], [1310, 190], [1370, 300], [1360, 520], [1300, 660], [1350, 760], [1460, 780], [1680, 760]],
    river: [[860, -40], [870, 120], [840, 300], [875, 470], [850, 650], [880, 940]], bridges: [[875, 470]],
    bosses: { 20: 'frostqueen', 30: 'tinker', 40: 'kite' } },
  { key: 'hollow', name: 'Bramble Hollow', tag: 'Short and quick · Hard', w: 1536, h: 1024, music: 'area3', bounds: [24, 24, 1512, 1000], land: true, seed: 37, theme: 'dusk', spdK: 0.85, cashBonus: 150,
    ctrl: [[-60, 460], [260, 460], [380, 380], [560, 340], [760, 420], [900, 560], [1060, 600], [1230, 540], [1360, 450], [1680, 440]],
    bosses: { 20: 'tollmaw', 30: 'tinker', 40: 'kite' } },
];
MAPS.forEach((m) => { const sc = (p) => [Math.round(p[0] * 0.96), Math.round(p[1] * 1024 / 900)]; m.ctrl = m.ctrl.map(sc); if (m.river) m.river = m.river.map(sc); if (m.bridges) m.bridges = m.bridges.map(sc); m.pts = FIT[m.key] || smoothPath(m.ctrl, 18); m.img = 'board_' + m.key; if (m.river) m.riverPts = FIT[m.key + '_river'] || smoothPath(m.river, 20); if (FIT[m.key + '_bridges']) m.bridges = FIT[m.key + '_bridges']; });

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

if (typeof module !== 'undefined') module.exports = { smoothPath, TOWERS, TOWER_ORDER, HERO, FOES, MAPS, MODES, WAVES, waveMix, hpScale };
