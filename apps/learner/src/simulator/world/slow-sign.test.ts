// The triangle on the back of the learner's A-tractor.
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';

import type { Model, VehicleMeta } from './models';
import { slowSign } from './slow-sign';

/** A car that is a box: 4.4 metres long, and with its back 2.2 metres behind its middle. */
const car = {
  parts: [
    {
      geometry: new THREE.BoxGeometry(4.4, 1.8, 1.4, 40, 20, 20).translate(0, 0, 1),
      material: 'paint',
    },
  ],
} as unknown as Model<VehicleMeta>;

describe('the sign of a slow vehicle', () => {
  it('TC-APP-409 hangs upright on the back of the car, 0.6 to 1.8 metres over the road and with its point up', () => {
    const signs = slowSign(car);
    expect(signs).toHaveLength(2);
    for (const [shape] of signs) {
      shape.computeBoundingBox();
      const { min, max } = shape.boundingBox!;
      // Behind the car, and not inside it.
      expect(max.x).toBeLessThan(-2.2);
      expect(min.x).toBeGreaterThan(-2.25);
      expect(max.x - min.x).toBeLessThan(0.001);
      expect(min.z).toBeGreaterThan(0.6);
      expect(max.z).toBeLessThan(1.8);
      // In the middle of the car, and turned to those behind.
      expect(min.y + max.y).toBeCloseTo(0);
      expect(shape.getAttribute('normal').getX(0)).toBeCloseTo(-1);
      const at = shape.getAttribute('position');
      const widest = (from: number, to: number): number =>
        Math.max(
          ...Array.from({ length: at.count }, (_, point) =>
            at.getZ(point) >= from && at.getZ(point) <= to ? Math.abs(at.getY(point)) : 0,
          ),
        );
      const middle = (min.z + max.z) / 2;
      expect(widest(min.z, middle)).toBeGreaterThan(widest(middle, max.z) * 3);
    }
  });
});
