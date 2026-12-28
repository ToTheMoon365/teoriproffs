// The way of somebody who leaves the road by a side road: along the line of
// the road until it turns, round the corner, and on along the side road.
import { smooth } from '../geometry.ts';
import type { Size } from '../traffic.ts';
import type { Place, Track } from '../way.ts';

import type { Line } from './line.ts';
import { laneWide, type SideRoad, type Stretch } from './road.ts';

/** Where somebody leaves the road, and the way that it follows there. */
export interface TurnsOff {
  readonly side: SideRoad['side'];
  /** Where it begins to turn, in metres along the road. */
  readonly from: number;
  /** Where its tail is out of the way of those behind it, in metres along its own way. */
  readonly out: number;
  /** From where to where on its own way it is in the lane of those who come towards. Whoever turns right never is. */
  readonly across?: Stretch;
  readonly way: Track;
  /** How far along the road its hindmost corner is while it turns, which is less far than it has driven, and its foremost one. */
  readonly tail: (s: number) => number;
  readonly nose: (s: number) => number;
}

/** How round the corner is that one drives, and how fast one drives there, in metres and m/s. */
export const corner = { radius: 9, speed: 5 } as const;
/** So long the way round it is, in metres. */
export const quarter = (corner.radius * Math.PI) / 2;
/** How far beside the middle of the side road one drives in, on its right half, in metres. */
const beside = 1.3;
/** So far round the corner a tail has left the lane, in metres. */
const cleared = 8;
/** How far one is from the line in the middle before a left turn, and from who comes towards on the other side of it, in metres. */
const room = { line: 0.25, theirs: 0.5 };

/**
 * How far to the left of the middle of its lane somebody keeps before a left
 * turn: as near the middle of the road as it can (3 kap. 26 §), in metres.
 */
export const nearTheMiddle = (half: number): number => laneWide / 2 - half - room.line;
/** How much of that is left so many metres round the corner: at its end the car is on the right half of the side road. */
export const stillNear = (metres: number): number => 1 - smooth(0, quarter, metres);

/** From where to where round a left corner a part of somebody is in the lane of those who come towards, in metres. */
function acrossTheirs({ front, rear, half }: Pick<Size, 'front' | 'rear' | 'half'>): Stretch {
  const { radius } = corner;
  const step = 0.1;
  let into: number | undefined;
  for (let on = 0; ; on += step) {
    const turned = Math.min(on / radius, Math.PI / 2);
    const [sin, cos] = [Math.sin(turned), Math.cos(turned)];
    const beyond = Math.max(0, on - quarter);
    const middle = radius * (1 - cos) + beyond + nearTheMiddle(half) * stillNear(on);
    if (middle + front * sin + half * cos > laneWide / 2 + room.theirs) into ??= on;
    if (middle - rear * sin - half * cos > laneWide * 1.5 + room.line) return [into ?? 0, on];
  }
}

/** Turns off to a side road. Whoever turns left goes over the lane of those who come towards. */
export function turningOff(
  line: Line,
  { at, side, long }: SideRoad,
  size: Pick<Size, 'front' | 'rear' | 'half'>,
): TurnsOff {
  const { front, rear, half } = size;
  const { radius } = corner;
  const left = side === 'left';
  // On its right half of the side road, which is nearer for whoever turns right.
  const from = at + (left ? beside : -beside) - radius;
  const start = line.at(from);
  const way: Track = {
    length: from + quarter + long,
    at: (metres): Place => {
      const on = metres - from;
      if (on <= 0) return line.at(metres);
      const turned = Math.min(on / radius, Math.PI / 2);
      const beyond = Math.max(0, on - quarter);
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
  const turnedAt = (s: number): number => Math.min(Math.max(s - from, 0) / radius, Math.PI / 2);
  const tail = (s: number): number => {
    const turned = turnedAt(s);
    return from + (radius - half) * Math.sin(turned) - rear * Math.cos(turned);
  };
  const nose = (s: number): number => {
    const turned = turnedAt(s);
    return from + (radius + half) * Math.sin(turned) + front * Math.cos(turned);
  };
  const [into, off] = left ? acrossTheirs(size) : [];
  return {
    side,
    from,
    out: from + cleared + rear,
    ...(into !== undefined && off !== undefined && { across: [from + into, from + off] as const }),
    way,
    tail,
    nose,
  };
}
