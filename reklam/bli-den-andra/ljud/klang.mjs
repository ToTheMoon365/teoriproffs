// The instruments of the film, worked out from nothing. The first ones are those of our earlier film; the tune is new.
import { writeFileSync } from 'node:fs';

export const RATE = 48000;
export const LONG = 52;
/** How much later a part is than its own times say. */
const later = 0;
export const N = LONG * RATE;
export const TAU = 2 * Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const part = (t, a, b) => clamp((t - a) / (b - a));
export const note = (name) => {
  const [, letter, sharp, octave] = /^([A-G])(#?)(-?\d)$/.exec(name);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + (sharp ? 1 : 0);
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
};
let seed = 20261226;
export const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
export const noise = () => 2 * random() - 1;

export class Track {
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
export class Filter {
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
export class Saw {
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
export const filtered = (track, kind, cutoff, q = 0.7) => {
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
export const hall = (track, seconds, { before = 0.018, bright = 6500 } = {}) => {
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
export const echo = (track, time, back = 0.42, cutoff = 3200) => {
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
export const kick = (track, at, gain = 1, deep = 1) => {
  let phase = 0;
  track.put(at, 0.42, (t) => {
    phase += (47 * deep + 118 * Math.exp(-t * 34) + 900 * Math.exp(-t * 420)) / RATE;
    return Math.tanh(1.7 * Math.sin(TAU * phase)) * Math.exp(-t * 7.6) * Math.min(1, (0.42 - t) / 0.05);
  }, gain * 0.86);
};
export const clap = (track, at, gain = 1) => {
  const [f, g] = [new Filter().set(1750, 1.1), new Filter().set(5200, 0.8)];
  track.put(at, 0.34, (t) => {
    const burst = [0, 0.011, 0.021].reduce((sum, from) => sum + (t > from ? Math.exp(-(t - from) * 170) : 0), 0) * 0.5 + (t > 0.028 ? Math.exp(-(t - 0.028) * 21) : 0);
    f.run(noise());
    g.run(noise());
    return (f.band * 1.5 + g.band * 0.5) * burst;
  }, gain * 0.62);
};
export const hat = (track, at, gain = 1, long = 0.045, pan = 0.18) => {
  const f = new Filter().set(8600, 0.9);
  track.put(at, long * 5, (t) => {
    f.run(noise());
    return f.high * Math.exp(-t / long) * Math.min(1, t / 0.001);
  }, gain * 0.17, pan);
};
export const crash = (track, at, gain = 1, long = 1.7) => {
  const f = [new Filter().set(4300, 0.5), new Filter().set(5100, 0.5)];
  track.put(at, long * 1.6, (t) => {
    f[0].run(noise());
    f[1].run(noise());
    const level = Math.exp((-3.4 * t) / long) * Math.min(1, t / 0.002);
    return [f[0].high * level, f[1].high * level];
  }, gain * 0.17);
};
/** A deep hit that shakes a phone. */
export const boom = (track, at, gain = 1, long = 1.3) => {
  let phase = 0;
  const f = new Filter().set(900, 0.7);
  track.put(at, long * 1.4, (t) => {
    phase += (36 + 74 * Math.exp(-t * 9)) / RATE;
    const body = Math.tanh(2.4 * Math.sin(TAU * phase)) * Math.exp((-3.6 * t) / long);
    return body + f.run(noise()) * 1.3 * Math.exp(-t * 26);
  }, gain * 0.72);
};
/** Air that rises to a beat or falls after one. */
export const sweep = (track, from, to, { low = 300, high = 7500, gain = 1, falls = false, shape = 2 } = {}) => {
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
export const passBy = (track, middle, { gain = 1, from = 0.9, to = -0.9, wide = 0.34, tone = 92 } = {}) => {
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
export const pluck = (track, at, pitch, { gain = 1, pan = 0, open = 4200, long = 0.3 } = {}) => {
  const voices = [new Saw(pitch * 0.9965), new Saw(pitch * 1.0035), new Saw(pitch / 2)];
  const f = new Filter();
  track.put(at, long * 2.2, (t, i) => {
    if (i % 16 === 0) f.set(260 + open * Math.exp(-t * 15), 1.25);
    const v = voices[0].next() + voices[1].next() + 0.55 * voices[2].next();
    return f.run(v) * Math.exp((-3.2 * t) / long) * Math.min(1, t / 0.0015);
  }, gain * 0.2, pan);
};
/** A soft wooden bell, for taps and for the calm. */
export const bell = (track, at, pitch, { gain = 1, pan = 0, long = 0.9, hard = 1 } = {}) => {
  let [a, b] = [0, 0];
  track.put(at, long * 1.5, (t) => {
    b += (pitch * 3.99) / RATE;
    a += pitch / RATE;
    const knock = Math.sin(TAU * b) * 1.15 * hard * Math.exp(-t * 17);
    return (Math.sin(TAU * a + knock) + 0.22 * Math.sin(2 * TAU * a) * Math.exp(-t * 6)) * Math.exp((-4.2 * t) / long) * Math.min(1, t / 0.002);
  }, gain * 0.34, pan);
};
/** Many saws a little out of tune, which fill the room. */
export const chord = (track, from, to, names, { gain = 1, open = () => 2300, attack = 0.02, release = 0.16, q = 0.8 } = {}) => {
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
export const bass = (track, at, long, pitch, { gain = 1, open = 700, deep = 1 } = {}) => {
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

// ------------------------------------------------------------------ new for this film
const clipped = (at, long, edge) => Math.min(1, (long - at) / edge);
/** A marimba: a wooden bar, its overtone two octaves up, and the knock of the mallet. */
export const marimba = (track, at, pitch, { gain = 1, pan = 0, long } = {}) => {
  const ring = long ?? clamp(0.85 * (440 / pitch) ** 0.55, 0.16, 1.2);
  let [a, b, c] = [0, 0, 0];
  const f = new Filter().set(1500, 0.8);
  track.put(at, ring * 1.5, (t) => {
    a += pitch / RATE;
    b += (pitch * 3.94) / RATE;
    c += (pitch * 9.3) / RATE;
    f.run(noise());
    const v = Math.sin(TAU * a) * Math.exp((-4.4 * t) / ring) + 0.3 * Math.sin(TAU * b) * Math.exp(-t * 34) + (pitch < 1700 ? 0.1 * Math.sin(TAU * c) * Math.exp(-t * 90) : 0);
    return (v + f.band * 0.55 * Math.exp(-t * 240)) * Math.min(1, t / 0.0012) * clipped(t, ring * 1.5, 0.02);
  }, gain * 0.36, pan);
};
/** An electric piano: a tine that is struck and a tone that blooms, which moves slowly from side to side. */
export const tine = (track, at, pitch, { gain = 1, pan = 0, long = 1.1, hard = 1 } = {}) => {
  let [a, b] = [0, 0];
  const high = pitch * 14 < 11000 ? 14 : 7;
  track.put(at, long * 1.3, (t) => {
    a += pitch / RATE;
    b += (pitch * high) / RATE;
    const level = Math.exp((-2.7 * t) / long) * Math.min(1, t / 0.0025) * clipped(t, long * 1.3, 0.05);
    const v = (Math.sin(TAU * a + 0.85 * hard * Math.sin(TAU * a) * Math.exp(-t * 3.4)) + 0.42 * Math.sin(TAU * a + 0.5 * hard * Math.sin(TAU * b) * Math.exp(-t * 24))) * level;
    const moves = 0.15 * Math.sin(TAU * 4.6 * (at + t));
    return [v * (1 - pan * 0.6 + moves), v * (1 + pan * 0.6 - moves)];
  }, gain * 0.15);
};
/** A piano with felt between the hammer and its two strings: soft, near, and alone. */
export const felt = (track, at, pitch, { gain = 1, pan = 0, long = 2.4 } = {}) => {
  const parts = [1, 0.46, 0.2, 0.11, 0.05, 0.03].map((level, k) => ({ level, step: (pitch * (k + 1) * Math.sqrt(1 + 0.0004 * (k + 1) ** 2)) / RATE, dies: (1.5 + 1.15 * k) / (long * 0.55), p: 0, q: 0.13 * k }));
  const f = new Filter().set(700, 0.8);
  track.put(at, long * 1.25, (t) => {
    let [l, r] = [0, 0];
    for (const each of parts) {
      each.p += each.step * 1.0004;
      each.q += each.step * 0.9996;
      const level = each.level * Math.exp(-t * each.dies);
      l += Math.sin(TAU * each.p) * level;
      r += Math.sin(TAU * each.q) * level;
    }
    const knock = f.run(noise()) * 0.5 * Math.exp(-t * 55);
    const all = Math.min(1, t / 0.006) * clipped(t, long * 1.25, 0.2);
    return [(l * 0.7 + r * 0.3 + knock) * all * (1 - pan * 0.5), (r * 0.7 + l * 0.3 + knock) * all * (1 + pan * 0.5)];
  }, gain * 0.25);
};
/** Two fingers that snap. */
export const snap = (track, at, gain = 1, pan = 0) => {
  const [f, g] = [new Filter().set(2350, 2.4), new Filter().set(1300, 2.6)];
  track.put(at, 0.2, (t) => {
    f.run(noise());
    g.run(noise());
    return (f.band * 1.3 + g.band * 0.75) * (0.4 * Math.exp(-t * 300) + (t > 0.007 ? Math.exp(-(t - 0.007) * 80) : 0));
  }, gain * 0.62, pan);
};
/** Small grains that are shaken forwards and back. */
export const shaker = (track, at, gain = 1, long = 0.07, pan = -0.25) => {
  const f = new Filter().set(6400, 0.7);
  track.put(at, long * 2, (t) => {
    f.run(noise());
    return f.high * Math.min(1, t / (long * 0.45)) * Math.exp(-Math.max(0, t - long * 0.45) / (long * 0.3));
  }, gain * 0.13, pan);
};
/** A large drum with a tone. */
export const tom = (track, at, pitch, gain = 1, pan = 0) => {
  let phase = 0;
  const f = new Filter().set(1100, 0.8);
  track.put(at, 0.62, (t) => {
    phase += (pitch * (1 + 0.9 * Math.exp(-t * 30))) / RATE;
    return (Math.tanh(1.5 * Math.sin(TAU * phase)) * Math.exp(-t * 6.4) + f.run(noise()) * 0.8 * Math.exp(-t * 70)) * clipped(t, 0.62, 0.05);
  }, gain * 0.6, pan);
};
/** A bubble that bursts: a tone that hurries upwards. */
export const pop = (track, at, pitch, { gain = 1, pan = 0, long = 0.085 } = {}) => {
  let phase = 0;
  track.put(at, long * 1.6, (t) => {
    phase += (pitch * (1 + 1.1 * (1 - Math.exp(-t * 34)))) / RATE;
    return Math.sin(TAU * phase) * Math.exp((-3.2 * t) / long) * Math.min(1, t / 0.0015) * clipped(t, long * 1.6, 0.01);
  }, gain * 0.5, pan);
};
/** A dry knock of wood, for what clicks into its place. */
export const knock = (track, at, pitch, { gain = 1, pan = 0 } = {}) => {
  const [f, g] = [new Filter().set(pitch, 9), new Filter().set(pitch * 2.63, 7)];
  let phase = 0;
  track.put(at, 0.16, (t) => {
    const v = noise() * Math.exp(-t * 700) * 6;
    f.run(v);
    g.run(v);
    phase += pitch / RATE;
    return (f.band * 0.9 + g.band * 0.5 + 0.5 * Math.sin(TAU * phase) * Math.exp(-t * 62)) * clipped(t, 0.16, 0.02);
  }, gain * 0.55, pan);
};
/** A sheet of paper that is turned or folded out. */
export const paper = (track, from, long, { gain = 1, pan = 0, to = pan, low = 1300, high = 5200 } = {}) => {
  const [f, g] = [new Filter(), new Filter().set(7600, 0.7)];
  let rough = 0;
  track.put(from, long, (t, i) => {
    const p = t / long;
    if (i % 32 === 0) f.set(low + (high - low) * Math.sin(Math.PI * p) ** 0.8, 0.9);
    if (random() < 0.004) rough = 0.4 + 0.9 * random();
    rough *= 0.998;
    const v = noise();
    f.run(v);
    g.run(v);
    const level = Math.sin(Math.PI * p ** 0.7) ** 1.3 * (0.45 + rough);
    const side = mix(pan, to, p);
    const out = (f.band + 0.3 * g.high * rough) * level;
    return [out * (1 - side * 0.7), out * (1 + side * 0.7)];
  }, gain * 0.36);
};
/** Somebody who whistles the tune: one breath over many notes, which glides between them. */
export const whistle = (track, notes, { gain = 1, pan = 0 } = {}) => {
  const from = notes[0][0];
  const long = notes.at(-1)[0] + notes.at(-1)[1] - from + 0.12;
  const f = new Filter();
  let [phase, now, k] = [0, notes[0][2], 0];
  track.put(from, long, (t, i) => {
    while (k + 1 < notes.length && from + t >= notes[k + 1][0]) k += 1;
    const [start, lasts, pitch] = notes[k];
    const own = from + t - start;
    now += (pitch - now) * 0.0011;
    const wobble = 1 + 0.006 * Math.sin(TAU * 5.6 * t) * part(own, 0.14, 0.42);
    phase += (now * wobble) / RATE;
    if (i % 32 === 0) f.set(now * 1.02, 7);
    f.run(noise());
    const level = Math.min(1, own / 0.028) ** 0.7 * (own > lasts ? Math.exp(-(own - lasts) * 30) : 1) * (0.86 + 0.14 * Math.exp(-own * 7));
    return (Math.sin(TAU * phase) + 0.07 * Math.sin(2 * TAU * phase) + 0.03 * Math.sin(3 * TAU * phase) + f.band * 0.16) * level;
  }, gain * 0.22, pan);
};
/** Many voices that sing "ah": saws through the three tones of a mouth. */
export const choir = (track, from, to, names, { gain = 1, attack = 0.25, release = 0.5, mouth = [[760, 5, 1], [1180, 7, 0.62], [2750, 8, 0.26]] } = {}) => {
  const long = to - from + release;
  const voices = names.flatMap((name, n) => [-0.09, 0.02, 0.1].map((off, i) => ({ saw: new Saw(note(name) * 2 ** (off / 12)), side: ((i + n) % 2 ? 1 : -1) * 0.5, wave: random() * TAU, fast: 4.6 + 1.3 * random() })));
  const f = [0, 1].map(() => mouth.map(([pitch, q]) => new Filter().set(pitch, q)));
  track.put(from, long, (t) => {
    let [l, r] = [0, 0];
    for (const each of voices) {
      const v = each.saw.next(1 + 0.0032 * Math.sin(TAU * each.fast * t + each.wave));
      l += v * (1 - each.side);
      r += v * (1 + each.side);
    }
    const level = Math.min(1, t / attack) * Math.min(1, (long - t) / release);
    let [x, y] = [0, 0];
    mouth.forEach(([, , loud], k) => {
      f[0][k].run(l);
      f[1][k].run(r);
      x += f[0][k].band * loud;
      y += f[1][k].band * loud;
    });
    return [x * level, y * level];
  }, (gain * 0.12) / Math.sqrt(voices.length / 3));
};
/** Writes a track as sound: 48 000 values a second, 16 bits. */
export const write = (track, file, seconds) => {
  const count = Math.round(seconds * RATE);
  const out = Buffer.alloc(44 + count * 4);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + count * 4, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(count * 4, 40);
  for (let i = 0; i < count; i += 1) {
    const dither = (random() - random()) * 0.5;
    out.writeInt16LE(Math.round(clamp(track.l[i], -1, 1) * 32700 + dither), 44 + i * 4);
    out.writeInt16LE(Math.round(clamp(track.r[i], -1, 1) * 32700 + dither), 46 + i * 4);
  }
  writeFileSync(file, out);
};
