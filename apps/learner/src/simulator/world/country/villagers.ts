// Those who walk beside the road through the village. No driver has to let
// them pass, but whoever drives there has to see that people are near
// (3 kap. 15 §). They are the same in every drive.
import {
  smooth,
  village,
  type LongRoad,
  type WalkerLooks,
  type WalkerNow,
} from '@teoriproffs/simulator';

import type { Walks } from '../walkers';

/** The paths beside the road: how far to the left of its line their middles are, how wide they are, and where they begin after the sign of the village, in metres. */
export const paths = { right: -5.4, left: 8.2, wide: 1.5, begins: 4 } as const;
/** And they end so long before the road does. */
export const endsBefore = 10;

/** Somebody on a path: where when a drive begins, in metres after the sign of the village, which way they go and how fast, in m/s. */
interface Villager extends Walks {
  readonly path: 'left' | 'right';
  readonly from: number;
  /** 1 when they go the way of the learner, and -1 when they come towards the car. */
  readonly way: 1 | -1;
  readonly pace: number;
  /** How far to the left of the middle of the path, in metres. */
  readonly beside?: number;
}

const one = (
  looks: WalkerLooks,
  where: Omit<Villager, 'id' | 'looks'>,
  index: number,
): Villager => ({ id: `villager-${looks}-${String(index)}`, looks, ...where });

/** A child on the way home from school, two who go together, and a few more. */
const all: readonly Villager[] = [
  one('child', { path: 'right', from: 97, way: -1, pace: 1.35, beside: -0.3 }, 0),
  one('woman', { path: 'left', from: 42, way: 1, pace: 1.25, beside: 0.08 }, 1),
  one('child', { path: 'left', from: 41.6, way: 1, pace: 1.25, beside: -0.55 }, 2),
  one('man', { path: 'right', from: 158, way: -1, pace: 1.4, beside: 0.35 }, 3),
  one('man', { path: 'left', from: 176, way: -1, pace: 1.3, beside: 0.7 }, 4),
  one('woman', { path: 'right', from: 178, way: 1, pace: 1.35 }, 5),
];
export const villagers: readonly Walks[] = all;

/** They turn the head to a car that is this near, in metres along the road, and so far, in radians. */
const looksUp = { near: 9, far: 24, turns: 0.6 };

/** Where all of them are, so many seconds into a drive, and with the learner's car so far along the road. */
export function villagersAt({ line }: LongRoad, seconds: number, car: number): WalkerNow[] {
  return all.map(({ path, from, way, pace, beside = 0 }) => {
    // Whoever comes to the end of the path stays there, when somebody takes that long.
    const room = way === 1 ? line.length - endsBefore - village.from - from : from - paths.begins;
    const at = Math.min(pace * seconds, room);
    const speed = at < room ? pace : 0;
    const s = village.from + from + way * at;
    const { x, y, angle } = line.at(s, paths[path] + beside);
    const away = Math.abs(s - car);
    // The road is to the left of who goes with the traffic, and to the right of who comes on the same side.
    const side = way * (path === 'right' ? 1 : -1);
    const head = side * looksUp.turns * (1 - smooth(looksUp.near, looksUp.far, away));
    return { at, speed, x, y, angle: way === 1 ? angle : angle + Math.PI, head };
  });
}
