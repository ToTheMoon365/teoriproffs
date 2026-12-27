// A long road is drawn in pieces, so that a picture has only those that one can
// see: nothing that the haze hides, and simple trees far away.
import * as THREE from 'three';

/** How long each piece of a long road is, in metres. */
export const pieceLong = 100;
/** How far to the side of a road its forest goes, in metres. */
const beside = 90;
/** From how far away the trees of a piece are simple, in metres. */
const simple = 150;
/** Whoever is higher up than this sees the road from above, in metres. */
const above = 14;

/** What a road has in one of its pieces. */
export interface Piece {
  /** Its middle. */
  readonly at: THREE.Vector3;
  /** What is drawn from every place, what only from nearby, and what stands there instead when one is far away. */
  readonly all: readonly THREE.Object3D[];
  readonly near: readonly THREE.Object3D[];
  readonly far: readonly THREE.Object3D[];
  /** What is only drawn from the road, and what only from above it. */
  readonly low?: readonly THREE.Object3D[];
  readonly high?: readonly THREE.Object3D[];
}

/** Everything that a piece has. */
export const partsOf = ({ all, near, far, low = [], high = [] }: Piece): THREE.Object3D[] => [
  ...all,
  ...near,
  ...far,
  ...low,
  ...high,
];

/** Lets a picture have what one sees from a place, when the haze hides everything that is so far away. */
export function showFrom(pieces: readonly Piece[], eye: THREE.Vector3, haze: number): void {
  const reach = Math.hypot(pieceLong / 2, beside);
  const isAbove = eye.z > above;
  for (const { at, all, near, far, low = [], high = [] } of pieces) {
    const away = at.distanceTo(eye);
    const seen = away - reach < haze;
    const isNear = away < simple;
    for (const part of all) part.visible = seen;
    for (const part of near) part.visible = seen && isNear;
    for (const part of far) part.visible = seen && !isNear;
    for (const part of low) part.visible = seen && !isAbove;
    for (const part of high) part.visible = seen && isAbove;
  }
}
