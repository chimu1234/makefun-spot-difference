// board-ui.js — screens, HUD, input and the clock. Owns the one live run
// and re-renders panels from difference-engine strings on every change;
// all rules live in dusk-scoring, all pictures in the engine.
"use strict";
const app = document.getElementById("app");
const save = DL.loadSave();
DL.soundOn = !save.muted;
let run = null, timerId = null, lastTick = 0, paused = false;
let cursor = null, hintIdx = null, message = "", uiScreen = "title", sweep = false;
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const clock = sec => Math.floor(Math.max(0, sec) / 60) + ":" + String(Math.floor(Math.max(0, sec) % 60)).padStart(2, "0");
const starRow = n => `<span class="stars">${"★".repeat(n)}<span class="off">${"★".repeat(3 - n)}</span></span>`;

function view() {
  // Endless links start already dimmed: the dusk floor deepens per link.
  const floor = run.bonusDead ? 0 : (run.duskFloor || 0);
  return {
    dusk: Math.max(DL.duskFor(run.found.size, run.bonusDead), floor),
    glow: Math.max(DL.glowFor(run.found.size, run.bonusDead), floor),
    found: run.found, pending: run.pending, hint: hintIdx, cursor, sweep, uid: "p",
  };
}
function panelHtml(side) {
  const scene = DL.scenes[run.sceneIndex];
  return `<div class="panel" data-side="${side}">${DL.panelSvg(scene, side, view())}`
    + `<span class="side-label">${side === "left" ? "BEFORE DUSK" : "AFTER DUSK"}</span></div>`;
}

