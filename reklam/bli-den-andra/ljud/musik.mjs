// The music and the sounds of "Bli den andra": node musik.mjs → musik.wav
// The tune has the rhythm of the words "Bli den andra". Its chords go G A F#m Bm and never touch the home chord, D, until the logo stands there.
import { Filter, Saw, bass, bell, boom, choir, chord, clap, crash, felt, hat, knock, marimba, noise, note, paper, part, passBy, pluck, pop, snap, sweep, tom } from './klang.mjs';
import { F, at, STEP, drums, low, keys, air, wet, taps, thump, chords, beats, walks, stabs, bed, turn, runs, under, lower, sing, tune, higher, tap, fill, opening, finish } from './spel.mjs';

// ================================================================== bars 0 and 1: every second one falls
opening();

// ================================================================== bars 2 and 3: one of them may fall on. The tune, alone.
chord(keys, F(240), F(384), ['G3', 'D4', 'F#4', 'A4'], { gain: 0.34, open: (t) => 320 + 1900 * part(t, F(240), F(384)), attack: 0.9, release: 0.12 });
choir(wet, F(250), F(380), ['B3', 'D4', 'F#4'], { gain: 0.26, attack: 1, release: 0.5 });
bass(low, F(256), F(126), note('G1'), { gain: 0.34, open: 130 });
knock(taps, F(256), 520, { gain: 0.7 });
pop(taps, F(257), note('D5'), { gain: 0.5 });
sweep(air, F(254), F(306), { low: 380, high: 5200, gain: 0.4, falls: true, shape: 0.8 });
['F#6', 'A6', 'D7', 'B6', 'F#6'].forEach((name, k) => bell(wet, F(262 + 5 * k), note(name), { gain: 0.1, long: 0.9, hard: 0.3, pan: k % 2 ? 0.6 : -0.6 }));
for (const [step, name, gain] of [[0, 'D5', 0.95], [2, 'E5', 0.9], [4, 'F#5', 1.05], [10, 'A5', 0.95], [12, 'F#5', 0.9]]) felt(wet, at(2, step), note(name), { gain, long: 2 });
for (const [step, name] of [[0, 'G3'], [4, 'D4'], [8, 'B3'], [12, 'D4']]) felt(wet, at(2, step), note(name), { gain: 0.5, long: 1.8, pan: -0.3 });
for (const step of [0, 4, 8, 12]) thump(at(2, step), 0.2 + 0.02 * step, 0.12);
// The blue car goes through the phone and falls through the sky.
{
  const f = [new Filter(), new Filter()];
  air.put(F(380), F(130), (t, i) => {
    if (i % 32 === 0) f.forEach((each, k) => each.set(520 + 900 * part(t, 0, 2) + 190 * Math.sin(3.1 * t + 2 * k), 1.5));
    const level = part(t, 0, 0.3) * (0.5 + 0.5 * part(t, 0, 1.8)) * Math.min(1, (F(130) - t) / 0.05);
    f[0].run(noise());
    f[1].run(noise());
    return [f[0].band * level, f[1].band * level];
  }, 0.24);
}
sweep(air, F(376), F(436), { low: 210, high: 4200, gain: 0.95, falls: true, shape: 1 });
boom(air, F(384), 0.5, 0.7);
chord(keys, F(384), F(505), ['A3', 'D4', 'E4', 'B4'], { gain: 0.6, open: (t) => 700 + 5600 * part(t, F(384), F(505)) ** 1.9, attack: 0.03, release: 0.015 });
for (const [step, name, gain] of [[0, 'E5', 0.95], [3, 'D5', 0.85], [6, 'E5', 0.95]]) felt(wet, at(3, step), note(name), { gain, long: 1.6 });
for (let k = 0; k < 15; k += 1) {
  bass(low, at(3, k), STEP * 0.85, note(k % 4 === 3 ? 'A2' : 'A1'), { gain: 0.34 + 0.03 * k, open: 150 + 55 * k });
  pluck(keys, at(3, k), note(['A4', 'D5', 'E5', 'A5', 'B4', 'E5', 'A5', 'B5'][k % 8]), { gain: 0.24 + 0.024 * k, pan: k % 2 ? 0.5 : -0.5, open: 900 + 300 * k, long: 0.22 });
  hat(drums, at(3, k), 0.2 + 0.045 * k, 0.022, k % 2 ? 0.3 : -0.3);
}
for (const [step, gain] of [[0, 0.5], [4, 0.6], [8, 0.7], [10, 0.7], [12, 0.75], [13, 0.72], [14, 0.8]]) thump(at(3, step), gain, 0.4);
for (let k = 0; k < 22; k += 1) {
  const step = k < 4 ? k * 2 : k < 10 ? 8 + (k - 4) : 14 + (k - 10) / 12;
  if (step < 14.9) clap(drums, at(3, step), 0.12 + 0.022 * k);
}
sweep(air, F(384), F(506), { low: 250, high: 10800, gain: 1.15, shape: 2.3 });
{
  // A tone that climbs an octave.
  const saws = [new Saw(1), new Saw(1.006)];
  const f = new Filter();
  const long = F(504) - F(408);
  keys.put(F(408), long, (t, i) => {
    const p = t / long;
    if (i % 24 === 0) f.set(700 + 4200 * p * p, 1.2);
    return f.run(saws[0].next(note('A3') * 2 ** p) + saws[1].next(note('A3') * 2 ** p)) * p * 0.5 * Math.min(1, (long - t) / 0.02);
  }, 0.24);
}
sweep(air, F(499), F(512), { low: 900, high: 9500, gain: 0.7, shape: 1 });

