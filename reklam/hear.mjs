// Measures the music, for someone who cannot hear it: node hear.mjs [file]
// How loud each octave is in each part of the film, how much is left on one small speaker, and where it clips.
import { readFileSync } from 'node:fs';
const file = readFileSync(process.argv[2] ?? new URL('out/music.wav', import.meta.url));
const n = (file.length - 44) / 4;
const [l, r] = [new Float32Array(n), new Float32Array(n)];
for (let i = 0; i < n; i += 1) [l[i], r[i]] = [file.readInt16LE(44 + i * 4) / 32768, file.readInt16LE(46 + i * 4) / 32768];
const RATE = 48000;
const band = (x, low, high) => {
  // Two poles on each side.
  const y = Float32Array.from(x);
  for (const [kind, f] of [['high', low], ['low', high]]) {
    const w = (2 * Math.PI * f) / RATE, c = Math.cos(w), a = Math.sin(w) / 1.414, a0 = 1 + a;
    const b1 = kind === 'low' ? 1 - c : -(1 + c), b0 = kind === 'low' ? b1 / 2 : (1 + c) / 2;
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < y.length; i += 1) {
      const v = (b0 * y[i] + b1 * x1 + b0 * x2 + 2 * c * y1 - (1 - a) * y2) / a0;
      [x2, x1, y2, y1] = [x1, y[i], y1, v];
      y[i] = v;
    }
  }
  return y;
};
const level = (x, from, to) => {
  let sum = 0;
  for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i += 1) sum += x[i] * x[i];
  return 10 * Math.log10(sum / ((to - from) * RATE) + 1e-12);
};
const mid = l.map((v, i) => (v + r[i]) / 2);
const parts = [[0, 2.2, 'in the car'], [2.2, 3.1, 'horn and brakes'], [3.1, 5, 'time stands still'], [5, 6, 'backwards'], [6, 8, 'question'], [8, 10, 'build'], [10, 14, 'the town'], [14, 18, 'up over it'], [18, 22, 'the ring in rain'], [22, 24.5, 'calm'], [24.5, 27.2, 'in the car, fog'], [27.3, 28, 'the sun'], [28, 30, 'build'], [30, 34, 'motorway'], [34, 38, 'snow'], [38, 42, 'phone'], [42, 44, 'logo'], [44, 46, 'end']];
const octaves = [[30, 60], [60, 120], [120, 250], [250, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000], [8000, 16000]];
const bands = octaves.map(([a, b]) => band(mid, a, b));
const phone = band(mid, 350, 14000);
const side = l.map((v, i) => (v - r[i]) / 2);
console.log('part'.padEnd(20), octaves.map(([a]) => String(a).padStart(6)).join(''), '   all  phone  sides');
for (const [a, b, name] of parts) console.log(name.padEnd(20), bands.map((x) => level(x, a, b).toFixed(0).padStart(6)).join(''), level(mid, a, b).toFixed(1).padStart(7), level(phone, a, b).toFixed(1).padStart(6), level(side, a, b).toFixed(1).padStart(6));
let hot = 0;
for (let i = 0; i < n; i += 1) if (Math.max(Math.abs(l[i]), Math.abs(r[i])) > 0.85) hot += 1;
console.log(`above 0.85: ${((100 * hot) / n).toFixed(2)} % of the time`);
