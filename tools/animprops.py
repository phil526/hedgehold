# Bakes gentle motion loops for the props painted into each board (trees, brambles, flowers, reeds, water,
# flags, hanging lanterns, the mill wheel) and swaying grass patches. Each loop is a strip of F frames made by
# warping the painting itself with a displacement that fades to zero at the rectangle's edges, so the frames
# sit seamlessly on the board. Writes assets/sprites/anim_<board>_<i>.webp and src/anims.js.
# python3 tools/animprops.py
import json, math, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 16
# kind, rect [x0,y0,x1,y1], amp px, period s, extra
P = {
 'meadow': [
  ('sway', [1105, 0, 1315, 122], 3.5, 3.4, {'base': 108}), ('sway', [0, 745, 170, 958], 4, 3.8, {'base': 942}), ('sway', [1400, 735, 1536, 912], 3.5, 3.6, {'base': 902}),
  ('sway', [1040, 52, 1112, 136], 2.2, 2.2, {'base': 128}), ('sway', [215, 92, 278, 146], 2, 2.0, {'base': 138}), ('sway', [176, 890, 268, 982], 2.2, 2.3, {'base': 972}),
  ('sway', [1192, 905, 1258, 976], 2, 2.1, {'base': 966}), ('sway', [1405, 856, 1462, 916], 2, 2.4, {'base': 910}), ('sway', [1222, 222, 1268, 264], 1.8, 1.9, {'base': 258}),
  ('sway', [1262, 190, 1388, 262], 1.4, 3.0, {'base': 258}), ('sway', [1462, 190, 1536, 262], 1.4, 3.1, {'base': 258}),
  ('flag', [16, 26, 112, 104], 2.2, 1.6, {'pole': 22}), ('sway', [92, 36, 206, 146], 1.3, 2.6, {'base': 142}),
  ('swing', [1328, 136, 1372, 210], 2.4, 2.8, {'top': 146}), ('swing', [1470, 136, 1514, 210], 2.4, 3.1, {'top': 146}),
 ],
 'crossing': [
  ('sway', [40, 0, 210, 142], 3.5, 3.5, {'base': 136}), ('sway', [1390, 0, 1536, 152], 3.5, 3.7, {'base': 142}), ('sway', [512, 10, 614, 132], 2.4, 3.0, {'base': 126}),
  ('sway', [190, 80, 260, 138], 2, 2.1, {'base': 132}), ('sway', [1325, 64, 1385, 142], 2, 2.3, {'base': 136}), ('sway', [0, 890, 100, 978], 2.6, 3.2, {'base': 972}),
  ('sway', [115, 920, 214, 990], 2, 2.2, {'base': 984}), ('sway', [1345, 950, 1404, 1002], 1.8, 2.0, {'base': 996}), ('sway', [1475, 955, 1524, 1002], 1.8, 2.2, {'base': 996}),
  ('reeds', [692, 160, 752, 464], 2.4, 2.6, {}), ('reeds', [692, 596, 752, 1024], 2.4, 2.8, {}), ('reeds', [866, 0, 936, 464], 2.4, 2.7, {}), ('reeds', [866, 596, 936, 1024], 2.4, 2.5, {}),
  ('water', [750, 0, 870, 466], 2.2, 1.6, {}), ('water', [750, 594, 870, 1024], 2.2, 1.6, {}), ('water', [696, 118, 800, 178], 2.4, 0.9, {}),
  ('wheel', [702, 64, 790, 152], 0, 2.4, {'cx': 746, 'cy': 108, 'r': 40}),
  ('sway', [50, 650, 178, 778], 1.3, 2.6, {'base': 772}), ('swing', [1336, 698, 1380, 770], 2.4, 2.8, {'top': 708}), ('swing', [1472, 698, 1516, 770], 2.4, 3.0, {'top': 708}),
 ],
 'hollow': [
  ('leaves', [0, 0, 565, 128], 3, 3.6, {}), ('leaves', [1080, 0, 1536, 84], 3, 3.9, {}), ('leaves', [1360, 0, 1536, 70], 2.5, 3.3, {}),
  ('sway', [0, 108, 145, 246], 2.6, 3.0, {'base': 240}), ('sway', [160, 96, 315, 184], 2.2, 2.7, {'base': 178}), ('sway', [1415, 115, 1536, 262], 2.6, 3.1, {'base': 256}),
  ('sway', [1375, 685, 1536, 902], 3, 3.4, {'base': 896}), ('sway', [130, 815, 485, 1024], 3, 3.5, {'base': 1020}), ('sway', [1085, 885, 1185, 952], 1.8, 2.2, {'base': 948}),
  ('sway', [1165, 110, 1295, 196], 1.1, 2.6, {'base': 190}), ('sway', [1295, 875, 1462, 978], 1.1, 2.8, {'base': 972}),
  ('flag', [142, 220, 218, 304], 3, 1.5, {'pole': 150}), ('sway', [0, 245, 140, 392], 1.2, 2.8, {'base': 388}), ('swing', [104, 712, 180, 816], 2.6, 3.0, {'top': 716}),
 ],
}
GLOW = {  # runtime light: lanterns, windows, campfires (x, y, radius, kind)
 'meadow': [[1350, 176, 34, 'lamp'], [1492, 176, 34, 'lamp']],
 'crossing': [[1357, 738, 34, 'lamp'], [1494, 738, 34, 'lamp'], [651, 98, 22, 'window']],
 'hollow': [[142, 772, 40, 'lamp'], [1389, 424, 34, 'lamp'], [1508, 424, 34, 'lamp'], [148, 384, 60, 'fire']],
}

