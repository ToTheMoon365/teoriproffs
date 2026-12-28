// Where a driver looks, as the light that falls from the car to it (EP-024): the
// two mirrors at the sides and the one inside show what is behind, the blind spots
// are what none of them shows, and the rest one sees through the windows. In units
// of the drawing from the middle of the car, which points to the right.
import type { Look } from './film';

interface Cone {
  /** Which way it goes, in degrees with the clock from straight ahead, and half of how wide it is. */
  readonly turn: number;
  readonly half: number;
  readonly far: number;
  /** The mirror or the window that one looks into. */
  readonly from: readonly [number, number];
}

const cones: Readonly<Record<Look, Cone>> = {
  rear: { turn: 180, half: 11, far: 118, from: [-9, 0] },
  leftMirror: { turn: -161, half: 9, far: 112, from: [4, -8] },
  rightMirror: { turn: 161, half: 9, far: 112, from: [4, 8] },
  leftBlind: { turn: -118, half: 25, far: 66, from: [0, -5] },
  rightBlind: { turn: 118, half: 25, far: 66, from: [0, 5] },
  left: { turn: -58, half: 24, far: 150, from: [5, -2] },
  right: { turn: 58, half: 24, far: 150, from: [5, 2] },
  ahead: { turn: 0, half: 15, far: 120, from: [12, 0] },
};

export interface ConeShape {
  readonly path: string;
  /** What its picture shows: left, top, width and height. */
  readonly box: readonly [number, number, number, number];
  readonly from: readonly [number, number];
  readonly far: number;
}

export function coneOf(look: Look): ConeShape {
  const {
    turn,
    half,
    far,
    from: [x, y],
  } = cones[look];
  const rim = Array.from({ length: 13 }, (_, i) => {
    const angle = ((turn - half + (i / 12) * 2 * half) * Math.PI) / 180;
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far] as const;
  });
  const all = [[x, y] as const, ...rim];
  const [left, top] = [Math.min(...all.map(([a]) => a)), Math.min(...all.map(([, b]) => b))];
  return {
    path: `M${all.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}Z`,
    box: [
      left,
      top,
      Math.max(...all.map(([a]) => a)) - left,
      Math.max(...all.map(([, b]) => b)) - top,
    ],
    from: [x, y],
    far,
  };
}
