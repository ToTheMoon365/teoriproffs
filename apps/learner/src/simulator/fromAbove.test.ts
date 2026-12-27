// The lines of the roads stand where the scene comes (SWR-APP-375): the app
// works out the view from above in the same way as the camera of the world.
import { describe, expect, it } from '@jest/globals';
import { learnersRoad, roundaboutOf, roads } from '@teoriproffs/simulator';
import * as THREE from 'three';

import {
  partAtStart,
  partOfDrive,
  projectionAbove,
  underControls,
  wholeOf,
  type Place,
} from './fromAbove';
import { Camera } from './world/camera';

const car = { x: 0, y: -14, angle: Math.PI / 2, steer: 0 };
const places: readonly Place[] = [
  [0, 0, 0],
  [-3.5, -12, 0],
  [3.5, 14, 0],
  [16, 3.5, 0],
  [-20, -3.5, 1.5],
];

describe('the view from above', () => {
  it.each([
    ['a phone with nothing over the picture', 393, 852, 0],
    ['a phone with the question under it', 393, 852, 0.25],
    ['a large phone with a high sheet', 448, 931, 0.45],
    ['a tablet on its side', 1180, 820, 0.2],
  ])('is the same in the app and in the world on %s', (_, wide, high, covered) => {
    const camera = new Camera();
    camera.covered = covered;
    camera.look('above', true);
    camera.step(0, car, 0, [wide, high]);
    const project = projectionAbove(wide, high, covered, wholeOf({ signs: {}, turned: 0 }));
    for (const place of places) {
      const point = new THREE.Vector3(...place).project(camera.lens);
      const [x, y] = project(place);
      expect(x).toBeCloseTo(((point.x + 1) / 2) * wide, 2);
      expect(y).toBeCloseTo(((1 - point.y) / 2) * high, 2);
    }
  });
});

describe('the view from above in a drive (SWR-APP-437)', () => {
  const ring = roundaboutOf({ turned: 0 });

  it.each(roads)(
    'has the car and the road ahead of it in the picture to the end by the %s',
    (to) => {
      const { way, line } = ring.route(learnersRoad, to);
      for (const [wide, high] of [
        [393, 852],
        [360, 640],
        [820, 1180],
      ] as const) {
        for (let at = line - 24; at < way.length - 26; at += 1) {
          const speed = 8;
          const project = projectionAbove(wide, high, underControls, partOfDrive(way, at, speed));
          for (const ahead of [0, 6, 13]) {
            const { x, y } = way.at(at + ahead);
            const [left, down] = project([x, y, 0]);
            expect(left).toBeGreaterThan(0);
            expect(left).toBeLessThan(wide);
            expect(down).toBeGreaterThan(0);
            expect(down).toBeLessThan(high * (1 - underControls));
          }
        }
      }
    },
  );

  it('begins with the car below and the roundabout above it', () => {
    const place = { kind: 'roundabout', turned: 0 } as const;
    const { middle, reach } = partAtStart({ place, to: 'north', traffic: 'none' });
    expect(middle[1]).toBeLessThan(0);
    expect(reach).toBe(wholeOf(place).reach);
  });
});
