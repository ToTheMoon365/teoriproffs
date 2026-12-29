// How many of the changes of lanes the engine finds (EP-024), over many made-up
// drives on a motorway drawn by hand, each with a phone of its own that is as
// wrong as a real one (tools/roads/README.md).
import { describe, expect, it } from 'vitest';

import { followDrive, laneWide } from '../src/route/index.ts';
import { must } from './must.ts';
import { feltOn, townOf, tripOf } from './town.ts';

/** A motorway that winds softly to the east for eight kilometres. */
const bends = Array.from({ length: 161 }, (_, i): [number, number] => [
  i * 50,
  60 * Math.sin((i * 50) / 700),
]);
const names = bends.map((_, i) => `m${String(i)}`);
const roads = townOf({
  spots: Object.fromEntries(bends.map((spot, i) => [must(names[i]), spot])),
  streets: [
    {
      ...{ name: 'Motorvägen', through: names, kind: 'motorway', limit: 110, is: ['oneWay'] },
      lanes: [{ count: 2, right: 0, left: 0, halves: 2 }],
    },
  ],
});

/** The same numbers from 0 to 1 for each seed. */
function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

interface Change {
  readonly side: 'left' | 'right';
  readonly at: number;
  readonly lasted: number;
}

/** A drive that keeps its lane for a while, and then goes over to the other one, some times. */
function driven(seed: number) {
  const random = numbers(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const kmh = between(80, 120);
  const lasts = (bends.length * 50) / (kmh / 3.6);
  const changes: Change[] = [];
  for (let at = between(35, 60); at < lasts - 45; at += between(14, 70)) {
    const side = changes.length % 2 === 0 ? 'left' : 'right';
    changes.push({ side, at, lasted: between(3.5, 7) });
  }
  const left = (at: number) =>
    changes.reduce((beside, change) => {
      const part = Math.min(Math.max((at - change.at) / change.lasted, 0), 1);
      const over = part - Math.sin(2 * Math.PI * part) / (2 * Math.PI);
      return beside + (change.side === 'left' ? 1 : -1) * laneWide * over;
    }, -laneWide / 2);
  // The error of the phone to each side: where it begins, what walks slowly, and what soon passes.
  const errors = [0, 1].map(() => {
    let [slow, soon] = [2 * normal(), 0];
    return Array.from({ length: Math.ceil(lasts) + 2 }, () => {
      slow += 0.18 * normal();
      soon = 0.9 * soon + 0.12 * normal();
      return slow + soon + 0.11 * normal();
    });
  });
  const [east, north] = [must(errors[0]), must(errors[1])];
  const phone = { zero: between(-0.03, 0.03), late: between(0, 1.8) };
  const felt = feltOn(bends, { kmh, left }, phone).map(({ at, turned }) => ({
    at,
    turned: turned + 0.0012 * normal(),
  }));
  const wrong = (at: number): [number, number] => [must(east[at]), must(north[at])];
  return { changes, fixes: tripOf(bends, { kmh, left, wrong }), felt };
}

describe('TC-APP-457 the share of the changes of lanes that are right', () => {
  it('is at least 9 of 10 found, and at most 1 of 20 told that was none', () => {
    let [real, found, told] = [0, 0, 0];
    for (let seed = 1; seed <= 40; seed += 1) {
      const { changes, fixes, felt } = driven(seed);
      const says = [...(followDrive(roads, fixes, felt).changes ?? [])];
      real += changes.length;
      told += says.length;
      for (const { side, at, lasted } of changes) {
        const middle = at + lasted / 2;
        const i = says.findIndex(
          (one) => one.side === side && Math.abs(one.at + one.lasted / 2 - middle) < 4,
        );
        if (i < 0) continue;
        found += 1;
        says.splice(i, 1);
      }
    }
    expect(real).toBeGreaterThan(100);
    expect(found / real).toBeGreaterThanOrEqual(0.9);
    expect((told - found) / told).toBeLessThanOrEqual(0.05);
  });
});
