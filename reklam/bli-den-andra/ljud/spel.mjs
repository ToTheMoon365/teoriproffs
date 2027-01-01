// What both films play on: the time, the tracks, the chords, the bars, the opening and the mix.
// 112.5 beats a minute: a beat is 32 pictures of 60 a second, a bar 128 and a step (a sixteenth) 8.
import { readFileSync } from 'node:fs';
import { Track, Filter, Saw, RATE, TAU, bass, bell, boom, choir, chord, clap, crash, echo, felt, filtered, hall, hat, kick, knock, marimba, noise, note, paper, part, passBy, pluck, pop, shaker, snap, sweep, tine, tom, whistle, write } from './klang.mjs';

export const F = (frame) => frame / 60;
/** The time of a step in a bar. Every second sixteenth comes a little late, so that it swings. */
export const at = (bar, step = 0) => (bar * 128 + step * 8 + (Number.isInteger(step) && step % 2 ? 0.55 : 0)) / 60;
export const STEP = 8 / 60;
export const [drums, low, keys, air, wet, taps] = Array.from({ length: 6 }, () => new Track());
const kicks = [];
/** A kick, and how much everything else makes room for it. */
export const thump = (time, gain = 1, deep = 0.7) => {
  kick(drums, time, gain);
  kicks.push([time, deep]);
};
const { falls } = JSON.parse(readFileSync(new URL('../bygg/fall.json', import.meta.url)));

