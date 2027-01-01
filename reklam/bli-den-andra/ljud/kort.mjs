// The music of the short film for TikTok, Instagram and Facebook: node kort.mjs → kort.wav
// The same tune and instruments as the long one, in nine bars: it falls, it lands on G, and it goes G A F#m Bm A Em A home to D.
import { Filter, bass, bell, boom, choir, chord, clap, crash, felt, hat, knock, marimba, noise, note, paper, part, passBy, pluck, pop, snap, sweep, tom, Saw } from './klang.mjs';
import { F, at, STEP, drums, low, keys, air, wet, taps, thump, chords, beats, walks, stabs, bed, runs, sing, tune, tap, fill, opening, finish } from './spel.mjs';

const END = 1184;
// ================================================================== bars 0 and 1: every second one falls
opening();

// ================================================================== bar 2: one of them may fall on. The tune alone, and at once the fall.
chord(keys, F(240), F(318), ['G3', 'D4', 'F#4', 'A4'], { gain: 0.34, open: (t) => 320 + 1900 * part(t, F(240), F(318)), attack: 0.9, release: 0.1 });
choir(wet, F(250), F(316), ['B3', 'D4', 'F#4'], { gain: 0.26, attack: 0.6, release: 0.3 });
bass(low, F(256), F(62), note('G1'), { gain: 0.34, open: 130 });
knock(taps, F(256), 520, { gain: 0.7 });
pop(taps, F(257), note('D5'), { gain: 0.5 });
sweep(air, F(254), F(300), { low: 380, high: 5200, gain: 0.4, falls: true, shape: 0.8 });
['F#6', 'A6', 'D7', 'B6', 'F#6'].forEach((name, k) => bell(wet, F(262 + 5 * k), note(name), { gain: 0.1, long: 0.9, hard: 0.3, pan: k % 2 ? 0.6 : -0.6 }));
for (const [step, name, gain] of [[0, 'D5', 0.95], [2, 'E5', 0.9], [4, 'F#5', 1.05]]) felt(wet, at(2, step), note(name), { gain, long: 1.6 });
for (const [step, name] of [[0, 'G3'], [4, 'D4']]) felt(wet, at(2, step), note(name), { gain: 0.5, long: 1.4, pan: -0.3 });
for (const step of [0, 4]) thump(at(2, step), 0.2 + 0.02 * step, 0.12);
{
  const f = [new Filter(), new Filter()];
  air.put(F(316), F(68), (t, i) => {
    if (i % 32 === 0) f.forEach((each, k) => each.set(560 + 1100 * part(t, 0, 1.1) + 190 * Math.sin(3.6 * t + 2 * k), 1.5));
    const level = part(t, 0, 0.2) * (0.5 + 0.5 * part(t, 0, 1)) * Math.min(1, (F(68) - t) / 0.05);
    f[0].run(noise());
    f[1].run(noise());
    return [f[0].band * level, f[1].band * level];
  }, 0.27);
}
sweep(air, F(310), F(346), { low: 210, high: 4200, gain: 0.95, falls: true, shape: 1 });
boom(air, F(320), 0.5, 0.6);
chord(keys, F(320), F(378), ['A3', 'D4', 'E4', 'B4'], { gain: 0.6, open: (t) => 700 + 5600 * part(t, F(320), F(378)) ** 1.7, attack: 0.03, release: 0.015 });
for (let k = 8; k < 15; k += 1) {
  const grows = 2 * (k - 8);
  bass(low, at(2, k), STEP * 0.85, note(k % 4 === 3 ? 'A2' : 'A1'), { gain: 0.36 + 0.03 * grows, open: 180 + 60 * grows });
  pluck(keys, at(2, k), note(['A4', 'D5', 'E5', 'A5', 'B4', 'E5', 'A5', 'B5'][k % 8]), { gain: 0.26 + 0.026 * grows, pan: k % 2 ? 0.5 : -0.5, open: 1000 + 320 * grows, long: 0.22 });
  hat(drums, at(2, k), 0.24 + 0.045 * grows, 0.022, k % 2 ? 0.3 : -0.3);
}
for (const [step, gain] of [[8, 0.6], [10, 0.7], [12, 0.75], [13, 0.72], [14, 0.8]]) thump(at(2, step), gain, 0.4);
for (let k = 0; k < 18; k += 1) {
  const step = k < 6 ? 8 + k * 0.75 : 12.5 + (k - 6) * 0.2;
  if (step < 14.9) clap(drums, at(2, step), 0.14 + 0.024 * k);
}
sweep(air, F(318), F(378), { low: 250, high: 10800, gain: 1.15, shape: 2 });
{
  const saws = [new Saw(1), new Saw(1.006)];
  const f = new Filter();
  const long = F(376) - F(322);
  keys.put(F(322), long, (t, i) => {
    const p = t / long;
    if (i % 24 === 0) f.set(700 + 4200 * p * p, 1.2);
    return f.run(saws[0].next(note('A3') * 2 ** p) + saws[1].next(note('A3') * 2 ** p)) * p * 0.5 * Math.min(1, (long - t) / 0.02);
  }, 0.24);
}
sweep(air, F(371), F(384), { low: 900, high: 9500, gain: 0.7, shape: 1 });

