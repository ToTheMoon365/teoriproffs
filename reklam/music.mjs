// The music and the sounds of the promo film, worked out from nothing: node music.mjs → out/music.wav
// 120 beats a minute, so a beat is half a second and a bar two seconds. The film has 23 bars.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RATE = 48000;
const LONG = 46;
/** How much later a part is than its own times say. */
let later = 0;
const N = LONG * RATE;
const TAU = 2 * Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const part = (t, a, b) => clamp((t - a) / (b - a));
const note = (name) => {
  const [, letter, sharp, octave] = /^([A-G])(#?)(-?\d)$/.exec(name);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sharp ? 1 : 0);
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
};
let seed = 20261226;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const noise = () => 2 * random() - 1;

class Track {
  constructor(length = N) {
    this.l = new Float32Array(length);
    this.r = new Float32Array(length);
  }
  /** Adds a sound that starts at a time. `sound(t, i)` gives one value or two. */
  put(at, long, sound, gain = 1, pan = 0) {
    const from = Math.round((at + later) * RATE);
    const [gl, gr] = [gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.414, gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.414];
    const count = Math.min(Math.round(long * RATE), this.l.length - from);
    for (let i = 0; i < count; i += 1) {
      const v = sound(i / RATE, i);
      if (from + i < 0) continue;
      if (typeof v === 'number') {
        this.l[from + i] += v * gl;
        this.r[from + i] += v * gr;
      } else {
        this.l[from + i] += v[0] * gain;
        this.r[from + i] += v[1] * gain;
      }
    }
    return this;
  }
  /** Changes every value: `how(value, time, side)`. */
  each(how) {
    for (const [side, x] of [this.l, this.r].entries()) for (let i = 0; i < x.length; i += 1) x[i] = how(x[i], i / RATE, side);
    return this;
  }
  add(other, gain = 1) {
    for (const side of ['l', 'r']) {
      const [x, y] = [this[side], other[side]];
      const count = Math.min(x.length, y.length);
      for (let i = 0; i < count; i += 1) x[i] += y[i] * gain;
    }
    return this;
  }
  copy() {
    return new Track(this.l.length).add(this);
  }
}

/** A filter whose cutoff may move (Zavalishin's state variable filter). */
class Filter {
  a = 0;
  b = 0;
  g = 0;
  set(cutoff, q = 0.7) {
    this.g = Math.tan((Math.PI * clamp(cutoff, 10, 21000)) / RATE);
    this.k = 1 / q;
    this.a1 = 1 / (1 + this.g * (this.g + this.k));
    return this;
  }
  run(x) {
    const { g, a1, a, b } = this;
    const v3 = x - b;
    const band = a1 * a + g * a1 * v3;
    const low = b + g * a1 * a + g * g * a1 * v3;
    this.a = 2 * band - a;
    this.b = 2 * low - b;
    this.low = low;
    this.band = band;
    this.high = x - this.k * band - low;
    return low;
  }
}
/** A saw without the harsh tones that a plain one gets above its reach. */
class Saw {
  constructor(pitch, phase = random()) {
    this.pitch = pitch;
    this.phase = phase;
  }
  next(bend = 1) {
    const step = (this.pitch * bend) / RATE;
    this.phase += step;
    if (this.phase >= 1) this.phase -= 1;
    const p = this.phase;
    let v = 2 * p - 1;
    if (p < step) v -= 2 * (p / step) - (p / step) ** 2 - 1;
    else if (p > 1 - step) v -= ((p - 1) / step) ** 2 + 2 * ((p - 1) / step) + 1;
    return v;
  }
}
/** Filters a whole track, with a cutoff that may follow the time. */
const filtered = (track, kind, cutoff, q = 0.7) => {
  const f = [new Filter(), new Filter()];
  let i = [0, 0];
  return track.each((x, t, side) => {
    if (i[side] % 24 === 0) f[side].set(typeof cutoff === 'function' ? cutoff(t) : cutoff, q);
    i[side] += 1;
    f[side].run(x);
    return f[side][kind];
  });
};

// ------------------------------------------------------------------ room
const fft = (re, im, back = false) => {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const angle = ((back ? 1 : -1) * TAU) / size;
    const [cs, sn] = [new Float64Array(half), new Float64Array(half)];
    for (let k = 0; k < half; k += 1) [cs[k], sn[k]] = [Math.cos(angle * k), Math.sin(angle * k)];
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k += 1) {
        const [a, b] = [i + k, i + k + half];
        const x = re[b] * cs[k] - im[b] * sn[k];
        const y = re[b] * sn[k] + im[b] * cs[k];
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
  if (back) for (let i = 0; i < n; i += 1) [re[i], im[i]] = [re[i] / n, im[i] / n];
};
/** The sound of a hall: noise that dies away, darker and darker. */
const hall = (track, seconds, { before = 0.018, bright = 6500 } = {}) => {
  const size = 2 ** Math.ceil(Math.log2(track.l.length + seconds * 1.3 * RATE));
  const wet = new Track(track.l.length);
  for (const side of ['l', 'r']) {
    const [re, im] = [new Float64Array(size), new Float64Array(size)];
    const [hr, hi] = [new Float64Array(size), new Float64Array(size)];
    const f = new Filter();
    const count = Math.round(seconds * 1.3 * RATE);
    const skip = Math.round(before * RATE);
    let power = 0;
    for (let i = 0; i < count - skip; i += 1) {
      const t = i / RATE;
      if (i % 32 === 0) f.set(bright * Math.exp((-2.2 * t) / seconds) + 350, 0.6);
      const v = f.run(noise()) * Math.exp((-6.9 * t) / seconds) * Math.min(1, t / 0.004);
      hr[i + skip] = v;
      power += v * v;
    }
    const level = 1 / Math.sqrt(power);
    for (let i = 0; i < count; i += 1) hr[i] *= level;
    re.set(track[side]);
    fft(re, im);
    fft(hr, hi);
    for (let i = 0; i < size; i += 1) [re[i], im[i]] = [re[i] * hr[i] - im[i] * hi[i], re[i] * hi[i] + im[i] * hr[i]];
    fft(re, im, true);
    for (let i = 0; i < wet[side].length; i += 1) wet[side][i] = re[i];
  }
  return wet;
};
/** Echoes that go from side to side. */
const echo = (track, time, back = 0.42, cutoff = 3200) => {
  const wet = new Track(track.l.length);
  const step = Math.round(time * RATE);
  const f = [new Filter().set(cutoff), new Filter().set(cutoff)];
  for (let i = step; i < track.l.length; i += 1) {
    wet.l[i] = f[0].run((track.l[i - step] + track.r[i - step]) * 0.5 + wet.r[i - step] * back);
    wet.r[i] = f[1].run(wet.l[i - step] * 0.86);
  }
  return wet;
};

// ------------------------------------------------------------------ instruments
const kick = (track, at, gain = 1, deep = 1) => {
  let phase = 0;
  track.put(at, 0.42, (t) => {
    phase += (47 * deep + 118 * Math.exp(-t * 34) + 900 * Math.exp(-t * 420)) / RATE;
    return Math.tanh(1.7 * Math.sin(TAU * phase)) * Math.exp(-t * 7.6) * Math.min(1, (0.42 - t) / 0.05);
  }, gain * 0.86);
};
const clap = (track, at, gain = 1) => {
  const [f, g] = [new Filter().set(1750, 1.1), new Filter().set(5200, 0.8)];
  track.put(at, 0.34, (t) => {
    const burst = [0, 0.011, 0.021].reduce((sum, from) => sum + (t > from ? Math.exp(-(t - from) * 170) : 0), 0) * 0.5 + (t > 0.028 ? Math.exp(-(t - 0.028) * 21) : 0);
    f.run(noise());
    g.run(noise());
    return (f.band * 1.5 + g.band * 0.5) * burst;
  }, gain * 0.62);
};
const hat = (track, at, gain = 1, long = 0.045, pan = 0.18) => {
  const f = new Filter().set(8600, 0.9);
  track.put(at, long * 5, (t) => {
    f.run(noise());
    return f.high * Math.exp(-t / long) * Math.min(1, t / 0.001);
  }, gain * 0.17, pan);
};
const crash = (track, at, gain = 1, long = 1.7) => {
  const f = [new Filter().set(4300, 0.5), new Filter().set(5100, 0.5)];
  track.put(at, long * 1.6, (t) => {
    f[0].run(noise());
    f[1].run(noise());
    const level = Math.exp((-3.4 * t) / long) * Math.min(1, t / 0.002);
    return [f[0].high * level, f[1].high * level];
  }, gain * 0.17);
};
/** A deep hit that shakes a phone. */
const boom = (track, at, gain = 1, long = 1.3) => {
  let phase = 0;
  const f = new Filter().set(900, 0.7);
  track.put(at, long * 1.4, (t) => {
    phase += (36 + 74 * Math.exp(-t * 9)) / RATE;
    const body = Math.tanh(2.4 * Math.sin(TAU * phase)) * Math.exp((-3.6 * t) / long);
    return body + f.run(noise()) * 1.3 * Math.exp(-t * 26);
  }, gain * 0.72);
};
/** Air that rises to a beat or falls after one. */
const sweep = (track, from, to, { low = 300, high = 7500, gain = 1, falls = false, shape = 2 } = {}) => {
  const f = [new Filter(), new Filter()];
  const long = to - from;
  track.put(from, long, (t, i) => {
    const p = falls ? 1 - t / long : t / long;
    if (i % 24 === 0) for (const each of f) each.set(low * (high / low) ** p, 1.4);
    f[0].run(noise());
    f[1].run(noise());
    const level = p ** shape * Math.min(1, t / 0.01, (long - t) / 0.012);
    return [f[0].band * level, f[1].band * level];
  }, gain * 0.42);
};
/** Something large that goes by, from one side to the other. */
const passBy = (track, middle, { gain = 1, from = 0.9, to = -0.9, wide = 0.34, tone = 92 } = {}) => {
  const [f, g] = [new Filter(), new Saw(tone)];
  const start = middle - 3 * wide;
  track.put(start, 6 * wide, (t, i) => {
    const p = (t - 3 * wide) / wide;
    const near = Math.exp(-p * p * 0.7);
    if (i % 24 === 0) f.set(260 + 2300 * near, 0.8);
    const v = f.run(noise() * 0.8 + 0.55 * g.next(1 - 0.075 * Math.tanh(p * 1.4))) * near;
    const side = mix(from, to, 1 / (1 + Math.exp(-p * 1.7)));
    return [v * Math.sqrt((1 - side) / 2) * 1.4, v * Math.sqrt((1 + side) / 2) * 1.4];
  }, gain * 0.5);
};
/** A short bright string, for the runs. */
const pluck = (track, at, pitch, { gain = 1, pan = 0, open = 4200, long = 0.3 } = {}) => {
  const voices = [new Saw(pitch * 0.9965), new Saw(pitch * 1.0035), new Saw(pitch / 2)];
  const f = new Filter();
  track.put(at, long * 2.2, (t, i) => {
    if (i % 16 === 0) f.set(260 + open * Math.exp(-t * 15), 1.25);
    const v = voices[0].next() + voices[1].next() + 0.55 * voices[2].next();
    return f.run(v) * Math.exp((-3.2 * t) / long) * Math.min(1, t / 0.0015);
  }, gain * 0.2, pan);
};
/** A soft wooden bell, for taps and for the calm. */
const bell = (track, at, pitch, { gain = 1, pan = 0, long = 0.9, hard = 1 } = {}) => {
  let [a, b] = [0, 0];
  track.put(at, long * 1.5, (t) => {
    b += (pitch * 3.99) / RATE;
    a += pitch / RATE;
    const knock = Math.sin(TAU * b) * 1.15 * hard * Math.exp(-t * 17);
    return (Math.sin(TAU * a + knock) + 0.22 * Math.sin(2 * TAU * a) * Math.exp(-t * 6)) * Math.exp((-4.2 * t) / long) * Math.min(1, t / 0.002);
  }, gain * 0.34, pan);
};
/** Many saws a little out of tune, which fill the room. */
const chord = (track, from, to, names, { gain = 1, open = () => 2300, attack = 0.02, release = 0.16, q = 0.8 } = {}) => {
  const long = to - from + release;
  const voices = names.flatMap((name, n) =>
    [-0.115, -0.05, 0, 0.055, 0.12].map((off, i) => ({ saw: new Saw(note(name) * 2 ** (off / 12)), side: ((i + n) % 2 ? 1 : -1) * (Math.abs(off) * 6 + 0.12) })),
  );
  const f = [new Filter(), new Filter()];
  track.put(from, long, (t, i) => {
    if (i % 24 === 0) for (const each of f) each.set(open(from + t), q);
    let [l, r] = [0, 0];
    for (const { saw, side } of voices) {
      const v = saw.next();
      l += v * (1 - side);
      r += v * (1 + side);
    }
    const level = Math.min(1, t / attack) * Math.min(1, (long - t) / release);
    return [f[0].run(l) * level, f[1].run(r) * level];
  }, (gain * 0.16) / Math.sqrt(voices.length / 5));
};
/** A bass that one hears also on a phone, because it has overtones. */
const bass = (track, at, long, pitch, { gain = 1, open = 700, deep = 1 } = {}) => {
  const saw = new Saw(pitch, 0);
  const f = new Filter();
  let phase = 0;
  track.put(at, long, (t, i) => {
    if (i % 16 === 0) f.set(130 + open * Math.exp(-t * 9), 1.1);
    phase += pitch / RATE;
    const v = Math.tanh(1.8 * f.run(saw.next())) * 0.62 + Math.sin(TAU * phase) * 0.62 * deep;
    return v * Math.min(1, t / 0.004, (long - t) / 0.02);
  }, gain * 0.5);
};

// ------------------------------------------------------------------ the parts of the mix
const [drums, low, keys, air, wet, taps] = Array.from({ length: 6 }, () => new Track());
const beat = 0.5;

// ---- Bars 1 and 2: in the car. It is made in the world's own time, so that it slows down with the picture.
const cabin = new Track(5 * RATE);
{
  const rumble = [new Filter().set(210, 0.8), new Filter().set(240, 0.8)];
  let engine = 0;
  cabin.put(0, 4.6, (t) => {
    // The engine turns slower when the driver brakes.
    const f0 = 58 + 2.2 * Math.sin(t * 2.1) - 26 * part(t, 2.78, 3.6);
    engine += f0 / RATE;
    const hum = [1, 2, 3, 4, 6].reduce((sum, k, i) => sum + Math.sin(TAU * engine * k + i) * [0.6, 0.5, 0.24, 0.2, 0.09][i], 0);
    const road = 0.95 - 0.5 * part(t, 2.8, 3.4);
    return [0.34 * hum + rumble[0].run(noise()) * 2 * road, 0.34 * hum + rumble[1].run(noise()) * 2 * road];
  }, 0.3 * 1);
  for (let k = 0; k < 6; k += 1) {
    kick(cabin, k * beat, 0.62 + 0.05 * k, 0.94);
    if (k > 1) kick(cabin, k * beat + 0.16, 0.26 + 0.05 * k, 0.94);
  }
  for (let k = 0; k < 23; k += 1) bass(cabin, k * 0.125, 0.115, note(k % 8 === 6 ? 'C2' : 'A1'), { gain: 0.3 + 0.014 * k, open: 90 + 46 * k, deep: 0.7 });
  sweep(cabin, 0.6, 3.1, { low: 240, high: 6800, gain: 0.85, shape: 2.4 });
  // A ticking that a small speaker plays too: high, low, high, and twice as fast at the end.
  for (let k = 0; k < 24; k += 1) {
    const at = k * 0.125;
    if (k % 2 && k < 12) continue;
    const grows = 0.55 + 0.45 * (k / 23);
    bell(cabin, at, k % 4 === 0 ? 1860 : 1390, { gain: 0.52 * grows, long: 0.05, hard: 2.4, pan: k % 4 === 0 ? -0.35 : 0.35 });
    hat(cabin, at, 0.8 * grows, 0.014, k % 4 === 0 ? -0.35 : 0.35);
  }
  // A tone that does not let go.
  for (const [pitch, side] of [['A4', -0.5], ['A#4', 0.5]]) {
    const saw = new Saw(note(pitch));
    const f = new Filter();
    cabin.put(0.2, 3.2, (t, i) => {
      if (i % 24 === 0) f.set(420 + 900 * t, 1.1);
      return f.run(saw.next()) * part(t, 0, 2.6) ** 1.5 * (0.75 + 0.25 * Math.sin(TAU * 5.5 * t));
    }, 0.075, side);
  }
  // The truck comes, sounds its horn, and the tyres scream.
  passBy(cabin, 3.35, { gain: 1.1, from: 0.9, to: 0.1, wide: 0.52, tone: 74 });
  const horns = [note('E4') * 0.985, note('G4') * 0.985, note('E3') * 0.985].map((pitch) => new Saw(pitch));
  const mouth = new Filter().set(1500, 1.6);
  cabin.put(2.26, 2.1, (t) => {
    const v = Math.tanh(1.5 * (horns[0].next() + horns[1].next() + 0.7 * horns[2].next()));
    return mouth.run(v) * Math.min(1, t / 0.035);
  }, 0.24, 0.32);
  const squeal = [new Filter().set(1880, 16), new Filter().set(2510, 18)];
  cabin.put(2.74, 1.8, (t) => {
    const v = noise();
    squeal[0].run(v);
    squeal[1].run(v);
    return (squeal[0].band + 0.7 * squeal[1].band) * Math.min(1, t / 0.05);
  }, 0.085, -0.1);
}
const read = (track, side, at) => {
  const x = at * RATE;
  const i = Math.floor(x);
  if (i < 1 || i + 2 >= track[side].length) return 0;
  const f = x - i;
  const [a, b, c, d] = [track[side][i - 1], track[side][i], track[side][i + 1], track[side][i + 2]];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
/** The world's time in the hook, as shots.mjs has it. */
const world = (t) => (t < 2.72 ? t : 2.72 + 0.4608 * (1 - (1 - part(t, 2.72, 3.7)) ** 2.13));
drums.put(0, 3.75, (t) => {
  const level = Math.min(1, t / 0.03) * (1 - part(t, 3.12, 3.72)) ** 1.5;
  return ['l', 'r'].map((side) => read(cabin, side, world(t)) * level);
}, 1.05);

// ---- The time stands still.
boom(air, 3.02, 1, 1.6);
boom(wet, 3.02, 0.34, 0.9);
crash(wet, 3.02, 0.5, 0.8);
chord(keys, 3.1, 5.1, ['A3', 'E4', 'B4'], { gain: 0.42, open: (t) => 500 + 900 * part(t, 3.1, 4.8), attack: 0.5, release: 0.3 });
bell(wet, 3.9, note('E5'), { gain: 0.42, pan: -0.3 });
bell(wet, 4.15, note('A5'), { gain: 0.42, pan: 0.3 });
bell(wet, 4.65, note('B5'), { gain: 0.3, pan: -0.1 });
// ---- And goes backwards: the same sounds from the end to the start, faster and faster.
{
  const f = [new Filter(), new Filter()];
  drums.put(5, 0.98, (t, i) => {
    const p = t / 0.98;
    const at = 3.2 - 3.1 * p ** 1.5;
    if (i % 24 === 0) for (const each of f) each.set(500 + 3800 * p, 0.9);
    const level = 0.95 * Math.min(1, t / 0.04) * (0.45 + 0.55 * p) * (1 - part(p, 0.96, 1));
    return ['l', 'r'].map((side, k) => {
      f[k].run(read(cabin, side, at) * (0.72 + 0.28 * Math.sin(TAU * t * (18 + 26 * p))));
      return (f[k].band * 1.2 + f[k].low * 0.5) * level;
    });
  });
  sweep(air, 5, 5.99, { low: 420, high: 9500, gain: 1, shape: 1.6 });
}

// ---- Bars 4 and 5: the question.
crash(drums, 6, 0.55, 1);
for (let k = 0; k < 6; k += 1) {
  kick(drums, 6 + k * beat, k % 2 ? 0.5 : 0.8);
  if (k % 2) clap(drums, 6 + k * beat, 0.5);
}
for (let k = 0; k < 24; k += 1) hat(drums, 6 + k * 0.125, k % 2 ? 0.55 : 0.26, 0.03, k % 4 < 2 ? 0.25 : -0.2);
for (const [at, name] of [[6, 'A1'], [6.75, 'A1'], [7, 'A1'], [7.5, 'C2'], [8, 'F1'], [8.75, 'F1']]) bass(low, at, 0.22, note(name), { gain: 0.72, open: 420 });
['A4', 'C5', 'E5', 'A4', 'E5', 'C5', 'A4', 'E5', 'A4', 'C5', 'E5', 'A4', 'E5', 'C5', 'A4', 'E5', 'F4', 'A4', 'C5', 'F4', 'C5', 'A4', 'F4', 'C5'].forEach((name, k) =>
  pluck(keys, 6 + k * 0.125, note(name), { gain: 0.42 + 0.012 * k, pan: k % 2 ? 0.4 : -0.4, open: 1300 + 90 * k, long: 0.22 }),
);
/** A tap: a small knock and a note that is higher each time. */
const tap = (at, name, gain = 1) => {
  bell(taps, at, note(name), { gain: 0.95 * gain, long: 0.6, hard: 1.5 });
  bell(taps, at, note(name) * 2, { gain: 0.26 * gain, long: 0.35, hard: 0.6 });
  hat(taps, at, 0.9 * gain, 0.012, 0);
};
tap(7, 'A4');
tap(7.5, 'C5');
tap(8, 'E5');
bell(wet, 8.06, note('A5'), { gain: 0.3 });
// Kör! Then everything holds its breath until the drop.
tap(9, 'A5', 1.05);
boom(air, 9, 0.4, 0.5);
for (let k = 0; k < 16; k += 1) {
  const at = k < 4 ? 8 + k * 0.25 : k < 8 ? 9 + (k - 4) * 0.125 : 9.5 + (k - 8) * 0.0625;
  if (at < 9.93) clap(drums, at, 0.16 + 0.032 * k);
}
sweep(air, 8, 9.96, { low: 260, high: 10500, gain: 1.25, shape: 2.2 });
{
  // A tone that climbs an octave.
  const saws = [new Saw(1), new Saw(1.006)];
  const f = new Filter();
  keys.put(8, 1.94, (t, i) => {
    const p = t / 1.94;
    if (i % 24 === 0) f.set(600 + 4200 * p * p, 1.2);
    const pitch = note('A3') * 2 ** p;
    return f.run(saws[0].next(pitch) + saws[1].next(pitch)) * p * 0.5 * Math.min(1, (1.94 - t) / 0.02);
  }, 0.24);
}

// ---- Bars 6 to 9: the drop, through the town. F G Am C.
const chords = {
  F: { bass: 'F1', pad: ['F3', 'A3', 'C4', 'F4', 'A4'], run: ['F4', 'A4', 'C5', 'F5'] },
  G: { bass: 'G1', pad: ['G3', 'B3', 'D4', 'G4', 'B4'], run: ['G4', 'B4', 'D5', 'G5'] },
  Am: { bass: 'A1', pad: ['A3', 'C4', 'E4', 'A4', 'C5'], run: ['A4', 'C5', 'E5', 'A5'] },
  C: { bass: 'C2', pad: ['G3', 'C4', 'E4', 'G4', 'C5'], run: ['G4', 'C5', 'E5', 'G5'] },
};
const stabs = [0, 0.375, 0.75, 1.25, 1.625];
const groove = (from, { bass: root, pad, run }, { full = true, gain = 1 } = {}) => {
  for (let k = 0; k < 4; k += 1) {
    kick(drums, from + k * beat, gain);
    if (k % 2) clap(drums, from + k * beat, 0.85 * gain);
    hat(drums, from + k * beat + 0.25, 1.05 * gain, 0.085, -0.12);
  }
  for (let k = 0; k < 16; k += 1) hat(drums, from + k * 0.125, (k % 4 === 0 ? 0.3 : 0.48) * gain, 0.024, k % 2 ? 0.35 : -0.3);
  for (let k = 0; k < 16; k += 1) {
    if (k % 4 === 0) continue;
    bass(low, from + k * 0.125, 0.118, note(root) * (k % 8 === 7 ? 2 : 1), { gain: 0.95 * gain, open: 820 });
  }
  if (full) for (const at of stabs) chord(keys, from + at, from + at + 0.2, pad, { gain: 0.92 * gain, open: (t) => 1300 + 3900 * Math.exp(-(t - from - at) * 9), release: 0.14 });
  chord(keys, from, from + 1.94, pad.slice(1, 4), { gain: 0.4 * gain, open: () => 1500, release: 0.06 });
  for (let k = 0; k < 16; k += 1) {
    const name = run[[0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 2, 1][k]];
    pluck(keys, from + k * 0.125, note(name), { gain: 0.52 * gain, pan: k % 2 ? 0.5 : -0.5, open: 3600, long: 0.22 });
  }
};
const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** The next tone of a chord below a note, for a second voice. */
const under = (name, { pad }) => {
  const own = pad.map((each) => each.slice(0, -1));
  const at = names.indexOf(name.slice(0, -1)) + 12 * Number(name.at(-1));
  for (let k = 3; k < 12; k += 1) if (own.includes(names[(at - k) % 12])) return names[(at - k) % 12] + Math.floor((at - k) / 12);
  return name;
};
const below = (name) => name.slice(0, -1) + (Number(name.at(-1)) - 1);
/** The tune over four bars of F G Am C. The second time it is larger: many saws sing it, in two voices. */
const tune = [
  [0, 'C6', 0.5], [0.5, 'A5', 0.25], [0.75, 'C6', 0.5], [1.25, 'F5', 0.5], [1.75, 'A5', 0.25],
  [2, 'B5', 0.5], [2.5, 'G5', 0.25], [2.75, 'B5', 0.5], [3.25, 'D6', 0.75],
  [4, 'C6', 0.5], [4.5, 'A5', 0.25], [4.75, 'E5', 0.5], [5.25, 'A5', 0.25], [5.5, 'C6', 0.5],
  [6, 'E6', 0.5], [6.5, 'C6', 0.25], [6.75, 'G5', 0.5], [7.25, 'C6', 0.75],
];
const sing = (from, notes, { large = false, over = [chords.F, chords.G, chords.Am, chords.C] } = {}) => {
  for (const [at, name, long] of notes) {
    bell(wet, from + at, note(name), { gain: 0.5, long: long + 0.5, hard: 0.8 });
    pluck(keys, from + at, note(name), { gain: 0.42, open: 5200, long: long + 0.12 });
    if (!large) continue;
    const second = under(name, over[Math.floor(at / 2)]);
    chord(keys, from + at, from + at + long * 0.86, [below(name), below(second)], { gain: 0.62, open: () => 4600, attack: 0.006, release: 0.12 });
    pluck(keys, from + at, note(second), { gain: 0.24, open: 4600, long: long + 0.1, pan: 0.3 });
    bell(wet, from + at, 2 * note(name), { gain: 0.13, long: long + 0.4, hard: 0.4, pan: -0.25 });
  }
};
boom(air, 10, 0.95, 1);
for (const at of [10, 14, 18]) crash(drums, at, 1, 1.5);
for (const [at, name] of [[10, 'F'], [12, 'G'], [14, 'Am'], [16, 'C']]) groove(at, chords[name]);
sing(10, tune);
// ---- Bars 10 and 11: the roundabout in the rain. F G.
groove(18, chords.F, { gain: 0.94 });
groove(20, chords.G, { gain: 0.9 });
sing(18, [[0, 'A5', 0.5], [0.5, 'C6', 0.25], [0.75, 'F6', 0.75], [1.5, 'E6', 0.5], [2, 'D6', 0.5], [2.5, 'B5', 0.25], [2.75, 'G5', 0.5], [3.25, 'B5', 0.25], [3.5, 'D6', 0.5]]);
// The truck goes by, the camera goes round the car, meets two others, and rises over the town.
passBy(air, 10.8, { gain: 1.1, wide: 0.24 });
sweep(air, 12.4, 13.8, { low: 260, high: 2200, gain: 0.5, shape: 0.9 });
sweep(air, 13.8, 15.4, { low: 260, high: 2200, gain: 0.5, falls: true, shape: 0.9 });
passBy(air, 16.12, { gain: 0.75, from: 0.2, to: 0.9, wide: 0.15, tone: 120 });
passBy(air, 16.86, { gain: 0.5, from: 0.2, to: 0.9, wide: 0.17, tone: 128 });
sweep(air, 16.1, 18, { low: 240, high: 5200, gain: 0.75, shape: 1.5 });
passBy(air, 18.1, { gain: 0.4, from: -0.3, to: 0.8, wide: 0.55, tone: 58 });
/** Rain on a roof: many small drops. */
const rain = (from, to, gain, comes = 0.12, goes = 0.12) => {
  const f = [new Filter().set(5200, 0.5), new Filter().set(4700, 0.5)];
  let [dl, dr] = [0, 0];
  air.put(from, to - from, (t) => {
    const level = Math.min(1, t / comes, (to - from - t) / goes);
    if (random() < 0.0016) dl = 0.5 + 0.8 * random();
    if (random() < 0.0016) dr = 0.5 + 0.8 * random();
    dl *= 0.9945;
    dr *= 0.9945;
    f[0].run(noise() * (0.3 + dl));
    f[1].run(noise() * (0.3 + dr));
    return [f[0].band * level, f[1].band * level];
  }, gain);
};
rain(16.3, 24.5, 0.3, 1.3, 1.6);

// ---- Bars 12 and 13: the calm. The last rain, a pad, the ticking of the blinker and a few notes.
later = 2;
boom(air, 20, 0.62, 1.6);
sweep(air, 20, 21.4, { low: 200, high: 5200, gain: 0.7, falls: true, shape: 1.8 });
chord(keys, 20, 22, ['A2', 'E3', 'C4', 'G4'], { gain: 0.62, open: (t) => 620 + 460 * part(t, 20, 22), attack: 0.35, release: 0.35 });
chord(keys, 22, 23, ['F2', 'C3', 'A3', 'E4'], { gain: 0.62, open: () => 1050, attack: 0.12, release: 0.3 });
chord(keys, 23, 23.98, ['G2', 'D3', 'B3', 'G4'], { gain: 0.62, open: () => 1250, attack: 0.12, release: 0.2 });
for (const [at, name] of [[20.5, 'E5'], [20.75, 'C5'], [21, 'G5'], [21.5, 'A5'], [22, 'C6'], [22.5, 'A5'], [22.75, 'G5'], [23, 'D6'], [23.5, 'B5']]) bell(wet, at, note(name), { gain: 0.72, long: 1.4, hard: 0.55, pan: (at * 4) % 2 ? 0.3 : -0.3 });
for (const [at, name, long] of [[20, 'A1', 1.9], [22, 'F1', 0.95], [23, 'G1', 0.9]]) bass(low, at, long, note(name), { gain: 0.5, open: 160 });
later = 0;
// 87 times a minute, as the lamps blink in the picture.
for (let on = Math.ceil(20.7 * 1.45) / 1.45; on < 22.5; on += 1 / 1.45) {
  for (const [at, pitch] of [[on, 1500], [on + 0.52 / 1.45, 1050]]) if (at < 22.5) bell(taps, at, pitch, { gain: 0.24, long: 0.035, hard: 2.2, pan: 0.25 });
}
// In through the rear window: the car closes round one. The road hums, the wipers go, and a truck comes out of the fog.
sweep(air, 23.7, 24.6, { low: 300, high: 3800, gain: 0.7, shape: 1.8 });
boom(air, 24.56, 0.34, 0.5);
{
  const f = [new Filter().set(190, 0.8), new Filter().set(215, 0.8)];
  let engine = 0;
  air.put(24.5, 2.85, (t) => {
    engine += (52 - 14 * part(t, 1.15, 1.8) + 10 * part(t, 2.2, 2.8)) / RATE;
    const hum = Math.sin(TAU * engine) * 0.5 + Math.sin(2 * TAU * engine) * 0.4 + Math.sin(4 * TAU * engine) * 0.15;
    const level = Math.min(1, t / 0.1, (2.85 - t) / 0.12);
    return [(0.3 * hum + 2 * f[0].run(noise())) * level, (0.3 * hum + 2 * f[1].run(noise())) * level];
  }, 0.26);
}
passBy(air, 25.52, { gain: 1.25, from: -0.1, to: -0.95, wide: 0.24, tone: 74 });
for (const at of [26, 26.54]) sweep(air, at, at + 0.5, { low: 900, high: 2300, gain: 0.3, shape: 0.6 });

// ---- Bars 14 and 15: out of the fog into the low sun, and up again. Am C G.
chord(keys, 26, 27.28, ['A2', 'E3', 'C4', 'A4'], { gain: 0.6, open: (t) => 900 + 300 * part(t, 26, 27.3), attack: 0.1, release: 0.06 });
bass(low, 26, 1.25, note('A1'), { gain: 0.5, open: 170 });
sweep(air, 26.4, 27.27, { low: 300, high: 8200, gain: 0.95, shape: 2 });
crash(wet, 27.28, 0.5, 1.4);
boom(air, 27.28, 0.3, 0.7);
chord(keys, 27.28, 28, ['C3', 'G3', 'E4', 'C5', 'G5'], { gain: 0.8, open: (t) => 2600 - 600 * part(t, 27.3, 28), attack: 0.012, release: 0.06 });
bass(low, 27.28, 0.7, note('C2'), { gain: 0.55, open: 380 });
chord(keys, 28, 29.95, ['G2', 'D3', 'B3', 'G4', 'D5'], { gain: 0.82, open: (t) => 1500 + 4200 * part(t, 28, 30) ** 1.6, attack: 0.012, release: 0.02 });
for (const [at, name, long] of [[26, 'E5', 1.2], [26.25, 'A5', 1.2], [26.75, 'C6', 1.2], [27.28, 'E6', 1.8], [27.75, 'D6', 1], [28, 'B5', 1.2], [28.5, 'D6', 1], [28.75, 'G6', 1.4]]) bell(wet, at, note(name), { gain: 0.72, long, hard: 0.6, pan: (at * 4) % 2 ? 0.3 : -0.3 });
for (let k = 0; k < 8; k += 1) bass(low, 28 + k * 0.25, 0.22, note(k % 4 === 3 ? 'G2' : 'G1'), { gain: 0.6 + 0.03 * k, open: 260 + 80 * k });
for (let k = 0; k < 16; k += 1) {
  if (k < 14) pluck(keys, 28 + k * 0.125, note(['G4', 'B4', 'D5', 'G5'][[0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 2, 1][k]]), { gain: 0.34 + 0.02 * k, pan: k % 2 ? 0.45 : -0.45, open: 1500 + 240 * k, long: 0.24 });
  if (k < 15) hat(drums, 28 + k * 0.125, k % 2 ? 0.6 : 0.3, 0.03, k % 4 < 2 ? 0.25 : -0.2);
}
for (let k = 0; k < 4; k += 1) if (k < 3) kick(drums, 28 + k * beat, 0.66 + 0.06 * k);
for (let k = 0; k < 16; k += 1) {
  const at = k < 4 ? 28 + k * 0.25 : k < 8 ? 29 + (k - 4) * 0.125 : 29.5 + (k - 8) * 0.0625;
  if (at < 29.93) clap(drums, at, 0.16 + 0.034 * k);
}
sweep(air, 28, 29.96, { low: 260, high: 10500, gain: 1.25, shape: 2.2 });
{
  const saws = [new Saw(1), new Saw(1.006)];
  const f = new Filter();
  keys.put(28, 1.94, (t, i) => {
    const p = t / 1.94;
    if (i % 24 === 0) f.set(600 + 4200 * p * p, 1.2);
    const pitch = note('G3') * 2 ** p;
    return f.run(saws[0].next(pitch) + saws[1].next(pitch)) * p * 0.5 * Math.min(1, (1.94 - t) / 0.02);
  }, 0.24);
}
passBy(air, 29.36, { gain: 0.45, from: -0.6, to: 0.6, wide: 0.16, tone: 118 });

// ---- Bars 16 to 19: the motorway in the dark and in the snow. The same tune once more, and larger.
boom(air, 30, 1, 1.1);
for (const at of [30, 34]) crash(drums, at, 1.1, 1.7);
crash(drums, 36, 0.6, 1.2);
for (const [at, name] of [[30, 'F'], [32, 'G'], [34, 'Am'], [36, 'C']]) {
  groove(at, chords[name]);
  chord(keys, at, at + 1.94, [chords[name].bass.replace(/\d/, '3'), chords[name].pad[4]], { gain: 0.34, open: () => 3200, release: 0.06 });
}
sing(30, tune, { large: true });
for (const from of [33.5, 37.5]) for (let k = 0; k < 7; k += 1) clap(drums, from + k * 0.0625, 0.18 + 0.06 * k);
// The snow and the northern lights: small high bells, and wind.
['E7', 'C7', 'A6', 'E7', 'B6', 'E7', 'C7', 'G7', 'A6', 'E7', 'C7', 'E7', 'B6', 'G7', 'E7', 'C7'].forEach((name, k, all) => {
  for (const from of [34, 36]) bell(wet, from + k * 0.125, note(from === 36 ? all[(k * 5) % 16].replace('A6', 'G6').replace('B6', 'C7') : name), { gain: 0.1 + 0.04 * Math.sin(k), long: 0.8, hard: 0.3, pan: k % 2 ? 0.7 : -0.7 });
});
{
  const f = [new Filter(), new Filter()];
  air.put(32.6, 5.4, (t, i) => {
    if (i % 48 === 0) f.forEach((each, k) => each.set(620 + 260 * Math.sin(1.7 * t + k) + 140 * Math.sin(4.1 * t + 2 * k), 2.2));
    const level = Math.min(1, t / 1.4, (5.4 - t) / 0.5);
    f[0].run(noise());
    f[1].run(noise());
    return [f[0].band * level, f[1].band * level];
  }, 0.1);
}
// Those who come towards us, and the truck that is overtaken.
for (const [at, gain] of [[31.7, 0.3], [32.9, 0.3], [34.3, 0.28], [35.4, 0.28]]) passBy(air, at, { gain, from: -0.4, to: -0.95, wide: 0.17, tone: 110 });
passBy(air, 36.5, { gain: 0.75, from: 0.3, to: 0.9, wide: 0.5, tone: 66 });
sweep(air, 35.8, 37.96, { low: 260, high: 8500, gain: 0.8, shape: 2 });

// ---- Bars 20 and 21: the phone. From here on the times are those of a film without the journey.
later = 14;
boom(air, 24, 0.75, 0.8);
crash(drums, 24, 0.9, 1.4);
groove(24, chords.F, { gain: 0.86 });
groove(26, chords.G, { gain: 0.86 });
sweep(air, 24, 24.9, { low: 500, high: 5200, gain: 0.55, falls: true, shape: 1.2 });
// Three reasons, and the tap that lets the camera fly into the car.
tap(25, 'A4', 0.8);
tap(25.25, 'C5', 0.8);
tap(25.5, 'F5', 0.8);
tap(26, 'G5', 1);
sweep(air, 26.05, 27.35, { low: 260, high: 2600, gain: 0.6, shape: 0.9 });
sweep(air, 27.2, 28, { low: 300, high: 9500, gain: 1, shape: 2.2 });

// ---- Bars 22 and 23: the logo. Everything comes home to C.
boom(air, 28, 0.6, 0.9);
const home = ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6', 'D5', 'G5', 'B5', 'D6', 'G5', 'C6', 'E6', 'G6'];
home.forEach((name, k) => {
  pluck(keys, 28 + k * 0.125, note(name), { gain: 0.34 + 0.02 * k, pan: k % 2 ? 0.45 : -0.45, open: 1800 + 190 * k, long: 0.34 });
  bell(wet, 28 + k * 0.125, note(name), { gain: 0.2 + 0.012 * k, long: 0.7, hard: 0.5, pan: k % 2 ? -0.4 : 0.4 });
});
chord(keys, 28, 29.98, ['C3', 'G3', 'E4'], { gain: 0.5, open: (t) => 700 + 2100 * part(t, 28, 30), attack: 0.1, release: 0.05 });
bass(low, 28, 1.95, note('C2'), { gain: 0.5, open: 300 });
for (let k = 0; k < 4; k += 1) kick(drums, 28 + k * beat, 0.42 + 0.1 * k);
sweep(air, 29, 29.98, { low: 400, high: 10000, gain: 0.85, shape: 2.2 });
boom(air, 30, 1, 1.7);
crash(drums, 30, 0.95, 1.9);
kick(drums, 30, 1);
chord(keys, 30, 31.2, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], { gain: 0.95, open: (t) => 900 + 3600 * Math.exp(-(t - 30) * 1.6), attack: 0.004, release: 0.7 });
bass(low, 30, 1.7, note('C2'), { gain: 0.62, open: 500 });
bell(wet, 30, note('C6'), { gain: 0.75, long: 2 });
bell(wet, 30, note('G5'), { gain: 0.5, long: 2, pan: 0.3 });
tap(30.5, 'G5', 0.9);
bell(wet, 30.62, note('C6'), { gain: 0.6, long: 1.3 });

later = 0;

// ------------------------------------------------------------------ the mix
// The kick makes room for itself: everything else ducks and comes back.
const kicks = [];
for (let k = 0; k < 6; k += 1) kicks.push([6 + k * beat, 0.35]);
for (let k = 0; k < 24; k += 1) kicks.push([10 + k * beat, 0.72]);
for (let k = 0; k < 3; k += 1) kicks.push([28 + k * beat, 0.45]);
for (let k = 0; k < 16; k += 1) kicks.push([30 + k * beat, 0.72]);
for (let k = 0; k < 8; k += 1) kicks.push([38 + k * beat, 0.6]);
for (let k = 0; k < 4; k += 1) kicks.push([42 + k * beat, 0.3]);
const duck = (t, most) => {
  let level = 1;
  for (const [at, deep] of kicks) {
    const d = t - at;
    if (d >= -0.004 && d < 0.34) level = Math.min(level, 1 - most * deep * (1 - Math.max(0, d) / 0.34) ** 1.6);
  }
  return level;
};
const curve = (most) => {
  const table = Float32Array.from({ length: LONG * 1000 + 1 }, (_, i) => duck(i / 1000, most));
  return (t) => table[Math.min(table.length - 1, Math.round(t * 1000))];
};
const [ducksKeys, ducksLow] = [curve(0.95), curve(1)];
filtered(keys, 'high', 170, 0.7);
const echoes = echo(keys, 0.375, 0.4);
keys.add(echoes, 0.3).each((x, t) => x * ducksKeys(t));
low.each((x, t) => x * ducksLow(t));
filtered(air, 'high', 30, 0.7);

const send = new Track().add(keys, 0.3).add(wet, 1).add(taps, 0.4).add(air, 0.12);
{
  const claps = drums.copy();
  filtered(claps, 'high', 900, 0.7);
  send.add(claps, 0.13);
}
const room = hall(send, 1.9);
const music = new Track().add(drums, 0.92).add(low, 0.8).add(keys, 0.86).add(wet, 0.62).add(room, 0.62);
// Inside the car, in the fog, the music is far away. It opens when one comes out into the sun.
filtered(music, 'low', (t) => {
  const inFog = part(t, 24.45, 24.65) * (1 - part(t, 27.2, 27.3));
  return 20500 * (1500 / 20500) ** inFog;
}, 0.75);
const all = music.add(air, 0.8).add(taps, 0.95);
// Nothing below what a speaker has, and a soft ceiling.
filtered(all, 'high', 27, 0.7);
let top = 0;
all.each((x) => {
  top = Math.max(top, Math.abs(x));
  return x;
});
const drive = 1.12;
const gain = Number(process.env.GAIN ?? 0.7);
all.each((x, t) => 0.94 * Math.tanh(drive * gain * x) * Math.min(1, t / 0.004) * (1 - part(t, 45.35, 45.98) ** 2));

const file = Buffer.alloc(44 + N * 4);
file.write('RIFF', 0);
file.writeUInt32LE(36 + N * 4, 4);
file.write('WAVEfmt ', 8);
file.writeUInt32LE(16, 16);
file.writeUInt16LE(1, 20);
file.writeUInt16LE(2, 22);
file.writeUInt32LE(RATE, 24);
file.writeUInt32LE(RATE * 4, 28);
file.writeUInt16LE(4, 32);
file.writeUInt16LE(16, 34);
file.write('data', 36);
file.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i += 1) {
  const dither = (random() - random()) * 0.5;
  file.writeInt16LE(Math.round(clamp(all.l[i], -1, 1) * 32700 + dither), 44 + i * 4);
  file.writeInt16LE(Math.round(clamp(all.r[i], -1, 1) * 32700 + dither), 46 + i * 4);
}
writeFileSync(fileURLToPath(new URL('out/music.wav', import.meta.url)), file);
console.log(`out/music.wav, the highest value before the ceiling ${top.toFixed(2)}`);
