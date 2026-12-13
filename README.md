# clear-ice-fishing
[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/akhsma/clear-ice-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/akhsma/clear-ice-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# CLEAR ICE — read the turn under the ice and strike as the mouth opens: 6 holes, 24 species, 8 baits, 12 orders, tagged fish return bigger, 7 days before the thaw

A cross-section ice-fishing game. The lake is cut open: ice sheet, hut and
fisher on top; the whole water column below, where you can *see* the fish
circle your jig. The skill is reading, not mashing — jig to build interest,
watch the fish **turn** toward the lure, and strike in the window as its
**mouth opens**. Early spooks it; late loses the bait.

Then the fight: the fish runs left and right in surges. Reel while it rests,
feed line on its run, and keep the tension needle out of the red or the line
snaps. Land it and choose: keep it in the creel, or **tag & release** — tagged
fish get a name, return on later days **bigger**, and remember the bait you
used. The log remembers everything.

## What's in the lake

- **6 holes** — Reed Shelf, Old Dock, Spring Mouth, Rock Ledge, The Trench,
  Sunken Sled; each with its own depth, current and temperature. Moving costs
  time; drilling a fresh hole costs more.
- **24 species** across shallow / mid / deep / bottom bands, each drawn from
  its own silhouette, pattern and colours, with rarity, weight, price,
  preferred bait, hour and holes. The codex tracks caught vs missing, counts
  and best weights.
- **8 baits**, **4 rods** and **4 lines** in the hut shop — gear measurably
  changes jig power, reel speed and the snap point. Sell the creel and read
  the day ledger: what the day was worth.
- **12 neighbour orders** unlock across the week; deliver from the creel for
  the bonus on top of the fish's value.
- **Dawn / midday / dusk / night** and daily **weather fronts** move which
  species bite at which hole and depth.
- **7 days before the thaw** — the ice thins from 58 cm to 13 cm and cracks
  spread across the sheet. Day 7 ends with a season grade (S–E).
- **18 feats**, a catch counter in the HUD at all times, creel capacity 10,
  synthesized WebAudio (jig, bite chirp, reel clicks, snap, coins, wind),
  seeded RNG (`?seed=`), fully offline, no network requests, no libraries.

## Controls

| Input | Action |
|---|---|
| `Space` / click | cast · strike as the mouth opens · hold to reel |
| `W` (tap) | jig the lure to build interest |
| `S` (hold, in a fight) | feed line, dump tension |
| `A` / `D` or `1`–`6` or click a hole | move between the 6 holes |
| `↑` / `↓` | raise / lower the lure through the depth bands |
| `B` | cycle bait (or click a bait chip) |
| `L` log · `T` shop · `H` help · `P` pause · `M` mute | overlays |

## Run it

Static files, no build step:

```sh
node serve.ts          # serves game/ on http://localhost:8080
node tests.mjs         # engine + dossier test suite
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Screenshot states: `?shot=cover|fight|log|shop&seed=7`.

## Layout

- `game/src/data.js` — 6 holes, 24 species, 8 baits, rods, lines, 12 orders, 18 feats
- `game/src/engine.js` — pure logic: spots, read-the-turn bite model, tension fight, economy, tag-returns, season
- `game/src/render.js` — canvas art: sky phases, ice and cracks, fisher, parametric fish painter
- `game/src/audio.js` — synthesized WebAudio, no assets
- `game/src/main.js` — input, HUD, log/shop/help overlays, frame loop
- `game/src/shots.js` — deterministic seeded screenshot states

---
<sub>Entered on [make.fun](https://make.fun/?ref=vxe4s4ah&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
