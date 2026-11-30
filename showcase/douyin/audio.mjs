#!/usr/bin/env node
/* =========================================================================
   Douyin showcase · 30s sound-design bed
   纯合成：pad + kick + hat + whoosh + click + end chime
   输出：showcase/douyin/assets/bed.wav（44.1kHz / stereo / 16-bit）
   用法：node showcase/douyin/audio.mjs [--out assets/bed.wav]
   ========================================================================= */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const SR = 44100;
const DUR = 30;
const N = SR * DUR;
const L = new Float32Array(N);
const R = new Float32Array(N);

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
function sectionGain(t) {
  if (t < 3) return 1;
  if (t < 7.5) return 0.72;
  if (t < 12.5) return 1;
  if (t < 17.5) return 0.9;
  if (t < 22.5) return 1;
  if (t < 26.5) return 0.82;
  return 1.06;
}
function add(i, v, pan) {
  if (i < 0 || i >= N) return;
  const p = pan == null ? 0 : clamp(pan, -1, 1);
  const lg = Math.cos((p + 1) * Math.PI / 4);
  const rg = Math.sin((p + 1) * Math.PI / 4);
  L[i] += v * lg;
  R[i] += v * rg;
}
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261129);

/* ---------- pad: 4 chords, 7.5s each ---------- */
const CHORDS = [
  [110.00, 130.81, 164.81, 220.00],
  [87.31, 110.00, 130.81, 174.61],
  [130.81, 164.81, 196.00, 261.63],
  [98.00, 123.47, 146.83, 196.00],
];
const SEG = DUR / CHORDS.length;
for (let s = 0; s < CHORDS.length; s += 1) {
  const start = s * SEG;
  const end = start + SEG;
  const chord = CHORDS[s];
  const from = Math.max(0, Math.floor((start - 0.5) * SR));
  const to = Math.min(N, Math.ceil((end + 0.5) * SR));
  for (let i = from; i < to; i += 1) {
    const t = i / SR;
    const envIn = smooth(start - 0.45, start + 0.55, t);
    const envOut = 1 - smooth(end - 0.55, end + 0.45, t);
    const env = envIn * envOut;
    if (env <= 0) continue;
    const lfo = 0.82 + 0.18 * Math.sin(2 * Math.PI * 0.067 * t + s);
    let v = 0;
    for (let c = 0; c < chord.length; c += 1) {
      const f = chord[c];
      const detune = 1 + (c - 1.5) * 0.0016;
      v += Math.sin(2 * Math.PI * f * t) * 0.55;
      v += Math.sin(2 * Math.PI * f * detune * t + 0.7) * 0.45;
    }
    v = (v / chord.length) * env * lfo * 0.12 * sectionGain(t);
    add(i, v, Math.sin(t * 0.2 + s) * 0.35);
  }
}

/* ---------- kick: heartbeat every 1.0s ---------- */
function kick(at, amp) {
  let phase = 0;
  const len = Math.floor(0.42 * SR);
  for (let j = 0; j < len; j += 1) {
    const t = j / SR;
    const f = 46 + 95 * Math.exp(-t * 24);
    phase += (2 * Math.PI * f) / SR;
    const body = Math.sin(phase) * Math.exp(-t * 6.5);
    const click = j < 90 ? (rand() * 2 - 1) * (1 - j / 90) * 0.18 : 0;
    add(Math.floor(at * SR) + j, (body * 0.9 + click) * amp, 0);
  }
}
for (let t = 0.25; t < DUR - 0.2; t += 1.0) kick(t, 0.24);
for (let t = 0.75; t < DUR - 0.2; t += 1.0) kick(t, 0.12);

/* ---------- hats: 0.25s grid ---------- */
let prevNoise = 0;
for (let t = 0.125; t < DUR - 0.1; t += 0.25) {
  const accent = (Math.round(t / 0.25) % 2 === 0) ? 0.045 : 0.028;
  const len = Math.floor(0.075 * SR);
  for (let j = 0; j < len; j += 1) {
    const tt = j / SR;
    const n = rand() * 2 - 1;
    const hp = n - prevNoise;
    prevNoise = n;
    const v = hp * Math.exp(-tt * 85) * accent;
    add(Math.floor(t * SR) + j, v, 0.35);
  }
}

/* ---------- whooshes at scene cuts ---------- */
function sweep(at, dur, amp, pan, reverse) {
  const len = Math.floor(dur * SR);
  let lp = 0;
  for (let j = 0; j < len; j += 1) {
    const p = j / len;
    const env = Math.pow(Math.sin(Math.PI * p), 1.35);
    const n = rand() * 2 - 1;
    const cut = reverse ? 0.015 + 0.24 * Math.pow(1 - p, 2) : 0.015 + 0.24 * p * p;
    lp += (n - lp) * cut;
    add(Math.floor(at * SR) + j, lp * env * amp, (pan || 0) + (p - 0.5) * 0.6);
  }
}
function impact(at, amp) {
  const len = Math.floor(0.55 * SR);
  let phase = 0;
  for (let j = 0; j < len; j += 1) {
    const t = j / SR;
    const f = 38 + 78 * Math.exp(-t * 16);
    phase += (2 * Math.PI * f) / SR;
    const body = Math.sin(phase) * Math.exp(-t * 7.5);
    const noise = (rand() * 2 - 1) * Math.exp(-t * 30) * 0.12;
    add(Math.floor(at * SR) + j, (body * 0.8 + noise) * amp, 0);
  }
}
function sparkle(at, amp) {
  const notes = [1318.5, 1760.0, 2093.0];
  for (let n = 0; n < notes.length; n += 1) {
    const len = Math.floor(0.7 * SR);
    for (let j = 0; j < len; j += 1) {
      const t = j / SR;
      const v = Math.sin(2 * Math.PI * notes[n] * t) * Math.exp(-t * (4 + n)) * amp;
      add(Math.floor(at * SR) + j, v, (n - 1) * 0.3);
    }
  }
}
function whoosh(at, amp, pan) {
  const len = Math.floor(0.62 * SR);
  let lp = 0;
  for (let j = 0; j < len; j += 1) {
    const tt = j / SR;
    const p = j / len;
    const env = Math.pow(Math.sin(Math.PI * p), 1.8);
    const n = rand() * 2 - 1;
    const cut = 0.015 + 0.22 * p * p;
    lp += (n - lp) * cut;
    add(Math.floor(at * SR) + j, lp * env * amp, (pan || 0) + (p - 0.5) * 0.8);
  }
}
[3.0, 7.5, 12.5, 17.5, 22.5, 26.5].forEach((t, i) => {
  whoosh(t - 0.28, 0.16, i % 2 === 0 ? -0.35 : 0.35);
});

