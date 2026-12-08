# harbour-lights-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/septiadini1996-sudo/harbour-lights-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/septiadini1996-sudo/harbour-lights-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**HARBOUR LIGHTS** — a complete 5v5 rooftop futsal cup at night above a harbour: eight harbour clubs, a three-round cup (quarter-final, semi-final, the rooftop final), two halves of 45 seconds shown as 45:00, under a **LIGHT LEFT** counter that drains with the combined 90:00 clock. The last ferry's engines power the floodlights; when she sails at full time, the lights go out — win the cup before she leaves. The light visibly dies with the clock: through the second half the floodlight pools shrink, the harbour sinks into dusk and the stars come out, and the last minutes are played under a narrow band of golden light while the players stay lit at full strength.

The system on the pitch: chain three passes from three different men — no touch by the other side, no tackle, no keeper catch, no restart in between — and the **golden triangle** lights on the pitch itself, numbered nodes and all: +12 stamina for the whole side, and your next struck shot becomes the **harbour bend**, riding the wind ×2.2. The harbour wind (Calm, Breezy or Gusty, veering up to 35° through the match) already bends an airborne ball fully and a ground pass by a third, and the corner flags lean with it. Passes lead their runners at 55 units a second and can be cut out in the lane; stamina is a real budget — sprinting drains 14 a second, tired legs run at 62% — and the tactic card at half time and once more when your side is spent (Press High / Hold Shape / All-Out Attack) changes the numbers it names. Every club's keeper is a character, and Dockside's captain **Maren Voss** — purple kit, silver streak, a ring at her feet — never moves first: she catches anything struck below z 2.2 and reads a shot 0.22 seconds early, so beat her with the lob that climbs to z 3.4, a finish her dive cannot reach, or a bend she reads late. Ties the player is not in are played by the match engine itself; a drawn tie is replayed, the old cup way — your own drawn tie is never recorded, it is replayed too. A goal rolls a wave through the crowd twice and throws gold confetti; the full-time ledger records every scorer, the saves, the cup ladder, and how many times the keeper said no.

**Controls** — WASD/arrows or the iPad thumb stick to move; J pass, K through ball, hold L to charge a rising shot, I lob, Shift sprint, Tab switch player, R team sheet; a mouse click passes toward the click.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in (dossier.json)
```

The game is plain static files under `game/` (no build step, no network), one job per source file, split by layer: `engine/` the locked numbers, the wind, input, touch and sound; `logic/` the footballers and the stamina economy, the ball, the match and its step, the AI, the cup bracket, the staged-frame hunts and the selftest; `art/` the flat-vector rooftop — figures, pitch, harbour, crowd and the golden triangle; `scenes/` the cover, the team sheets, the half-time blueprint, the match HUD and the full-time ledger; `main.js` the screens and the cup run that ties them together.

---

<sub>Entered on [make.fun](https://make.fun/?ref=5c10w57m&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
