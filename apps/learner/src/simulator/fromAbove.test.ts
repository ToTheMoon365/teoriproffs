// The lines of the roads stand where the scene comes (SWR-APP-375): the app
// works out the view from above in the same way as the camera of the world.
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';

import { projectionAbove, type Place } from './fromAbove';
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
    const project = projectionAbove(wide, high, covered);
    for (const place of places) {
      const point = new THREE.Vector3(...place).project(camera.lens);
      const [x, y] = project(place);
      expect(x).toBeCloseTo(((point.x + 1) / 2) * wide, 2);
      expect(y).toBeCloseTo(((1 - point.y) / 2) * high, 2);
    }
  });
});