// ================================================================== bar 4: it lands on the road
boom(air, F(512), 1, 1.2);
crash(drums, F(512), 1.05, 1.7);
tom(drums, F(512), note('B1'), 0.9);
beats(4);
walks(4, chords.Bm);
stabs(4, chords.Bm, { gain: 0.95, saws: 0.75 });
bed(4, chords.Bm);
runs(4, chords.Bm, { gain: 0.46 });
for (const [step, name] of [[8, 'F#5'], [10, 'A5'], [12, 'B5'], [14, 'A4'], [15, 'B4']]) sing(4, [[step, name, 1.6]], chords.Bm, { gain: 0.7 });
passBy(air, F(520), { gain: 0.55, from: -0.3, to: 0.3, wide: 0.28, tone: 74 });

// ================================================================== bars 5 and 6: the book
beats(5);
beats(6);
for (const [bar, name] of [[5, 'G'], [6, 'A']]) {
  walks(bar, chords[name]);
  stabs(bar, chords[name], { saws: 0.4 });
  bed(bar, chords[name], { gain: 0.32 });
  runs(bar, chords[name], { gain: 0.34 });
  sing(bar, tune[name], chords[name], { gain: 1.02 });
}
paper(air, F(638), F(40), { gain: 1.15, pan: 0.7, to: -0.6 });
knock(taps, F(684), 210, { gain: 0.5, pan: -0.3 });
paper(air, F(708), F(18), { gain: 0.55, low: 1900, high: 4200 });
for (const [k, name] of ['D5', 'F#5', 'A5'].entries()) marimba(wet, F(716 + 4 * k), note(name), { gain: 0.5, pan: 0.3 * (k - 1) });
paper(air, F(778), F(16), { gain: 0.5, low: 1700, high: 3600 });
paper(air, F(801), F(40), { gain: 1.05, pan: 0.6, to: -0.6 });

