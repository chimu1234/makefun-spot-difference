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
  train(c) {
    return R(-52, -40, 78, 34, c, 6) + R(26, -52, 26, 46, DL.shade(c, .8), 6)
      + R(-44, -34, 14, 14, "#ffe9a8", 3) + R(-24, -34, 14, 14, "#ffe9a8", 3) + R(-4, -34, 14, 14, "#ffe9a8", 3)
      + R(32, -46, 14, 14, "#ffe9a8", 3) + R(38, -66, 10, 16, INK, 2)
      + C(-34, 0, 10, INK) + C(-6, 0, 10, INK) + C(34, 0, 12, INK)
      + C(-34, 0, 4, "#cbd5e1") + C(-6, 0, 4, "#cbd5e1") + C(34, 0, 5, "#cbd5e1")
      + C(43, -72, 7, "rgba(255,255,255,.85)") + C(52, -84, 9, "rgba(255,255,255,.7)");
  },
};
DL.objectSvg = function (obj) {
  // obj: [type, x, y, scale, colour, flip?]
  const flip = obj[5] ? -1 : 1;
  return `<g transform="translate(${obj[1]} ${obj[2]}) scale(${obj[3] * flip} ${obj[3]})">${DL.painters[obj[0]](obj[4])}</g>`;
};
