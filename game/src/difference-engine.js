// difference-engine.js — turns a scene table into the two pictures and
// knows where every difference lives. Rendering is pure string building:
// the same functions draw the game, the ledger thumbnails and the
// headless verification that left and right differ only where they should.
"use strict";
const FLOATING = { bird: 1, cloud: 1, sun: 1, moon: 1, star: 1, balloon: 1, kite: 1, fish: 1, crab: 1, wheel: 1, lantern: 1 };

// Where a click counts: the object's visual centre and a generous radius
// (never under 34 panel units, so no difference is a pixel hunt).
function targetOf(obj) {
  const lift = FLOATING[obj[0]] ? 12 : 36;
  return { cx: obj[1], cy: obj[2] - lift * obj[3], r: Math.max(36, 42 * obj[3]) };
}

// Resolve a scene's tagged differences into hit targets, once.
DL.buildDiffs = function (scene) {
  if (scene._diffs) return scene._diffs;
  const byTag = {};
  scene.objects.forEach(o => { if (o[6]) byTag[o[6]] = o; });
  scene._diffs = scene.diffs.map(d => {
    const base = d.k === "extra" ? d.o : byTag[d.tag];
    const t = targetOf(base);
    const out = { kind: d.k, tag: d.tag || "extra", cx: t.cx, cy: t.cy, r: t.r, def: d, obj: base };
    if (d.k === "moved") { // clicking either the old or the new spot counts
      out.altCx = t.cx + d.dx; out.altCy = t.cy + d.dy;
    }
    return out;
  });
  return scene._diffs;
};

// The object list for one side: left is the table as written; right has
// the seven changes applied. Painter order is by base line, both sides.
DL.sideObjects = function (scene, side) {
  let objs = scene.objects.slice();
  if (side === "right") {
    const drop = new Set(), swap = new Map();
    scene.diffs.forEach(d => {
      if (d.k === "missing") drop.add(d.tag);
      if (d.k === "moved" || d.k === "recoloured") swap.set(d.tag, d);
    });
    objs = objs.filter(o => !drop.has(o[6])).map(o => {
      const d = swap.get(o[6]);
      if (!d) return o;
      const c = o.slice();
      if (d.k === "moved") { c[1] += d.dx; c[2] += d.dy; }
      else c[4] = d.c;
      return c;
    });
    scene.diffs.forEach(d => { if (d.k === "extra") objs.push(d.o); });
  }
  return objs.sort((a, b) => a[2] - b[2]);
};

function ring(cx, cy, r, cls) {
  let sparks = "";
  if (cls === "found") for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + .4;
    sparks += `<circle class="spark" cx="${cx}" cy="${cy}" r="4.5" fill="${i % 2 ? "#ffb85c" : "#fff3c4"}" `
      + `style="--dx:${Math.round(Math.cos(a) * (r + 26))}px;--dy:${Math.round(Math.sin(a) * (r + 26))}px"/>`;
  }
  return `<g class="ring ${cls}">${sparks}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ffd166" stroke-width="6"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff6e5" stroke-width="2" stroke-dasharray="7 9"/>`
    + `<circle cx="${cx + r * .72}" cy="${cy - r * .72}" r="13" fill="#2a9d8f" stroke="#fff6e5" stroke-width="3"/>`
    + `<path d="M${cx + r * .72 - 6},${cy - r * .72} l4,5 l8,-9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>`;
}

// One panel as a full SVG string. view: {dusk 0..1, glow 0..1,
// found:Set of diff indexes, pending:index|null, hint:index|null,
// cursor:{x,y}|null, uid} — rings land on both panels at the same place.
DL.panelSvg = function (scene, side, view) {
  const uid = view.uid + side;
  const objs = DL.sideObjects(scene, side);
  // Whole picture under one brush-edge displacement: hand-painted wobble.
  let svg = `<g filter="url(#brush${uid})">` + DL.backdropSvg(scene, uid) + objs.map(DL.objectSvg).join("") + "</g>";
  if (view.dusk > 0) // animated veil: each find visibly dims both pictures
    svg += `<rect class="dusk-veil" width="600" height="450" fill="#141033" style="--veil:${(view.dusk * .40).toFixed(3)}"/>`;
  if (view.sweep) // hint relight: a band of lantern light sweeps the panel
    svg += `<rect class="relight-sweep" x="-320" width="320" height="450" fill="url(#sweep${uid})"/>`;
  if (view.glow > 0) { // lanterns take over the light the dusk took
    objs.filter(o => o[0] === "lamp").forEach(o => {
      svg += `<circle cx="${o[1]}" cy="${o[2] - 68 * o[3]}" r="${128 * o[3]}" fill="url(#glow${uid})" opacity="${Math.min(1, view.glow * 1.15).toFixed(3)}"/>`;
    });
  }
  const diffs = DL.buildDiffs(scene);
  diffs.forEach((d, i) => {
    if (view.found && view.found.has(i)) svg += ring(d.cx, d.cy, d.r * .92, "found");
    if (view.pending === i) svg += ring(d.cx, d.cy, d.r * .92, "pending");
    if (view.hint === i)
      svg += `<circle class="hint-ring" cx="${d.cx}" cy="${d.cy}" r="${d.r + 14}" fill="none" stroke="#ffb85c" stroke-width="5" stroke-dasharray="4 10" stroke-linecap="round"/>`;
  });
  svg += `<rect width="600" height="450" fill="url(#vig${uid})" pointer-events="none"/>`;
  if (view.cursor)
    svg += `<g class="cursor"><circle cx="${view.cursor.x}" cy="${view.cursor.y}" r="30" fill="rgba(255,246,229,.14)" stroke="#fff6e5" stroke-width="3"/>`
      + `<circle cx="${view.cursor.x}" cy="${view.cursor.y}" r="3.5" fill="#ffd166"/></g>`;
  return `<svg viewBox="0 0 600 450" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${scene.name} ${side} picture">${svg}</svg>`;
};

// Nearest unfound difference within reach of a panel-space point, or -1.
DL.hitTest = function (scene, x, y, found) {
  const diffs = DL.buildDiffs(scene);
  let best = -1, bestD = 1e9;
  diffs.forEach((d, i) => {
    if (found.has(i)) return;
    const spots = [[d.cx, d.cy]];
    if (d.altCx !== undefined) spots.push([d.altCx, d.altCy]);
    spots.forEach(([cx, cy]) => {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= d.r && dist < bestD) { best = i; bestD = dist; }
    });
  });
  return best;
};