// ================================================================== bars 7 and 8: all the signs
beats(7, { shake: 1.2 });
beats(8, { shake: 1.2 });
for (const [bar, name] of [[7, 'Fsm'], [8, 'Bm']]) {
  walks(bar, chords[name]);
  stabs(bar, chords[name], { saws: 0.5 });
  bed(bar, chords[name], { gain: 0.34 });
  runs(bar, chords[name], { gain: 0.34 });
  sing(bar, tune[name], chords[name], { gain: 1.02 });
}
// The signs turn in a wave: a board at a station that changes all its letters.
for (let k = 0; k < 34; k += 1) {
  const p = k / 33;
  knock(taps, F(940 + 68 * p), 900 + 1500 * p + 160 * ((k * 7) % 5), { gain: 0.2 + 0.12 * Math.sin(Math.PI * p), pan: 1.5 * p - 0.75 });
  hat(taps, F(941 + 68 * p), 0.4, 0.008, 1.5 * p - 0.75);
}
['F#4', 'A4', 'C#5', 'E5', 'F#5', 'A5', 'C#6', 'E6', 'F#6', 'A6'].forEach((name, k) => marimba(wet, F(944 + 6.4 * k), note(name), { gain: 0.34, pan: -0.7 + 0.15 * k }));
bell(wet, F(1008), note('F#6'), { gain: 0.42, long: 1.4, hard: 0.5 });
bell(wet, F(1008), note('C#6'), { gain: 0.34, long: 1.2, hard: 0.5, pan: 0.3 });
sweep(air, F(1044), F(1076), { low: 500, high: 4200, gain: 0.35, falls: true, shape: 0.9 });
fill(8, [12, 13, 14, 15], ['D3', 'B2', 'A2', 'F#2'], 0.5);

// ================================================================== bars 9 and 10: the question holds its breath, and the right answer lets everything go
crash(wet, F(1152), 0.3, 0.9);
beats(9, { from: 10, to: 16, claps: [12], kick4: [10, 12, 14], gain: 0.95 });
thump(at(9, 0), 0.75, 0.5);
for (const step of [4, 8]) snap(wet, at(9, step), 0.5, step === 4 ? -0.3 : 0.3);
for (let k = 0; k < 10; k += 1) knock(taps, at(9, k), k % 2 ? 1290 : 1720, { gain: 0.2 + 0.016 * k, pan: k % 2 ? 0.25 : -0.25 });
bass(low, at(9), 9.4 * STEP, note('G1'), { gain: 0.5, open: 150 });
chord(keys, at(9), at(9, 9.6), ['G3', 'D4', 'E4', 'A4'], { gain: 0.42, open: (t) => 420 + 2300 * part(t, at(9), at(9, 10)) ** 1.6, attack: 0.05, release: 0.03 });
for (const [step, name] of [[0, 'D5'], [2, 'E5'], [4, 'F#5']]) felt(wet, at(9, step), note(name), { gain: 0.8, long: 1.5 });
[[1178, 'D4', -0.5], [1185, 'E4', 0], [1192, 'A4', 0.5]].forEach(([frame, name, pan]) => {
  sweep(air, F(frame - 7), F(frame + 5), { low: 600, high: 4200, gain: 0.3, shape: 0.8 });
  marimba(wet, F(frame), note(name), { gain: 0.6, pan });
});
[[1196, 'A5', -0.5], [1202, 'A5', 0], [1208, 'A5', 0.5]].forEach(([frame, name, pan]) => pop(taps, F(frame), note(name), { gain: 0.34, pan }));
sweep(air, F(1204), F(1231), { low: 400, high: 8200, gain: 0.6, shape: 1.8 });
for (const [name, gain, pan] of [['A5', 0.85, 0], ['D6', 0.8, 0.2], ['F#6', 0.45, -0.3]]) bell(wet, F(1232), note(name), { gain, long: 1.7, hard: 0.8, pan });
tap(F(1232), 'D6', 0.8);
boom(air, F(1232), 0.55, 0.7);
crash(drums, F(1232), 0.7, 1.1);
walks(9, chords.G, { from: 10 });
stabs(9, chords.G, { steps: [10, 13], saws: 0.9 });
runs(9, chords.G, { from: 10, gain: 0.4 });
sing(9, [[12, 'F#5', 3.5]], chords.G, { gain: 1 });
for (const [frame, pan] of [[1247, -0.7], [1252, 0.7], [1257, 0]]) sweep(air, F(frame - 6), F(frame + 20), { low: 260, high: 2600, gain: 0.34, falls: true, shape: 0.9 });
beats(10, { shake: 1.2 });
walks(10, chords.A);
stabs(10, chords.A, { saws: 0.6 });
bed(10, chords.A, { gain: 0.36 });
runs(10, chords.A, { gain: 0.36 });
sing(10, tune.A, chords.A, { gain: 1.04, large: 0.35 });

