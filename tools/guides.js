// Writes the board layouts as JSON; tools/guides.py draws them as simple guide pictures to hand to ChatGPT.
const D = require('../src/data.js'); const fs = require('fs');
fs.writeFileSync('/tmp/hh/maps.json', JSON.stringify(D.MAPS.map((m) => ({ key: m.key, w: m.w, h: m.h, pts: m.pts, river: m.riverPts || null, bridges: m.bridges || [] }))));