// ================================================================== bars 3 to 5: it lands, and then a new world on every other beat
const WORLDS = [416, 480, 544, 608, 672, 736];
boom(air, F(384), 1, 1.2);
crash(drums, F(384), 1.05, 1.7);
tom(drums, F(384), note('G1'), 0.9);
for (const [bar, name] of [[3, 'G'], [4, 'A']]) {
  beats(bar, { shake: 1.2 });
  walks(bar, chords[name]);
  stabs(bar, chords[name], { saws: 0.7 });
  bed(bar, chords[name], { gain: 0.34 });
  runs(bar, chords[name], { gain: 0.36 });
  sing(bar, tune[name], chords[name], { gain: 1.04, large: 0.4 });
}
beats(5, { shake: 1.3 });
beats(6, { to: 3, shake: 1.3 });
walks(6, chords.A, { to: 3 });
stabs(6, chords.A, { to: 3, saws: 0.9 });
runs(6, chords.A, { to: 3, gain: 0.36 });
for (const [name, from, to] of [['Fsm', 0, 8], ['Bm', 8, 16]]) {
  walks(5, chords[name], { from, to });
  stabs(5, chords[name], { from, to, saws: 0.9 });
  runs(5, chords[name], { from, to, gain: 0.36 });
}
bed(5, chords.Fsm, { gain: 0.36, open: 1700, long: 15.6 });
sing(5, [[0, 'C#5', 2], [2, 'E5', 2], [4, 'A5', 3.5]], chords.Fsm, { gain: 1.04, large: 0.6 });
sing(5, [[8, 'B5', 2], [10, 'A5', 2], [12, 'B5', 3.5]], chords.Bm, { gain: 1.04, large: 0.7 });
sing(6, [[0, 'C#6', 2.6]], chords.A, { gain: 1.04, large: 0.7 });
// The road rushes from one world to the next, and is there on the beat.
WORLDS.forEach((frame, k) => {
  sweep(air, F(frame - 17), F(frame + 2), { low: 320, high: 8200, gain: 0.95, shape: 1.7 });
  passBy(air, F(frame - 5), { gain: 0.5, from: k % 2 ? 0.8 : -0.8, to: k % 2 ? -0.8 : 0.8, wide: 0.1, tone: 96 + 9 * k });
  knock(taps, F(frame), 300 + 40 * k, { gain: 0.55, pan: k % 2 ? 0.25 : -0.25 });
});
// The book, and a crossing that gets up from its page.
paper(air, F(405), F(24), { gain: 1.1, pan: 0.6, to: -0.5 });
for (const [k, name] of ['D5', 'F#5', 'A5'].entries()) marimba(wet, F(424 + 4 * k), note(name), { gain: 0.5, pan: 0.3 * (k - 1) });
// All the signs turn in a wave, and one comes up to you.
for (let k = 0; k < 20; k += 1) {
  const p = k / 19;
  knock(taps, F(482 + 30 * p), 900 + 1500 * p + 160 * ((k * 7) % 5), { gain: 0.2 + 0.12 * Math.sin(Math.PI * p), pan: 1.5 * p - 0.75 });
  hat(taps, F(482.5 + 30 * p), 0.4, 0.008, 1.5 * p - 0.75);
}
for (const [name, gain, pan] of [['E6', 0.4, 0], ['C#6', 0.32, 0.3]]) bell(wet, F(514), note(name), { gain, long: 1, hard: 0.5, pan });
// The right answer.
tap(F(562), 'E6', 0.8);
for (const [name, gain, pan] of [['A5', 0.8, 0], ['C#6', 0.7, 0.2], ['E6', 0.45, -0.3]]) bell(wet, F(562), note(name), { gain, long: 1.2, hard: 0.8, pan });
// Fifty minutes go round, and it rings.
for (let k = 0; k < 12; k += 1) knock(taps, F(608 + 4 * k), k % 2 ? 1420 : 2050, { gain: 0.34 + 0.012 * k, pan: k % 2 ? 0.4 : -0.4 });
for (let k = 0; k < 5; k += 1) bell(wet, F(656 + 2.6 * k), note(k % 2 ? 'A6' : 'F#6'), { gain: 0.24 * (1 - k * 0.07), long: 0.4, hard: 1.1, pan: k % 2 ? 0.25 : -0.25 });
// Who drives first? One, two.
for (const [frame, name, pan] of [[670, 'E5', 0.35], [676, 'A5', -0.1]]) {
  pop(taps, F(frame), note(name), { gain: 0.6, pan });
  bell(taps, F(frame), note(name) * 2, { gain: 0.35, long: 0.5, pan });
}
passBy(air, F(686), { gain: 0.55, from: 0.8, to: -0.8, wide: 0.15, tone: 104 });
passBy(air, F(712), { gain: 0.55, from: -0.2, to: 0.7, wide: 0.15, tone: 88 });
// On the map the road is drawn behind the car, and the signs that it met get up.
paper(air, F(732), F(20), { gain: 1, pan: -0.5, to: 0.5, low: 1100 });
for (const [frame, name, pan] of [[744, 'A5', 0.4], [758, 'C#6', 0], [772, 'E6', -0.35]]) {
  pop(taps, F(frame), note(name) / 2, { gain: 0.5, pan });
  marimba(wet, F(frame), note(name), { gain: 0.5, pan });
}
// One sign after the other locks, and the music holds its breath while the phone falls.
sweep(air, F(780), F(796), { low: 320, high: 9000, gain: 0.95, shape: 1.6 });
['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'].forEach((name, k) => {
  const time = F(793 + 2.6 * k);
  knock(taps, time, 260 + 34 * k, { gain: 0.8, pan: k % 2 ? 0.35 : -0.35 });
  knock(taps, time + 0.01, 900 + 90 * k, { gain: 0.42, pan: k % 2 ? 0.35 : -0.35 });
  marimba(wet, time, note(name), { gain: 0.5, pan: k % 2 ? 0.3 : -0.3 });
});
sweep(air, F(806), F(831), { low: 240, high: 5200, gain: 0.85, falls: true, shape: 0.8 });