// ================================================================== the chords and what is played on them
export const chords = {
  G: { bass: 'G1', fifth: 'D2', pad: ['G3', 'B3', 'D4', 'F#4'], top: ['D4', 'F#4', 'A4', 'B4'], run: ['B4', 'D5', 'F#5', 'A5'] },
  A: { bass: 'A1', fifth: 'E2', pad: ['A3', 'C#4', 'E4', 'B4'], top: ['C#4', 'E4', 'A4', 'B4'], run: ['A4', 'C#5', 'E5', 'B5'] },
  Fsm: { bass: 'F#1', fifth: 'C#2', pad: ['F#3', 'A3', 'C#4', 'E4'], top: ['C#4', 'E4', 'F#4', 'A4'], run: ['A4', 'C#5', 'E5', 'F#5'] },
  Bm: { bass: 'B1', fifth: 'F#2', pad: ['F#3', 'B3', 'D4', 'A4'], top: ['D4', 'F#4', 'A4', 'B4'], run: ['B4', 'D5', 'F#5', 'A5'] },
  Em: { bass: 'E2', fifth: 'B2', pad: ['G3', 'B3', 'D4', 'F#4'], top: ['D4', 'E4', 'G4', 'B4'], run: ['B4', 'D5', 'E5', 'G5'] },
  As: { bass: 'A1', fifth: 'E2', pad: ['G3', 'A3', 'D4', 'E4'], top: ['D4', 'E4', 'G4', 'A4'], run: ['A4', 'D5', 'E5', 'G5'] },
  D: { bass: 'D2', fifth: 'A2', pad: ['F#3', 'A3', 'D4', 'E4'], top: ['D4', 'F#4', 'A4', 'D5'], run: ['A4', 'D5', 'F#5', 'A5'] },
};
/** One bar of drums. `from` and `to` are the steps between which they play. */
export const beats = (bar, { from = 0, to = 16, gain = 1, claps = [4, 12], open = 1, shake = 1, kick4 = [0, 4, 8, 12] } = {}) => {
  const inside = (step) => step >= from && step < to;
  for (const step of kick4) if (inside(step)) thump(at(bar, step), gain, 0.72);
  for (const step of claps) {
    if (!inside(step)) continue;
    clap(drums, at(bar, step), 0.8 * gain);
    snap(drums, at(bar, step), 0.5 * gain, -0.15);
  }
  for (const step of [2, 6, 10, 14]) if (inside(step)) hat(drums, at(bar, step), 0.95 * open * gain, 0.08, -0.12);
  for (let k = from; k < to; k += 1) {
    hat(drums, at(bar, k), (k % 4 === 0 ? 0.24 : k % 2 ? 0.42 : 0.3) * gain, 0.02, k % 2 ? 0.35 : -0.3);
    if (shake) shaker(drums, at(bar, k), (k % 4 === 2 ? 1 : k % 2 ? 0.55 : 0.75) * shake * gain, 0.06);
  }
};
/** The bass of a bar: it leaves room for the kick and answers it. */
export const walks = (bar, each, { from = 0, to = 16, gain = 1, open = 760 } = {}) => {
  const root = note(each.bass);
  for (const [step, long, pitch] of [[0, 2.3, root], [3, 1.6, root], [6, 1.5, root * 2], [7.5, 1.9, root], [10, 1.7, root], [12, 0.8, root], [13, 0.9, note(each.fifth)], [14, 1.6, root * 2]]) {
    if (step >= from && step < to) bass(low, at(bar, step), long * STEP, pitch, { gain: 0.92 * gain, open });
  }
};
/** The electric piano in three, three and two; and the saws, when it is to be large. */
export const stabs = (bar, each, { from = 0, to = 16, gain = 1, saws = 0, steps = [0, 3, 6, 8, 11, 14] } = {}) => {
  steps.forEach((step, k) => {
    if (step < from || step >= to) return;
    each.pad.forEach((name, n) => tine(keys, at(bar, step) + n * 0.004, note(name), { gain: (k % 3 === 0 ? 0.9 : 0.68) * gain, pan: n % 2 ? 0.4 : -0.4, long: k % 3 === 2 ? 0.45 : 0.62 }));
    if (saws) chord(keys, at(bar, step), at(bar, step) + 0.17, each.top, { gain: 0.8 * saws * gain, open: (t) => 1300 + 4200 * Math.exp(-(t - at(bar, step)) * 9), attack: 0.004, release: 0.13 });
  });
};
/** A bed under the bar. */
export const bed = (bar, each, { gain = 0.4, open = 1400, long = 15.6 } = {}) => chord(keys, at(bar), at(bar) + long * STEP, each.pad.slice(1), { gain, open: typeof open === 'number' ? () => open : open, attack: 0.02, release: 0.08 });
export const turn = [0, 2, 1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 0, 3, 2, 1];
/** Sixteenths over the chord, on wood. */
export const runs = (bar, each, { from = 0, to = 16, gain = 0.42, up = 1, tool = marimba } = {}) => {
  for (let k = from; k < to; k += 1) tool(keys, at(bar, k), note(each.run[turn[k]]) * up, { gain: gain * (k % 4 === 0 ? 1.15 : k % 2 ? 0.8 : 0.95), pan: k % 2 ? 0.55 : -0.55 });
};
export const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** The next tone of a chord below a note, for a second voice. */
export const under = (name, each) => {
  const own = [...each.pad, ...each.top].map((one) => one.slice(0, -1));
  const here = names.indexOf(name.slice(0, -1)) + 12 * Number(name.at(-1));
  for (let k = 3; k < 12; k += 1) if (own.includes(names[(here - k) % 12])) return names[(here - k) % 12] + Math.floor((here - k) / 12);
  return name;
};
export const lower = (name) => name.slice(0, -1) + (Number(name.at(-1)) - 1);
/** Sings a line of the tune: [step, tone, how many steps]. */
export const sing = (bar, line, each, { gain = 1, large = 0, whistles = 0 } = {}) => {
  for (const [step, name, long] of line) {
    const [time, lasts] = [at(bar, step), long * STEP];
    bell(wet, time, note(name), { gain: 0.5 * gain, long: lasts + 0.5, hard: 0.75 });
    pluck(keys, time, note(name), { gain: 0.52 * gain, open: 6200, long: lasts + 0.1 });
    marimba(keys, time, note(name), { gain: 0.38 * gain });
    if (!large) continue;
    const second = under(name, each);
    chord(keys, time, time + lasts * 0.9, [lower(name), lower(second)], { gain: 0.62 * large * gain, open: () => 4400, attack: 0.006, release: 0.1 });
    pluck(keys, time, note(second), { gain: 0.24 * large * gain, open: 4400, long: lasts + 0.1, pan: 0.3 });
    bell(wet, time, 2 * note(name), { gain: 0.12 * large * gain, long: lasts + 0.4, hard: 0.4, pan: -0.25 });
  }
  if (whistles) whistle(wet, line.map(([step, name, long]) => [at(bar, step), long * STEP * 0.96, note(name)]), { gain: whistles * gain, pan: 0.08 });
};
export const tune = {
  G: [[0, 'D5', 2], [2, 'E5', 2], [4, 'F#5', 5.5], [10, 'A5', 2], [12, 'F#5', 3.5]],
  A: [[0, 'E5', 3], [3, 'D5', 3], [6, 'E5', 5.5], [12, 'C#5', 2], [14, 'D5', 2]],
  Fsm: [[0, 'C#5', 2], [2, 'E5', 2], [4, 'A5', 5.5], [10, 'F#5', 2], [12, 'E5', 3.5]],
  Bm: [[0, 'D5', 3], [3, 'E5', 3], [6, 'F#5', 7], [14, 'A4', 1], [15, 'B4', 1]],
};
export const higher = {
  G: [[0, 'D5', 2], [2, 'E5', 2], [4, 'F#5', 5.5], [10, 'B5', 2], [12, 'A5', 3.5]],
  A: [[0, 'A5', 3], [3, 'F#5', 3], [6, 'E5', 5.5], [12, 'E5', 2], [14, 'F#5', 2]],
  Fsm: [[0, 'A5', 4], [4, 'C#6', 5.5], [10, 'B5', 2], [12, 'A5', 3.5]],
  Bm: [[0, 'F#5', 3], [3, 'A5', 3], [6, 'B5', 7], [14, 'A5', 1], [15, 'B5', 1]],
};
/** A tap: a small knock and a tone. */
export const tap = (time, name, gain = 1, pan = 0) => {
  knock(taps, time, 980, { gain: 0.5 * gain, pan });
  bell(taps, time, note(name), { gain: 0.8 * gain, long: 0.55, hard: 1.3, pan });
};
export const fill = (bar, steps, tones, gain = 0.8) => steps.forEach((step, k) => tom(drums, at(bar, step), note(tones[k % tones.length]), gain * (0.8 + 0.07 * k), k % 2 ? 0.35 : -0.35));