// ================================================================== bars 11 and 12: fifty minutes, and the watch ticks
for (const bar of [11, 12]) {
  const each = bar === 11 ? chords.Fsm : chords.Bm;
  beats(bar, { claps: [8], open: 0.35, shake: 0.5, to: bar === 12 ? 12 : 16, kick4: bar === 11 ? [0, 4, 8, 12] : [0, 4, 8, 10] });
  for (let k = 0; k < 16; k += 1) {
    const all = (bar - 11) * 16 + k;
    if (all < 27) bass(low, at(bar, k), STEP * 0.8, note(each.bass) * (k % 4 === 2 ? 2 : 1), { gain: 0.6 + 0.008 * all, open: 260 + 26 * all });
    if (all > 7 && all < 26) knock(taps, at(bar, k), k % 2 ? 1420 : 2050, { gain: 0.3 + 0.006 * all, pan: k % 2 ? 0.4 : -0.4 });
  }
  bed(bar, each, { gain: 0.34, open: (t) => 500 + 2600 * part(t, at(11), at(12, 10)) ** 1.5, long: bar === 11 ? 16 : 9.6 });
  runs(bar, each, { gain: 0.38, to: bar === 11 ? 16 : 10, up: bar === 11 ? 1 : 2 });
}
sing(11, [[0, 'C#5', 3.5], [4, 'E5', 3.5], [8, 'A5', 5.5], [14, 'F#5', 2]], chords.Fsm, { gain: 0.85 });
sing(12, [[0, 'F#5', 3.5], [4, 'A5', 3.5], [8, 'B5', 1.8]], chords.Bm, { gain: 0.85 });
knock(taps, F(1464), 760, { gain: 0.9, pan: 0.1 });
knock(taps, F(1470), 1020, { gain: 0.6, pan: 0.1 });
sweep(air, F(1490), F(1607), { low: 260, high: 7600, gain: 0.75, shape: 2 });
// It rings: the time is up, and the exam is passed.
for (let k = 0; k < 7; k += 1) bell(wet, F(1608 + 2.6 * k), note(k % 2 ? 'B6' : 'F#6'), { gain: 0.26 * (1 - k * 0.06), long: 0.5, hard: 1.1, pan: k % 2 ? 0.25 : -0.25 });
for (const [name, gain] of [['B5', 0.7], ['D6', 0.7], ['F#6', 0.4]]) bell(wet, F(1608), note(name), { gain, long: 1.5, hard: 0.7 });
tap(F(1608), 'D6', 0.7);
fill(12, [12, 13, 14, 14.5, 15, 15.5], ['F#3', 'D3', 'B2', 'A2', 'F#2', 'E2'], 0.72);
for (let k = 0; k < 8; k += 1) clap(drums, at(12, 12 + k / 2), 0.12 + 0.045 * k);

// ================================================================== bars 13 to 16: out in the world, and larger
boom(air, F(1664), 0.95, 1);
crash(drums, F(1664), 1.05, 1.7);
for (const [bar, name] of [[13, 'G'], [14, 'A'], [15, 'Fsm'], [16, 'Bm']]) {
  const each = chords[name];
  beats(bar, { shake: 1.3 });
  walks(bar, each);
  stabs(bar, each, { saws: 0.95, gain: 0.95 });
  bed(bar, each, { gain: 0.42, open: 1900 });
  runs(bar, each, { gain: 0.34 });
  sing(bar, higher[name], each, { gain: 1, large: 0.72, whistles: bar > 14 ? 0.5 : 0 });
  choir(wet, at(bar), at(bar, 15), each.top.slice(0, 3), { gain: 0.3, attack: 0.08, release: 0.16 });
}
// The island: who drives first? One, two.
for (const [frame, name, pan] of [[1714, 'D5', 0.35], [1728, 'F#5', -0.1]]) {
  pop(taps, F(frame), note(name), { gain: 0.6, pan });
  bell(taps, F(frame), note(name) * 2, { gain: 0.35, long: 0.5, pan });
}
passBy(air, F(1748), { gain: 0.62, from: 0.8, to: -0.8, wide: 0.2, tone: 104 });
passBy(air, F(1806), { gain: 0.55, from: -0.2, to: 0.7, wide: 0.2, tone: 88 });
// A bird in the spruce.
for (const [frame, pan] of [[1690, 0.7], [1846, -0.7]]) for (let k = 0; k < 4; k += 1) pop(air, F(frame + 5 * k), 2900 + 420 * (k % 2), { gain: 0.1, pan, long: 0.05 });
crash(drums, F(1920), 0.6, 1.2);
paper(air, F(1925), F(31), { gain: 1.25, pan: -0.6, to: 0.6, low: 1100 });
for (const [frame, name, pan] of [[1992, 'C#6', -0.35], [2024, 'E6', 0.05], [2056, 'F#6', 0.4]]) {
  pop(taps, F(frame), note(name) / 2, { gain: 0.6, pan });
  bell(wet, F(frame), note(name), { gain: 0.4, long: 0.9, hard: 0.7, pan });
}
fill(16, [11, 12, 13, 14, 15], ['F#3', 'D3', 'B2', 'A2', 'F#2'], 0.6);
sweep(air, F(2112), F(2174), { low: 300, high: 9500, gain: 0.9, shape: 2 });

