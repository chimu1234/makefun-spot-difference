// backdrops.js — the twelve stage sets behind the objects: sky gradient,
// a far silhouette layer and a ground plane per scene, all drawn in the
// panel's 600x450 space. Backdrops never carry differences; they give each
// scene its place and its light so the two panels read as one picture.
"use strict";
(() => {
const { R, C, E, P, L, PATH } = DL.shape; // aliases local to this file via IIFE below
const W = 600, H = 450;

function sky(scene, uid) {
  return `<defs><linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/>`
    + `</linearGradient><radialGradient id="glow${uid}">`
    + `<stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb85c" stop-opacity=".45"/>`
    + `<stop offset="1" stop-color="#ffb85c" stop-opacity="0"/></radialGradient></defs>`
    + R(0, 0, W, H, `url(#sky${uid})`);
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
    return hills(s.far, 250, [[120, 150], [330, 120], [540, 160]])
      + waves(252, s.ground) + planks(372, "#8a5a3b", "#6f4527")
      + R(0, 364, W, 10, "#a06a42");
  },
  market(s) {
    let stalls = "";
    for (let i = 0; i < 5; i++) {
      const x = i * 124 - 8;
      stalls += R(x + 8, 208, 104, 92, DL.shade(s.far, 1.15))
        + P(`${x},212 ${x + 120},212 ${x + 96},168 ${x + 24},168`, i % 2 ? "#c94f6d" : "#2a9d8f")
        + R(x + 24, 238, 72, 10, "rgba(43,33,53,.35)", 4);
    }
    return hills(s.far, 210, [[160, 120], [430, 100]]) + stalls + planks(300, s.ground, DL.shade(s.ground, .78));
  },
  observatory(s) {
    return hills(s.far, 300, [[140, 170], [420, 140]])
      + PATH("M408,238 A74,74 0 0,1 556,238 Z", DL.shade(s.far, .8))
      + R(396, 238, 172, 66, DL.shade(s.far, .92)) + R(468, 150, 16, 60, DL.shade(s.far, .7))
      + PATH("M0,318 Q200,286 600,322 L600,450 L0,450 Z", s.ground)
      + PATH("M60,450 Q240,356 330,318 L392,318 Q300,380 210,450 Z", DL.shade(s.ground, 1.25));
  },
  station(s) {
    let arches = "";
    for (let i = 0; i < 4; i++) {
      const x = 30 + i * 148;
      arches += PATH(`M${x},300 L${x},150 A62,62 0 0,1 ${x + 124},150 L${x + 124},300 L${x + 104},300 L${x + 104},158 A42,42 0 0,0 ${x + 20},158 L${x + 20},300 Z`, s.far);
    }
    return arches + R(0, 300, W, 26, DL.shade(s.far, .8)) + planks(326, s.ground, DL.shade(s.ground, .75))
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
    return row + planks(312, s.ground, DL.shade(s.ground, .8));
  },
  cove(s) {
    return PATH("M0,450 L0,120 Q90,190 120,300 Q140,390 210,450 Z", s.far)
      + PATH("M600,450 L600,90 Q520,180 492,300 Q474,392 402,450 Z", DL.shade(s.far, .88))
      + waves(268, s.ground) + E(300, 448, 240, 34, "#f2d492");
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
    return shelves + planks(370, s.ground, DL.shade(s.ground, .75));
  },
  beach(s) {
    return waves(196, s.far) + PATH("M0,300 Q220,272 600,306 L600,450 L0,450 Z", s.ground)
      + PATH("M0,300 Q220,272 600,306 L600,326 Q220,294 0,322 Z", "#fff6e5");
  },
  farm(s) {
    let rows = PATH("M0,300 L600,286 L600,450 L0,450 Z", s.ground);
    for (let i = 0; i < 7; i++)
      rows += PATH(`M${-60 + i * 104},450 L${210 + i * 34},296`, "none")
        .replace('fill="none"', `fill="none" stroke="${DL.shade(s.ground, .78)}" stroke-width="13"`);
    return hills(s.far, 292, [[150, 196], [450, 176]])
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
    return R(70, 40, 460, 330, s.far) + planks(370, s.ground, DL.shade(s.ground, .72)) + curtain;
  },
  winter(s) {
    let pines = "";
    for (let i = 0; i < 9; i++) {
      const x = 26 + i * 70, h = 74 + (i % 3) * 26;
      pines += P(`${x - 24},300 ${x + 24},300 ${x},${300 - h}`, s.far)
        + P(`${x - 15},${300 - h * .55} ${x + 15},${300 - h * .55} ${x},${286 - h}`, DL.shade(s.far, 1.2));
    }
    return hills(DL.shade(s.far, 1.5), 306, [[180, 210], [460, 190]]) + pines
      + PATH("M0,318 Q240,292 600,324 L600,450 L0,450 Z", s.ground);
  },
  rooftop(s) {
    let roof = R(0, 330, W, 120, s.ground);
    for (let x = 20; x < W; x += 64) roof += L(x, 330, x - 20, 450, DL.shade(s.ground, .8), 4);
    return skyline(s.far, 332, 17) + roof + R(0, 322, W, 12, DL.shade(s.ground, 1.2));
  },
};
DL.backdropSvg = function (scene, uid) {
  return sky(scene, uid) + DL.backdrops[scene.kind](scene);
};

})();