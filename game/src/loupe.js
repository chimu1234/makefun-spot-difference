// loupe.js — the brass magnifier. Hovering either picture raises a loupe
// that shows that spot at 2.1x, so a close recolour in deep dusk can be
// inspected before committing a click. Pure presentation: the lens is a
// scaled clone of the panel's own SVG, pointer-transparent, and clicks
// land on the panel exactly as before. Touch devices simply never hover.
"use strict";
DL.LOUPE_ZOOM = 2.1;

function loupeEl(panel) {
  let lens = panel.querySelector(".loupe");
  if (lens) return lens;
  const svg = panel.querySelector("svg");
  if (!svg) return null;
  lens = document.createElement("div");
  lens.className = "loupe";
  lens.setAttribute("aria-hidden", "true");
  const glass = document.createElement("div");
  glass.className = "loupe-glass";
  const clone = svg.cloneNode(true);
  clone.removeAttribute("role");
  glass.appendChild(clone);
  const tag = document.createElement("span");
  tag.className = "loupe-tag";
  tag.textContent = "BRASS LOUPE x2";
  glass.appendChild(tag);
  lens.appendChild(glass);
  panel.appendChild(lens);
  return lens;
}

// Centre the lens on a panel-space fraction (fx, fy in 0..1).
DL.showLoupeAt = function (panel, fx, fy) {
  const lens = loupeEl(panel);
  if (!lens) return;
  const rect = panel.getBoundingClientRect();
  const r = lens.offsetWidth / 2, zoom = DL.LOUPE_ZOOM;
  const inner = lens.querySelector("svg");
  inner.style.width = rect.width * zoom + "px";
  inner.style.height = rect.height * zoom + "px";
  inner.style.transform =
    `translate(${r - fx * rect.width * zoom}px, ${r - fy * rect.height * zoom}px)`;
  lens.style.left = fx * rect.width - r + "px";
  lens.style.top = fy * rect.height - r + "px";
  lens.classList.add("on");
};
DL.hideLoupe = function (panel) {
  const lens = panel.querySelector(".loupe");
  if (lens) lens.classList.remove("on");
};
// Wire hover tracking onto a freshly rendered panel.
DL.attachLoupe = function (panel) {
  panel.addEventListener("mousemove", ev => {
    const rect = panel.getBoundingClientRect();
    DL.showLoupeAt(panel,
      Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)),
      Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height)));
  });
  panel.addEventListener("mouseleave", () => DL.hideLoupe(panel));
};