// ================================================================== bar 17: everything that belongs together, at once
boom(air, F(2176), 1, 1.3);
crash(drums, F(2176), 1.15, 1.9);
beats(17, { shake: 1.3 });
walks(17, chords.G);
stabs(17, chords.G, { saws: 1.15 });
bed(17, chords.G, { gain: 0.5, open: 2600 });
runs(17, chords.G, { gain: 0.36 });
runs(17, chords.G, { gain: 0.16, up: 2, tool: bell });
sing(17, [[0, 'D6', 3], [3, 'B5', 3], [6, 'A5', 3.5], [10, 'F#5', 2], [12, 'A5', 3.5]], chords.G, { gain: 1.05, large: 1, whistles: 0.55 });
choir(wet, at(17), at(17, 15.4), ['D4', 'F#4', 'B4', 'D5'], { gain: 0.5, attack: 0.05, release: 0.14 });
// ================================================================== bar 18: one sign after the other locks. Six steps up.
['D5', 'E5', 'F#5', 'A5', 'B5', 'C#6'].forEach((name, k) => {
  const time = F(2304 + 16 * k);
  const [second, more] = [under(name, chords.A), 0.8 + 0.05 * k];
  thump(time, 0.9, 0.6);
  clap(drums, time, 0.34 + 0.06 * k);
  knock(taps, time, 260 + 34 * k, { gain: 0.95, pan: k % 2 ? 0.35 : -0.35 });
  knock(taps, time + 0.016, 900 + 90 * k, { gain: 0.5, pan: k % 2 ? 0.35 : -0.35 });
  sing(18, [[2 * k, name, 1.7]], chords.A, { gain: more, large: 0.9 });
  chord(keys, time, time + 0.2, ['A3', 'E4', lower(second), lower(name)], { gain: 0.72 * more, open: (t) => 1500 + 4200 * Math.exp(-(t - time) * 8), attack: 0.004, release: 0.05 });
  bass(low, time, 1.5 * STEP, note('A1') * (k % 2 ? 2 : 1), { gain: 0.95, open: 820 });
  for (const late of [0, 1]) hat(drums, time + late * STEP, 0.5, 0.03, late ? 0.3 : -0.3);
});
for (const [name, gain] of [['E6', 0.85], ['B5', 0.4], ['E7', 0.16]]) bell(wet, F(2400), note(name), { gain, long: 1.6, hard: 0.7 });
thump(F(2400), 0.95, 0.6);
clap(drums, F(2400), 0.75);
chord(keys, F(2400), F(2409), ['A3', 'E4', 'G4', 'C#5', 'E5'], { gain: 0.9, open: () => 4200, attack: 0.004, release: 0.05 });
bass(low, F(2400), F(8), note('A1'), { gain: 0.9, open: 900 });
// The music holds its breath while the phone falls.
sweep(air, F(2404), F(2431), { low: 240, high: 5200, gain: 0.85, falls: true, shape: 0.8 });

