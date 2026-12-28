import { poseOf, type Moment, type WalkerNow } from '../src/index.ts';

/** What one has to know of a car to say where its body is. */
export type Drives = Parameters<typeof poseOf>[0];

/** How far somebody who walks is from the body of a car, in metres. Below zero they touch. */
export function roomTo({ x, y }: WalkerNow, mover: Drives, moment: Moment): number {
  const { x: east, y: north, angle } = poseOf(mover, moment.at, moment);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const on = (x - east) * cos + (y - north) * sin;
  const off = Math.abs((y - north) * cos - (x - east) * sin) - mover.size.half;
  const along = Math.max(on - mover.size.front, -on - mover.size.rear);
  return Math.max(along, off) < 0
    ? Math.max(along, off)
    : Math.hypot(Math.max(along, 0), Math.max(off, 0));
}
