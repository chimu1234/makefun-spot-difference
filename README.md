# DUSK LEDGER: every difference you find dims both pictures one notch, so the last of 7 hides in lantern-light and pays triple — spend a hint to relight the scene, and the dusk bonus dies. 12 scenes, 84 differences, 4 change types, 3 dusk levels.

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/chimu1234/makefun-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/chimu1234/makefun-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Every difference you find dims both pictures one notch, so the last of 7 hides in lantern-light and pays triple — spend a hint to relight the scene, and the dusk bonus dies.

## How to play

1. Click a difference in either picture; a gold ring marks it on both.
2. Name what changed — missing, extra, moved or recoloured. Right name pays full, wrong name pays half.
3. Finds 1–2 pay x1, finds 3–4 pay x2, the last three pay x3 as the scene darkens and the lanterns take over. A hint relights the picture and reveals one difference, but the dusk bonus dies for that scene. A wrong click costs 5 seconds.

Keyboard: arrows move the magnifier, Enter marks, 1–4 name the change, H spends a hint, Esc pauses, M mutes. Progress, stars and best scores are kept in the ledger (localStorage).

## The pictures

12 hand-placed scenes, 7 differences each, 84 in all, drawn from 328 placed objects: Harbor Dawn, Night Market, Garden Observatory, Station Platform, Bakery Street, Lighthouse Cove, The Quiet Library, Beach Umbrellas, Farm Rows, Theatre Stage, Winter Village, Rooftop Cats. Every scene carries 2 missing, 1 extra, 2 moved and 2 recoloured differences. Difficulty climbs down the ledger: later recolours are closer shades, later moves are shorter, later pictures are denser, and the clock tightens from 3:30 to 2:55. Three stars per scene: finish, finish with the dusk bonus alive and every name right, finish rich.

## Source outline

- `game/index.html` — page shell; loads the classic scripts below, no build step, works from `file://`.
- `game/style.css` — night-desk ledger styling: ink ground, parchment panels, lantern gold.
- `game/src/scene-art.js` — colour helpers and 28 object painters (house, cat, boat, lantern, train…) drawn as inline SVG from one main colour each.
- `game/src/backdrops.js` — the twelve stage sets: sky gradient, far silhouette, ground plane.
- `game/src/scenes-data.js` — the twelve hand-placed scene tables and their 84 tagged differences; exports the true counts.
- `game/src/difference-engine.js` — pure rendering: builds both panels, applies the seven changes to the right picture, hit-tests clicks, draws rings, dusk overlay and lantern glow.
- `game/src/dusk-scoring.js` — the trade itself: dusk levels, x1/x2/x3 multiplier, hint economy, type naming, stars, saved ledger.
- `game/src/sound-feel.js` — synthesized WebAudio (the find chime climbs as dusk deepens) and confetti.
- `game/src/board-ui.js` — title, ledger, play screen, HUD, picker, pause, results, keyboard, clock.
- `main.ts` — Node 22 hand-in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).

## Playtest proof

Headless Chromium, real mouse clicks: all 12 scenes cleared end to end (7/7 found, correct type named each time, 3 stars, scores 1846–1916), campaign-complete screen reached, save persisted across reload (36/36 stars). Mechanics verified separately: wrong click −5s, wrong type half points plus a strike, keyboard mark and name, hint relights and kills the multiplier, pause freezes the clock, timer runs, zero console errors. Data verified in Node: every scene's left and right object lists differ only at its 7 tagged differences, and every hit target is at least 36 panel units in radius — no pixel hunts. `main.ts` run twice produces a byte-identical `dossier.json`, and runs cleanly from a read-only directory.

## Screenshots

1. Night Market at lantern-light: 4/7 found, 3 still hiding, the fifth awaiting its name at x3, hint tradeoff in the HUD.
2. The ledger mid-campaign: 12 scenes with stars and best scores.
3. Rooftop Cats in deep dusk: 5/7 found, 2 hiding, lantern pools on the roof.
4. Lighthouse Cove cleared: score breakdown with the dusk bonus kept alive.

MIT licensed. Original art, names and sounds; no network requests; no build step.