// ================================================================== bars 19 and 20: it was an app all along. A page on every beat.
boom(air, F(2432), 0.62, 0.6);
knock(taps, F(2432), 205, { gain: 1.25 });
knock(taps, F(2432.6), 1180, { gain: 0.7 });
for (const bar of [19, 20]) {
  beats(bar, { open: 0.6, shake: 0.8, to: bar === 20 ? 14 : 16, kick4: bar === 20 ? [0, 4, 8, 12, 14] : [0, 4, 8, 12] });
}
walks(19, chords.Bm);
stabs(19, chords.Bm, { steps: [0, 4, 8, 12], saws: 0.55 });
bed(19, chords.Bm, { gain: 0.26, open: 1300 });
runs(19, chords.Bm, { gain: 0.42 });
for (const [step, each] of [[0, chords.Em], [8, chords.As]]) {
  for (const [late, long, up] of [[0, 2.3, 1], [3, 1.6, 1], [6, 1.5, each === chords.Em ? 1 : 2]]) bass(low, at(20, step + late), long * STEP, note(each.bass) * up, { gain: 0.9, open: 760 });
  stabs(20, each, { steps: [step, step + 4], saws: 0.6 });
  runs(20, each, { from: step, to: step + 8, gain: 0.42 });
}
bed(20, chords.Em, { gain: 0.26, open: (t) => 1200 + 3600 * part(t, at(20), at(21)) ** 2 });
sing(19, [[0, 'D5', 3.5], [4, 'F#5', 3.5], [8, 'A5', 3.5], [12, 'B5', 1.9]], chords.Bm, { gain: 0.95, large: 0.25 });
sing(20, [[0, 'B5', 3.5], [4, 'A5', 3.5], [8, 'G5', 3.5], [12, 'E5', 1.8]], chords.Em, { gain: 0.95, large: 0.3 });
[2464, 2496, 2528, 2560, 2592, 2624, 2656].forEach((frame, k) => {
  sweep(air, F(frame - 7), F(frame + 7), { low: 800, high: 6200, gain: 0.5, shape: 0.7 });
  knock(taps, F(frame), 1500, { gain: 0.34, pan: k % 2 ? 0.4 : -0.4 });
});
for (const [name, gain] of [['B5', 0.5], ['F#6', 0.45]]) bell(wet, F(2544), note(name), { gain, long: 0.9, hard: 0.8 });
// The tap on the green button, whose green becomes the road of the mark.
knock(taps, F(2672), 640, { gain: 0.9 });
pop(taps, F(2672), note('A5'), { gain: 0.6 });
sweep(air, F(2650), F(2687), { low: 300, high: 9800, gain: 1, shape: 1.9 });
for (let k = 0; k < 10; k += 1) clap(drums, at(20, 12 + k * 0.36), 0.1 + 0.03 * k);

