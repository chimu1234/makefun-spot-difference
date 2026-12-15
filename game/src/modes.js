// modes.js — the three ways back into the ledger after the campaign:
//   Daily Dusk       one scene a day, picked by a date seed (same pick
//                    for everyone, all day, no network), best score kept.
//   Endless Lanterns scenes chained on one lantern clock: clearing a
//                    scene carries the seconds left and adds 60 more,
//                    while the dusk floor deepens every link of the
//                    chain, so late scenes start already in lantern-light.
//   The Gallery      the album: all sixteen plates with stars, best
//                    scores and cleared stamps, plus the daily and
//                    endless records on one strip.
// Pure logic and HTML strings here; board-ui owns the live run and wires
// the buttons. Mode records ride in the same localStorage save.
"use strict";
DL.ENDLESS_START_SECONDS = 210;   // the lantern clock at chain link one
DL.ENDLESS_BONUS_SECONDS = 60;    // seconds a cleared scene adds
DL.ENDLESS_CLOCK_CAP = 240;

// --- Daily Dusk: deterministic date seed ---------------------------------
DL.dailyKey = function (date) {
  const d = date || new Date();
  const p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
};
// FNV-1a over the date string: stable across reloads, devices and days.
DL.hashSeed = function (str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
// The day's scene. Same date in, same scene out — that is the whole rule.
DL.dailyPick = function (dateStr) {
  const date = dateStr || DL.dailyKey();
  return { date, sceneIndex: DL.hashSeed("dusk-ledger:" + date) % DL.scenes.length };
};

// --- Endless Lanterns: the chain ------------------------------------------
function shuffledOrder(seed) { // mulberry32 + Fisher-Yates, seeded
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = DL.scenes.map((s, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
// How dark a chain link starts before any find: the dusk deepens across
// the chain and caps just under half the veil, so link seven onward
// opens in lantern-light even at 0/7 found.
DL.duskFloorFor = chainCleared => Math.min(.45, chainCleared * .07);

DL.modes = { state: null }; // live endless chain, while one is running

DL.modes.beginEndless = function (seed) {
  const s = seed === undefined ? (Date.now() % 2147483647) : seed;
  DL.modes.state = {
    kind: "endless", seed: s, round: 0,
    order: shuffledOrder(s), chainCleared: 0, chainScore: 0,
  };
  return DL.modes.state;
};
// Scene index for the next link; reshuffles (new seed round) when the
// sixteen are used up, so the chain can outlive the album.
DL.modes.nextIndex = function (state) {
  if (state.chainCleared > 0 && state.chainCleared % DL.scenes.length === 0) {
    state.round++;
    state.order = shuffledOrder(state.seed + state.round * 7919);
  }
  return state.order[state.chainCleared % DL.scenes.length];
};
// Seconds the next link starts with: what was left, plus the bonus.
DL.modes.carrySeconds = secondsLeft =>
  Math.min(DL.ENDLESS_CLOCK_CAP, Math.round(secondsLeft) + DL.ENDLESS_BONUS_SECONDS);

// --- mode records in the save ---------------------------------------------
DL.modes.ensureSave = function (save) {
  if (!save.daily) save.daily = null;          // {date, score, stars}
  if (!save.endlessBest) save.endlessBest = null; // {chain, score}
  return save;
};
DL.modes.recordDaily = function (save, run) {
  DL.modes.ensureSave(save);
  const score = DL.totalScore(run), stars = DL.starsFor(run);
  if (!save.daily || save.daily.date !== run.modeDate || score > save.daily.score)
    save.daily = { date: run.modeDate, score, stars: Math.max(stars, save.daily && save.daily.date === run.modeDate ? save.daily.stars : 0) };
  DL.storeSave(save);
  return save.daily;
};
DL.modes.recordEndlessBest = function (save, state) {
  DL.modes.ensureSave(save);
  const prev = save.endlessBest;
  if (!prev || state.chainCleared > prev.chain
      || (state.chainCleared === prev.chain && state.chainScore > prev.score))
    save.endlessBest = { chain: state.chainCleared, score: state.chainScore };
  DL.storeSave(save);
  return save.endlessBest;
};
// HUD small label for a run, mode-aware.
DL.modeLabel = function (run) {
  if (run.mode === "daily") return "DAILY DUSK · " + run.modeDate;
  if (run.mode === "endless") return "ENDLESS · LINK " + (run.chainCleared + 1);
  return "SCENE " + (run.sceneIndex + 1) + " OF " + DL.COUNTS.scenes;
};

// --- the Gallery album ------------------------------------------------------
// helpers: {esc, starRow, clock} from board-ui, so one star/clock style
// serves ledger, results and album alike.
DL.galleryHtml = function (save, h) {
  DL.modes.ensureSave(save);
  const totals = DL.campaignTotals(save);
  const pct = Math.round(totals.stars / totals.maxStars * 100);
  const pick = DL.dailyPick();
  const dailyDone = save.daily && save.daily.date === pick.date;
  const plates = DL.scenes.map((scene, i) => {
    const rec = save.scenes[i] || { stars: 0, best: 0 };
    const v = { dusk: .35, glow: .5, found: new Set(), pending: -1, hint: null, cursor: null, uid: "g" + i };
    return `<button class="plate" data-scene="${i}" style="--i:${i}">
      <span class="num-badge">PLATE ${i + 1}</span>
      ${rec.stars > 0 ? `<span class="stamp">CLEARED</span>` : ""}
      ${i === pick.sceneIndex ? `<span class="daily-tag">TODAY'S DAILY</span>` : ""}
      <span class="thumb">${DL.panelSvg(scene, "left", v)}</span>
      <h3>${h.esc(scene.name)}</h3>
      <span class="meta"><span>7 differences · ${h.clock(scene.time)}</span>${h.starRow(rec.stars)}</span>
      <span class="meta"><span>${rec.best ? "Best " + rec.best : "Not cleared yet"}</span>
      <span>${i >= 12 ? "Finale gallery" : i < 4 ? "Dusk falls gently" : i < 8 ? "Dusk deepens" : "Lantern-light"}</span></span>
    </button>`;
  }).join("");
  const dailyRec = dailyDone
    ? `Daily Dusk ${pick.date}: <b>${save.daily.score}</b> · ${save.daily.stars}/3 stars`
    : `Daily Dusk ${pick.date}: <b>${h.esc(DL.scenes[pick.sceneIndex].name)}</b> not cleared yet`;
  const endlessRec = save.endlessBest
    ? `Endless best: <b>chain x${save.endlessBest.chain}</b> · ${save.endlessBest.score} points`
    : "Endless Lanterns: no chain lit yet";
  return `<div class="ledger-head"><h2>The Gallery</h2>
    <span class="totals"><b>${totals.cleared}/${DL.COUNTS.scenes}</b> plates cleared ·
    <b>${totals.stars}/${totals.maxStars}</b> stars · <b>${pct}%</b> of the album ·
    best total <b>${totals.best}</b></span>
    <button class="ghost-btn" id="back">Title</button>
    <button class="ghost-btn" id="to-ledger">Ledger</button></div>
    <div class="records-strip"><span>${dailyRec}</span><span>${endlessRec}</span>
    <span>Album: ${DL.COUNTS.scenes} scenes · ${DL.COUNTS.differences} differences · ${DL.COUNTS.objects} placed objects</span></div>
    <div class="ledger-grid">${plates}</div>`;
};
