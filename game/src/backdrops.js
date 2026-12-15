// backdrops.js — the sixteen stage sets behind the objects: sky gradient,
// a far silhouette layer and a ground plane per scene, all drawn in the
// panel's 600x450 space. Backdrops never carry differences; they give each
// scene its place and its light so the two panels read as one picture.
"use strict";
(() => {
const { R, C, E, P, L, PATH } = DL.shape; // aliases local to this file via IIFE below
const W = 600, H = 450;

function sky(scene, uid) {
  return `<defs><linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${scene.sky[0]}"/><stop offset=".62" stop-color="${DL.mix(scene.sky[0], scene.sky[1], .62)}"/>`
    + `<stop offset="1" stop-color="${scene.sky[1]}"/></linearGradient><radialGradient id="glow${uid}">`
    + `<stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb85c" stop-opacity=".45"/>`
    + `<stop offset="1" stop-color="#ffb85c" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="vig${uid}" cx=".5" cy=".42" r=".85">`
    + `<stop offset=".62" stop-color="#141033" stop-opacity="0"/><stop offset="1" stop-color="#141033" stop-opacity=".22"/></radialGradient>`
    + `<linearGradient id="sweep${uid}" x1="0" x2="1">`
    + `<stop offset="0" stop-color="#ffd98a" stop-opacity="0"/><stop offset=".5" stop-color="#ffd98a" stop-opacity=".5"/>`
    + `<stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>`
    // Brush-edge wobble: one displacement pass makes every edge hand-painted.
    + `<filter id="brush${uid}" x="-2%" y="-2%" width="104%" height="104%">`
    + `<feTurbulence type="fractalNoise" baseFrequency=".011 .017" numOctaves="2" seed="7" result="n"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></defs>`
    + R(0, 0, W, H, `url(#sky${uid})`);
}
// Deterministic speckle texture (paper grain / ground grit), same both sides.
function speckle(seed, y0, y1, n, colour, op) {
  let out = "", s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < n; i++)
    out += C(Math.round(rnd() * W), Math.round(y0 + rnd() * (y1 - y0)), (1 + rnd() * 2.2).toFixed(1),
      colour.replace("OP", (op * (.4 + rnd() * .6)).toFixed(2)));
  return out;
}
// Festoon string lights on a sagging wire — fills the empty sky band.
function stringLights(y, sag, bulbs, seed) {
  const cols = ["#ffd166", "#ff8fa3", "#7fe0d4", "#ffb85c"];
  let out = PATH(`M-10,${y} Q${W / 2},${y + sag * 2} ${W + 10},${y}`, "none")
    .replace('fill="none"', `fill="none" stroke="rgba(20,16,51,.55)" stroke-width="2.5"`);
  for (let i = 0; i < bulbs; i++) {
    const t = (i + .5) / bulbs, x = -10 + t * (W + 20);
    const yy = y + 2 * sag * 2 * t * (1 - t) + 7;
    out += C(x.toFixed(0), yy.toFixed(0), 10, "rgba(255,217,138,.28)")
      + C(x.toFixed(0), (yy + 3).toFixed(0), 5.2, cols[(i + seed) % 4]);
  }
  return out;
}
function bunting(y, sag) {
  const cols = ["#c94f6d", "#e9c46a", "#2a9d8f", "#7b6fd6"];
  let out = PATH(`M-10,${y} Q${W / 2},${y + sag * 2} ${W + 10},${y}`, "none")
    .replace('fill="none"', `fill="none" stroke="rgba(43,33,53,.5)" stroke-width="2.5"`);
  for (let i = 0; i < 11; i++) {
    const t = (i + .5) / 11, x = -10 + t * (W + 20), yy = y + 4 * sag * t * (1 - t);
    out += P(`${x - 13},${yy.toFixed(0)} ${x + 13},${yy.toFixed(0)} ${x},${(yy + 26).toFixed(0)}`, cols[i % 4]);
  }
  return out;
}
// Near foreground silhouettes in the bottom corners (behind the objects,
// so depth without hiding a difference): foliage, parapet, dune grass.
function foreground(colour) {
  return PATH("M0,450 L0,404 Q34,388 58,410 Q86,396 104,424 Q124,414 138,450 Z", colour)
    + PATH("M600,450 L600,400 Q562,386 540,410 Q512,394 494,422 Q474,412 460,450 Z", colour)
    + C(26, 408, 17, colour) + C(574, 404, 19, colour);
}
function hills(colour, base, bumps) {
  let d = `M0,${base}`;
  bumps.forEach(([x, y]) => { d += ` Q${x - 70},${y} ${x},${base - 18}`; });
  return PATH(d + ` L${W},${H} L0,${H} Z`, colour);
}
function skyline(colour, base, seed) {
  let out = "", x = -10, i = 0;
  while (x < W) {
    const w = 52 + ((seed * (i + 3)) % 44), h = 90 + ((seed * (i + 7)) % 130);
    out += R(x, base - h, w, h, colour);
    for (let wy = base - h + 16; wy < base - 18; wy += 26)
      for (let wx = x + 10; wx < x + w - 12; wx += 20)
        if ((wx * 7 + wy * 13 + seed) % 3) out += R(wx, wy, 9, 12, "rgba(255,233,168,.85)", 2);
    x += w + 8; i++;
  }
  return out;
}
function planks(y, colour, dark) {
  let out = R(0, y, W, H - y, colour);
  for (let x = 24; x < W; x += 48) out += L(x, y, x - 14, H, dark, 3);
  return out + L(0, y + 34, W, y + 34, dark, 3) + L(0, y + 78, W, y + 78, dark, 3);
}
function waves(y, colour) {
  let out = R(0, y, W, H - y, colour);
  for (let row = 0; row < 4; row++)
    for (let x = (row % 2) * 40; x < W; x += 84)
      out += PATH(`M${x},${y + 26 + row * 34} q14,-9 28,0 q14,9 28,0`, "none")
        .replace('fill="none"', `fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"`);
  return out;
}

DL.backdrops = {
  harbor(s) {
    return hills(DL.shade(s.far, 1.3), 232, [[200, 130], [470, 116]])
      + hills(s.far, 250, [[120, 150], [330, 120], [540, 160]])
      + P("252,238 252,196 282,238", "rgba(255,246,229,.75)") + P("420,242 420,208 444,242", "rgba(255,246,229,.6)")
      + waves(252, s.ground) + speckle(41, 258, 360, 60, "rgba(255,255,255,OP)", .5)
      + planks(372, "#8a5a3b", "#6f4527") + R(0, 364, W, 10, "#a06a42")
      + bunting(118, 30) + foreground("rgba(43,33,53,.34)");
  },
  market(s) {
    let stalls = "";
    for (let i = 0; i < 5; i++) {
      const x = i * 124 - 8;
      const awn = i % 2 ? "#c94f6d" : "#2a9d8f";
      stalls += R(x + 8, 208, 104, 92, DL.shade(s.far, 1.15))
        + P(`${x},212 ${x + 120},212 ${x + 96},168 ${x + 24},168`, awn)
        + P(`${x + 30},212 ${x + 54},212 ${x + 48},168 ${x + 36},168`, DL.shade(awn, 1.35))
        + P(`${x + 78},212 ${x + 102},212 ${x + 90},168 ${x + 78},168`, DL.shade(awn, 1.35))
        + R(x + 24, 238, 72, 10, "rgba(43,33,53,.35)", 4)
        + C(x + 38, 262, 11, "#e9c46a") + C(x + 62, 266, 9, "#ff8fa3") + R(x + 78, 252, 16, 22, "#7b6fd6", 3)
        + R(x + 30, 282, 60, 8, "rgba(255,217,138,.5)", 4);
    }
    return skyline(DL.shade(s.far, 1.5), 214, 41)
      + hills(DL.shade(s.far, 1.35), 196, [[260, 108], [540, 128]])
      + hills(s.far, 210, [[160, 120], [430, 100]]) + stalls
      + speckle(149, 40, 150, 46, "rgba(255,246,229,OP)", .8)
      + planks(300, s.ground, DL.shade(s.ground, .78))
      + speckle(97, 306, 444, 70, "rgba(255,233,168,OP)", .35)
      + stringLights(96, 34, 13, 0) + stringLights(150, 26, 11, 2)
      + foreground("rgba(20,16,51,.42)");
  },
  observatory(s) {
    return hills(s.far, 300, [[140, 170], [420, 140]])
      + PATH("M408,238 A74,74 0 0,1 556,238 Z", DL.shade(s.far, .8))
      + R(396, 238, 172, 66, DL.shade(s.far, .92)) + R(468, 150, 16, 60, DL.shade(s.far, .7))
      + speckle(53, 60, 240, 40, "rgba(255,255,255,OP)", .5)
      + PATH("M0,318 Q200,286 600,322 L600,450 L0,450 Z", s.ground)
      + speckle(59, 330, 444, 80, "rgba(20,60,30,OP)", .3)
      + PATH("M60,450 Q240,356 330,318 L392,318 Q300,380 210,450 Z", DL.shade(s.ground, 1.25));
  },
  station(s) {
    let arches = "";
    for (let i = 0; i < 4; i++) {
      const x = 30 + i * 148;
      arches += PATH(`M${x},300 L${x},150 A62,62 0 0,1 ${x + 124},150 L${x + 124},300 L${x + 104},300 L${x + 104},158 A42,42 0 0,0 ${x + 20},158 L${x + 20},300 Z`, s.far);
    }
    return R(0, 120, W, 180, DL.shade(s.far, 1.28)) + arches + stringLights(64, 24, 12, 1)
      + R(0, 300, W, 26, DL.shade(s.far, .8)) + planks(326, s.ground, DL.shade(s.ground, .75))
      + speckle(61, 332, 444, 60, "rgba(43,33,53,OP)", .3)
      + R(0, 402, W, 8, "#3a3f4a") + R(0, 424, W, 8, "#3a3f4a");
  },
  bakery(s) {
    let row = "";
    const cols = ["#e8a2a2", "#f2c894", "#a8c8a2", "#9db8d9", "#e5b8d9"];
    for (let i = 0; i < 5; i++) {
      const x = i * 122 - 6, h = 168 + (i % 3) * 26;
      row += R(x, 312 - h, 112, h, cols[i]) + P(`${x - 4},${312 - h} ${x + 116},${312 - h} ${x + 56},${268 - h}`, DL.shade(cols[i], .62));
      for (let wy = 330 - h; wy < 262; wy += 44)
        row += R(x + 16, wy, 20, 26, "#fff3c4", 3) + R(x + 70, wy, 20, 26, "#fff3c4", 3);
      row += R(x + 12, 276, 88, 16, i % 2 ? "#c94f6d" : "#2a9d8f", 4);
    }
    return row + planks(312, s.ground, DL.shade(s.ground, .8))
      + speckle(67, 318, 444, 70, "rgba(120,72,40,OP)", .3)
      + bunting(86, 32) + foreground("rgba(90,50,30,.3)");
  },
  cove(s) {
    return PATH("M0,450 L0,120 Q90,190 120,300 Q140,390 210,450 Z", s.far)
      + PATH("M600,450 L600,90 Q520,180 492,300 Q474,392 402,450 Z", DL.shade(s.far, .88))
      + waves(268, s.ground) + speckle(71, 276, 420, 70, "rgba(255,255,255,OP)", .55)
      + E(300, 448, 240, 34, "#f2d492") + foreground("rgba(43,33,53,.3)");
  },
  library(s) {
    let shelves = R(0, 40, W, 330, s.far);
    const bookCols = ["#c94f6d", "#2a9d8f", "#e9c46a", "#7b6fd6", "#e76f51", "#4c9455"];
    for (let row = 0; row < 4; row++) {
      const y = 74 + row * 78;
      for (let x = 18; x < W - 30; x += 26) {
        const h = 44 + ((x * 11 + row * 29) % 16);
        shelves += R(x, y + 58 - h, 19, h, bookCols[(x + row * 3) % 6], 2);
      }
      shelves += R(8, y + 58, W - 16, 9, DL.shade(s.far, .65));
    }
    return shelves + stringLights(26, 18, 11, 3)
      + planks(370, s.ground, DL.shade(s.ground, .75))
      + speckle(73, 376, 444, 50, "rgba(43,33,53,OP)", .35) + foreground("rgba(30,18,10,.4)");
  },
  beach(s) {
    return waves(196, s.far) + speckle(79, 204, 292, 60, "rgba(255,255,255,OP)", .55)
      + PATH("M0,300 Q220,272 600,306 L600,450 L0,450 Z", s.ground)
      + speckle(83, 320, 444, 80, "rgba(190,140,60,OP)", .35) + bunting(120, 28)
      + PATH("M0,300 Q220,272 600,306 L600,326 Q220,294 0,322 Z", "#fff6e5");
  },
  farm(s) {
    let rows = PATH("M0,300 L600,286 L600,450 L0,450 Z", s.ground);
    for (let i = 0; i < 7; i++)
      rows += PATH(`M${-60 + i * 104},450 L${210 + i * 34},296`, "none")
        .replace('fill="none"', `fill="none" stroke="${DL.shade(s.ground, .78)}" stroke-width="13"`);
    return hills(DL.shade(s.far, 1.3), 276, [[300, 180], [560, 200]])
      + hills(s.far, 292, [[150, 196], [450, 176]])
      + speckle(89, 310, 444, 80, "rgba(40,90,30,OP)", .3)
      + R(438, 196, 118, 92, "#b84a39") + P("428,198 566,198 497,146", "#7c3a2d")
      + R(478, 238, 38, 50, "#7c3a2d", 3) + R(488, 206, 20, 20, "#fff3c4", 3) + rows;
  },
  theatre(s) {
    let curtain = R(0, 0, W, 54, "#8e2f45");
    for (let x = 0; x < W; x += 36) curtain += E(x + 18, 52, 20, 22, "#8e2f45");
    curtain += PATH("M0,0 L96,0 Q60,220 84,450 L0,450 Z", "#a63a54")
      + PATH("M600,0 L504,0 Q540,220 516,450 L600,450 Z", "#a63a54");
    for (let i = 0; i < 5; i++)
      curtain += PATH(`M${16 + i * 16},0 Q${8 + i * 14},230 ${26 + i * 13},450`, "none")
        .replace('fill="none"', `fill="none" stroke="rgba(43,33,53,.35)" stroke-width="7"`);
    return R(70, 40, 460, 330, s.far) + speckle(101, 60, 350, 70, "rgba(255,217,138,OP)", .5)
      + stringLights(72, 22, 11, 1)
      + planks(370, s.ground, DL.shade(s.ground, .72)) + curtain;
  },
  winter(s) {
    let pines = "";
    for (let i = 0; i < 9; i++) {
      const x = 26 + i * 70, h = 74 + (i % 3) * 26;
      pines += P(`${x - 24},300 ${x + 24},300 ${x},${300 - h}`, s.far)
        + P(`${x - 15},${300 - h * .55} ${x + 15},${300 - h * .55} ${x},${286 - h}`, DL.shade(s.far, 1.2));
    }
    return hills(DL.shade(s.far, 1.5), 306, [[180, 210], [460, 190]]) + pines
      + PATH("M0,318 Q240,292 600,324 L600,450 L0,450 Z", s.ground)
      + speckle(103, 40, 300, 90, "rgba(255,255,255,OP)", .65)
      + speckle(107, 330, 444, 50, "rgba(126,147,201,OP)", .4)
      + foreground("rgba(46,58,110,.4)");
  },
  rooftop(s) {
    let roof = R(0, 330, W, 120, s.ground);
    for (let x = 20; x < W; x += 64) roof += L(x, 330, x - 20, 450, DL.shade(s.ground, .8), 4);
    const tower = R(96, 196, 54, 44, DL.shade(s.far, .8)) + P("90,198 156,198 123,168", DL.shade(s.far, .65))
      + L(104, 240, 96, 330, DL.shade(s.far, .8), 6) + L(142, 240, 150, 330, DL.shade(s.far, .8), 6)
      + L(452, 150, 452, 330, DL.shade(s.far, .8), 5) + L(428, 176, 476, 176, DL.shade(s.far, .8), 4)
      + L(436, 202, 468, 202, DL.shade(s.far, .8), 4) + C(452, 144, 5, "#ff5964");
    return skyline(DL.shade(s.far, 1.45), 332, 29) + skyline(s.far, 332, 17) + tower
      + roof + R(0, 322, W, 12, DL.shade(s.ground, 1.2))
      + speckle(109, 338, 444, 60, "rgba(255,233,168,OP)", .3)
      + stringLights(108, 30, 13, 1) + foreground("rgba(16,12,38,.45)");
  },
  canal(s) { // finale: far bank skyline, an arched bridge, lantern water
    const bridge = PATH("M96,326 Q300,232 504,326 L504,350 Q300,262 96,350 Z", DL.shade(s.far, .78))
      + R(150, 322, 14, 42, DL.shade(s.far, .78)) + R(436, 322, 14, 42, DL.shade(s.far, .78))
      + PATH("M96,326 Q300,232 504,326", "none")
        .replace('fill="none"', `fill="none" stroke="${DL.shade(s.far, 1.5)}" stroke-width="7" stroke-linecap="round"`);
    return skyline(DL.shade(s.far, 1.55), 306, 23) + skyline(s.far, 312, 31)
      + waves(318, s.ground) + speckle(113, 326, 420, 130, "rgba(255,217,138,OP)", .75)
      + speckle(151, 36, 150, 42, "rgba(255,246,229,OP)", .8)
      + bridge + planks(424, "#5a4632", "#46351f")
      + stringLights(118, 30, 13, 2) + foreground("rgba(10,32,44,.42)");
  },
  desert(s) { // finale: mesas behind the tents, dunes in front
    return R(36, 214, 128, 64, DL.shade(s.far, 1.18)) + R(58, 196, 84, 22, DL.shade(s.far, 1.3))
      + R(448, 200, 116, 78, DL.shade(s.far, 1.1)) + R(472, 182, 70, 22, DL.shade(s.far, 1.24))
      + hills(DL.shade(s.far, 1.35), 312, [[300, 216], [560, 232]])
      + PATH("M0,318 Q200,282 420,314 Q540,330 600,312 L600,450 L0,450 Z", s.ground)
      + PATH("M0,392 Q220,352 600,398 L600,450 L0,450 Z", DL.shade(s.ground, .88))
      + speckle(127, 330, 444, 80, "rgba(150,90,40,OP)", .35)
      + foreground("rgba(120,64,36,.32)");
  },
  arcade(s) { // finale: shop arches with awnings over wet stone
    let row = R(0, 128, W, 216, DL.shade(s.far, 1.22));
    const awn = ["#c94f6d", "#2a9d8f", "#e9c46a", "#7b6fd6", "#e76f51"];
    for (let i = 0; i < 5; i++) {
      const x = 14 + i * 118;
      row += PATH(`M${x},344 L${x},212 A52,52 0 0,1 ${x + 104},212 L${x + 104},344 L${x + 88},344 L${x + 88},218 A36,36 0 0,0 ${x + 16},218 L${x + 16},344 Z`, s.far)
        + R(x + 24, 252, 56, 62, "rgba(255,233,168,.8)", 4)
        + P(`${x + 8},252 ${x + 96},252 ${x + 84},228 ${x + 20},228`, awn[i]);
    }
    return row + planks(344, s.ground, DL.shade(s.ground, .74))
      + speckle(131, 352, 444, 90, "rgba(255,246,229,OP)", .4)
      + stringLights(86, 24, 12, 1) + foreground("rgba(24,26,48,.42)");
  },
  grove(s) { // finale: canopy silhouettes and a drift of fireflies
    let canopy = "";
    [[30, 60, 92], [120, 26, 70], [480, 30, 76], [572, 72, 96]].forEach(([x, y, r]) => {
      canopy += C(x, y, r, DL.shade(s.far, .82)) + C(x + r * .5, y + r * .42, r * .62, s.far);
    });
    return hills(DL.shade(s.far, 1.3), 330, [[220, 220], [500, 204]])
      + PATH("M0,336 Q240,306 600,340 L600,450 L0,450 Z", s.ground)
      + PATH("M238,450 Q292,378 330,340 L372,340 Q330,392 330,450 Z", DL.shade(s.ground, 1.3))
      + speckle(137, 340, 444, 60, "rgba(10,40,24,OP)", .35)
      + speckle(139, 110, 420, 110, "rgba(255,217,138,OP)", .85) // fireflies
      + canopy + foreground("rgba(6,26,18,.5)");
  },
};
DL.backdropSvg = function (scene, uid) {
  return sky(scene, uid) + DL.backdrops[scene.kind](scene);
};

})();