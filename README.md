# DUSK LEDGER: every find dims both pictures, last of 10 pays triple in lantern-light; a hint relights, bonus dies. 16 scenes, 160 differences, 434 objects, Daily + Endless + album.

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/chimu1234/makefun-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/chimu1234/makefun-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Every difference you find dims both pictures one notch, so the last of 10 hides in lantern-light and pays triple — spend a hint to relight the scene, and the dusk bonus dies.

## How to play

1. Click a difference in either picture; a gold ring marks it on both.
2. Name what changed — missing, extra, moved or recoloured. Right name pays full, wrong name pays half.
3. Finds 1–3 pay x1, finds 4–6 pay x2, the last four pay x3 as the scene darkens and the lanterns take over. A hint relights the picture and reveals one difference, but the dusk bonus dies for that scene. A wrong click costs 5 seconds.
4. Hover either picture to raise the brass loupe (x2) and inspect a close recolour before committing. Naming three changes right in a row starts a streak — the find chime climbs an arpeggio as it grows; a wrong click or wrong name breaks it.

Keyboard: arrows move the cursor ring, Enter marks, 1–4 name the change, H spends a hint, Esc pauses, M mutes. Progress, stars and best scores are kept in the ledger (localStorage).

## Three ways back in

- **Daily Dusk** — one scene a day, picked by a date seed: the same pick for everyone, all day, no network. Clear it for the dated stamp; your best score for the day is kept, and tomorrow seeds a new scene.
- **Endless Lanterns** — scenes chained on one lantern clock (4:00 to start). Clearing a scene carries the seconds left and adds 60 more, while the dusk floor deepens every link, so late scenes open already in lantern-light at 0/10 found. The chain ends when the clock does; the best chain is kept.
- **The Gallery** — the album: all 16 plates with stars, best scores and cleared stamps, today's daily marked, and the daily and endless records on one strip.

## The pictures

16 hand-placed scenes, 10 differences each, 160 in all, drawn from 434 placed objects in 34 object families (cats, teapots, paper lanterns, crates, jars, a stage guitar…). Every picture is painted in layers — far silhouette, midground set, foreground corner shadow — under one brush-edge displacement pass with paper-grain speckle and a vignette, so edges wobble like paint instead of stamping like clip-art; festoon string lights and bunting fill the sky band, and each object carries a texture pass (fur stripes, wood grain, shine) and a deterministic hand-placed tilt, identical on both sides. Scenes: Harbor Dawn, Night Market, Garden Observatory, Station Platform, Bakery Street, Lighthouse Cove, The Quiet Library, Beach Umbrellas, Farm Rows, Theatre Stage, Winter Village, Rooftop Cats, then the finale gallery — Canal Lanterns, Desert Caravan, Rainy Arcade, Firefly Grove. Every scene carries 3 missing, 1 extra, 3 moved and 3 recoloured differences. Difficulty climbs down the ledger: later recolours are closer shades, later moves are shorter, later pictures are denser, and the clock tightens from 3:45 to 2:50; the finale gallery runs 3:05 down to 2:50 with close-shade recolours. Three stars per scene, 48 in all: finish, finish with the dusk bonus alive and every name right, finish rich.

## Source outline

- `game/index.html` — page shell; loads the classic scripts below, no build step, works from `file://`.
- `game/style.css` — night-desk ledger styling: ink ground, parchment panels, lantern gold; hand-written easing throughout (playful overshoot on finds and stamps, slow premium ease on the dusk veil, staggered album plates), reduced-motion respected.
- `game/src/scene-art.js` — colour helpers, 34 object painters (house, cat, teapot, paper lantern, crate, guitar…) drawn as inline SVG from one main colour each, plus the texture pass and hand-placed tilt.
- `game/src/backdrops.js` — the sixteen stage sets: three-stop sky, far and near silhouette layers, ground plane, string lights, bunting, speckle grain, foreground corners, and the shared brush-edge filter.
- `game/src/scenes-data.js` — the first twelve hand-placed scene tables and their 120 tagged differences.
- `game/src/scenes-finale.js` — the finale gallery, scenes 13–16 with their 40 differences; republishes the true counts (16 scenes, 160 differences, 434 objects).
- `game/src/difference-engine.js` — pure rendering: builds both panels under the brush-edge filter, applies the ten changes to the right picture, hit-tests clicks, draws spark-burst rings, the animated dusk veil, the hint relight sweep and lantern glow.
- `game/src/dusk-scoring.js` — the trade itself: dusk levels, x1/x2/x3 multiplier, hint economy, type naming, streaks, stars, saved ledger.
- `game/src/sound-feel.js` — synthesized WebAudio (the find chime climbs as dusk deepens, streaks add a rising arpeggio) and confetti.
- `game/src/loupe.js` — the brass magnifier: a 2.1x scaled clone of the panel under a brass ring and handle, pointer-transparent so clicks land unchanged.
- `game/src/modes.js` — Daily Dusk date seed, the Endless Lanterns chain (lantern clock carry, deepening dusk floor, reshuffle past sixteen), mode records in the save, and the gallery album markup.
- `game/src/screens.js` — title, ledger, gallery and campaign-complete screens, plus the shared Daily / Endless / Gallery entry buttons.
- `game/src/board-ui.js` — the live run: play screen, HUD, picker, pause, results, keyboard, clock, screenshot staging.
- `main.ts` — Node 22 hand-in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).

## Playtest proof

Headless Chromium over the DevTools protocol, real mouse clicks and key events, 32 checks: all 16 scenes cleared end to end (10/10 found, correct type named each time, alternating panels and including moved differences clicked at their new spot; every perfect run earned three stars), campaign totals 16/16 scenes and 48/48 stars, Daily Dusk started on the date-seeded scene and cleared 10/10 with the dated stamp and record saved, Endless Lanterns chained two links — 4:00 lantern clock to start, seconds carried +60s into link 2, dusk floor deepened so link 2 opened already dimmed at 0/10, best chain saved — and the gallery showed all 16 plates with the records strip (160 differences). Mechanics verified separately: wrong click −5s, wrong type half points plus a strike, hint relights and kills the multiplier, the brass loupe raises on hover and hides on leave, keyboard arrows + Enter + number key mark and name, Esc pause freezes the clock, save persists across reload, zero console errors. Data verified for all 16 scenes: left and right object lists differ only at the 10 tagged differences (9 left-only, 7 right-only per scene: 3 missing, 1 extra, 3 moved, 3 recoloured), every difference centre and every moved alternate spot hit-tests to itself, and every hit target is at least 36 panel units in radius — no pixel hunts. Multiplier bands verified find by find (x1, x1, x1, x2, x2, x2, x3, x3, x3, x3). `main.ts` run twice produces a byte-identical `dossier.json`, and runs cleanly from a read-only directory.

## Screenshots

1. Night Market at the decision peak: 6/10 found, 4 still hiding, next find pays x3 in lantern-light, streak x6, score 900, the brass loupe raised beside the pending difference, hint tradeoff labelled in the HUD and message line.
2. The Gallery album: all 16 plates in frame with stars and cleared stamps, 14/16 cleared, 30/48 stars, daily and endless records on the strip.
3. Endless Lanterns link 5 on Canal Lanterns: 5/10 found, 5 still hiding, lantern clock 1:14, chain x5, streak x5, next find pays x2, dusk started deep and deepening.
4. Daily Dusk cleared: Winter Village before/after panels with all 10 rings, 10/10 found, dated stamp, score breakdown (base 1000 + dusk bonus 1100 + time 142 = 2242), dusk bonus kept alive, best streak x10.

MIT licensed. Original art, names and sounds; no network requests; no build step.
