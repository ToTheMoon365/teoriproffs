// Where a side road meets the road: its round corners. The rules, the ground of
// the world and the lines of the picture before the scene all use the same.
import type { Point } from '../geometry.ts';

import type { SideRoad } from './road.ts';

/** How round the corner is between the edge of the road and that of a side road, in metres. */
export const cornerRadius = 7;

/**
 * How far a place is from the asphalt of a side road with its corners, in metres
 * and below zero on it.
 *
 * @param beside How far the place is from the middle of the side road, along the road.
 * @param out How far it is from the edge of the road.
 */
export function offSideRoad(
  { half, long }: Pick<SideRoad, 'half' | 'long'>,
  beside: number,
  out: number,
): number {
  const aside = Math.abs(beside) - half;
  const r = cornerRadius;
  const isCorner = aside < r && out < r;
  const off = isCorner ? r - Math.hypot(r - aside, r - out) : Math.min(aside, out);
  return Math.max(off, out - long);
}

/**
 * The corner on one side of a side road, from the edge of the road to that of
 * the side road: how far each point is from the middle of the side road, along
 * the road, and how far out from the road.
 */
export function cornerOf({ half }: Pick<SideRoad, 'half'>, steps = 8): Point[] {
  return Array.from({ length: steps + 1 }, (_, step): Point => {
    const turned = (step / steps) * (Math.PI / 2);
    return [half + cornerRadius * (1 - Math.sin(turned)), cornerRadius * (1 - Math.cos(turned))];
  });
}