// ---------- play ----------
function startScene(index, opts) {
  opts = opts || {};
  run = DL.newRun(index); paused = false; cursor = null; hintIdx = null;
  run.mode = opts.mode || null;              // null | "daily" | "endless"
  run.modeDate = opts.date || null;
  run.chainCleared = opts.chainCleared || 0; // endless links already lit
  run.duskFloor = opts.duskFloor || 0;       // endless starting darkness
  if (opts.seconds !== undefined) run.secondsLeft = opts.seconds;
  message = run.mode === "daily"
    ? "Daily Dusk " + run.modeDate + " — one scene, seeded by the date. Each find dims the light and raises the pay."
    : run.mode === "endless"
    ? "Endless link " + (run.chainCleared + 1) + " — clear it to carry the lantern clock on, +"
      + DL.ENDLESS_BONUS_SECONDS + "s. The dusk starts deeper every link."
    : "Find 10 differences. Each find dims the light — and raises the pay.";
  uiScreen = "play"; renderPlay(); startClock();
}
function startDaily() {
  const pick = DL.dailyPick();
  startScene(pick.sceneIndex, { mode: "daily", date: pick.date });
}
function startEndless() {
  const state = DL.modes.beginEndless();
  startScene(DL.modes.nextIndex(state),
    { mode: "endless", chainCleared: 0, seconds: DL.ENDLESS_START_SECONDS, duskFloor: 0 });
}
function nextEndlessLink() {
  const state = DL.modes.state;
  startScene(DL.modes.nextIndex(state), {
    mode: "endless", chainCleared: state.chainCleared,
    seconds: DL.modes.carrySeconds(run.secondsLeft),
    duskFloor: DL.duskFloorFor(state.chainCleared),
  });
}
function hudHtml() {
  const scene = DL.scenes[run.sceneIndex];
  const mult = DL.multiplier(run), dusk = DL.duskFor(run.found.size, run.bonusDead);
  const duskLab = run.bonusDead ? "RELIT — BONUS DEAD"
    : run.found.size === 0 && run.duskFloor > 0 ? "DUSK DEEPENS"
    : run.found.size === 0 ? "DAYLIGHT" : run.found.size < 6 ? "DUSK FALLING" : "LANTERN-LIGHT";
  return `<div class="hud">
    <div class="scene-name"><small>${DL.modeLabel(run)}</small>${esc(scene.name)}</div>
    <div class="stat"><div class="num" id="found-num">${run.found.size}/10</div><div class="lab">Found</div></div>
    <div class="stat remaining"><div class="num" id="remain-num">${DL.remaining(run)}</div><div class="lab">Still hiding</div></div>
    <div class="stat timer"><div class="num ${run.secondsLeft <= 30 ? "low" : ""}" id="timer-num">${clock(run.secondsLeft)}</div><div class="lab">${run.mode === "endless" ? "Clock" : "Time"}</div></div>
    ${run.mode === "endless" ? `<div class="stat chain"><div class="num">x${run.chainCleared + 1}</div><div class="lab">Chain</div></div>` : ""}
    ${run.streak >= 2 ? `<div class="stat streak"><div class="num">x${run.streak}</div><div class="lab">Streak</div></div>` : ""}
    <div class="stat score"><div class="num">${DL.totalScore(run)}</div><div class="lab">Score</div></div>
    <div class="dusk-meter"><div class="lab"><span>${duskLab}</span><b>next pays x${mult}</b></div>
      <div class="dusk-track"><div class="dusk-fill" style="transform:scaleX(${dusk})"></div>
      <div class="dusk-sun" style="left:${8 + dusk * 84}%"></div></div></div>
    <button class="hud-btn hint" id="hint" ${run.hintsLeft <= 0 ? "disabled" : ""}>
      Hint x${run.hintsLeft}<small>relights · kills x${mult} bonus</small></button>
    <button class="hud-btn" id="pause">Pause</button>
    <button class="hud-btn" id="mute">${DL.soundOn ? "Sound" : "Muted"}</button>
  </div>`;
}
function pickerHtml() {
  const ask = run.pending >= 0
    ? `You found one — what changed?<small>Right name pays full, wrong name pays half. Keys 1–4.</small>`
    : `${DL.remaining(run)} still hiding — the next pays x${DL.multiplier(run)}<small>Click a difference in either picture, then name the change.</small>`;
  const btns = DL.TYPES.map((t, i) =>
    `<button class="type-btn" data-type="${t.id}" ${run.pending < 0 ? "disabled" : ""}>
      <span class="key">${i + 1}</span>${t.label}<small>${t.hint}</small></button>`).join("");
  return `<div class="picker" id="picker"><div class="ask">${ask}</div>${btns}</div>`;
}
function renderPlay() {
  app.innerHTML = hudHtml()
    + `<div class="panels" id="panels">${panelHtml("left")}${panelHtml("right")}</div>`
    + pickerHtml() + `<div class="message" id="message">${esc(message)}</div>`;
  app.querySelectorAll(".panel").forEach(p => { p.addEventListener("click", onPanelClick); DL.attachLoupe(p); });
  app.querySelectorAll(".type-btn").forEach(b => b.onclick = () => nameType(b.dataset.type));
  document.getElementById("hint").onclick = useHint;
  document.getElementById("pause").onclick = () => setPaused(true);
  document.getElementById("mute").onclick = toggleMute;
}
function refreshPanels() { // panels + HUD numbers, without rebuilding buttons
  const panels = document.getElementById("panels");
  if (!panels) return;
  panels.innerHTML = panelHtml("left") + panelHtml("right");
  panels.querySelectorAll(".panel").forEach(p => { p.addEventListener("click", onPanelClick); DL.attachLoupe(p); });
  const hud = app.querySelector(".hud");
  const tmp = document.createElement("div"); tmp.innerHTML = hudHtml();
  hud.replaceWith(tmp.firstChild);
  document.getElementById("hint").onclick = useHint;
  document.getElementById("pause").onclick = () => setPaused(true);
  document.getElementById("mute").onclick = toggleMute;
  const picker = document.getElementById("picker");
  const tmp2 = document.createElement("div"); tmp2.innerHTML = pickerHtml();
  picker.replaceWith(tmp2.firstChild);
  app.querySelectorAll(".type-btn").forEach(b => b.onclick = () => nameType(b.dataset.type));
  document.getElementById("message").textContent = message;
}
function markAt(x, y) {
  if (!run || run.over || paused) return;
  if (run.pending >= 0) {
    message = "Name the change first — missing, extra, moved or recoloured?";
    const picker = document.getElementById("picker");
    picker.classList.remove("shake"); void picker.offsetWidth; picker.classList.add("shake");
    refreshPanels(); return;
  }
  const scene = DL.scenes[run.sceneIndex];
  const idx = DL.hitTest(scene, x, y, run.found);
  if (idx >= 0) {
    run.pending = idx; DL.sfx.click();
    message = "Found one. What changed, right picture against left?";
  } else {
    run.wrongClicks++; run.streak = 0;
    run.secondsLeft = Math.max(0, run.secondsLeft - DL.WRONG_CLICK_SECONDS);
    DL.sfx.wrongClick();
    message = `Nothing there — ${DL.WRONG_CLICK_SECONDS} seconds gone.`;
    const panels = document.getElementById("panels");
    panels.classList.remove("shake"); void panels.offsetWidth; panels.classList.add("shake");
    DL.floatText(panels, "-5s", "bad");
    if (run.secondsLeft <= 0) return finishScene(false);
  }
  refreshPanels();
}
function onPanelClick(ev) {
  const rect = ev.currentTarget.getBoundingClientRect();
  const x = (ev.clientX - rect.left) / rect.width * 600;
  const y = (ev.clientY - rect.top) / rect.height * 450;
  markAt(x, y);
}
function nameType(typeId) {
  if (!run || run.pending < 0 || paused) return;
  const before = run.found.size;
  const res = DL.scoreFind(run, run.pending, typeId);
  DL.sfx.find(before, res.mult);
  if (!res.typeOk) DL.sfx.typeWrong();
  if (res.typeOk && run.streak >= 3) DL.sfx.streak(run.streak);
  message = res.typeOk
    ? `Right — it was ${res.kind}. +${res.paid} at x${res.mult}.`
      + (run.streak >= 3 ? ` Streak x${run.streak} — the chime climbs.` : "")
    : `It was ${res.kind}, not ${typeId}. Half pay: +${res.paid}. Streak broken.`;
  refreshPanels();
  DL.floatText(document.getElementById("panels"), "+" + res.paid + (res.mult > 1 ? "  x" + res.mult : ""));
  if (DL.remaining(run) === 0) setTimeout(() => finishScene(true), 750);
}
function useHint() {
  if (!run || run.over || paused) return;
  const idx = DL.spendHint(run);
  if (idx < 0) { message = run.pending >= 0 ? "Name the change first." : "No hints left in this scene."; refreshPanels(); return; }
  hintIdx = idx; sweep = true; DL.sfx.hint();
  setTimeout(() => { sweep = false; if (uiScreen === "play" && !run.over) refreshPanels(); }, 1300);
  message = "Relit. One difference ringed in lantern gold — the dusk bonus is dead.";
  refreshPanels();
  DL.floatText(document.getElementById("panels"), "RELIT", "bad");
  setTimeout(() => { hintIdx = null; if (uiScreen === "play" && !run.over) refreshPanels(); }, 2600);
  if (DL.remaining(run) === 0) setTimeout(() => finishScene(true), 900);
}
function finishScene(won) {
  if (!run || run.over) return;
  run.over = true; run.won = won; stopClock();
  if (won) { DL.recordResult(save, run); DL.sfx.win(); } else DL.sfx.lose();
  if (run.mode === "daily" && won) DL.modes.recordDaily(save, run);
  if (run.mode === "endless" && DL.modes.state) {
    if (won) {
      DL.modes.state.chainCleared++;
      DL.modes.state.chainScore += DL.totalScore(run);
    }
    DL.modes.recordEndlessBest(save, DL.modes.state);
  }
  showResults();
}
function showResults() {
  uiScreen = "results";
  const scene = DL.scenes[run.sceneIndex];
  const last = run.sceneIndex === DL.scenes.length - 1;
  const totals = DL.campaignTotals(save);
  const endless = run.mode === "endless", daily = run.mode === "daily";
  const chain = DL.modes.state;
  const rows = [
    ["Base finds", run.base],
    ["Dusk bonus" + (run.bonusDead ? " (died to a hint)" : " (kept alive)"), run.duskBonus],
    [`Names right ${run.typeRight} · wrong ${run.typeWrong} · best streak x${run.bestStreak}`, ""],
    [`Wrong clicks ${run.wrongClicks} (−${run.wrongClicks * DL.WRONG_CLICK_SECONDS}s)`, ""],
    ["Time left " + clock(run.secondsLeft), run.won ? DL.timeBonus(run) : 0],
  ].map(([k, v]) => `<div class="row"><span>${k}</span><span>${v === "" ? "" : "+" + v}</span></div>`).join("");
  const heading = endless && !run.won ? "The lantern went out"
    : run.won ? esc(scene.name) + " — cleared" : "Darkness won this one";
  const stamp = daily && run.won
    ? `<div class="daily-stamp">DAILY DUSK · ${run.modeDate} · CLEARED</div>` : "";
  const modeRow = endless
    ? `<div class="row"><span>Endless chain</span><span>x${chain ? chain.chainCleared : 0} lit · ${chain ? chain.chainScore : 0} points</span></div>`
    : daily
    ? `<div class="row"><span>Daily Dusk ${run.modeDate}</span><span>${save.daily && save.daily.date === run.modeDate ? "best " + save.daily.score : "not cleared yet"}</span></div>`
    : "";
  const nextBtn = endless && run.won
    ? `<button class="big-btn" id="next">Next lantern — link ${(chain ? chain.chainCleared : 0) + 1} (+${DL.ENDLESS_BONUS_SECONDS}s)</button>`
    : endless && !run.won ? `<button class="big-btn" id="next">Light a new chain</button>`
    : daily && run.won ? `<button class="big-btn" id="next">See the gallery</button>`
    : run.won && !last ? `<button class="big-btn" id="next">Next scene</button>`
    : run.won && last ? `<button class="big-btn" id="next">Close the ledger</button>` : "";
  const proofView = { dusk: 0, glow: .55, found: run.found, pending: -1,
    hint: null, cursor: null, sweep: false, uid: "r" };
  app.innerHTML = `<section class="results" id="results">
    <h2>${heading}</h2>${stamp}
    <div class="results-panels">
      <div class="panel">${DL.panelSvg(scene, "left", proofView)}<span class="side-label">BEFORE DUSK</span></div>
      <div class="panel">${DL.panelSvg(scene, "right", proofView)}<span class="side-label">AFTER DUSK · ${run.found.size}/10 FOUND</span></div>
    </div>
    ${run.won ? starRow(DL.starsFor(run)) : `<p class="how">${DL.remaining(run)} differences stayed hidden.${endless ? " The chain ends here; the best chain is kept in the gallery." : " The ledger keeps your best; try again."}</p>`}
    <div class="breakdown">${rows}
      <div class="row total"><span>Scene score</span><span>${DL.totalScore(run)}</span></div>
      ${modeRow}
      <div class="row"><span>Campaign</span><span>${totals.cleared}/${DL.COUNTS.scenes} scenes · ${totals.stars}/${totals.maxStars} stars</span></div>
    </div>
    ${nextBtn}
    <button class="ghost-btn" id="replay">${daily ? "Replay today" : "Replay"}</button>
    <button class="ghost-btn" id="ledger">Ledger</button>
    <button class="ghost-btn" id="gallery">Gallery</button>
  </section>`;
  if (run.won) DL.confetti(document.getElementById("results"));
  const next = document.getElementById("next");
  if (next) next.onclick = () => endless && run.won ? nextEndlessLink()
    : endless ? startEndless()
    : daily ? showGallery()
    : last ? showCampaign() : startScene(run.sceneIndex + 1);
  document.getElementById("replay").onclick = () =>
    daily ? startDaily() : endless ? startEndless() : startScene(run.sceneIndex);
  document.getElementById("ledger").onclick = showLedger;
  document.getElementById("gallery").onclick = showGallery;
}
// ---------- clock, pause, keys ----------
function startClock() {
  stopClock(); lastTick = performance.now();
  timerId = setInterval(() => {
    if (!run || run.over || paused || uiScreen !== "play") return;
    const now = performance.now();
    const before = Math.ceil(run.secondsLeft);
    run.secondsLeft -= (now - lastTick) / 1000; lastTick = now;
    if (run.secondsLeft <= 0) { run.secondsLeft = 0; finishScene(false); return; }
    if (Math.ceil(run.secondsLeft) !== before) {
      const el = document.getElementById("timer-num");
      if (el) { el.textContent = clock(run.secondsLeft); el.classList.toggle("low", run.secondsLeft <= 30); }
      if (run.secondsLeft <= 10) DL.sfx.tick();
    }
  }, 200);
}
function stopClock() { if (timerId) clearInterval(timerId); timerId = null; }
function setPaused(on) {
  if (uiScreen !== "play" || !run || run.over) return;
  paused = on; lastTick = performance.now();
  document.querySelector(".overlay")?.remove();
  if (!on) return;
  const ov = document.createElement("div");
  ov.className = "overlay";
  ov.innerHTML = `<div class="card"><h2>Paused</h2>
    <p>The dusk waits. ${DL.remaining(run)} differences still hiding in ${esc(DL.scenes[run.sceneIndex].name)}.</p>
    <div class="row-btns"><button class="big-btn" id="resume">Resume</button>
    <button class="ghost-btn" id="restart">Restart scene</button>
    <button class="ghost-btn" id="quit">Ledger</button></div></div>`;
  document.body.appendChild(ov);
  document.getElementById("resume").onclick = () => setPaused(false);
  document.getElementById("restart").onclick = () => { ov.remove(); startScene(run.sceneIndex); };
  document.getElementById("quit").onclick = () => { ov.remove(); showLedger(); };
}
function toggleMute() {
  DL.soundOn = !DL.soundOn; save.muted = !DL.soundOn; DL.storeSave(save);
  if (uiScreen === "title") showTitle(); else if (uiScreen === "play") refreshPanels();
}
document.addEventListener("keydown", ev => {
  if (uiScreen !== "play" || !run) return;
  const step = ev.shiftKey ? 7 : 22;
  if (ev.key.startsWith("Arrow")) {
    ev.preventDefault();
    cursor = cursor || { x: 300, y: 225 };
    if (ev.key === "ArrowLeft") cursor.x = Math.max(10, cursor.x - step);
    if (ev.key === "ArrowRight") cursor.x = Math.min(590, cursor.x + step);
    if (ev.key === "ArrowUp") cursor.y = Math.max(10, cursor.y - step);
    if (ev.key === "ArrowDown") cursor.y = Math.min(440, cursor.y + step);
    if (!paused) refreshPanels();
  } else if (ev.key === "Enter" || ev.key === " ") {
    if (cursor && !paused) { ev.preventDefault(); markAt(cursor.x, cursor.y); }
  } else if (["1", "2", "3", "4"].includes(ev.key)) {
    nameType(DL.TYPES[+ev.key - 1].id);
  } else if (ev.key.toLowerCase() === "h") useHint();
  else if (ev.key === "Escape") setPaused(!paused);
  else if (ev.key.toLowerCase() === "m") toggleMute();
});

