# ICE DYNASTY X

The combined evolution of [BMB-HOCKEY](https://github.com/TicklemytipBRo/BMB-HOCKEY) and [NHL-62](https://github.com/TicklemytipBRo/NHL-62). An unofficial fan-built browser hockey franchise and 3D arena game.

## Play
Use GitHub Pages (deploy from the root of the main branch), or serve this directory over HTTP:
```sh
python -m http.server 8000
```
Open http://localhost:8000. No npm dependencies or compilation required. Desktop Chrome/Edge with GPU acceleration is recommended. The game is not a licensed NHL product.

The Lazy GPT Studios introduction fades in, holds, fades to black, then fades into the main menu. Press Esc or Skip Intro to advance. The collector pool includes a historic 101 OVR Wayne Gretzky legend plus 100 OVR Bedard, Celebrini, and refreshed Bouchard artwork. The existing per-card Elite Pack collector odds remain 45%.

Start a fresh run every time, beginning with 20 cards rated at most 80 OVR. Build a team through packs, chemistry, auction house, draft, career and season modes. Choose **PLAY 3D NOW** on the splash screen or **PLAY 3D MATCH** in the franchise hub. Your collected roster is copied to the 3D engine; empty or injured slots use reserve cards at 80 OVR or below. Win or lose, only a completed three-period regular-season game is sent back to your franchise. It advances all 32 clubs' standings and records actual goal, save, pass, check and penalty events; the other 15 matches are simulated. The existing playoff and Be a Pro systems remain simulated. The independent NHL-62-style quick match, drills and career can be accessed at `rink/index.html`.

### Arena controls
- WASD: skate relative to first-person camera; goalie position relative to crease.
- Mouse: look, sweep and extend stick, aim at goal. Click ice to lock pointer; unlocked cursor is also supported.
- Left mouse or Space: charge/release shot; butterfly as goalie.
- Right mouse or X: pass (goalie mouse glove, X clear).
- Middle mouse or E: check; goalie poke (F also works).
- Q: switch skater (or goalie slide); F: change line; Shift: sprint or glove.
- C: first person / broadcast / follow. Esc: pause. Keyboard controls remain customizable.
- Graphics: performance, high (reflective ice), ultra (up to a 3840×2160 render target, GPU dependent).

## Art and simulations
The arena uses real-time Three.js procedural humanoid geometry, articulated limb/equipment models, instanced crowd tiers with animated signs and foam fingers, and a planar ice reflection pass. This is not a photogrammetry scan, motion-captured production, or a claim of AAA fidelity. No face scans are included. BMB's existing user-supplied card artwork and video reveals are preserved. Roster data: NHL-62 current-roster snapshot on 2026-12-27 plus BMB season-stat snapshot on 2026-12-21; newly listed players have zero initial totals until statistics are refreshed. Older card records are retained. Ratings are in-game estimates, not official NHL ratings.

Original repositories and their licenses are preserved. NHL-62 source license and bundled Three.js MIT license reside in `rink/`; BMB license at root. NHL team marks and player names/images belong to their respective owners.

## Checks
```sh
node --test rink/tests/*.test.mjs
```