def edge(w, h, rect, W, H, m=14):
    x0, y0, x1, y1 = rect; xs = np.arange(w)[None, :].astype(float); ys = np.arange(h)[:, None].astype(float)
    def ss(d): d = np.clip(d / m, 0, 1); return d * d * (3 - 2 * d)
    e = np.ones((h, w))
    if x0 > 0: e = e * ss(xs)
    if x1 < W: e = e * ss(w - 1 - xs)
    if y0 > 0: e = e * ss(ys)
    if y1 < H: e = e * ss(h - 1 - ys)
    return e

def warp(img, dx, dy):
    h, w = dx.shape; yy, xx = np.mgrid[0:h, 0:w].astype(float)
    out = np.empty_like(img)
    for c in range(img.shape[2]): out[..., c] = nd.map_coordinates(img[..., c], [yy - dy, xx - dx], order=1, mode='nearest')
    return out

def frames(board, kind, rect, amp, ex, W, H):
    x0, y0, x1, y1 = rect; sub = board[y0:y1, x0:x1].astype(float); h, w = sub.shape[:2]
    E = edge(w, h, rect, W, H); xs = np.arange(w)[None, :] + x0; ys = np.arange(h)[:, None] + y0; out = []
    for f in range(F):
        t = 2 * math.pi * f / F; dx = np.zeros((h, w)); dy = np.zeros((h, w))
        if kind == 'sway':
            top = y0; L = np.clip((ex['base'] - ys) / max(1, ex['base'] - top), 0, 1) ** 1.3
            dx = amp * (np.sin(t) + 0.3 * np.sin(2 * t + ys / 23.0 + xs / 31.0)) * L * E
            dy = amp * 0.25 * np.sin(2 * t + xs / 27.0) * L * E
        elif kind == 'leaves':
            dx = amp * (np.sin(t - xs / 90.0) + 0.35 * np.sin(2 * t + ys / 17.0)) * E; dy = amp * 0.4 * np.sin(t - xs / 70.0 + 1) * E
        elif kind == 'reeds':
            dx = amp * (np.sin(t - ys / 45.0) + 0.3 * np.sin(2 * t - ys / 13.0)) * E
        elif kind == 'water':
            dx = amp * np.sin(t - ys / 11.0 + np.sin(xs / 9.0)) * E * 0.7; dy = amp * np.sin(t - ys / 17.0) * E
        elif kind == 'flag':
            k = np.clip((xs - ex['pole']) / max(1, x1 - ex['pole']), 0, 1); dy = amp * np.sin(t - (xs - ex['pole']) / 14.0) * k * E; dx = -amp * 0.4 * (1 - np.cos(t)) * k * E
        elif kind == 'swing':
            k = np.clip((ys - ex['top']) / max(1, y1 - ex['top']), 0, 1); dx = amp * np.sin(t) * k * E
        if kind == 'wheel':
            cx, cy, r = ex['cx'] - x0, ex['cy'] - y0, ex['r']; a = t / 8  # 1/8 turn per loop (8 spokes)
            yy, xx = np.mgrid[0:h, 0:w].astype(float); rx, ry = xx - cx, yy - cy; rr = np.hypot(rx, ry)
            sx = cx + rx * math.cos(a) - ry * math.sin(a); sy = cy + rx * math.sin(a) + ry * math.cos(a)
            wgt = np.clip((r - rr) / 6, 0, 1)[..., None]; rot = np.empty_like(sub)
            for c in range(3): rot[..., c] = nd.map_coordinates(sub[..., c], [sy, sx], order=1, mode='nearest')
            fr = sub * (1 - wgt) + rot * wgt
        else:
            fr = warp(sub, dx, dy)
        out.append(np.clip(fr, 0, 255).astype(np.uint8))
    return out

