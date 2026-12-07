# harbour-lights-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/septiadini1996-sudo/harbour-lights-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/septiadini1996-sudo/harbour-lights-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**HARBOUR LIGHTS** — a complete 5v5 rooftop futsal final, played at night above a harbour: Kestrel Gold against Dockside Teal, two halves of 45 seconds shown as 45:00, under a **LIGHT LEFT** counter that drains with the combined 90:00 clock. When the last ferry sails at full time, its engines stop powering the floodlights and the roof goes dark — win the final before it leaves. Since v1.1 the light visibly dies with the clock: through the second half the floodlight pools shrink, the harbour sinks into dusk and the stars come out, and the last minutes are played under a narrow band of golden light while the players stay lit at full strength.

Play it properly: passes lead their runners at 55 units a second and can be cut out in the lane; the harbour wind (Calm, Breezy or Gusty, veering up to 35° through the match) bends an airborne ball fully and a ground pass by a third, and the corner flags lean with it; stamina is a real budget — sprinting drains 14 a second, tired legs run at 62%, and the tactic card at half time and once more when your side is spent (Press High / Hold Shape / All-Out Attack) changes the numbers it names. Dockside's captain and keeper **Maren Voss** — silver streak, captain's armband — never moves first: she catches anything struck below z 2.2 and reads a shot 0.22 seconds early, so beat her with the lob that climbs to z 3.4 or a finish her dive cannot reach. A goal rolls a wave through the crowd twice and throws gold confetti; the full-time ledger records every scorer, the saves, and how many times Voss said no.

**Controls** — WASD/arrows or the iPad thumb stick to move; J pass, K through ball, hold L to charge a rising shot, I lob, Shift sprint, Tab switch player, R team sheet; a mouse click passes toward the click.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in (dossier.json)
```

The game is plain static files under `game/` (no build step, no network), one job per source file: `config.js` the locked numbers, `wind.js` the harbour wind, `ball.js` flight, `players.js` the ten footballers and the stamina economy, `ai.js` build-up/pressing/keeper brains, `match.js` clock, goals, tackles and the ledger, `crowd.js` the crowd and its wave, `render.js` the flat-vector rooftop, `hud.js` the cream-paper boards and cards, `input.js` keyboard/mouse/touch, `audio.js` synthesised whistle and crowd, `main.js` the screens and the selftest.

---

<sub>Entered on [make.fun](https://make.fun/?ref=5c10w57m&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
