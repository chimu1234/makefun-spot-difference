// dusk-scoring.js — the trade at the heart of Dusk Ledger, and the ledger
// itself. Every find dims both pictures one notch and raises the stakes:
// finds 1-2 pay x1, finds 3-4 pay x2, the last three pay x3 in lantern
// light. A hint relights the scene and reveals one difference, but the
// dusk bonus dies for the rest of the picture. Naming what changed
// (missing / extra / moved / recoloured) pays full; a wrong name pays
// half. Also owns the saved campaign: stars and best score per scene.
"use strict";
DL.TYPES = [
  { id: "missing", label: "Missing", hint: "gone from the right" },
  { id: "extra", label: "Extra", hint: "new in the right" },
  { id: "moved", label: "Moved", hint: "shifted place" },
  { id: "recoloured", label: "Recoloured", hint: "new colour" },
];
DL.BASE_POINTS = 100;
DL.WRONG_CLICK_SECONDS = 5;
DL.HINTS_PER_SCENE = 2;

// Multiplier for the NEXT find, given how many are already found.
DL.multiplierFor = function (foundCount, bonusDead) {
  if (bonusDead) return 1;
  return foundCount >= 4 ? 3 : foundCount >= 2 ? 2 : 1;
};
// How dark the panels are: one notch per find, full dusk at seven.
// A spent hint relights to daylight and holds it there.
DL.duskFor = function (foundCount, bonusDead) {
  return bonusDead ? 0 : foundCount / 7;
};
DL.glowFor = function (foundCount, bonusDead) {
  return bonusDead ? .25 : Math.min(1, foundCount / 5);
};

// One scene attempt. Pure bookkeeping; board-ui owns clocks and pixels.
DL.newRun = function (sceneIndex) {
  return {
    sceneIndex, found: new Set(), pending: -1, strikes: 0, streak: 0, bestStreak: 0,
    hintsLeft: DL.HINTS_PER_SCENE, bonusDead: false, hinted: new Set(),
    base: 0, duskBonus: 0, typeRight: 0, typeWrong: 0, wrongClicks: 0,
    secondsLeft: DL.scenes[sceneIndex].time, over: false, won: false,
  };
};
DL.remaining = run => DL.scenes[run.sceneIndex].diffs.length - run.found.size;
DL.multiplier = run => DL.multiplierFor(run.found.size, run.bonusDead);

// Score a locked-in find. Returns the points split for the breakdown.
DL.scoreFind = function (run, diffIndex, namedType) {
  const scene = DL.scenes[run.sceneIndex];
  const kind = DL.buildDiffs(scene)[diffIndex].kind;
  const mult = DL.multiplier(run);
  const typeOk = namedType === kind;
  const full = DL.BASE_POINTS * mult;
  const paid = typeOk ? full : Math.round(full / 2);
  run.base += Math.min(DL.BASE_POINTS, paid);
  run.duskBonus += Math.max(0, paid - DL.BASE_POINTS);
  if (typeOk) { run.typeRight++; run.streak++; run.bestStreak = Math.max(run.bestStreak, run.streak); }
  else { run.typeWrong++; run.strikes++; run.streak = 0; }
  run.found.add(diffIndex);
  run.pending = -1;
  return { paid, mult, typeOk, kind };
};

// Spend a hint: relight, kill the bonus, reveal the first unfound
// difference at base value. Returns its index, or -1 if none to give.
DL.spendHint = function (run) {
  if (run.hintsLeft <= 0 || run.pending >= 0) return -1;
  const diffs = DL.buildDiffs(DL.scenes[run.sceneIndex]);
  const idx = diffs.findIndex((d, i) => !run.found.has(i));
  if (idx < 0) return -1;
  run.hintsLeft--;
  run.bonusDead = true; run.streak = 0;
  run.hinted.add(idx);
  run.found.add(idx);
  run.base += DL.BASE_POINTS;
  return idx;
};

DL.timeBonus = run => Math.max(0, Math.round(run.secondsLeft)) * 2;
DL.totalScore = run => run.base + run.duskBonus + (run.won ? DL.timeBonus(run) : 0);
// Three stars: finish, finish with the dusk bonus alive, finish rich.
DL.starsFor = function (run) {
  if (!run.won) return 0;
  let stars = 1;
  if (!run.bonusDead && run.typeWrong === 0) stars++;
  if (DL.totalScore(run) >= 1500) stars++;
  return stars;
};

// --- the ledger: campaign progress in localStorage ------------------------
const SAVE_KEY = "dusk-ledger-save-v1";
DL.loadSave = function () {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.scenes) return s; }
  } catch (e) { /* private mode: play unsaved */ }
  return { scenes: {}, muted: false };
};
DL.storeSave = function (save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* unsaved */ }
};
DL.recordResult = function (save, run) {
  const prev = save.scenes[run.sceneIndex] || { stars: 0, best: 0 };
  const score = DL.totalScore(run);
  save.scenes[run.sceneIndex] = {
    stars: Math.max(prev.stars, DL.starsFor(run)),
    best: Math.max(prev.best, score),
  };
  DL.storeSave(save);
  return save.scenes[run.sceneIndex];
};
DL.campaignTotals = function (save) {
  let stars = 0, cleared = 0, best = 0;
  DL.scenes.forEach((s, i) => {
    const r = save.scenes[i];
    if (r) { stars += r.stars; best += r.best; if (r.stars > 0) cleared++; }
  });
  return { stars, cleared, best, maxStars: DL.scenes.length * 3 };
};
