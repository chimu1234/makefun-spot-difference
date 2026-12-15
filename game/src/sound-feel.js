// sound-feel.js — WebAudio voices and small motion helpers. No audio
// files: every sound is synthesized, and the find chime climbs the scale
// as the dusk deepens, so the multiplier is something you can hear.
"use strict";
let audioCtx = null;
DL.soundOn = true;
function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function tone(freq, at, dur, type, gain) {
  const ac = ctx(); if (!ac || !DL.soundOn) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type || "sine"; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, ac.currentTime + at);
  g.gain.linearRampToValueAtTime(gain || .16, ac.currentTime + at + .015);
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at); osc.stop(ac.currentTime + at + dur + .05);
}
// Pentatonic ladder; the rung is the find count, the octave the dusk.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
DL.sfx = {
  find(foundCount, mult) {
    const f = LADDER[Math.min(foundCount, 6)] * (mult === 3 ? 1.5 : mult === 2 ? 1.25 : 1);
    tone(f, 0, .5, "sine", .2); tone(f * 2, .02, .35, "triangle", .07);
  },
  streak(n) { // combo chime: a rising arpeggio, longer as the streak grows
    const base = 659.25 * Math.pow(1.059, Math.min(n, 7));
    [1, 1.25, 1.5, 2].slice(0, n >= 5 ? 4 : 3).forEach((m, i) => tone(base * m, i * .07, .45, "triangle", .15));
  },
  typeWrong() { tone(220, 0, .25, "triangle", .14); tone(196, .12, .3, "triangle", .12); },
  wrongClick() { tone(98, 0, .22, "sine", .22); tone(73, 0, .3, "triangle", .14); },
  hint() { [880, 659.25, 523.25].forEach((f, i) => tone(f, i * .09, .4, "sine", .13)); },
  tick() { tone(1174.66, 0, .07, "square", .035); },
  win() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * .11, .7, "triangle", .16)); },
  lose() { [392, 329.63, 261.63].forEach((f, i) => tone(f, i * .16, .55, "triangle", .14)); },
  click() { tone(739.99, 0, .08, "triangle", .06); },
};

// Star-burst confetti on the win screen, skipped under reduced motion.
DL.confetti = function (host) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colours = ["#ffd166", "#ff8fa3", "#2a9d8f", "#7b6fd6", "#ffb85c"];
  for (let i = 0; i < 70; i++) {
    const bit = document.createElement("i");
    bit.className = "confetti-bit";
    bit.style.left = (Math.random() * 100) + "%";
    bit.style.background = colours[i % colours.length];
    bit.style.animationDelay = (Math.random() * .5) + "s";
    bit.style.animationDuration = (1.6 + Math.random() * 1.4) + "s";
    bit.style.transform = `rotate(${Math.random() * 360}deg)`;
    host.appendChild(bit);
  }
  setTimeout(() => host.querySelectorAll(".confetti-bit").forEach(b => b.remove()), 3800);
};
DL.floatText = function (host, text, cls) {
  const el = document.createElement("div");
  el.className = "float-text " + (cls || "");
  el.textContent = text;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1400);
};