// ================================================================== the opening: every second one falls
export const opening = () => {
  boom(air, F(10), 0.85, 1.1);
  for (let k = 0; k < 6; k += 1) if (k < 5) thump(F(k * 32), 0.3 + 0.07 * k, 0.2);
  chord(keys, 0, F(178), ['B2', 'F#3', 'B3', 'D4'], { gain: 0.34, open: (t) => 240 + 1500 * part(t, 0, 2.9) ** 1.7, attack: 0.25, release: 0.05 });
  bass(low, 0, F(178), note('B1'), { gain: 0.34, open: 120 });
  for (let k = 0; k < 22; k += 1) {
    const grows = k / 21;
    pluck(keys, at(0, k), note(['B3', 'B3', 'F#3', 'B3', 'D4', 'B3', 'F#3', 'A3'][k % 8]), { gain: 0.24 + 0.26 * grows, open: 420 + 2600 * grows ** 1.4, long: 0.14, pan: k % 2 ? 0.45 : -0.45 });
    if (k > 3) knock(taps, at(0, k), k % 4 === 0 ? 1750 : 1290, { gain: 0.15 + 0.2 * grows, pan: k % 2 ? 0.3 : -0.3 });
    if (k > 7) hat(drums, at(0, k), 0.25 + 0.5 * grows, 0.02, k % 2 ? 0.3 : -0.25);
  }
  // A tone that does not let go, and its neighbour.
  for (const [name, side] of [['F#5', -0.5], ['G5', 0.5]]) {
    const saw = new Saw(note(name));
    const f = new Filter();
    keys.put(F(56), F(122), (t, i) => {
      if (i % 24 === 0) f.set(500 + 1500 * t, 1.1);
      return f.run(saw.next()) * part(t, 0, 1.9) ** 1.6 * Math.min(1, (F(122) - t) / 0.03) * (0.75 + 0.25 * Math.sin(TAU * 7 * t));
    }, 0.07, side);
  }
  const down = ['B5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'F#4', 'E4', 'D4', 'B3', 'A3', 'F#3', 'E3', 'D3', 'B2'];
  falls.forEach(([frame, i], k) => {
    const pan = Math.max(-0.9, Math.min(0.9, i / 5.5));
    if (k < 5) {
      tom(drums, F(frame), note(['F#2', 'E2', 'D2', 'E2', 'D2'][k]), 0.95, pan * 0.6);
      knock(taps, F(frame), 430, { gain: 0.6, pan });
      marimba(wet, F(frame), note(['F#4', 'E4', 'D4', 'E4', 'D4'][k]), { gain: 0.5, pan });
      sweep(air, F(frame + 1), F(frame + 30), { low: 170, high: 2700, gain: 0.5, falls: true, shape: 1.1 });
    } else if (frame < 144) {
      marimba(wet, F(frame), note(down[(k * 3) % 16]), { gain: 0.5, pan, long: 0.35 });
      knock(taps, F(frame), 380 + 23 * (k % 11), { gain: 0.34, pan });
    } else {
      const last = k - (falls.length - 4);
      tom(drums, F(frame), note(['E2', 'D2', 'C#2', 'B1'][last]), 1.1, pan * 0.8);
      marimba(wet, F(frame), note(['E4', 'D4', 'C#4', 'B3'][last]), { gain: 0.75, pan });
      clap(drums, F(frame), 0.3 + 0.08 * last);
    }
  });
  sweep(air, F(88), F(150), { low: 220, high: 3400, gain: 0.9, falls: true, shape: 0.9 });
  boom(air, F(136), 0.55, 0.8);
  boom(air, F(168), 1, 1.5);
  boom(wet, F(168), 0.3, 0.8);
  // The hatches close, and those who are left drive away.
  for (const [late, pitch, pan] of [[0, 300, -0.5], [1.2, 265, 0.5], [2, 345, 0]]) knock(wet, F(192 + late), pitch, { gain: 0.9, pan });
  clap(wet, F(193), 0.22);
  [[212, -0.2, -0.95, 128], [217, 0.2, 0.95, 141], [224, -0.1, -0.9, 117], [231, 0.1, 0.9, 150]].forEach(([frame, from, to, tone]) => passBy(air, F(frame), { gain: 0.34, from, to, wide: 0.13, tone }));
};

// ================================================================== the mix
/** Mixes the tracks and writes them: how long it is in seconds, and how loud the whole is, in decibels at a picture. */
export const finish = (file, end, loudness) => {
  const duck = (t, most) => {
    let level = 1;
    for (const [time, deep] of kicks) {
      const d = t - time;
      if (d >= -0.004 && d < 0.34) level = Math.min(level, 1 - most * deep * (1 - Math.max(0, d) / 0.34) ** 1.6);
    }
    return level;
  };
  const curve = (most) => {
    const table = Float32Array.from({ length: Math.ceil(end * 1000) + 2000 }, (_, i) => duck(i / 1000, most));
    return (t) => table[Math.min(table.length - 1, Math.round(t * 1000))];
  };
  const [ducksKeys, ducksLow] = [curve(0.95), curve(1)];
  filtered(keys, 'high', 170, 0.7);
  keys.add(echo(keys, 3 * STEP, 0.38), 0.26).each((x, t) => x * ducksKeys(t));
  low.each((x, t) => x * ducksLow(t));
  filtered(air, 'high', 30, 0.7);
  const send = new Track().add(keys, 0.26).add(wet, 1).add(taps, 0.35).add(air, 0.12);
  {
    const claps = drums.copy();
    filtered(claps, 'high', 900, 0.7);
    send.add(claps, 0.14);
  }
  const room = hall(send, 2);
  const LEVEL = { drums: 0.92, low: 0.8, keys: 0.86, wet: 0.56, room: 0.56, air: 0.72, taps: 0.8, ...JSON.parse(process.env.LEVEL ?? '{}') };
  const all = new Track().add(drums, LEVEL.drums).add(low, LEVEL.low).add(keys, LEVEL.keys).add(wet, LEVEL.wet).add(room, LEVEL.room).add(air, LEVEL.air).add(taps, LEVEL.taps);
  if (process.env.PARTS) for (const [name, track] of Object.entries({ drums, low, keys, wet, room, air, taps })) write(track.copy().each((x) => x * LEVEL[name] * 0.5), new URL(`del-${name}.wav`, import.meta.url), end);
  filtered(all, 'high', 27, 0.7);
  // How loud the whole is, in decibels at a picture: it is quiet before it lands, and it breathes in before the phone.
  const loud = (t) => {
    const f = t * 60;
    let k = 0;
    while (k + 2 < loudness.length && f >= loudness[k + 1][0]) k += 1;
    const [[a, x], [b, y]] = [loudness[k], loudness[k + 1]];
    return 10 ** ((x + (y - x) * Math.min(1, Math.max(0, (f - a) / (b - a)))) / 20);
  };
  all.each((x, t) => x * loud(t));
  let top = 0;
  all.each((x) => ((top = Math.max(top, Math.abs(x))), x));
  const gain = Number(process.env.GAIN ?? 0.78);
  all.each((x, t) => 0.94 * Math.tanh(1.12 * gain * x) * Math.min(1, t / 0.004) * (1 - part(t, end - 0.55, end - 0.02) ** 2));
  write(all, new URL(file, import.meta.url), end);
  console.log(`${file}, the highest value before the ceiling ${top.toFixed(2)}`);
};
