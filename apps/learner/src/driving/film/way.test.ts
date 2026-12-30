// Where the car of a drive lies on its road (EP-024): in its lane, and over to
// the other one where the phone felt that it went there.
import { describe, expect, test } from '@jest/globals';

import { must } from '../../test/must';
import { noAnswers } from '../record/answers';
import { follow, judged } from '../route/round';

import { calmIn, inLanes, lanedOn, movesOn, rightOn, wayIn } from './way';

const { roads, ways, changes } = judged(follow(undefined), noAnswers);
const way = must(ways[0]);
const laned = lanedOn(roads, ways, changes);
const [piece] = laned;
const { from, to, changes: both } = must(piece);
const [out, back] = [must(both[0]), must(both[1])];
const calm = calmIn(roads, way, laned);

describe('TC-APP-460 the car on a road with lanes', () => {
  test('has one piece of road for an overtaking, with the way there and the way back', () => {
    expect(laned).toHaveLength(1);
    expect(both.map(({ side, left, took }) => [side, left, took])).toEqual([
      ['left', 1, 2],
      ['right', 2, 1],
    ]);
    // One sees the lanes long before the first change and long after the last one.
    expect(out.from - from).toBeGreaterThan(150);
    expect(to - back.to).toBeGreaterThan(100);
  });

  test('keeps to the right lane until it goes over, and to the left one until it comes back', () => {
    const { aside, line } = wayIn(roads, way, laned);
    expect(aside).toHaveLength(line.length / 2);
    // The picture of the place from above has it where the film has it.
    for (const at of [calm.at, (along: number) => rightOn(must(piece), along)]) {
      expect(at(out.from - 10)).toBeCloseTo(1.75);
      expect(at((out.from + out.to) / 2)).toBeCloseTo(0);
      expect(at((out.to + back.from) / 2)).toBeCloseTo(-1.75);
      expect(at(back.to + 10)).toBeCloseTo(1.75);
    }
    expect(Math.min(...aside)).toBeCloseTo(-1.75);
  });

  test('goes over to another lane only where the phone felt it, and says so to the signals', () => {
    const there = movesOn([calm]).filter((move) => move.from > from && move.to < to);
    expect(there).toEqual(
      [out, back].map(({ from: begins, to: ends, side }) => ({
        ...{ way: 0, from: begins, to: ends, side },
      })),
    );
  });

  test('has the same way on the map, and only there beside the line of the road', () => {
    const plain = inLanes(roads, way, [], calm, from - 200, to + 200);
    const drawn = inLanes(roads, way, laned, calm, from - 200, to + 200);
    expect(drawn.length).toBeGreaterThan(plain.length + 100);
    expect([drawn[0], drawn.at(-1)]).toEqual([plain[0], plain.at(-1)]);
    // Among the lanes it has a corner every few metres, and nowhere does it leap.
    const among = inLanes(roads, way, laned, calm, from, to);
    const steps = among.slice(1).map(({ x, y }, i) => {
      const last = must(among[i]);
      return Math.hypot(x - last.x, y - last.y);
    });
    expect(Math.max(...steps)).toBeLessThan(5.5);
  });

  test('stays where it was when the phone could not tell', () => {
    expect(lanedOn(roads, ways, undefined)).toEqual([]);
    const { line, aside } = wayIn(roads, way);
    let along = way.moments[0]?.along ?? 0;
    const there = aside.filter((_, i) => {
      const step = Math.hypot(
        must(line[2 * i]) - (line[2 * i - 2] ?? must(line[0])),
        must(line[2 * i + 1]) - (line[2 * i - 1] ?? must(line[1])),
      );
      along += step;
      return along > from + 20 && along < to - 1;
    });
    // All along it lies in the right lane.
    expect(there.length).toBeGreaterThan(3);
    expect([...new Set(there)]).toEqual([1.75]);
  });
});
