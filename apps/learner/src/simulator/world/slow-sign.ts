// The sign of a slow vehicle, which others see from behind: a triangle on the
// back of an A-tractor (VVFS 2003:19, 4 kap. 160 to 164 §§).
import * as THREE from 'three';

import type { Model, VehicleMeta } from './models';
import { looks, type Look } from './solid';

/**
 * How wide it would be with its corners, how much of each side is cut off there, how large its middle
 * is beside the whole, and how high its lower edge hangs over the road, in metres: 0.6 to 1.8 is right.
 */
const sign = { wide: 0.44, cut: 0.09, middle: 0.66, at: 0.8 };
const high = (sign.wide * Math.sqrt(3)) / 2;

/** The triangle, point up, with its corners cut off, and so large beside the whole one. */
function triangle(large: number): THREE.ShapeGeometry {
  const corners = [-0.5, 0.5, 0].map((x, index) => {
    const y = index === 2 ? high : 0;
    return new THREE.Vector2(x * sign.wide * large, high / 3 + (y - high / 3) * large);
  });
  const points = corners.flatMap((corner, index) => {
    const [before, next] = [corners[(index + 2) % 3]!, corners[(index + 1) % 3]!];
    return [before, next].map((other) => corner.clone().lerp(other, sign.cut));
  });
  return new THREE.ShapeGeometry(new THREE.Shape(points));
}

/** How far back a car goes where the sign hangs, in metres. */
function rearOf({ parts }: Model<VehicleMeta>): number {
  const { at: low, wide } = sign;
  let rear = 0;
  for (const { geometry, material } of parts) {
    if (material !== 'paint') continue;
    const at = geometry.getAttribute('position');
    for (let point = 0; point < at.count; point += 1) {
      const z = at.getZ(point);
      if (Math.abs(at.getY(point)) > wide || z < low - 0.05 || z > low + high) continue;
      rear = Math.min(rear, at.getX(point));
    }
  }
  return rear;
}

/** The sign on the back of a car: its rim, and its middle just behind that. */
export function slowSign(car: Model<VehicleMeta>): [shape: THREE.BufferGeometry, look: Look][] {
  const rear = rearOf(car) - 0.02;
  // What is to the right of it is to the right of whoever drives behind.
  const [right, up, back] = [
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-1, 0, 0),
  ];
  const hangs = (out: number): THREE.Matrix4 =>
    new THREE.Matrix4().makeBasis(right, up, back).setPosition(rear - out, 0, sign.at);
  return [
    [triangle(1).applyMatrix4(hangs(0)), looks.slowrim!],
    [triangle(sign.middle).applyMatrix4(hangs(0.004)), looks.slow!],
  ];
}
