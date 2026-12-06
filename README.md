# Hedgehold

A storybook tower defence game in the world of Toll Breakers. Goblin raiders wade down the river; place the hedge-folk animals along the banks to hold them back.

**Play:** https://phil526.github.io/hedgehold/

- Defenders: Cobble (stone gnome), Puff (puffball), Shellby (snail), Burrow (mole), Wick (ember sprite), Lily (frog), Thistle (barn owl), each with two upgrade paths of three tiers (one path can reach tier 3, the other tier 2).
- Hero: Bristle the hedgehog levels 1-10 and learns Quill Storm and Hedgehog Roll.
- Raiders: goblins, scamps, flying imps, mist goblins, mossbacks, rope goblins, toadstool shamans, shield ogres, river trolls; bosses Old Tollmaw, the Frost Troll Queen, the Bog Hag, the Tinker King and Grumbold on a kite.
- Two river maps, Easy (20 waves), Medium (30) and Hard (40).
- Touch, mouse, keyboard and controller (Xbox Edge too).

## Build

`python3 tools/build.py` writes `dist/index.html` and the root `index.html` (served by Pages) with the art and sound effects inlined; the soundtrack streams from `music/`.

- `src/data.js` defenders, raiders, maps and waves as plain data (portable to Godot/Unity as JSON)
- `src/sim.js` the rules, no DOM; runs in node
- `src/game.js` drawing, input, menus
- `tools/bot.js map mode seed` headless balance bot; `tools/shot.js`, `tools/devices.js` browser checks (Playwright)
- `tools/prep_assets.py /path/to/toll-breakers` copies the painted Toll Breakers art this game uses
