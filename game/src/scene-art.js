// scene-art.js — Dusk Ledger's illustration kit: colour helpers and the
// object painters every scene is built from. Each painter draws one large,
// readable object in local space (roughly 60 units wide, base at y=0 for
// things that stand, centred for things that float) from a single main
// colour; shading is derived, never hand-picked per object.
"use strict";
const DL = window.DL = window.DL || {};

// --- colour helpers -------------------------------------------------------
function hexRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
DL.shade = function (hex, f) { // f<1 darker, f>1 lighter
  const c = hexRgb(hex).map(v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)))));
  return "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
};
DL.mix = function (a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

// --- tiny shape builders (strings, so rendering is pure and testable) -----
const R = (x, y, w, h, f, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${f}"/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const P = (pts, f) => `<polygon points="${pts}" fill="${f}"/>`;
const L = (x1, y1, x2, y2, s, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
const PATH = (d, f) => `<path d="${d}" fill="${f}"/>`;
DL.shape = { R, C, E, P, L, PATH };

// --- object painters: name -> (mainColour) => svg fragment ----------------
// Every object carries a soft ground shadow and a darker outline shade so
// it stays readable when the dusk overlay dims the panel.
const INK = "#2b2135";
DL.painters = {
  house(c) {
    return E(0, 2, 34, 6, "rgba(43,33,53,.25)") + R(-26, -44, 52, 44, c, 3)
      + P("-32,-44 32,-44 0,-72", DL.shade(c, .62)) + R(-8, -26, 16, 26, DL.shade(c, .5), 2)
      + R(-21, -38, 11, 11, "#ffe9a8", 2) + R(10, -38, 11, 11, "#ffe9a8", 2)
      + C(4, -13, 2, "#ffd166") + R(14, -66, 9, 16, DL.shade(c, .75));
  },
  tower(c) {
    return E(0, 2, 26, 5, "rgba(43,33,53,.25)") + P("-18,0 18,0 13,-78 -13,-78", c)
      + P("-13,-52 13,-52 14,-38 -14,-38", DL.shade(c, 1.35)) + P("-15,-78 15,-78 0,-98", DL.shade(c, .6))
      + R(-6, -70, 12, 14, "#ffe9a8", 5) + R(-7, -24, 14, 24, DL.shade(c, .5), 6);
  },
  tree(c) {
    return E(0, 2, 26, 5, "rgba(43,33,53,.25)") + R(-4, -30, 8, 30, "#6b4632", 3)
      + C(0, -52, 26, c) + C(-19, -38, 17, DL.shade(c, 1.18)) + C(19, -38, 17, DL.shade(c, .85))
      + C(-9, -58, 4, "#ff8fa3") + C(11, -46, 4, "#ff8fa3") + C(2, -38, 4, "#ffd166");
  },
  pine(c) {
    return E(0, 2, 24, 5, "rgba(43,33,53,.25)") + R(-4, -16, 8, 16, "#5d3d2a", 2)
      + P("-26,-14 26,-14 0,-52", DL.shade(c, .8)) + P("-20,-38 20,-38 0,-72", c)
      + P("-13,-58 13,-58 0,-88", DL.shade(c, 1.2)) + C(0, -88, 4, "#ffd166");
  },
  lamp(c) { // the lanterns that take over as dusk falls
    return E(0, 2, 14, 4, "rgba(43,33,53,.25)") + R(-3, -58, 6, 58, INK, 2)
      + R(-11, -82, 22, 26, c, 6) + R(-11, -82, 22, 7, DL.shade(c, .65), 3)
      + C(0, -68, 6, "#fff3c4") + P("-13,-82 13,-82 0,-94", INK);
  },
  boat(c) {
    return P("-34,-14 34,-14 24,4 -24,4", DL.shade(c, .7)) + R(-34, -20, 68, 8, c, 3)
      + R(-2, -62, 4, 44, "#6b4632") + P("3,-60 3,-22 30,-22", "#fff6e5")
      + P("-3,-54 -3,-22 -24,-22", DL.shade(c, 1.3)) + C(0, -64, 4, "#ff5964");
  },
  cat(c) {
    return E(0, 2, 24, 5, "rgba(43,33,53,.25)") + E(0, -14, 20, 15, c)
      + C(14, -30, 12, c) + P("5,-39 8,-50 13,-40", c) + P("16,-41 22,-50 24,-38", c)
      + PATH("M-18,-10 Q-36,-16 -32,-34", "none").replace('fill="none"', `fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"`)
      + C(18, -31, 2.2, INK) + C(10, -31, 2.2, INK) + P("13,-26 16,-26 14.5,-23", "#ff8fa3");
  },
  bird(c) {
    return E(0, 0, 20, 13, c) + C(15, -9, 9, c) + P("22,-11 34,-7 22,-4", "#ffb703")
      + PATH("M-6,-4 Q4,-16 14,-3 Q4,2 -6,-4", DL.shade(c, .72))
      + P("-18,-2 -34,-10 -30,4", DL.shade(c, .85)) + C(17, -11, 2, INK) + L(2, 12, 2, 20, INK, 2.5) + L(9, 12, 9, 20, INK, 2.5);
  },
  cloud(c) {
    return E(0, 4, 30, 15, c) + C(-16, -4, 16, c) + C(4, -10, 20, c) + C(20, -2, 14, c)
      + E(2, 10, 28, 8, DL.shade(c, .9));
  },
  sun(c) {
    let rays = "";
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      rays += L(Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * 38, Math.sin(a) * 38, c, 6);
    }
    return rays + C(0, 0, 24, c) + C(0, 0, 17, DL.shade(c, 1.25)) + C(-6, -3, 2.5, INK) + C(6, -3, 2.5, INK)
      + PATH("M-7,5 Q0,11 7,5", "none").replace('fill="none"', `fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"`);
  },
  moon(c) {
    return PATH("M18,-30 A34,34 0 1,0 18,30 A26,26 0 1,1 18,-30", c)
      + C(-14, -12, 4, DL.shade(c, .85)) + C(-20, 8, 3, DL.shade(c, .85));
  },
  star(c) {
    return P("0,-26 7,-8 26,-8 11,3 16,22 0,11 -16,22 -11,3 -26,-8 -7,-8", c)
      + C(0, 0, 5, DL.shade(c, 1.3));
  },
  flower(c) {
    let petals = "";
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      petals += E(Math.cos(a) * 13, -46 + Math.sin(a) * 13, 10, 10, c);
    }
    return L(0, 0, 0, -34, "#3d7a44", 5) + E(-10, -16, 11, 5, "#4c9455") + E(10, -24, 11, 5, "#3d7a44")
      + petals + C(0, -46, 9, "#ffd166");
  },
  mushroom(c) {
    return E(0, 2, 22, 5, "rgba(43,33,53,.25)") + R(-9, -26, 18, 26, "#f3e5cf", 6)
      + PATH("M-30,-24 A30,24 0 0,1 30,-24 Z", c)
      + C(-14, -36, 5, "#fff6e5") + C(8, -44, 6, "#fff6e5") + C(18, -30, 4, "#fff6e5");
  },
  bench(c) {
    return R(-32, -34, 64, 8, c, 3) + R(-32, -20, 64, 7, DL.shade(c, .85), 3)
      + R(-28, -13, 7, 13, INK) + R(21, -13, 7, 13, INK) + R(-32, -46, 6, 14, DL.shade(c, .7)) + R(26, -46, 6, 14, DL.shade(c, .7));
  },
  balloon(c) {
    return E(0, -34, 24, 29, c) + PATH("M-8,-60 Q0,-34 -8,-9 L8,-9 Q0,-34 8,-60 Q0,-66 -8,-60", DL.shade(c, 1.3))
      + P("-4,-6 4,-6 0,2", DL.shade(c, .7))
      + PATH("M0,2 Q6,16 0,30", "none").replace('fill="none"', `fill="none" stroke="${INK}" stroke-width="2.5"`);
  },
  kite(c) {
    return P("0,-38 24,-8 0,30 -24,-8", c) + P("0,-38 24,-8 0,-8", DL.shade(c, 1.3))
      + P("0,30 -24,-8 0,-8", DL.shade(c, .75))
      + PATH("M0,30 Q10,46 2,60", "none").replace('fill="none"', `fill="none" stroke="${INK}" stroke-width="2.5"`)
      + P("-6,44 6,44 0,54", "#ff5964") + P("-2,56 10,56 4,66", "#ffd166");
  },
  umbrella(c) {
    return PATH("M-38,-28 Q0,-80 38,-28 Q26,-17 13,-28 Q0,-17 -13,-28 Q-26,-17 -38,-28 Z", c)
      + P("0,-64 13,-28 0,-28", DL.shade(c, 1.25))
      + L(0, -62, 0, -2, INK, 4) + PATH("M0,-2 Q0,8 10,6", "none").replace('fill="none"', `fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"`);
  },
  snowman(c) {
    return E(0, 2, 26, 5, "rgba(43,33,53,.2)") + C(0, -16, 20, c) + C(0, -46, 14, c)
      + R(-13, -66, 26, 6, INK, 3) + R(-9, -84, 18, 19, INK, 3) + R(-9, -70, 18, 6, "#ff5964")
      + C(-5, -48, 2, INK) + C(5, -48, 2, INK) + P("0,-44 14,-41 0,-39", "#fb8500")
      + R(-14, -36, 28, 7, "#ff5964", 3) + C(0, -20, 2.5, INK) + C(0, -12, 2.5, INK);
  },
  fish(c) {
    return E(0, 0, 26, 15, c) + P("-22,0 -40,-16 -40,16", DL.shade(c, .75))
      + PATH("M-4,-13 Q6,0 -4,13 Q-12,0 -4,-13", DL.shade(c, 1.3))
      + C(14, -4, 3, INK) + PATH("M20,4 Q24,7 20,10", "none").replace('fill="none"', `fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"`)
      + C(34, -16, 4, "rgba(255,255,255,.75)") + C(42, -26, 3, "rgba(255,255,255,.6)");
  },
  crab(c) {
    return E(0, 0, 24, 15, c) + C(-30, -14, 11, c) + C(30, -14, 11, c)
      + P("-38,-22 -26,-16 -36,-8", DL.shade(c, .8)) + P("38,-22 26,-16 36,-8", DL.shade(c, .8))
      + L(-20, 10, -32, 20, DL.shade(c, .8), 5) + L(20, 10, 32, 20, DL.shade(c, .8), 5)
      + L(-8, -12, -10, -24, c, 4) + L(8, -12, 10, -24, c, 4) + C(-10, -26, 4, "#fff") + C(10, -26, 4, "#fff")
      + C(-10, -26, 2, INK) + C(10, -26, 2, INK);
  },
  tent(c) {
    return E(0, 2, 38, 6, "rgba(43,33,53,.25)") + P("-40,0 40,0 0,-58", c)
      + P("-40,0 0,-58 0,0", DL.shade(c, 1.18)) + P("-13,0 13,0 0,-34", INK)
      + P("0,-58 22,-50 0,-42", "#ff5964") + L(0, -58, 0, -40, INK, 3);
  },
  book(c) {
    return R(-24, -52, 48, 52, c, 4) + R(-24, -52, 10, 52, DL.shade(c, .65), 4)
      + R(-6, -42, 22, 6, "#fff6e5", 3) + R(-6, -30, 22, 6, DL.shade(c, 1.35), 3)
      + C(5, -13, 7, "#ffd166") + P("5,-19 7,-13 5,-8 3,-13", DL.shade(c, .7));
  },
  cup(c) {
    return E(0, 2, 24, 5, "rgba(43,33,53,.25)") + PATH("M-22,-40 L22,-40 L17,-4 Q0,2 -17,-4 Z", c)
      + PATH("M22,-34 Q38,-30 34,-18 Q30,-8 19,-10", "none").replace('fill="none"', `fill="none" stroke="${c}" stroke-width="6"`)
      + E(0, -40, 22, 5, "#6f4e37") + PATH("M-8,-52 Q-12,-60 -8,-68 M6,-52 Q2,-60 6,-68", "none")
        .replace('fill="none"', `fill="none" stroke="rgba(255,255,255,.8)" stroke-width="3.5" stroke-linecap="round"`);
  },
  pumpkin(c) {
    return E(0, 2, 28, 6, "rgba(43,33,53,.25)") + E(0, -20, 30, 24, c)
      + E(-14, -20, 16, 23, DL.shade(c, .88)) + E(14, -20, 16, 23, DL.shade(c, 1.12))
      + R(-4, -52, 8, 12, "#3d7a44", 3) + P("-16,-26 -6,-26 -11,-17", INK) + P("6,-26 16,-26 11,-17", INK)
      + PATH("M-14,-10 Q0,0 14,-10 L8,-4 Q0,2 -8,-4 Z", INK);
  },
  sign(c) {
    return R(-3, -56, 6, 56, "#6b4632", 2) + R(-30, -78, 60, 26, c, 5)
      + R(-30, -78, 60, 8, DL.shade(c, .7), 4) + C(0, -63, 7, "#fff6e5") + P("0,-69 4,-60 -4,-60", DL.shade(c, .65));
  },
  wheel(c) { // ferris / mill wheel, market and farm scenes
    let spokes = "";
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      spokes += L(0, 0, Math.cos(a) * 34, Math.sin(a) * 34, DL.shade(c, .8), 5)
        + C(Math.cos(a) * 34, Math.sin(a) * 34, 7, i % 2 ? "#ffd166" : "#ff8fa3");
    }
    return spokes + `<circle cx="0" cy="0" r="34" fill="none" stroke="${c}" stroke-width="6"/>` + C(0, 0, 8, DL.shade(c, .65));
  },
  jar(c) { // pantry jar with a cork and a painted label
    return E(0, 2, 22, 5, "rgba(43,33,53,.25)") + PATH("M-18,-6 Q-22,-40 -10,-48 L10,-48 Q22,-40 18,-6 Q0,2 -18,-6", c)
      + R(-11, -58, 22, 12, "#c9a37e", 3) + E(0, -28, 11, 13, "#fff6e5")
      + P("0,-38 4,-28 0,-19 -4,-28", DL.shade(c, .7)) + PATH("M-14,-44 Q-17,-24 -13,-10", "none")
        .replace('fill="none"', `fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round"`);
  },
  crate(c) { // slatted market crate, fruit peeking over the rim
    return E(0, 2, 32, 6, "rgba(43,33,53,.25)") + C(-16, -44, 10, "#ff5964") + C(2, -50, 11, "#fb8500") + C(18, -43, 9, "#ffd166")
      + R(-30, -42, 60, 42, c, 3) + R(-30, -42, 60, 9, DL.shade(c, 1.25), 3)
      + L(-30, -22, 30, -22, DL.shade(c, .68), 4) + L(-12, -42, -12, 0, DL.shade(c, .78), 4) + L(12, -42, 12, 0, DL.shade(c, .78), 4);
  },
  plant(c) { // potted plant, leaves at uneven heights
    return E(0, 2, 22, 5, "rgba(43,33,53,.25)") + PATH("M-18,-26 L18,-26 L13,0 L-13,0 Z", "#b85c38")
      + R(-20, -32, 40, 9, "#9c4a2d", 3)
      + PATH("M0,-30 Q-26,-52 -30,-74 Q-8,-66 0,-44 Q4,-72 22,-84 Q26,-56 8,-38 Q24,-52 34,-48 Q24,-30 0,-30", c)
      + L(0, -30, -18, -62, DL.shade(c, .7), 3) + L(0, -30, 14, -70, DL.shade(c, .7), 3);
  },
  teapot(c) {
    return E(0, 2, 26, 5, "rgba(43,33,53,.25)") + E(0, -20, 26, 20, c)
      + PATH("M-24,-26 Q-42,-34 -40,-16 Q-30,-12 -23,-16 Z", DL.shade(c, .82))
      + PATH("M24,-30 Q42,-26 36,-12 Q30,-4 22,-8", "none").replace('fill="none"', `fill="none" stroke="${DL.shade(c, .82)}" stroke-width="6" stroke-linecap="round"`)
      + R(-12, -44, 24, 7, DL.shade(c, .7), 3) + C(0, -48, 5, "#ffd166")
      + E(-8, -26, 8, 5, "rgba(255,255,255,.4)")
      + PATH("M-6,-56 Q-10,-64 -6,-72 M8,-56 Q4,-64 8,-72", "none")
        .replace('fill="none"', `fill="none" stroke="rgba(255,255,255,.8)" stroke-width="3.5" stroke-linecap="round"`);
  },
  lantern(c) { // round paper lantern, ribbed, tassel below (floats)
    let ribs = "";
    for (const dx of [-16, -8, 0, 8, 16])
      ribs += PATH(`M${dx},-38 Q${dx * 1.7},-8 ${dx},22`, "none")
        .replace('fill="none"', `fill="none" stroke="${DL.shade(c, .72)}" stroke-width="2.5"`);
    return L(0, -58, 0, -40, INK, 2.5) + E(0, -8, 27, 31, c) + ribs
      + R(-9, -42, 18, 7, "#8a5a3b", 2) + R(-9, 20, 18, 7, "#8a5a3b", 2)
      + C(0, -8, 9, "rgba(255,243,196,.85)")
      + L(-5, 27, -7, 44, "#c94f6d", 3) + L(0, 27, 0, 48, "#c94f6d", 3) + L(5, 27, 7, 44, "#c94f6d", 3);
  },
  guitar(c) { // leaning stage guitar
    return E(0, 2, 24, 5, "rgba(43,33,53,.25)")
      + PATH("M-6,-88 L8,-92 L14,-40 Q34,-30 30,-8 Q24,4 0,4 Q-28,2 -28,-18 Q-28,-34 -10,-40 Z", c)
      + C(2, -24, 10, INK) + R(-4, -90, 7, 52, DL.shade(c, .55))
      + P("-8,-92 10,-96 12,-84 -4,-82", DL.shade(c, .7))
      + L(0, -86, 2, -14, "rgba(255,246,229,.7)", 1.6);
  },
  train(c) {
    return R(-52, -40, 78, 34, c, 6) + R(26, -52, 26, 46, DL.shade(c, .8), 6)
      + R(-44, -34, 14, 14, "#ffe9a8", 3) + R(-24, -34, 14, 14, "#ffe9a8", 3) + R(-4, -34, 14, 14, "#ffe9a8", 3)
      + R(32, -46, 14, 14, "#ffe9a8", 3) + R(38, -66, 10, 16, INK, 2)
      + C(-34, 0, 10, INK) + C(-6, 0, 10, INK) + C(34, 0, 12, INK)
      + C(-34, 0, 4, "#cbd5e1") + C(-6, 0, 4, "#cbd5e1") + C(34, 0, 5, "#cbd5e1")
      + C(43, -72, 7, "rgba(255,255,255,.85)") + C(52, -84, 9, "rgba(255,255,255,.7)");
  },
};
// Texture pass: a second, painterly layer over the flat shapes — fur
// stripes, wood grain, shine, stitching — so objects read as painted,
// not stamped. Derived from the same main colour; identical both sides.
function detail(type, c) {
  const dk = DL.shade(c, .68), lt = "rgba(255,255,255,.45)";
  const stroke = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
  switch (type) {
    case "cat": return stroke("M-8,-26 q4,4 0,9 M2,-28 q4,4 0,9", dk, 3) + stroke("M24,-28 l10,-3 M24,-24 l10,1", "rgba(43,33,53,.5)", 1.8);
    case "house": return stroke("M-26,-32 h52 M-26,-18 h52", "rgba(43,33,53,.16)", 3) + E(-14, -52, 12, 4, lt);
    case "tree": return C(-12, -64, 3, lt) + C(14, -56, 3, dk) + C(4, -44, 3, lt) + C(-20, -44, 2.6, dk);
    case "pine": return stroke("M-14,-30 l10,6 M14,-30 l-10,6 M-10,-52 l8,5 M10,-52 l-8,5", "rgba(255,255,255,.35)", 3);
    case "lamp": return stroke("M-11,-68 h22 M0,-82 v26", "rgba(43,33,53,.35)", 2.5) + C(0, -68, 10, "rgba(255,243,196,.5)");
    case "boat": return stroke("M-30,-6 q10,6 20,0 q10,-6 20,0 q10,6 20,0", "rgba(255,255,255,.55)", 3) + C(-16, -16, 3, "#fff6e5") + C(14, -16, 3, "#fff6e5");
    case "balloon": return E(-9, -48, 6, 12, lt) + stroke("M0,-62 q10,28 0,54", dk, 2.5);
    case "cup": return stroke("M-18,-26 h36", "rgba(255,255,255,.5)", 3.5) + E(0, 0, 24, 4, "rgba(43,33,53,.3)");
    case "book": return stroke("M-6,-18 h22", "rgba(255,246,229,.65)", 3) + C(-19, -46, 2.4, "#ffd166") + C(-19, -8, 2.4, "#ffd166");
    case "bench": return stroke("M-30,-30 h60 M-30,-16 h60", "rgba(43,33,53,.3)", 2.5);
    case "flower": return C(0, -46, 3.4, dk) + C(-4, -50, 1.8, "#fff6e5") + C(5, -42, 1.8, "#fff6e5");
    case "tower": return stroke("M-15,-64 h30 M-16,-30 h32", "rgba(43,33,53,.25)", 3.5);
    case "tent": return stroke("M-30,-8 L0,-50 L30,-8", "rgba(255,255,255,.4)", 3);
    case "umbrella": return stroke("M0,-62 L-24,-30 M0,-62 L24,-30", "rgba(255,255,255,.45)", 3);
    case "sign": return stroke("M-24,-56 h48", "rgba(255,246,229,.5)", 3);
    case "train": return stroke("M-50,-14 h100", "rgba(255,246,229,.55)", 4) + C(-20, -24, 3, lt);
    case "bird": return stroke("M-2,-6 q8,-6 14,-2", "rgba(255,255,255,.5)", 3);
    case "kite": return stroke("M0,-38 V30 M-24,-8 H24", "rgba(255,255,255,.45)", 2.5);
    case "mushroom": return stroke("M-24,-26 q24,8 48,0", "rgba(43,33,53,.25)", 3);
    case "snowman": return stroke("M-12,-34 q12,6 24,0", "rgba(201,79,109,.7)", 3);
    default: return "";
  }
}
DL.objectSvg = function (obj) {
  // obj: [type, x, y, scale, colour, flip?]
  const flip = obj[5] ? -1 : 1;
  // Deterministic hand-placed jitter: same object, same tilt both sides.
  let h = 0; const key = obj[0] + obj[1] + ":" + obj[2];
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  const tilt = ((h % 25) - 12) / 10, grow = .98 + (h % 6) / 100;
  return `<g transform="translate(${obj[1]} ${obj[2]}) rotate(${tilt}) scale(${obj[3] * grow * flip} ${obj[3] * grow})">`
    + DL.painters[obj[0]](obj[4]) + detail(obj[0], obj[4]) + "</g>";
};