// ================================================================== bars 21 to 23: the logo. Home, at last: D.
boom(air, F(2688), 1, 1.6);
crash(drums, F(2688), 1, 1.9);
for (let k = 0; k < 4; k += 1) thump(at(21, 4 * k), k ? 0.62 : 1, 0.45);
for (const step of [4, 12]) snap(wet, at(21, step), 0.5);
chord(keys, at(21), at(22) - 0.02, ['D3', 'A3', 'D4', 'F#4', 'A4', 'E5'], { gain: 0.82, open: (t) => 1000 + 3800 * Math.exp(-(t - at(21)) * 1.5), attack: 0.004, release: 0.12 });
choir(wet, at(21), at(22), ['F#4', 'A4', 'D5'], { gain: 0.48, attack: 0.05, release: 0.3 });
bass(low, at(21), 15 * STEP, note('D2'), { gain: 0.62, open: 480 });
runs(21, chords.D, { gain: 0.36 });
sing(21, [[0, 'F#5', 6], [6, 'E5', 2], [8, 'D5', 6]], chords.D, { gain: 0.9, large: 0.4 });
passBy(air, F(2712), { gain: 0.6, from: 0.4, to: -0.1, wide: 0.3, tone: 82 });
// Eleven letters get up, one after the other.
['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7'].forEach((name, k) => {
  marimba(wet, F(2745 + 3 * k), note(name), { gain: 0.42, pan: -0.6 + 0.12 * k });
  knock(taps, F(2745 + 3 * k), 1000 + 90 * k, { gain: 0.16, pan: -0.6 + 0.12 * k });
});
// Far away at the horizon the car says thank you.
for (const [frame, long] of [[2784, 0.075], [2793, 0.13]]) {
  const voices = [new Saw(note('F#5')), new Saw(note('A5'))];
  const f = new Filter().set(2100, 1.2);
  wet.put(F(frame), long, (t) => f.run(voices[0].next() + voices[1].next()) * Math.min(1, t / 0.006, (long - t) / 0.014), 0.1, 0.5);
}
// "Bli den andra": the tune ends where it always wanted to go.
chord(keys, at(22), at(22, 9.8), ['G3', 'B3', 'D4', 'F#4', 'A4'], { gain: 0.5, open: () => 1700, attack: 0.03, release: 0.1 });
bass(low, at(22), 9.6 * STEP, note('G1'), { gain: 0.55, open: 300 });
thump(at(22), 0.7, 0.35);
for (const [step, name] of [[0, 'D5'], [2, 'E5'], [4, 'F#5']]) {
  felt(wet, at(22, step), note(name), { gain: 0.9, long: 2.2 });
  bell(wet, at(22, step), note(name), { gain: 0.5, long: 1.4, hard: 0.6 });
  marimba(keys, at(22, step), note(name), { gain: 0.5 });
}
for (const [step, name] of [[10, 'A5']]) {
  felt(wet, at(22, step), note(name), { gain: 0.95, long: 2.2 });
  bell(wet, at(22, step), note(name), { gain: 0.5, long: 1.2, hard: 0.6 });
}
chord(keys, at(22, 10), at(22, 12) - 0.01, ['A3', 'C#4', 'E4', 'A4'], { gain: 0.5, open: () => 1900, attack: 0.02, release: 0.05 });
bass(low, at(22, 10), 1.9 * STEP, note('A1'), { gain: 0.55, open: 320 });
boom(air, at(22, 12), 0.55, 1.6);
thump(at(22, 12), 0.72, 0.3);
chord(keys, at(22, 12), F(2990), ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], { gain: 0.66, open: (t) => 700 + 2600 * Math.exp(-(t - at(22, 12)) * 1.3), attack: 0.01, release: 0.7 });
choir(wet, at(22, 12), F(2985), ['F#4', 'A4', 'D5'], { gain: 0.34, attack: 0.1, release: 0.8 });
bass(low, at(22, 12), 1.5, note('D2'), { gain: 0.5, open: 260 });
for (const [name, gain, pan] of [['D6', 1, 0], ['A5', 0.4, 0.3], ['F#5', 0.4, -0.3]]) {
  felt(wet, at(22, 12), note(name), { gain: gain * 0.9, long: 3, pan });
  bell(wet, at(22, 12), note(name), { gain: gain * 0.6, long: 2.2, hard: 0.6, pan });
}
['F#6', 'A6', 'D7'].forEach((name, k) => bell(wet, at(22, 14 + k * 1.5), note(name), { gain: 0.14, long: 1.4, hard: 0.3, pan: 0.5 * (k - 1) }));

// How loud the whole is, in decibels at a picture: it is quiet before it lands, and it breathes in before the phone.
finish('musik.wav', 3040 / 60, [[0, -2.5], [90, -2], [170, -0.5], [186, -5], [250, -7], [384, -6], [470, -2.5], [506, -2], [511.5, -2], [512, 0.4], [1140, 0], [1152, -3.5], [1222, -2.5], [1231.5, -2], [1232, 0], [1408, -0.6], [1610, 0], [1664, 0.2], [2175, 0], [2176, 0.5], [2402, 0.3], [2406, -4], [2431, -4], [2432, -0.3], [2680, -0.2], [2688, 0.3], [2800, -0.5], [2816, -3], [2908, -2.5], [2912, -1.6], [3040, -3]]);
