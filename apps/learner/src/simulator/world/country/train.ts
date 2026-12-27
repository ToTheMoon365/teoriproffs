// The train on the railways of the country road: a small one for the region, of
// our own design, with a driver's cab at each end. Its front is at x = 0, and it
// goes the way of x.
import { train } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Pile, type Look } from '../solid';

import { box, disc, skin, type Spot } from './shapes';

const looks = {
  skirt: { colour: '#3b4046', rough: 0.7, metal: 0.2, bare: true },
  body: { colour: '#e9e6de', rough: 0.34, coat: true, bare: true },
  stripe: { colour: '#d2553b', rough: 0.36, coat: true, bare: true },
  band: { colour: '#12161a', rough: 0.2, coat: true, bare: true },
  roof: { colour: '#8f969c', rough: 0.62, metal: 0.25, bare: true },
} as const satisfies Record<string, Look>;
type Stuff = keyof typeof looks;
const pane: Look = { colour: '#2b3a45', rough: 0.08, coat: true, bare: true };
const seam: Look = { colour: '#17191b', rough: 0.8, bare: true };
const steel: Look = { colour: '#4a4f55', rough: 0.55, metal: 0.6, bare: true };
/** A window with the light on behind it. */
const warm: Look = { colour: '#ffd59a', rough: 0.4, glow: 0.62, bare: true };

/**
 * One side of its section, from the lowest edge to the middle of its roof: how
 * far aside and how high, in metres, and what the strip up to the next point is.
 */
const section: readonly (readonly [aside: number, high: number, stuff: Stuff])[] = [
  [1.3, 0.5, 'skirt'],
  [1.4, 0.62, 'skirt'],
  [1.44, 1.05, 'body'],
  [1.44, 1.3, 'stripe'],
  [1.44, 1.52, 'body'],
  [1.44, 2, 'band'],
  [1.42, 2.86, 'body'],
  [1.38, 3.2, 'body'],
  [1.26, 3.46, 'roof'],
  [0.98, 3.66, 'roof'],
  [0.55, 3.76, 'roof'],
  [0, 3.79, 'roof'],
];
/** Where the glass at the front begins in its section. */
const glassFrom = 5;

/** How the front goes in: so far behind the tip it is so wide, for its whole width, and so high, in metres. */
const nose = [
  { back: 0, wide: 0.74, high: 1.9 },
  { back: 0.14, wide: 0.83, high: 2.06 },
  { back: 0.6, wide: 0.92, high: 2.5 },
  { back: 1.3, wide: 0.975, high: 3.06 },
  { back: 2.05, wide: 1, high: 3.5 },
  { back: 2.9, wide: 1, high: 3.79 },
] as const;
/** The front lights are so far aside and so high, and so is the one over the glass. */
export const headLamps: readonly Spot[] = [
  [0.02, 0.72, 1.2],
  [0.02, -0.72, 1.2],
  [-1.86, 0, 3.5],
];
export const tailLamps: readonly Spot[] = [
  [-train.long - 0.02, 0.72, 1.2],
  [-train.long - 0.02, -0.72, 1.2],
];

const [cars, gap] = [3, 0.6];
const long = (train.long - gap * (cars - 1)) / cars;

/** A ring of its skin, from its lowest edge on one side over the roof to that on the other one. */
function ring(x: number, wide: number, high: number): Spot[] {
  const side = (way: 1 | -1): Spot[] =>
    section.map(([aside, up]) => [x, way * aside * wide, Math.min(up, high)]);
  return [...side(-1), ...side(1).reverse().slice(1)];
}
/** What a strip of a ring is, on both sides the same. */
const strips = section.slice(0, -1).map(([, , stuff]) => stuff);
const stuffAt = (strip: number): number =>
  strip < strips.length ? strip : 2 * strips.length - 1 - strip;

