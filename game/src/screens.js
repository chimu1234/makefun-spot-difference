// screens.js — the pages around the play screen: title, the ledger
// (scene select), the gallery album and the campaign-complete page,
// plus the Daily / Endless / Gallery entry buttons they share. All
// rules live in dusk-scoring and modes; the live run lives in board-ui,
// whose startScene these screens call when a plate or mode is picked.
"use strict";

// ---------- title ----------
function showTitle() {
  uiScreen = "title"; stopClock();
  const scene = DL.scenes[0];
  const v = { dusk: .3, glow: .55, found: new Set([0, 4]), pending: -1, hint: null, cursor: null, uid: "t" };
  const totals = DL.campaignTotals(save);
  app.innerHTML = `<section class="title-screen">
    <h1>DUSK LEDGER</h1>
    <p class="tagline">Every difference you find dims both pictures one notch, so the last of 10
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
    <div class="mode-row">${modeButtonsHtml()}</div>
    <div class="title-panels">
      <div class="panel">${DL.panelSvg(scene, "left", v)}</div>
      <div class="panel">${DL.panelSvg(scene, "right", v)}</div>
    </div></section>`;
  document.getElementById("play").onclick = () => { DL.sfx.click(); showLedger(); };
  document.getElementById("mute").onclick = toggleMute;
  wireModeButtons();
}
// Daily / Endless / Gallery entry points, shared by title and ledger.
function modeButtonsHtml() {
  DL.modes.ensureSave(save);
  const pick = DL.dailyPick();
  const done = save.daily && save.daily.date === pick.date;
  const best = save.endlessBest;
  return `<button class="mode-btn" id="mode-daily">Daily Dusk
      <small>${pick.date} · ${esc(DL.scenes[pick.sceneIndex].name)}${done ? " · cleared " + save.daily.score : ""}</small></button>
    <button class="mode-btn" id="mode-endless">Endless Lanterns
      <small>one clock, chained scenes${best ? " · best chain x" + best.chain : ""}</small></button>
    <button class="mode-btn" id="mode-gallery">The Gallery
      <small>${DL.COUNTS.scenes} plates · stars, stamps, records</small></button>`;
}
function wireModeButtons() {
  const d = document.getElementById("mode-daily");
  if (d) d.onclick = () => { DL.sfx.click(); startDaily(); };
  const e = document.getElementById("mode-endless");
  if (e) e.onclick = () => { DL.sfx.click(); startEndless(); };
  const g = document.getElementById("mode-gallery");
  if (g) g.onclick = () => { DL.sfx.click(); showGallery(); };
}

// ---------- ledger ----------
function showLedger() {
  uiScreen = "ledger"; stopClock(); run = null;
  const totals = DL.campaignTotals(save);
  const cards = DL.scenes.map((scene, i) => {
    const rec = save.scenes[i] || { stars: 0, best: 0 };
    const v = { dusk: .35, glow: .5, found: new Set(), pending: -1, hint: null, cursor: null, uid: "c" + i };
    return `<button class="scene-card" data-scene="${i}" style="--i:${i}">
      <span class="num-badge">${i + 1}</span>
      <span class="thumb">${DL.panelSvg(scene, "left", v)}</span>
      <h3>${esc(scene.name)}</h3>
      <span class="meta"><span>10 differences · ${clock(scene.time)}</span>${starRow(rec.stars)}</span>
      <span class="meta"><span>${rec.best ? "Best " + rec.best : "Not cleared yet"}</span>
      <span>${i >= 12 ? "Finale gallery" : i < 4 ? "Dusk falls gently" : i < 8 ? "Dusk deepens" : "Lantern-light"}</span></span>
    </button>`;
  }).join("");
  app.innerHTML = `<div class="ledger-head"><h2>The Ledger</h2>
    <span class="totals"><b>${totals.cleared}/${DL.COUNTS.scenes}</b> scenes cleared ·
    <b>${totals.stars}/${totals.maxStars}</b> stars · best total <b>${totals.best}</b></span>
    <button class="ghost-btn" id="back">Title</button></div>
    <div class="mode-row">${modeButtonsHtml()}</div>
    <div class="ledger-grid">${cards}</div>`;
  document.getElementById("back").onclick = showTitle;
  wireModeButtons();
  app.querySelectorAll(".scene-card").forEach(card =>
    card.onclick = () => { DL.sfx.click(); startScene(+card.dataset.scene); });
}

// ---------- gallery album ----------
function showGallery() {
  uiScreen = "gallery"; stopClock(); run = null;
  app.innerHTML = DL.galleryHtml(save, { esc, starRow, clock });
  document.getElementById("back").onclick = showTitle;
  document.getElementById("to-ledger").onclick = showLedger;
  app.querySelectorAll(".plate").forEach(card =>
    card.onclick = () => { DL.sfx.click(); startScene(+card.dataset.scene); });
}
function showCampaign() {
  uiScreen = "campaign";
  const totals = DL.campaignTotals(save);
  app.innerHTML = `<section class="results" id="results">
    <h2>The ledger is full</h2>${starRow(Math.min(3, Math.round(totals.stars / DL.COUNTS.scenes)))}
    <p class="tagline">All ${DL.COUNTS.scenes} scenes read by lantern light — ${totals.stars} of ${totals.maxStars} stars,
      best total ${totals.best}. Replay any scene to chase the third star:
      keep the dusk bonus alive, name every change right, and finish rich.
      Tomorrow brings a new Daily Dusk; the Endless chain is always lit.</p>
    <button class="big-btn" id="ledger">Back to the ledger</button>
    <button class="ghost-btn" id="gallery">The Gallery</button></section>`;
  DL.confetti(document.getElementById("results"));
  document.getElementById("ledger").onclick = showLedger;
  document.getElementById("gallery").onclick = showGallery;
}

