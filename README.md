# Terrace Guard

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Oksidasi13/terrace-guard-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Oksidasi13/terrace-guard-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Entry for the make.fun bounty **best turn-based tactics game**:
https://make.fun/c/best-turn-based-tactics-game-20261213-1600

Five lantern wardens hold moonlit rice terraces against the dusk beasts.
A complete turn-based tactics game in plain static files: open
`game/index.html` in desktop Chrome (or serve `game/` with any static
server) and play — no build step, no network, every sprite drawn and every
sound synthesized in code.

## How to play

- **Your phase:** click a warden — blue tiles are its move range (numbers
  are terrain cost), red tiles are what it can strike. Click a blue tile to
  move (undo is allowed before acting), then Attack, use an ability, or
  Wait. `Tab` cycles ready wardens, `E` ends the turn, `Esc` cancels,
  `1`–`4` are action hotkeys, arrows/WASD move the cursor, `M` mutes.
- **Forecast first:** hover or click a beast in range to see hit %, damage,
  crit and the counter — with every modifier named (grove cover −20%, high
  ground +15%, blinded −30%…). Click again to strike. Misses tell you why.
- **Terrain is a weapon:** bamboo groves give cover, terrace rises stretch
  bows and steady aim, paddy water is slow and exposing — shove beasts in
  with the Slinger for bonus damage and Soaked. Lantern light steadies
  wardens and mends them each phase.
- **Abilities combine:** Flare blinds a cluster so the pack whiffs, Rain of
  Arrows softens a cross of tiles, Mend keeps the line standing, and the
  Shield Bearer's guard aura plus Rallying Bell turn a held bridge into a
  wall.
- **The beasts:** boars charge, wolves hunt in packs, mist bats fly the
  paddy, mire toads spit poison from afar — and the Old Buffalo Spirit
  marks a red ring that slams shut next phase. Move out of it.

## Campaign

1. **First Dusk at the Paddies** — rout the beasts across the bridge.
2. **Lanterns on the Water** — keep a lantern post lit for 6 turns while
   beasts hunt the light itself (waves included), or rout them first.
3. **The Old Buffalo Spirit** — fell the boss and dodge its Earthshaker.

Story / Normal / Hard difficulty, victory stars and stats, defeat retry,
seeded deterministic battles, synthesized WebAudio sound effects.

## Layout

- `game/index.html` — the page; `game/src/*.js` — one job per file
  (terrain, units, missions, pathfinding, combat forecast, enemy AI,
  turn order, board/unit/effect rendering, HUD, input, audio, shots).
- `screenshots/` — four renders of the game itself (`?shot=cover|ability|boss|victory`).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via the vendored make.fun library.
