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
  return {
    dusk: DL.duskFor(run.found.size, run.bonusDead),
    glow: DL.glowFor(run.found.size, run.bonusDead),
    found: run.found, pending: run.pending, hint: hintIdx, cursor, sweep, uid: "p",
  };
}
function panelHtml(side) {
  const scene = DL.scenes[run.sceneIndex];
  return `<div class="panel" data-side="${side}">${DL.panelSvg(scene, side, view())}`
    + `<span class="side-label">${side === "left" ? "BEFORE DUSK" : "AFTER DUSK"}</span></div>`;
}

// ---------- title ----------
function showTitle() {
  uiScreen = "title"; stopClock();
  const scene = DL.scenes[0];
  const v = { dusk: .3, glow: .55, found: new Set([0, 4]), pending: -1, hint: null, cursor: null, uid: "t" };
  const totals = DL.campaignTotals(save);
  app.innerHTML = `<section class="title-screen">
    <h1>DUSK LEDGER</h1>
    <p class="tagline">Every difference you find dims both pictures one notch, so the last of 7
      hides in lantern-light and <b>pays triple</b> — spend a hint to relight the scene,
      and the dusk bonus dies.</p>
    <p class="how">Click a difference in either picture, then name what changed:
      missing, extra, moved or recoloured. Right name, full points; wrong name, half.
      Hover either picture to raise the brass loupe; name three in a row and the
      streak chime climbs. A wrong click costs 5 seconds and breaks the streak.
      Keys: arrows + Enter mark, 1–4 name, H hint, Esc pause.</p>
    <div class="counts">
      <div class="count-chip"><b>${DL.COUNTS.scenes}</b>scenes</div>
      <div class="count-chip"><b>${DL.COUNTS.differences}</b>differences</div>
      <div class="count-chip"><b>${DL.COUNTS.types}</b>change types</div>
      <div class="count-chip"><b>x3</b>lantern bonus</div>
      <div class="count-chip"><b>x2</b>brass loupe</div>
      <div class="count-chip"><b>${totals.stars}/${totals.maxStars}</b>stars earned</div>
    </div>
    <button class="big-btn" id="play">Open the ledger</button>
    <button class="ghost-btn" id="mute">${DL.soundOn ? "Sound on" : "Sound off"}</button>
    <div class="title-panels">
      <div class="panel">${DL.panelSvg(scene, "left", v)}</div>
      <div class="panel">${DL.panelSvg(scene, "right", v)}</div>
    </div></section>`;
  document.getElementById("play").onclick = () => { DL.sfx.click(); showLedger(); };
  document.getElementById("mute").onclick = toggleMute;
}

// ---------- ledger ----------
function showLedger() {
  uiScreen = "ledger"; stopClock(); run = null;
  const totals = DL.campaignTotals(save);
  const cards = DL.scenes.map((scene, i) => {
    const rec = save.scenes[i] || { stars: 0, best: 0 };
    const v = { dusk: .35, glow: .5, found: new Set(), pending: -1, hint: null, cursor: null, uid: "c" + i };
    return `<button class="scene-card" data-scene="${i}">
      <span class="num-badge">${i + 1}</span>
      <span class="thumb">${DL.panelSvg(scene, "left", v)}</span>
      <h3>${esc(scene.name)}</h3>
      <span class="meta"><span>7 differences · ${clock(scene.time)}</span>${starRow(rec.stars)}</span>
      <span class="meta"><span>${rec.best ? "Best " + rec.best : "Not cleared yet"}</span>
      <span>${i < 4 ? "Dusk falls gently" : i < 8 ? "Dusk deepens" : "Lantern-light"}</span></span>
    </button>`;
  }).join("");
  app.innerHTML = `<div class="ledger-head"><h2>The Ledger</h2>
    <span class="totals"><b>${totals.cleared}/${DL.COUNTS.scenes}</b> scenes cleared ·
    <b>${totals.stars}/${totals.maxStars}</b> stars · best total <b>${totals.best}</b></span>
    <button class="ghost-btn" id="back">Title</button></div>
    <div class="ledger-grid">${cards}</div>`;
  document.getElementById("back").onclick = showTitle;
  app.querySelectorAll(".scene-card").forEach(card =>
    card.onclick = () => { DL.sfx.click(); startScene(+card.dataset.scene); });
}

