// The way of somebody who leaves the road by a side road: along the line of
// the road until it turns, round the corner, and on along the side road.
import type { Size } from '../traffic.ts';
import type { Place, Track } from '../way.ts';

import type { Line } from './line.ts';
import type { SideRoad } from './road.ts';

/** Where somebody leaves the road, and the way that it follows there. */
export interface TurnsOff {
  readonly side: SideRoad['side'];
  /** Where it begins to turn, in metres along the road. */
  readonly from: number;
  /** Where its tail is out of the way of those behind it, in metres along its own way. */
  readonly out: number;
  readonly way: Track;
  /** How far along the road its hindmost corner is while it turns, which is less far than it has driven. */
  readonly tail: (s: number) => number;
}

/** How round the corner is that one drives, and how fast one drives there, in metres and m/s. */
export const corner = { radius: 9, speed: 5 } as const;
/** How far beside the middle of the side road one drives in, on its right half, in metres. */
const beside = 1.3;
/** So far round the corner a tail has left the lane, in metres. */
const cleared = 8;

/** Turns off to a side road. Whoever turns left goes over the lane of those who come towards. */
export function turningOff(
  line: Line,
  { at, side, long }: SideRoad,
  { rear, half }: Pick<Size, 'rear' | 'half'>,
): TurnsOff {
  const { radius } = corner;
  const left = side === 'left';
  // On its right half of the side road, which is nearer for whoever turns right.
  const from = at + (left ? beside : -beside) - radius;
  const round = (radius * Math.PI) / 2;
  const start = line.at(from);
  const way: Track = {
    length: from + round + long,
    at: (metres): Place => {
      const on = metres - from;
      if (on <= 0) return line.at(metres);
      const turned = Math.min(on / radius, Math.PI / 2);
      const beyond = Math.max(0, on - round);
      const sign = left ? 1 : -1;
      const angle = start.angle + sign * turned;
      // Round a corner one gets so far ahead, and so far out to the side.
      const ahead = radius * Math.sin(turned);
      const out = radius * (1 - Math.cos(turned)) + beyond;
      const [cos, sin] = [Math.cos(start.angle), Math.sin(start.angle)];
      return {
        x: start.x + cos * ahead - sin * out * sign,
        y: start.y + sin * ahead + cos * out * sign,
        angle,
        bend: beyond > 0 ? 0 : sign / radius,
      };
    },
  };
  const tail = (s: number): number => {
    const turned = Math.min(Math.max(s - from, 0) / radius, Math.PI / 2);
    return from + (radius - half) * Math.sin(turned) - rear * Math.cos(turned);
  };
  return { side, from, out: from + cleared + rear, way, tail };
}
