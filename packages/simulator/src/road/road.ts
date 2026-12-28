// A road along a line: its lanes, its asphalt with the paint, the rails and the
// signs beside it. The rules, the drawing and those who drive all use the same
// numbers. Every place is `s` metres along the line and `d` metres to the left
// of it (line.ts).
import type { Point } from '../geometry.ts';

import type { Line } from './line.ts';
import { offSideRoad } from './side-road.ts';

/** Something that changes along the road, such as how far to the left an edge is. */
export type Along = (s: number) => number;

/**
 * The lanes that a road can have: those that the learner drives in, the slip
 * roads on to a motorway and off it with the lanes beside it, the edge of a
 * country road where slow ones keep and the lay-by beside it, and the lanes of
 * the others who come towards the learner. On a country road the left one is
 * also theirs.
 */
export type LaneId = 'right' | 'left' | 'on' | 'off' | 'edge' | 'aside' | 'towards' | 'towardsLeft';

export interface Lane {
  readonly id: LaneId;
  /** Where along the line one can drive in it. */
  readonly from: number;
  readonly to: number;
  /** How far to the left of the line its middle is. */
  readonly middle: Along;
  /** Whether one drives there against the way that the line goes. */
  readonly towards?: boolean;
  /** The lane to its left and the one to its right, and between which places one can change to them. */
  readonly beside: Readonly<Partial<Record<'left' | 'right', Passage>>>;
}

/** From where to where along the road something is. */
export type Stretch = readonly [from: number, to: number];

/** Where one can come from one lane to another. */
export interface Passage {
  readonly to: LaneId;
  readonly from: number;
  readonly until: number;
  /** The stretches between them in which the line is whole, so that nobody may drive over it. */
  readonly whole?: readonly Stretch[];
}

/** The stretch with a whole line that a place lies in, if any. */
export const wholeAt = ({ whole = [] }: Passage, s: number): Stretch | undefined =>
  whole.find(([from, to]) => s >= from && s <= to);

/** A stretch of asphalt between two edges. */
export interface Asphalt {
  readonly from: number;
  readonly to: number;
  readonly right: Along;
  readonly left: Along;
}

/** A line of paint through places on the road, whole or broken. */
export interface Stripe {
  readonly points: readonly Point[];
  readonly wide: number;
  /** How long each piece is, and how far it is from the start of one to the start of the next. */
  readonly pieces?: readonly [long: number, every: number];
}

/** A sign beside the road, or over it. */
export interface RoadPost {
  readonly s: number;
  readonly d: number;
  /** The sign by its code, and the number that stands on it when it has one. */
  readonly code: string;
  readonly says?: number;
  /** How wide the sign is and how high over the ground its lowest edge is, in metres. */
  readonly wide: number;
  readonly low: number;
}

/** A rail beside the road, that a car cannot pass. */
export interface Rail {
  readonly from: number;
  readonly to: number;
  readonly middle: Along;
}

/** Where a railway crosses the road, by the middle of its rails, whether it has lights and barriers, and from which side of the road its train comes. */
export interface Railway {
  readonly at: number;
  readonly barriers: boolean;
  /** Whether it has red lights although it has no barriers. */
  readonly lights?: true;
  readonly train: 'left' | 'right';
}

/** What a driver has read and still has to think of, from one place along the road to another: the signs of one post, by their codes and the numbers on them. */
export interface Notice {
  readonly from: number;
  readonly to: number;
  readonly signs: readonly Pick<RoadPost, 'code' | 'says'>[];
}

/** A road that comes to this one from a side, and ends there. It begins at the edge of the asphalt, with round corners (side-road.ts). */
export interface SideRoad {
  readonly at: number;
  readonly side: 'left' | 'right';
  /** Half its width, and how far out from the road it goes, in metres. */
  readonly half: number;
  readonly long: number;
}

export interface Road {
  readonly kind: 'motorway' | 'countryRoad';
  readonly line: Line;
  readonly lanes: Readonly<Partial<Record<LaneId, readonly Lane[]>>>;
  readonly asphalt: readonly Asphalt[];
  readonly stripes: readonly Stripe[];
  readonly rails: readonly Rail[];
  readonly posts: readonly RoadPost[];
  /** The highest speed that is allowed in a lane at a place, in km/h. */
  readonly limit: (lane: LaneId, s: number) => number;
  /** The speed that others have at a place where a limit or a bend slows them down, in m/s, by which way they drive. */
  readonly pace?: {
    readonly along: Along;
    readonly towards: Along;
    /** What the limits and the bends allow right there, however fast one comes. */
    readonly there: Along;
  };
  readonly railways?: readonly Railway[];
  readonly sideRoads?: readonly SideRoad[];
  /** What its signs warn of, in the order of the road. */
  readonly notices?: readonly Notice[];
}

/** What a driver has to think of at a place. A sign takes the place of the one before it. */
export const noticeAt = ({ notices = [] }: Pick<Road, 'notices'>, s: number): Notice | undefined =>
  notices.reduce<Notice | undefined>(
    (last, notice) => (s >= notice.from && s <= notice.to ? notice : last),
    undefined,
  );

/** How wide a lane is, in metres. */
export const laneWide = 3.65;
/** The highest speed outside built-up areas where no sign says another one, in km/h (3 kap. 17 §). */
export const baseSpeed = 70;

/** A lane of a road at a place along it, or undefined where there is none. */
export function laneAt(road: Road, id: LaneId, s: number): Lane | undefined {
  const lanes = road.lanes[id];
  return lanes?.find(({ from, to }) => s >= from && s <= to);
}

/** How far a place is from the edge of the asphalt, in metres and below zero on it. */
export function offRoad(
  { asphalt, sideRoads = [] }: Pick<Road, 'asphalt' | 'sideRoads'>,
  s: number,
  d: number,
): number {
  let least = Infinity;
  for (const { from, to, right, left } of asphalt) {
    if (s < from || s > to) continue;
    least = Math.min(least, Math.max(right(s) - d, d - left(s)));
    for (const one of sideRoads) {
      const out = one.side === 'right' ? right(s) - d : d - left(s);
      if (out > 0) least = Math.min(least, offSideRoad(one, s - one.at, out));
    }
  }
  return least;
}

/** A line of paint along the road from one place to another, that stays so far to the left of the line. */
export function stripeAlong(
  [from, to]: readonly [from: number, to: number],
  middle: Along,
  wide: number,
  pieces?: Stripe['pieces'],
): Stripe {
  const count = Math.max(1, Math.ceil((to - from) / 5));
  const points = Array.from({ length: count + 1 }, (_, index): Point => {
    const s = from + ((to - from) * index) / count;
    return [s, middle(s)];
  });
  return { points, wide, ...(pieces !== undefined && { pieces }) };
}