// ---------- play ----------
function startScene(index) {
  run = DL.newRun(index); paused = false; cursor = null; hintIdx = null;
  message = "Find 7 differences. Each find dims the light — and raises the pay.";
  uiScreen = "play"; renderPlay(); startClock();
}
function hudHtml() {
  const scene = DL.scenes[run.sceneIndex];
  const mult = DL.multiplier(run), dusk = DL.duskFor(run.found.size, run.bonusDead);
  const duskLab = run.bonusDead ? "RELIT — BONUS DEAD"
    : run.found.size === 0 ? "DAYLIGHT" : run.found.size < 4 ? "DUSK FALLING" : "LANTERN-LIGHT";
  return `<div class="hud">
    <div class="scene-name"><small>SCENE ${run.sceneIndex + 1} OF 12</small>${esc(scene.name)}</div>
    <div class="stat"><div class="num" id="found-num">${run.found.size}/7</div><div class="lab">Found</div></div>
    <div class="stat remaining"><div class="num" id="remain-num">${DL.remaining(run)}</div><div class="lab">Still hiding</div></div>
    <div class="stat timer"><div class="num ${run.secondsLeft <= 30 ? "low" : ""}" id="timer-num">${clock(run.secondsLeft)}</div><div class="lab">Time</div></div>
    ${run.streak >= 2 ? `<div class="stat streak"><div class="num">x${run.streak}</div><div class="lab">Streak</div></div>` : ""}
    <div class="dusk-meter"><div class="lab"><span>${duskLab}</span><b>next find pays x${mult}</b></div>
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
  showResults();
}
function showResults() {
  uiScreen = "results";
  const scene = DL.scenes[run.sceneIndex];
  const last = run.sceneIndex === DL.scenes.length - 1;
  const totals = DL.campaignTotals(save);
  const rows = [
    ["Base finds", run.base],
    ["Dusk bonus" + (run.bonusDead ? " (died to a hint)" : " (kept alive)"), run.duskBonus],
    [`Names right ${run.typeRight} · wrong ${run.typeWrong} · best streak x${run.bestStreak}`, ""],
    [`Wrong clicks ${run.wrongClicks} (−${run.wrongClicks * DL.WRONG_CLICK_SECONDS}s)`, ""],
    ["Time left " + clock(run.secondsLeft), run.won ? DL.timeBonus(run) : 0],
  ].map(([k, v]) => `<div class="row"><span>${k}</span><span>${v === "" ? "" : "+" + v}</span></div>`).join("");
  app.innerHTML = `<section class="results" id="results">
    <h2>${run.won ? esc(scene.name) + " — cleared" : "Darkness won this one"}</h2>
    ${run.won ? starRow(DL.starsFor(run)) : `<p class="how">${DL.remaining(run)} differences stayed hidden. The ledger keeps your best; try again.</p>`}
    <div class="breakdown">${rows}
      <div class="row total"><span>Scene score</span><span>${DL.totalScore(run)}</span></div>
      <div class="row"><span>Campaign</span><span>${totals.cleared}/12 scenes · ${totals.stars}/36 stars</span></div>
    </div>
    ${run.won && !last ? `<button class="big-btn" id="next">Next scene</button>` : ""}
    ${run.won && last ? `<button class="big-btn" id="next">Close the ledger</button>` : ""}
    <button class="ghost-btn" id="replay">Replay</button>
    <button class="ghost-btn" id="ledger">Ledger</button>
  </section>`;
  if (run.won) DL.confetti(document.getElementById("results"));
  const next = document.getElementById("next");
  if (next) next.onclick = () => last ? showCampaign() : startScene(run.sceneIndex + 1);
  document.getElementById("replay").onclick = () => startScene(run.sceneIndex);
  document.getElementById("ledger").onclick = showLedger;
}
function showCampaign() {
  uiScreen = "campaign";
  const totals = DL.campaignTotals(save);
  app.innerHTML = `<section class="results" id="results">
    <h2>The ledger is full</h2>${starRow(Math.min(3, Math.round(totals.stars / 12)))}
    <p class="tagline">All 12 scenes read by lantern light — ${totals.stars} of 36 stars,
      best total ${totals.best}. Replay any scene to chase the third star:
      keep the dusk bonus alive, name every change right, and finish rich.</p>
    <button class="big-btn" id="ledger">Back to the ledger</button></section>`;
  DL.confetti(document.getElementById("results"));
  document.getElementById("ledger").onclick = showLedger;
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
  const findN = (sceneIdx, count, seconds) => {
    startScene(sceneIdx); stopClock();
    const diffs = DL.buildDiffs(DL.scenes[sceneIdx]);
    for (let i = 0; i < count; i++) DL.scoreFind(run, i, diffs[i].kind);
    run.secondsLeft = seconds;
    message = `${DL.remaining(run)} still hiding in lantern-light — the next pays x${DL.multiplier(run)}.`;
    refreshPanels();
  };
  if (n === 1) {                                   // Night Market: 4 found, 5th awaiting its name
    findN(1, 4, 96); run.pending = 4;
    message = "Name it right and it pays x3. Name it wrong and it pays half.";
    refreshPanels();
    const d = DL.buildDiffs(DL.scenes[1])[4];
    DL.showLoupeAt(document.querySelector('.panel[data-side="right"]'), d.cx / 600, d.cy / 450);
  }
  else if (n === 2) {                              // ledger, mid-campaign
    [3, 3, 2, 3, 2, 2, 1, 2].forEach((stars, i) =>
      save.scenes[i] = { stars, best: 900 + stars * 320 + i * 47 });
    showLedger();
  } else if (n === 3) {                            // Rooftop Cats, deep dusk
    findN(11, 5, 64);
    message = "Two left, both in lantern-light. A hint would relight — and kill the x3.";
    refreshPanels();
  }
  else if (n === 4) {                              // results, populated
    startScene(5); stopClock();
    DL.buildDiffs(DL.scenes[5]).forEach((d, i) => DL.scoreFind(run, i, d.kind));
    run.secondsLeft = 71; run.won = true; run.over = true;
    DL.recordResult(save, run); showResults();
  }
}
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) stageShot(+shotParam); else showTitle();
// Small handle for automated playtests; not used by the game itself.
DL.debug = { get run() { return run; }, get screen() { return uiScreen; }, startScene, showLedger };
