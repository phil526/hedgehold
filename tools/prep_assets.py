# Copies the painted Toll Breakers art/sounds this game uses into assets/ (resized for a board view). python3 tools/prep_assets.py /path/to/toll-breakers
import sys, os, shutil, glob
from PIL import Image
TB = sys.argv[1]; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def find(n):
    for d in ('assets/sprites', 'assets/ext'):
        for e in ('webp', 'jpg', 'png'):
            p = os.path.join(TB, d, n + '.' + e)
            if os.path.exists(p): return p
    return None
names = []
for h in ['bristle', 'cobble', 'puff', 'wick', 'thistle']:
    names += ['hero_%s' % h, 'hero_%s_cheer' % h] + ['hero_%s_idle_%d' % (h, i) for i in range(4)] + ['hero_%s_pull_1' % h, 'hero_%s_dizzy' % h]
names += ['hero_thistle_flap_%d' % i for i in range(4)]
for h in ['burrow', 'lily', 'shellby']:
    names += ['hero_' + h, 'hero_%s_cheer' % h, 'hero_%s_pull_1' % h, 'hero_%s_dizzy' % h]
names += ['hero_burrow_dive', 'hero_lily_tongue', 'hero_shellby_roll']
for f in ['goblin', 'imp', 'mossback', 'troll', 'tollmaw']:
    names += ['foe_' + f, 'foe_%s_n' % f, 'foe_%s_run_0' % f, 'foe_%s_run_1' % f, 'foe_%s_ko' % f, 'foe_%s_ouch' % f, 'foe_%s_idle_0' % f, 'foe_%s_idle_1' % f, 'foe_%s_angry' % f, 'foe_%s_laugh' % f]
names += ['foe_tollmaw_roar', 'foe_tollmaw_hammer_0', 'foe_tollmaw_hammer_1', 'foe_goblin_scared', 'foe_goblin_sooty']
names += ['foe_ogre_n', 'foe_ogre_block', 'foe_ogre_ouch', 'foe_ogre_ko', 'foe_ropegob_n', 'foe_ropegob_swing', 'foe_ropegob_ouch', 'foe_ropegob_ko', 'foe_shaman_n', 'foe_shaman_heal', 'foe_shaman_ouch', 'foe_shaman_ko']
for b in ['frostqueen', 'boghag', 'tinker', 'kite']:
    names += ['foe_%s_n' % b, 'foe_%s_roar' % b, 'foe_%s_ouch' % b, 'foe_%s_ko' % b, 'foe_%s_angry' % b]
names += ['foe_tinker_walk_0', 'foe_tinker_walk_1', 'foe_kite_walk_0', 'foe_kite_walk_1', 'foe_boghag_cast']
names += ['fx_rock', 'fx_seed', 'fx_seedpop', 'fx_splash', 'fx_heal', 'fx_bubble', 'fx_gust', 'fx_tongue', 'fx_firefly', 'acorn', 'map_raft', 'lilypad', 'fx_leaf_0', 'fx_leaf_1', 'fx_leaf_2', 'fx_mist', 'hammer', 'crown', 'map_duck_0', 'map_duck_1', 'map_heron_0', 'map_goose_0', 'map_goose_1', 'map_lily', 'map_reeds', 'map_smoke']
names += ['fx_bird_%d' % i for i in range(4)] + ['fx_leaf_%d' % i for i in range(3, 6)]
names += ['fx_smoke_%d' % i for i in range(4)] + ['fx_dust_%d' % i for i in range(4)] + ['fx_drop_%d' % i for i in range(3)] + ['fx_chip_stone_%d' % i for i in range(3)] + ['fx_chip_ice_%d' % i for i in range(3)]
out = os.path.join(R, 'assets', 'sprites'); os.makedirs(out, exist_ok=True); miss = []
for n in names:
    p = find(n)
    if not p: miss.append(n); continue
    im = Image.open(p).convert('RGBA'); cap = 240 if n.startswith('foe_') and n.split('_')[1] in ('tollmaw', 'frostqueen', 'boghag', 'tinker', 'kite', 'troll', 'ogre') else 180
    if max(im.size) > cap: im.thumbnail((cap, cap), Image.LANCZOS)
    im.save(os.path.join(out, n + '.webp'), 'WEBP', quality=86, method=6)
# the boards are Hedgehold's own paintings (assets/boards/board_*.jpg, painted in ChatGPT): copied as they are
for f in glob.glob(os.path.join(R, 'assets', 'boards', 'board_*.jpg')): shutil.copy(f, out)
for b in ['green', 'red', 'orange', 'dark']:
    for s in ['up', 'down']: shutil.copy(os.path.join(TB, 'assets/buttons/%s_%s.webp' % (b, s)), os.path.join(R, 'assets/sprites/btn_%s_%s.webp' % (b, s)))
os.makedirs(os.path.join(R, 'assets', 'sfx'), exist_ok=True)
for f in glob.glob(os.path.join(TB, 'assets/audio/sfx/*.mp3')): shutil.copy(f, os.path.join(R, 'assets', 'sfx'))
os.makedirs(os.path.join(R, 'music'), exist_ok=True)
for m in ['title', 'map', 'area0', 'area2', 'area3', 'boss', 'win', 'lose']: shutil.copy(os.path.join(TB, 'music', m + '.mp3'), os.path.join(R, 'music', m + '.mp3'))
print('copied', len(names) - len(miss), 'pictures; missing', miss)