// ================================================================== bar 6 and a half: it was an app all along. Its pages turn three steps apart, across the beat.
boom(air, F(832), 0.66, 0.6);
knock(taps, F(832), 205, { gain: 1.25 });
knock(taps, F(768.6), 1180, { gain: 0.7 });
beats(6.5, { open: 0.6, shake: 0.8, to: 14, kick4: [0, 4, 8, 12, 14] });
for (const [step, each] of [[0, chords.Em], [8, chords.As]]) {
  for (const [late, long, up] of [[0, 2.3, 1], [3, 1.6, 1], [6, 1.5, each === chords.Em ? 1 : 2]]) bass(low, at(6.5, step + late), long * STEP, note(each.bass) * up, { gain: 0.9, open: 760 });
  runs(6.5, each, { from: step, to: Math.min(14, step + 8), gain: 0.42 });
}
stabs(6.5, chords.Em, { steps: [2, 5], saws: 0.7 });
stabs(6.5, chords.As, { steps: [8, 11], saws: 0.7 });
bed(6.5, chords.Em, { gain: 0.26, open: (t) => 1200 + 3600 * part(t, at(6.5), at(7.5)) ** 2 });
sing(6.5, [[2, 'B5', 2.7], [5, 'A5', 2.7]], chords.Em, { gain: 1, large: 0.35 });
sing(6.5, [[8, 'G5', 2.7], [11, 'E5', 2.4]], chords.As, { gain: 1, large: 0.35 });
[848, 872, 896, 920].forEach((frame, k) => {
  sweep(air, F(frame - 7), F(frame + 6), { low: 800, high: 6200, gain: 0.55, shape: 0.7 });
  knock(taps, F(frame), 1500, { gain: 0.36, pan: k % 2 ? 0.4 : -0.4 });
});
for (const [name, gain] of [['B5', 0.45], ['F#6', 0.4]]) bell(wet, F(882), note(name), { gain, long: 0.7, hard: 0.8 });
knock(taps, F(944), 640, { gain: 0.9 });
pop(taps, F(944), note('A5'), { gain: 0.6 });
sweep(air, F(924), F(959), { low: 300, high: 9800, gain: 1, shape: 1.9 });
for (let k = 0; k < 10; k += 1) clap(drums, at(6.5, 12 + k * 0.36), 0.1 + 0.03 * k);

