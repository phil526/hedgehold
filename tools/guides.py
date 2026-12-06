import json
from PIL import Image, ImageDraw
for m in json.load(open('/tmp/hh/maps.json')):
    im = Image.new('RGB', (m['w'], m['h']), (127, 167, 90)); d = ImageDraw.Draw(im)
    def poly(pts, col, w):
        P = [tuple(p) for p in pts]; d.line(P, fill=col, width=w, joint='curve')
        for p in P: d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=col)
    if m['river']: poly(m['river'], (90, 127, 192), 110)
    poly(m['pts'], (110, 90, 68), 96); poly(m['pts'], (216, 194, 154), 80)
    for b in m['bridges']: d.rectangle([b[0] - 75, b[1] - 50, b[0] + 75, b[1] + 50], fill=(160, 112, 60), outline=(58, 31, 61), width=5)
    im.save('/mnt/project-files/hedgehold/boards/guide_%s.png' % m['key'])
