// What is drawn on the road after a mistake (SWR-APP-364): the way of the one
// who drives first, the line where the other one waits, and a ring round the
// place where they would have met.
import { poseOf, type Mover, type Waiting } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Band, flat } from './band';

/** The colour of the way of whoever drives first, and how strong it is. */
export const firstLook = ['#3f97ff', 0.92] as const;
const waits = { colour: '#ffc13b', strong: 0.96 };

/** The line across the road where somebody waits, and how much one sees of it, from 0 to 1. */
export function waitingLine({ way, line }: Pick<Waiting, 'way' | 'line'>): {
  readonly object: THREE.Mesh;
  strength: number;
} {
  const { x, y, angle } = way.at(line + 0.35);
  const object = flat(new THREE.PlaneGeometry(0.42, 2.7), waits.colour, waits.strong);
  object.position.set(x, y, 0.035);
  object.rotation.z = angle;
  const material = object.material as THREE.MeshBasicMaterial;
  return {
    object,
    get strength() {
      return material.opacity / waits.strong;
    },
    set strength(share) {
      material.opacity = waits.strong * share;
      object.visible = share > 0.01;
    },
  };
}

/**
 * The marks of a mistake: `first` drives first, and `waits` should have waited
 * at its line. `ends` is where the two of them are just before they touch.
 */
export function marksOf(
  waits: Waiting,
  first: Waiting,
  ends: readonly [waits: Mover, first: Mover],
): THREE.Group {
  const marks = new THREE.Group();
  // From where it stood, and through the place.
  marks.add(new Band(...firstLook).lay(first.way, first.at, 26).object);
  marks.add(waitingLine(waits).object);

  const [one, other] = ends.map((mover) => {
    const { x, y, angle } = poseOf(mover, mover.at);
    const { front } = mover.size;
    return [x + Math.cos(angle) * front, y + Math.sin(angle) * front] as const;
  });
  const ring = flat(new THREE.RingGeometry(2.5, 2.86, 48), '#d92d20', 0.95);
  ring.position.set((one![0] + other![0]) / 2, (one![1] + other![1]) / 2, 0.05);
  (ring.material as THREE.MeshBasicMaterial).depthTest = false;
  // After everything.
  ring.renderOrder = 7;
  marks.add(ring);
  return marks;
}
