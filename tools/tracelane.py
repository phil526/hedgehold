# Trace the painted lane on a board: lane-coloured mask -> distance transform -> walk the ridge from the left edge
# to the right edge. Writes /tmp/hh/fit_<key>.json {pts, width_med}. Needs numpy, scipy, Pillow.
# python3 tools/tracelane.py key board.jpg [startY]
import json, sys, math
import numpy as np
from PIL import Image
from scipy import ndimage as nd
key, img = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(img).convert('RGB')).astype(int); R, G, B = a[..., 0], a[..., 1], a[..., 2]
dirt = (R > 150) & (R > G + 8) & (G > B + 25) & (R - B > 60)
wood = (R > 90) & (R > G + 15) & (G > B + 10) & (R - B > 50) & (R < 200)
m = dirt | wood
P = 20; m = np.pad(m, P, mode='edge'); m = nd.binary_opening(m, iterations=2); m = nd.binary_closing(m, iterations=6); m = nd.binary_fill_holes(m)[P:-P, P:-P]
lab, n = nd.label(m); sizes = nd.sum(m, lab, range(1, n + 1)); m = lab == (1 + int(np.argmax(sizes)))  # biggest blob = the lane
dt = nd.distance_transform_edt(np.pad(m, ((0, 0), (40, 40)), mode='edge'))[:, 40:-40]  # pad sideways so the lane's ends are not pinched
H, W = m.shape
col = np.where(m[:, 2])[0]; y = float(np.median(col)) if len(col) else float(sys.argv[3])
x, ang = 0.0, 0.0; pts = [[x, y]]; ws = []
step = 8
for it in range(2000):
    best = None
    for da in np.linspace(-0.9, 0.9, 37):
        a2 = ang + da; nx, ny = x + math.cos(a2) * step, y + math.sin(a2) * step
        ix, iy = int(round(nx)), int(round(ny))
        if not (0 <= iy < H): continue
        v = dt[iy, min(W - 1, max(0, ix))] - abs(da) * 2.0
        if best is None or v > best[0]: best = (v, a2, nx, ny)
    _, ang, x, y = best; pts.append([x, y]); ws.append(dt[int(round(y)), min(W - 1, int(round(x)))] * 2)
    if x >= W - 1: break
# light smoothing, then extend 60 px past each edge so raiders walk in from off the board
sm = []
for i in range(len(pts)):
    j0, j1 = max(0, i - 3), min(len(pts), i + 4); sm.append([sum(p[0] for p in pts[j0:j1]) / (j1 - j0), sum(p[1] for p in pts[j0:j1]) / (j1 - j0)])
sm[0][0] = 0; sm[-1][0] = W
sm = [[-60, sm[0][1]]] + sm + [[W + 60, sm[-1][1]]]
out = [[round(p[0]), round(p[1])] for p in sm]
json.dump({'pts': out, 'width_med': sorted(ws)[len(ws) // 2]}, open('/tmp/hh/fit_%s.json' % key, 'w'))
im = Image.open(img).convert('RGB'); from PIL import ImageDraw; d = ImageDraw.Draw(im); d.line([tuple(p) for p in out], fill=(255, 0, 0), width=4)
im.resize((768, 512)).save('/tmp/hh/chk_%s.jpg' % key); print(key, len(out), 'pts, lane width', round(sorted(ws)[len(ws) // 2]))
