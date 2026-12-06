# Builds dist/index.html: one file with the game code, every picture and sound effect inlined (works as a Claude artifact
# and on GitHub Pages); the soundtrack streams from music/ next to it. python3 tools/build.py
import base64, json, os, glob, shutil
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
html = src('src/index.template.html')
sprites = {}
for f in sorted(glob.glob(os.path.join(R, 'assets', 'sprites', '*.*'))):
    ext = f.rsplit('.', 1)[1].lower(); name = os.path.splitext(os.path.basename(f))[0]
    mime = 'image/jpeg' if ext in ('jpg', 'jpeg') else 'image/' + ext
    sprites[name] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(f, 'rb').read()).decode())
sfx = {os.path.splitext(os.path.basename(f))[0]: 'data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(os.path.join(R, 'assets', 'sfx', '*.mp3')))}
code = '\n'.join(src('src/' + n) for n in ['data.js', 'anims.js', 'sim.js', 'audio.js', 'life.js', 'ui.js', 'game.js'])
code = code.replace("if (typeof module !== 'undefined') module.exports", "if (false) module.exports").replace("typeof module !== 'undefined' ? require('./data.js') :", "false ? 0 :")
html = html.replace('/*SPRITES*/', 'window.HH_SPRITES=' + json.dumps(sprites) + ';window.HH_SFX=' + json.dumps(sfx) + ';')
html = html.replace('/*GAME*/', code.replace('</script', '<\\/script'))
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
open(os.path.join(R, 'dist', 'index.html'), 'w', encoding='utf-8').write(html)
shutil.rmtree(os.path.join(R, 'dist', 'music'), ignore_errors=True); shutil.copytree(os.path.join(R, 'music'), os.path.join(R, 'dist', 'music'))
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(html)  # GitHub Pages serves the root copy
print('dist/index.html', len(html) // 1024, 'KB,', len(sprites), 'pictures,', len(sfx), 'sounds')
