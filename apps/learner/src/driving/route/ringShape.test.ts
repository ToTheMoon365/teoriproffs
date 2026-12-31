// The picture of a roundabout from above, as its sheet and its card show it (EP-024).
import { describe, expect, test } from '@jest/globals';
import type { Place, Ring, Spot } from '@teoriproffs/simulator/route';

import { must } from '../../test/must';
import { noAnswers } from '../record/answers';

import { placed } from './drawing';
import { ringShape } from './ringShape';
import { follow, judged } from './round';

const round = judged(follow(undefined), noAnswers);
const rings = round.places.filter((place): place is Ring => place.kind === 'ring');
const two = must(rings.find(({ took }) => took !== undefined));
const sheet = [353, 232] as const;
const card = [262, 164] as const;

/** The places of a line, in the metres of the map. */
const spotsOf = (line: string): readonly Spot[] =>
  line
    .split(/[MLZ]/u)
    .filter((part) => part !== '')
    .map((part) => {
      const [x = 0, down = 0] = part.split(' ').map(Number);
      return { x, y: -down };
    });
const middleOf = (spots: readonly Spot[]): Spot => ({
  x: spots.reduce((sum, { x }) => sum + x, 0) / spots.length,
  y: spots.reduce((sum, { y }) => sum + y, 0) / spots.length,
});
const away = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

describe.each([
  ['a sheet', sheet],
  ['a card', card],
])('TC-APP-471 the picture of a roundabout in %s', (_, room) => {
  const [width, height] = room;

  test('has all of it in the middle, and the car below it on its way in', () => {
    for (const ring of rings.filter(({ size }) => size !== 'small')) {
      const { view, island, at, heading } = must(ringShape(round, ring, room));
      for (const spot of spotsOf(must(island))) {
        const { x, y } = placed(view, room, spot);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(height);
      }
      const middle = placed(view, room, middleOf(spotsOf(must(island))));
      expect(Math.abs(middle.x - width / 2)).toBeLessThan(6);
      // The car comes from below, and drives upwards.
      expect(at.y).toBeGreaterThan(middle.y);
      expect(at.y).toBeLessThan(height);
      expect(Math.sin(heading)).toBeGreaterThan(0.7);
    }
  });

  test('has lanes that one can see, and the car in the one that it took', () => {
    const lanes = (ring: Ring) => {
      const { view, island, drives, broad } = must(ringShape(round, ring, room));
      const green = spotsOf(must(island));
      const middle = middleOf(green);
      const inside = green.reduce((sum, spot) => sum + away(spot, middle), 0) / green.length;
      const nearest = Math.min(...spotsOf(drives).map((spot) => away(spot, middle)));
      return { broad, dp: (nearest - inside) * view.scale };
    };
    const inner = lanes(two);
    const outer = lanes({ ...two, took: { ...must(two.took), lane: 'outer' } });
    // From the island to the middle of a lane is half of it, and to that of the next one half more than a whole one.
    expect(inner.dp).toBeGreaterThan(3.5);
    expect(outer.dp - inner.dp).toBeGreaterThan(8);
    expect(inner.broad).toBeGreaterThan(8);
  });
});

test('TC-APP-471 a roundabout that the map has as a point has no such picture', () => {
  const small: Extract<Place, { kind: 'ring' }> = { ...two, size: 'small' };
  expect(ringShape(round, small, sheet)).toBeUndefined();
});
