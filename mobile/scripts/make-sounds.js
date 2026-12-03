// Generates the app's little sound effects as WAV files (same recipes as the
// web prototype's WebAudio code), so we don't need licensed audio yet.
// Run: node scripts/make-sounds.js
const fs = require("fs");
const path = require("path");

const RATE = 22050;
const out = path.join(__dirname, "..", "assets", "sounds");
fs.mkdirSync(out, { recursive: true });

function wav(file, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(out, file), Buffer.concat([h, data]));
  console.log("wrote", file, (44 + data.length) / 1000, "kB");
}

const expRamp = (a, b, t) => a * Math.pow(b / a, t);
// Gain envelope: quick exponential attack then exponential decay.
const env = (t, attack, end, peak) => (t < attack ? expRamp(0.0001, peak, t / attack) : t < end ? expRamp(peak, 0.0001, (t - attack) / (end - attack)) : 0);

// Simple 2-pole resonant low-pass (state-variable filter).
function lowpass(fc, q) {
  let low = 0, band = 0;
  const f = 2 * Math.sin((Math.PI * fc) / RATE);
  return (x) => { low += f * band; const high = x - low - band / q; band += f * high; return low; };
}

/** A soft two-note kalimba "hello" (replaces the old trumpet). */
function hello() {
  const n = Math.round(RATE * 0.9), s = new Array(n).fill(0);
  const pluck = (fr, at, amp) => {
    const start = Math.round(at * RATE);
    for (let i = start; i < n; i++) {
      const t = (i - start) / RATE;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 7);
      // a warm fundamental, a soft octave and the slightly "out of tune" tine overtone
      s[i] += amp * env * (Math.sin(2 * Math.PI * fr * t) + 0.35 * Math.sin(2 * Math.PI * fr * 2 * t) * Math.exp(-t * 10) + 0.18 * Math.sin(2 * Math.PI * fr * 5.4 * t) * Math.exp(-t * 30));
    }
  };
  pluck(783.99, 0, 0.32); // G5
  pluck(1046.5, 0.13, 0.28); // C6
  return s;
}

function chime() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  const n = Math.round(RATE * 1.4), s = new Array(n).fill(0);
  notes.forEach((fr, k) => {
    const start = Math.round(k * 0.12 * RATE);
    for (let i = start; i < n; i++) {
      const t = (i - start) / RATE;
      s[i] += Math.sin(2 * Math.PI * fr * t) * env(t, 0.02, 0.9, 0.22);
    }
  });
  return s;
}

function splash() {
  const n = Math.round(RATE * 0.35), s = new Array(n);
  // band-pass around 1.4 kHz = low-pass minus a lower low-pass
  const a = lowpass(2400, 0.8), b = lowpass(700, 0.8);
  for (let i = 0; i < n; i++) {
    const x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    s[i] = (a(x) - b(x)) * 0.9;
  }
  return s;
}

wav("hello.wav", hello());
wav("chime.wav", chime());
wav("splash.wav", splash());

// ---------- Weather ambience (seamless loops) ----------

/** Cross-fade the tail into the head so the sound loops without a click. */
function loopify(s, fadeSec = 1) {
  const f = Math.round(fadeSec * RATE), n = s.length - f, out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = i < f ? s[i] * (i / f) + s[n + i] * (1 - i / f) : s[i];
  return out;
}
function seeded(seed) {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}

function rain(sec = 8) {
  const r = seeded(3), n = Math.round(RATE * (sec + 1)), s = new Array(n).fill(0);
  const hiss = lowpass(3200, 0.7), body = lowpass(500, 0.7);
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    const b = body(w);
    s[i] = (hiss(w) - b) * 0.22 + b * 0.05;
  }
  // drops on leaves and puddles
  for (let k = 0; k < sec * 26; k++) {
    const at = Math.floor(r() * (n - RATE * 0.05)), fr = 1800 + r() * 3200, amp = 0.03 + r() * 0.09;
    for (let i = 0; i < RATE * 0.04; i++) s[at + i] += amp * Math.sin(2 * Math.PI * fr * (i / RATE)) * Math.exp(-i / (RATE * 0.006));
  }
  return loopify(s);
}

function wind(sec = 10) {
  const r = seeded(5), n = Math.round(RATE * (sec + 1)), s = new Array(n);
  let brown = 0, low = 0, band = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    brown = (brown + (r() * 2 - 1) * 0.02) * 0.998;
    // gusts: slow swells of loudness and pitch
    const gust = 0.45 + 0.3 * Math.sin(2 * Math.PI * t / 5.5) + 0.2 * Math.sin(2 * Math.PI * t / 2.3 + 1);
    const fc = 300 + 500 * gust, f = 2 * Math.sin((Math.PI * fc) / RATE);
    low += f * band; const high = brown * 8 - low - band / 3; band += f * high;
    s[i] = band * 0.35 * gust;
  }
  return loopify(s, 1.5);
}

function snow(sec = 12) {
  const r = seeded(9), n = Math.round(RATE * (sec + 1)), s = new Array(n).fill(0);
  let brown = 0;
  for (let i = 0; i < n; i++) { brown = (brown + (r() * 2 - 1) * 0.02) * 0.997; s[i] = brown * 0.5; }
  // sparse music-box notes (pentatonic), very soft
  const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
  for (let at = 0.4; at < sec; at += 0.9 + r() * 1.4) {
    const fr = notes[Math.floor(r() * notes.length)], start = Math.round(at * RATE), amp = 0.05 + r() * 0.04;
    for (let i = 0; i < RATE * 1.4 && start + i < n; i++) {
      const t = i / RATE;
      s[start + i] += amp * Math.exp(-t * 3.2) * (Math.sin(2 * Math.PI * fr * t) + 0.3 * Math.sin(2 * Math.PI * fr * 2.76 * t) * Math.exp(-t * 6));
    }
  }
  return loopify(s);
}

wav("rain.wav", rain());
wav("wind.wav", wind());
wav("snow.wav", snow());
