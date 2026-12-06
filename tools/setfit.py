# writes the traced routes (from /tmp/hh/fit_<key>.json) into src/data.js's FIT table, every 2nd point
import json, re, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = os.path.join(R, 'src', 'data.js'); s = open(p).read()
fit = {}
for k in sys.argv[1:]:
    pts = json.load(open('/tmp/hh/fit_%s.json' % k))['pts']; pts = pts[::3] + ([pts[-1]] if (len(pts) - 1) % 3 else [])
    fit[k] = pts
extra = json.load(open('/tmp/hh/fit_extra.json')) if os.path.exists('/tmp/hh/fit_extra.json') else {}
fit.update(extra)
body = ' '.join('%s: %s,' % (k, json.dumps(v, separators=(',', ':'))) for k, v in fit.items())
s = re.sub(r'const FIT = \{.*?\};', 'const FIT = {/*FIT*/ ' + body + ' };', s, flags=re.S); open(p, 'w').write(s); print('ok', {k: len(v) for k, v in fit.items()})
