// In which lane the car of the films drives where the phone knows nothing of it,
// on roads made up for the test: every step goes north, unless it turns.
import { describe, expect, test } from '@jest/globals';
import type { Lanes, Road } from '@teoriproffs/simulator/route';

import { must } from '../../test/must';

import { calmOn, type Known } from './calm';

interface Piece {
  readonly long: number;
  /** How many lanes there are, how many of them turn off at the right and at the left, and how many halves of one lie to the right of the line. */
  readonly lanes?: readonly [count: number, right: number, left: number, halves: number];
  readonly turns?: 'left' | 'right';
  readonly kind?: Road['kind'];
}

const one = 3.5;

/** A way over pieces of road after each other. */
function drives(pieces: readonly Piece[], known?: readonly Known[]) {
  const starts = [0];
  for (const { long } of pieces) starts.push(must(starts.at(-1)) + long);
  const spots = [{ x: 0, y: 0 }];
  let heading = Math.PI / 2;
  for (const { long, turns } of pieces) {
    if (turns !== undefined) heading += turns === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const { x, y } = must(spots.at(-1));
    spots.push({ x: x + Math.cos(heading) * long, y: y + Math.sin(heading) * long });
  }
  const pieceOf = (step: number) => must(pieces[step]);
  const roads = {
    spot: (point: number) => must(spots[point]),
    step: (step: number) => ({ from: step, to: step + 1, road: step, with: true }),
    roadOf: (step: number) =>
      ({ kind: pieceOf(step).kind ?? 'tertiary', oneWay: true, ring: false }) as Road,
    lanesOf: (step: number): Lanes | undefined => {
      const { lanes } = pieceOf(step);
      if (lanes === undefined) return undefined;
      const [count, right, left, halves] = lanes;
      return { count, right, left, halves };
    },
  };
  return calmOn(
    roads as Parameters<typeof calmOn>[0],
    { steps: pieces.map((_, i) => i), starts },
    known,
  );
}
const changesOf = ({ shifts }: ReturnType<typeof drives>) =>
  shifts.filter(({ isChange }) => isChange);

describe('TC-APP-473 the lane of a calm driver', () => {
  test('is not left for one at the right that ends soon or turns off', () => {
    const [two, three] = [
      [2, 0, 0, 2],
      [3, 0, 0, 4],
    ] as const;
    const short = drives([
      { long: 400, lanes: two },
      { long: 100, lanes: three },
      { long: 400, lanes: two },
    ]);
    expect(changesOf(short)).toEqual([]);
    expect([100, 450, 800].map(short.at)).toEqual([one / 2, one / 2, one / 2]);
    const off = drives([
      { long: 400, lanes: two },
      { long: 100, lanes: three },
      { long: 200, lanes: [3, 1, 0, 4] },
      { long: 400, lanes: two },
    ]);
    expect(changesOf(off)).toEqual([]);
  });

  test('is left for the right one where that goes on, once it is there', () => {
    const long = drives([
      { long: 400, lanes: [2, 0, 0, 2] },
      { long: 500, lanes: [3, 0, 0, 4] },
      { long: 100, lanes: [2, 0, 0, 2] },
    ]);
    const [there, back] = changesOf(long);
    expect(must(there).by).toBeCloseTo(one);
    expect(must(there).from).toBeGreaterThan(400);
    // A lane that ends is left before its end.
    expect(must(back).by).toBeCloseTo(-one);
    expect(must(back).to).toBeLessThanOrEqual(900);
    expect(long.at(850)).toBeCloseTo(1.5 * one);
    expect(long.at(950)).toBeCloseTo(one / 2);
  });

  test('makes room for one that turns off beside it, and that is no change', () => {
    const makesRoom = drives([
      { long: 300, lanes: [1, 0, 0, 2] },
      { long: 100, lanes: [2, 0, 1, 4] },
      { long: 300, lanes: [1, 0, 0, 2] },
    ]);
    expect(changesOf(makesRoom)).toEqual([]);
    expect([100, 350, 600].map((along) => makesRoom.at(along) / one)).toEqual([0.5, 1.5, 0.5]);
  });

  test('is in good time the one from which one turns', () => {
    const lanes = [3, 0, 0, 3] as const;
    const left = drives([
      { long: 600, lanes },
      { long: 300, turns: 'left' },
    ]);
    const [there] = changesOf(left);
    expect(must(there).by).toBeCloseTo(-2 * one);
    expect(must(there).from).toBeGreaterThan(449);
    expect(must(there).to).toBeLessThan(560);
    expect(left.at(300)).toBeCloseTo(one);
    expect(left.at(589)).toBeCloseTo(-one);
    const right = drives([
      { long: 600, lanes },
      { long: 300, turns: 'right' },
    ]);
    expect(changesOf(right)).toEqual([]);
    // One leaves a motorway from its right lane, also where that only leads off it.
    const leaves = drives([
      { long: 500, lanes: [2, 0, 0, 2], kind: 'motorway' },
      { long: 140, lanes: [3, 1, 0, 4], kind: 'motorway' },
      { long: 300, kind: 'motorwayLink' },
    ]);
    expect(changesOf(leaves).map(({ by }) => by)).toEqual([one]);
    expect(leaves.at(620)).toBeCloseTo(1.5 * one);
  });

  test('is the one that one knows, and from there the car goes on', () => {
    const lanes = [2, 0, 0, 2] as const;
    const known = [
      { lane: 1, from: 100, to: 300 },
      { lane: 2, from: 340, to: 500, goes: { from: 300, to: 340 } },
    ];
    const film = drives([{ long: 1000, lanes }], known);
    const [out, back] = changesOf(film);
    expect(out).toMatchObject({ from: 300, to: 340 });
    expect(film.at(450)).toBeCloseTo(-one / 2);
    // There is a lane at the right of it for long enough.
    expect(must(back).from).toBeGreaterThan(500);
    expect(film.at(700)).toBeCloseTo(one / 2);
  });
});