// ================================================================== bars 7 and 8, and a half: the logo. Home: D.
boom(air, F(960), 1, 1.5);
crash(drums, F(960), 1, 1.9);
for (let k = 0; k < 4; k += 1) thump(at(7.5, 4 * k), k ? 0.6 : 1, 0.45);
for (const step of [4, 12]) snap(wet, at(7.5, step), 0.45);
chord(keys, at(7.5), at(7.5, 8) - 0.02, ['D3', 'A3', 'D4', 'F#4', 'A4', 'E5'], { gain: 0.82, open: (t) => 1000 + 3800 * Math.exp(-(t - at(7.5)) * 1.5), attack: 0.004, release: 0.12 });
chord(keys, at(7.5, 8), at(7.5, 12) - 0.02, ['G3', 'B3', 'D4', 'F#4', 'A4'], { gain: 0.56, open: () => 1800, attack: 0.02, release: 0.08 });
chord(keys, at(7.5, 12), at(8.5) - 0.01, ['A3', 'C#4', 'E4', 'A4'], { gain: 0.56, open: () => 2000, attack: 0.02, release: 0.05 });
choir(wet, at(7.5), at(7.5, 12), ['F#4', 'A4', 'D5'], { gain: 0.46, attack: 0.05, release: 0.3 });
bass(low, at(7.5), 7.8 * STEP, note('D2'), { gain: 0.62, open: 480 });
bass(low, at(7.5, 8), 3.8 * STEP, note('G1'), { gain: 0.6, open: 360 });
bass(low, at(7.5, 12), 3.8 * STEP, note('A1'), { gain: 0.6, open: 380 });
runs(7.5, chords.D, { to: 8, gain: 0.36 });
sing(7.5, [[0, 'F#5', 4], [4, 'A5', 3.5]], chords.D, { gain: 0.9, large: 0.4 });
passBy(air, F(984), { gain: 0.6, from: 0.4, to: -0.1, wide: 0.3, tone: 82 });
['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7'].forEach((name, k) => {
  marimba(wet, F(1017 + 3 * k), note(name), { gain: 0.42, pan: -0.6 + 0.12 * k });
  knock(taps, F(1017 + 3 * k), 1000 + 90 * k, { gain: 0.16, pan: -0.6 + 0.12 * k });
});
// "Bli den an-dra": the tune ends where it always wanted to go.
for (const [step, name] of [[12, 'D5'], [13, 'E5'], [14, 'F#5']]) {
  felt(wet, at(7.5, step), note(name), { gain: 0.95, long: 1.8 });
  bell(wet, at(7.5, step), note(name), { gain: 0.5, long: 1.1, hard: 0.6 });
  marimba(keys, at(7.5, step), note(name), { gain: 0.5 });
}
fill(7.5, [15, 15.5], ['F#2', 'D2'], 0.4);
boom(air, at(8.5), 0.6, 1.5);
thump(at(8.5), 0.78, 0.3);
chord(keys, at(8.5), F(1150), ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], { gain: 0.66, open: (t) => 700 + 2600 * Math.exp(-(t - at(8.5)) * 1.3), attack: 0.01, release: 0.5 });
choir(wet, at(8.5), F(1144), ['F#4', 'A4', 'D5'], { gain: 0.34, attack: 0.1, release: 0.6 });
bass(low, at(8.5), 1.2, note('D2'), { gain: 0.5, open: 260 });
for (const [name, gain, pan] of [['D6', 1, 0], ['A5', 0.4, 0.3], ['F#5', 0.4, -0.3]]) {
  felt(wet, at(8.5), note(name), { gain: gain * 0.9, long: 2.6, pan });
  bell(wet, at(8.5), note(name), { gain: gain * 0.6, long: 1.9, hard: 0.6, pan });
}
['F#6', 'A6', 'D7'].forEach((name, k) => bell(wet, at(8.5, 2 + k * 1.5), note(name), { gain: 0.14, long: 1.2, hard: 0.3, pan: 0.5 * (k - 1) }));

finish('kort.wav', END / 60, [[0, -2.5], [90, -2], [170, -0.5], [186, -5], [250, -7], [314, -6], [350, -3], [378, -2], [383.5, -2], [384, 0.4], [640, 0.2], [790, 0.3], [796, -3], [831, -4], [832, -0.3], [952, -0.2], [960, 0.3], [1054, -0.6], [1088, -1.4], [1184, -2.6]]);