/** The hull of a car from its front to its back, with a cab at the front or none. */
function hull(pile: Pile, front: number, hasCab: boolean, at?: THREE.Matrix4): void {
  const last = section.at(-1)![1];
  const rings = hasCab
    ? [
        ...nose.map(({ back, wide, high }) => ring(front - back, wide, high)),
        ring(front - long, 1, last),
      ]
    : [ring(front, 1, last), ring(front - long, 1, last)];
  const parts = skin(rings, (from, strip): Stuff => {
    const part = stuffAt(strip);
    if (hasCab && from < nose.length - 2 && part >= glassFrom) return 'band';
    return strips[part]!;
  });
  for (const [stuff, shape] of parts) pile.add(shape, looks[stuff], at);
  for (const [points, way] of [
    [rings[0]!, 1],
    [rings.at(-1)!, -1],
  ] as const) {
    pile.add(end(points, way), hasCab && way > 0 ? looks.stripe : looks.skirt, at);
  }
}

/** The flat end of a hull, which faces along it. */
function end(points: readonly Spot[], way: 1 | -1): THREE.BufferGeometry {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  shape.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      points.flatMap(() => [way, 0, 0]),
      3,
    ),
  );
  const corners: number[] = [];
  for (let point = 1; point < points.length - 1; point += 1) {
    corners.push(0, ...(way > 0 ? [point + 1, point] : [point, point + 1]));
  }
  shape.setIndex(corners);
  return shape;
}

/** The doors and the windows of a car on both sides, from its middle on: where each one begins and ends, in metres. */
const doorsAt = [-6.1, 6.1] as const;
const panesAt = [-10.2, -8.3, -4, -2, 0, 2, 4, 8.3, 10.2] as const;
const half = { door: 0.75, pane: 0.88 };

/** The train as it stands, and the light in its windows. */
export function buildTrain(): { readonly body: THREE.Mesh; readonly lit: THREE.Mesh } {
  const [pile, light] = [new Pile(), new Pile()];
  const back = new THREE.Matrix4();
  for (let car = 0; car < cars; car += 1) {
    const front = -car * (long + gap);
    const middle = front - long / 2;
    // The last car is the first one turned round.
    const isLast = car === cars - 1;
    if (isLast) back.makeRotationZ(Math.PI).setPosition(2 * middle, 0, 0);
    hull(pile, front, car === 0 || isLast, isLast ? back : undefined);
    const hasCabAt = (x: number): boolean => (car === 0 && x > 9) || (isLast && x < -9);

    for (const way of [1, -1]) {
      const side = (near: number, far: number): [number, number] =>
        way > 0 ? [near, far] : [-far, -near];
      const flat = (x: number, wide: number, low: number, high: number, out: number) => {
        const [y0, y1] = side(out - 0.03, out);
        return box([middle + x - wide, y0, low], [middle + x + wide, y1, high]);
      };
      for (const x of doorsAt) {
        pile
          .add(flat(x, half.door, 1.02, 2.98, 1.458), looks.stripe)
          .add(flat(x, 0.012, 1.04, 2.96, 1.463), seam);
        for (const leaf of [-0.36, 0.36]) {
          pile.add(flat(x + leaf, 0.25, 1.85, 2.78, 1.466), pane);
          light.add(flat(x + leaf, 0.24, 1.87, 2.76, 1.471), warm);
        }
      }
      for (const x of panesAt) {
        if (hasCabAt(x)) continue;
        pile.add(flat(x, half.pane, 2.06, 2.78, 1.452), pane);
        light.add(flat(x, half.pane - 0.02, 2.08, 2.76, 1.458), warm);
      }
      for (const bogie of [-8.2, 8.2]) {
        const [y0, y1] = side(0.98, 1.14);
        pile.add(box([middle + bogie - 1.65, y0, 0.36], [middle + bogie + 1.65, y1, 0.62]), steel);
        for (const wheel of [-1.2, 1.2]) {
          pile.add(disc([middle + bogie + wheel, way * 0.78, 0.46], 0.46, 0.13, 'y'), steel);
        }
      }
    }
    pile.add(box([middle - 4.6, -1.2, 0.34], [middle + 4.6, 1.2, 0.6]), looks.skirt);
    for (const unit of [-5.4, 5.4]) {
      pile.add(
        box([middle + unit - 1.6, -0.86, 3.6], [middle + unit + 1.6, 0.86, 3.97]),
        looks.roof,
      );
    }
    if (!isLast) {
      const from = front - long;
      pile.add(box([from - gap - 0.1, -1.05, 0.8], [from + 0.1, 1.05, 3.4]), seam);
    }
  }
  return { body: pile.mesh(), lit: light.mesh() };
}
