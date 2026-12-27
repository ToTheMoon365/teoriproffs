// The simple shapes that the things beside the country road are put together
// of. Each of them stands where it is built, in metres.
import * as THREE from 'three';

export type Spot = readonly [x: number, y: number, z: number];

/** A box between two corners. */
export const box = ([x0, y0, z0]: Spot, [x1, y1, z1]: Spot): THREE.BufferGeometry =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
  );

/** A round post that stands, or that has another radius at its top. */
export const post = (
  [x, y, z]: Spot,
  high: number,
  radius: number,
  top = radius,
  sides = 12,
): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(top, radius, high, sides)
    .rotateX(Math.PI / 2)
    .translate(x, y, z + high / 2);

/** A round disc, or the wheel of a train, that faces along one of the axes. */
export const disc = (
  [x, y, z]: Spot,
  radius: number,
  deep: number,
  faces: 'x' | 'y',
  sides = 18,
): THREE.BufferGeometry => {
  const shape = new THREE.CylinderGeometry(radius, radius, deep, sides);
  if (faces === 'x') shape.rotateZ(Math.PI / 2);
  return shape.translate(x, y, z);
};

/** The skin through rings of as many points each, from the front to the back and from the right over the top to the left. Its strips are of different stuff, and `stuffOf` names it by the ring that a strip begins at and its number in it. */
export function skin<Stuff extends string>(
  rings: readonly (readonly Spot[])[],
  stuffOf: (ring: number, strip: number) => Stuff,
): Map<Stuff, THREE.BufferGeometry> {
  const wide = rings[0]!.length;
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  const all: number[] = [];
  const parts = new Map<Stuff, number[]>();
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let strip = 0; strip < wide - 1; strip += 1) {
      const a = ring * wide + strip;
      const corners = [a, a + 1, a + wide, a + 1, a + wide + 1, a + wide];
      all.push(...corners);
      const stuff = stuffOf(ring, strip);
      const part = parts.get(stuff) ?? [];
      part.push(...corners);
      parts.set(stuff, part);
    }
  }
  whole.setIndex(all);
  // It is round where two kinds of stuff meet too.
  whole.computeVertexNormals();
  return new Map([...parts].map(([stuff, corners]) => [stuff, partOf(whole, corners)]));
}

/** Some corners of a shape as a shape of their own, with only the points that they use. */
function partOf(whole: THREE.BufferGeometry, corners: readonly number[]): THREE.BufferGeometry {
  const used = [...new Set(corners)];
  const place = new Map(used.map((point, index) => [point, index]));
  const part = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) {
    const from = whole.getAttribute(name);
    const values = used.flatMap((point) => [from.getX(point), from.getY(point), from.getZ(point)]);
    part.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  }
  part.setIndex(corners.map((point) => place.get(point)!));
  return part;
}