def grass_patches(board, key, rects, pts, n=16, seed=3):
    a = board.astype(int); Rr, G, B = a[..., 0], a[..., 1], a[..., 2]; grass = (G > Rr - 6) & (G > B + 12)
    H, W = grass.shape; rng = np.random.default_rng(seed); out = []; tries = 0
    path = np.array(pts, float)
    while len(out) < n and tries < 4000:
        tries += 1; w, h = int(rng.integers(150, 230)), int(rng.integers(90, 140)); x0, y0 = int(rng.integers(30, W - w - 30)), int(rng.integers(30, H - h - 30)); r = [x0, y0, x0 + w, y0 + h]
        if grass[y0:y0 + h, x0:x0 + w].mean() < 0.97: continue
        cx, cy = x0 + w / 2, y0 + h / 2
        if np.min(np.hypot(path[:, 0] - cx, path[:, 1] - cy)) < 70 + max(w, h) / 2: continue
        if any(not (r[2] < q[0] - 20 or r[0] > q[2] + 20 or r[3] < q[1] - 20 or r[1] > q[3] + 20) for q in rects + [o[1] for o in out]): continue
        out.append(('grass', r, 2.0, 2.6 + rng.random() * 1.2, {}))
    return out

def grass_frames(board, rect, amp, W, H):
    x0, y0, x1, y1 = rect; sub = board[y0:y1, x0:x1].astype(float); h, w = sub.shape[:2]; E = edge(w, h, rect, W, H, m=30)
    xs = np.arange(w)[None, :] + x0; ys = np.arange(h)[:, None] + y0; out = []
    for f in range(F):
        t = 2 * math.pi * f / F; blade = 0.55 + 0.45 * np.sin(ys / 5.0 + np.sin(xs / 7.0) * 2)  # streaky, like blades bending by different amounts
        dx = amp * np.sin(t - xs / 55.0) * blade * E; out.append(np.clip(warp(sub, dx, np.zeros_like(dx)), 0, 255).astype(np.uint8))
    return out

import sys
sys.path.insert(0, os.path.join(R, 'src'))
fit = json.loads(os.popen('node -e "const D=require(\'%s/src/data.js\');console.log(JSON.stringify(D.MAPS.map(m=>[m.key,m.pts])))"' % R).read())
fit = {k: v for k, v in fit}
meta = {}; total = 0
for key, props in P.items():
    board = np.asarray(Image.open(os.path.join(R, 'assets', 'boards', 'board_%s.jpg' % key)).convert('RGB'))
    H, W = board.shape[:2]; rects = [p[1] for p in props]
    allp = props + grass_patches(board, key, rects, fit[key])
    # open grass spots where the little creatures may sit, hop and land (away from the lane and the props)
    a = board.astype(int); gr = (a[..., 1] > a[..., 0] - 6) & (a[..., 1] > a[..., 2] + 12); path = np.array(fit[key], float); rng = np.random.default_rng(11); spots = []
    while len(spots) < 70:
        x, y = int(rng.integers(40, W - 40)), int(rng.integers(60, H - 30))
        if not gr[y - 6:y + 6, x - 6:x + 6].all() or np.min(np.hypot(path[:, 0] - x, path[:, 1] - y)) < 78: continue
        spots.append([x, y])
    meta[key] = {'props': [], 'glow': GLOW.get(key, []), 'spots': spots}
    a = board.astype(int); gm = ((a[..., 1] > a[..., 0] - 6) & (a[..., 1] > a[..., 2] + 20)).astype(np.uint8) * 255
    gim = Image.fromarray(gm).resize((384, 256), Image.BILINEAR); z = Image.new('RGBA', (384, 256), (255, 255, 255, 0)); z.putalpha(gim); z.save(os.path.join(R, 'assets', 'sprites', 'gmask_%s.webp' % key), 'WEBP', quality=70)
    for i, (kind, rect, amp, per, ex) in enumerate(allp):
        fr = grass_frames(board, rect, amp, W, H) if kind == 'grass' else frames(board, kind, rect, amp, ex, W, H)
        h, w = fr[0].shape[:2]; al = (np.clip(edge(w, h, rect, W, H, m=30 if kind == 'grass' else 14) * 2.2, 0, 1) * 255).astype(np.uint8)[..., None]
        fr = [np.concatenate([f, al], axis=2) for f in fr]
        strip = Image.fromarray(np.concatenate(fr, axis=1), 'RGBA'); name = 'anim_%s_%d' % (key, i); p = os.path.join(R, 'assets', 'sprites', name + '.webp')
        strip.save(p, 'WEBP', quality=82, alpha_quality=60, method=6); total += os.path.getsize(p)
        meta[key]['props'].append({'img': name, 'x': rect[0], 'y': rect[1], 'w': rect[2] - rect[0], 'h': rect[3] - rect[1], 'per': round(per, 2), 'ph': round((i * 0.37) % 1, 2), 'grass': kind == 'grass'})
open(os.path.join(R, 'src', 'anims.js'), 'w').write('// generated by tools/animprops.py: baked motion loops over each board (16 frames each) + light spots\nconst ANIMS = ' + json.dumps(meta, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = ANIMS;\n")
print('anim strips', round(total / 1024), 'KB', {k: len(v['props']) for k, v in meta.items()})
