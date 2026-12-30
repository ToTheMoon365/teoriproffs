// A strip of asphalt with its lines as a picture from above has it (EP-024).
import { expect, test } from '@jest/globals';

import type { Strip } from './map/strips';
import { partOf } from './stripShape';

/** A road to the north, ten metres from one corner to the next one, with its right edge a lane to the right of its line. */
const roadWith = (lanes: readonly number[], other: Partial<Strip> = {}): Strip => ({
  corners: lanes.map((count, i) => ({
    ...{ x: 0, y: 10 * i, right: { x: 1, y: 0 }, along: 10 * i, much: 1 },
    ...{ edge: 4, wide: 4 * count, lanes: count },
  })),
  from: 'right',
  dashes: [1, 4],
  lines: lanes.map(() => [1, 1] as const),
  ...other,
});

test('TC-APP-471 a road has a broken line between its lanes only where it has them', () => {
  const { asphalt, edges, between, fades } = partOf(roadWith([2, 2, 2, 1, 1]));
  expect(asphalt).toBe(
    'M4.0 0.0L4.0 -10.0L4.0 -20.0L4.0 -30.0L4.0 -40.0L0.0 -40.0L0.0 -30.0L-4.0 -20.0L-4.0 -10.0L-4.0 0.0Z',
  );
  // The right edge and the left one, which comes in where the lane ends.
  expect(edges).toBe(
    'M4.0 0.0L4.0 -10.0L4.0 -20.0L4.0 -30.0L4.0 -40.0M-4.0 0.0L-4.0 -10.0L-4.0 -20.0L0.0 -30.0L0.0 -40.0',
  );
  expect(between).toBe('M0.0 0.0L0.0 -10.0L0.0 -20.0');
  expect(fades).toBeUndefined();
  expect(partOf(roadWith([1, 1])).between).toBe('');
});

test('TC-APP-475 an edge that one may drive over is a broken line, and one that another road covers is none', () => {
  const { edges, between } = partOf(
    roadWith([1, 1, 1, 1, 1], {
      lines: [
        [1, 0],
        [1, -1],
        [1, -1],
        [1, 1],
        [1, 1],
      ],
    }),
  );
  expect(edges).toBe('M4.0 0.0L4.0 -10.0L4.0 -20.0L4.0 -30.0L4.0 -40.0M0.0 -30.0L0.0 -40.0');
  expect(between).toBe('M0.0 -10.0L0.0 -20.0');
});