/* 与画面事件对齐的细节音 */
impact(3.0, 0.1);
sweep(9.15, 1.35, 0.1, 0.08, false);   // compare wipe
impact(10.55, 0.16);
sparkle(10.55, 0.045);
impact(12.5, 0.1);
impact(17.95, 0.08);
sweep(17.95, 0.85, 0.08, 0.18, false); // push
impact(18.85, 0.07);
sweep(19.15, 0.7, 0.07, -0.2, true);   // pop / swipe back
sweep(20.15, 0.45, 0.05, 0.12, false); // pull
sparkle(21.0, 0.055);                  // 已更新
impact(22.5, 0.08);
impact(26.5, 0.12);
[22.7, 22.82, 22.94, 23.06].forEach((t, i) => tick(t, 880 + i * 60, 0.03, i % 2 === 0 ? -0.3 : 0.3));
[26.7, 26.82, 26.94].forEach((t, i) => tick(t, 760 + i * 70, 0.03, i % 2 === 0 ? -0.2 : 0.2));

/* ---------- UI ticks ---------- */
function tick(at, freq, amp, pan) {
  const len = Math.floor(0.045 * SR);
  for (let j = 0; j < len; j += 1) {
    const t = j / SR;
    const v = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 90) * amp;
    add(Math.floor(at * SR) + j, v, pan);
  }
}
[4.05, 4.27, 4.49, 4.71, 4.93, 5.15].forEach((t, i) => {
  tick(t, 1350 + (i % 3) * 110, 0.055, i % 2 === 0 ? -0.45 : 0.45);
});
[18.15, 19.25, 20.3, 21.0].forEach((t, i) => tick(t, 760 + i * 80, 0.05, 0.2));

/* ---------- end hit + chime ---------- */
(function endHit() {
  let phase = 0;
  const len = Math.floor(1.3 * SR);
  for (let j = 0; j < len; j += 1) {
    const t = j / SR;
    const f = 52 + 32 * Math.exp(-t * 6);
    phase += (2 * Math.PI * f) / SR;
    const body = Math.sin(phase) * Math.exp(-t * 2.4);
    const noise = (rand() * 2 - 1) * Math.exp(-t * 25) * 0.15;
    add(Math.floor(27.95 * SR) + j, (body * 0.5 + noise) * 0.35, 0);
  }
})();
(function chime() {
  const notes = [659.25, 880.0, 1318.5];
  for (let n = 0; n < notes.length; n += 1) {
    const len = Math.floor(1.8 * SR);
    for (let j = 0; j < len; j += 1) {
      const t = j / SR;
      const v = Math.sin(2 * Math.PI * notes[n] * t) * Math.exp(-t * (2.2 + n * 0.4)) * 0.055;
      add(Math.floor(28.32 * SR) + j, v, (n - 1) * 0.35);
    }
  }
})();

/* ---------- master: fade + normalize ---------- */
let peak = 0;
for (let i = 0; i < N; i += 1) {
  const t = i / SR;
  const fadeIn = smooth(0, 0.25, t);
  const fadeOut = 1 - smooth(DUR - 1.2, DUR, t);
  const g = fadeIn * fadeOut;
  L[i] *= g;
  R[i] *= g;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const scale = peak > 0 ? 0.88 / peak : 1;
const data = Buffer.alloc(44 + N * 4);
data.write('RIFF', 0);
data.writeUInt32LE(36 + N * 4, 4);
data.write('WAVE', 8);
data.write('fmt ', 12);
data.writeUInt32LE(16, 16);
data.writeUInt16LE(1, 20);
data.writeUInt16LE(2, 22);
data.writeUInt32LE(SR, 24);
data.writeUInt32LE(SR * 4, 28);
data.writeUInt16LE(4, 32);
data.writeUInt16LE(16, 34);
data.write('data', 36);
data.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i += 1) {
  const l = Math.tanh(L[i] * scale * 1.15);
  const r = Math.tanh(R[i] * scale * 1.15);
  data.writeInt16LE(Math.round(clamp(l, -1, 1) * 32767), 44 + i * 4);
  data.writeInt16LE(Math.round(clamp(r, -1, 1) * 32767), 46 + i * 4);
}

const out = resolve(process.cwd(), process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1]
  : 'showcase/douyin/assets/bed.wav');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, data);
console.log('[audio] ' + out + ' · ' + DUR + 's · 44.1kHz stereo · peak ' + peak.toFixed(3) + ' → 0.88');