// ---------- screenshot staging: real state, real rendering ----------
function stageShot(n) {
  const scoreIdx = (sceneIdx, idxs) => {
    const diffs = DL.buildDiffs(DL.scenes[sceneIdx]);
    idxs.forEach(i => DL.scoreFind(run, i, diffs[i].kind));
  };
  if (n === 1) {            // Night Market: 6 found, 4 hiding, next pays x3
    startScene(1); stopClock();
    scoreIdx(1, [0, 1, 2, 3, 4, 5]);
    run.pending = 6; run.secondsLeft = 96;
    message = "Four still hiding in lantern-light — name this one right and it pays x3, wrong and it pays half. A hint relights, and the x3 bonus dies.";
    refreshPanels();
    const d = DL.buildDiffs(DL.scenes[1])[6];
    DL.showLoupeAt(document.querySelector('.panel[data-side="right"]'),
      Math.max(.14, d.cx / 600 - .17), Math.max(.16, d.cy / 450 - .04));
  } else if (n === 2) {     // the gallery album, mid-campaign with records
    [3, 3, 2, 3, 2, 2, 1, 2, 3, 2, 1, 2, 3, 1].forEach((stars, i) =>
      save.scenes[i] = { stars, best: 900 + stars * 320 + i * 47 });
    const pick = DL.dailyPick();
    save.daily = { date: pick.date, score: 2242, stars: 3 };
    save.endlessBest = { chain: 6, score: 9640 };
    showGallery();
  } else if (n === 3) {     // Endless link 5 on the Canal, deep dusk
    DL.modes.state = { kind: "endless", seed: 7, round: 0,
      order: DL.scenes.map((x, i) => i), chainCleared: 4, chainScore: 5210 };
    startScene(12, { mode: "endless", chainCleared: 4, seconds: 74,
      duskFloor: DL.duskFloorFor(4) });
    stopClock(); scoreIdx(12, [0, 1, 2, 3, 4]);
    run.pending = 5;
    message = "Endless link 5 — the dusk started deep and deepens with every find. Five still hiding; name this one right at x2, or hint and lose the bonus.";
    refreshPanels();
  } else if (n === 4) {     // Daily Dusk cleared, stamp and breakdown
    const pick = DL.dailyPick("2026-12-16");
    [3, 3, 2, 3, 2, 2, 1, 2, 3, 2, 1, 2, 3].forEach((stars, i) =>
      save.scenes[i] = { stars, best: 900 + stars * 320 + i * 47 });
    startScene(pick.sceneIndex, { mode: "daily", date: pick.date });
    stopClock();
    scoreIdx(pick.sceneIndex, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    run.secondsLeft = 71; run.won = true; run.over = true;
    DL.recordResult(save, run); DL.modes.recordDaily(save, run);
    showResults();
  }
}
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) stageShot(+shotParam); else showTitle();
// Small handle for automated playtests; not used by the game itself.
DL.debug = { get run() { return run; }, get screen() { return uiScreen; },
  startScene, showLedger, showTitle, showGallery, startDaily, startEndless, save };
