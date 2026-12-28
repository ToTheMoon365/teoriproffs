// What a driver sees with each look, and in which order they look before the
// car moves to a side (D-225): the mirror over the windscreen, the mirror on
// that side, over the shoulder where no mirror reaches, and only then the turn
// signal. It draws nothing, so the replay of a drive and the tests can use it.
import type { Point } from './geometry.ts';
import type { Pose } from './traffic.ts';

/** What the eyes of a driver can go to. */
export const lookTargets = [
  'ahead',
  'mirror',
  'sideLeft',
  'sideRight',
  'blindLeft',
  'blindRight',
] as const;
export type LookTarget = (typeof lookTargets)[number];

/** One look: what the eyes went to, and from when until when, in seconds. */
export interface Look {
  readonly at: LookTarget;
  readonly from: number;
  readonly until: number;
}

/**
 * The part of the ground that a look shows, from a place in the car: ahead of
 * its middle and to the left, in metres. `turn` is the middle of it, to the left
 * of straight ahead, and `half` is how wide it is to each side, in radians. It
 * reaches so far, in metres.
 */
export interface Sector {
  readonly from: readonly [ahead: number, left: number];
  readonly turn: number;
  readonly half: number;
  readonly reach: number;
}

const degrees = Math.PI / 180;
/** What one sees in the mirror on the right side and over the right shoulder. On the left side it is the same in a mirror. */
const side: Sector = { from: [0.76, -1.02], turn: -171 * degrees, half: 10 * degrees, reach: 30 };
const blind: Sector = { from: [-0.1, -0.5], turn: -129 * degrees, half: 31 * degrees, reach: 15 };
const other = (one: Sector): Sector => ({
  ...one,
  from: [one.from[0], -one.from[1]],
  turn: -one.turn,
});

/**
 * What each look shows. Between what the mirrors show and what one sees beside
 * the car without turning the head lies the part where no mirror reaches.
 */
export const sectors: Readonly<Record<LookTarget, Sector>> = {
  ahead: { from: [0.4, 0.2], turn: 0, half: 36 * degrees, reach: 46 },
  mirror: { from: [-1.6, 0], turn: Math.PI, half: 11 * degrees, reach: 38 },
  sideRight: side,
  sideLeft: other(side),
  blindRight: blind,
  blindLeft: other(blind),
};

/** The least turn from one angle to another, between minus pi and pi. */
const turnTo = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Where a sector begins in the world, and which way it goes there, for a car that stands so. */
export function sectorAt(
  { from: [ahead, left], turn }: Sector,
  { x, y, angle }: Pick<Pose, 'x' | 'y' | 'angle'>,
): { readonly x: number; readonly y: number; readonly angle: number } {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return {
    x: x + ahead * cos - left * sin,
    y: y + ahead * sin + left * cos,
    angle: angle + turn,
  };
}

/** Whether a look shows a point on the ground, for a car that stands so. */
export function shows(
  target: LookTarget,
  car: Pick<Pose, 'x' | 'y' | 'angle'>,
  [east, north]: Point,
): boolean {
  const sector = sectors[target];
  const { x, y, angle } = sectorAt(sector, car);
  const far = Math.hypot(east - x, north - y);
  if (far > sector.reach) return false;
  return Math.abs(turnTo(angle, Math.atan2(north - y, east - x))) <= sector.half;
}

/** The links of the chain before a car moves to a side, in their order. */
export const links = ['mirror', 'side', 'blind', 'signal'] as const;
export type Link = (typeof links)[number];

/** What a driver does before the car moves to a side. */
export interface Manoeuvre {
  readonly side: 'left' | 'right';
  /** When the car begins to move to that side, in seconds, and when the turn signal comes on, if it does. */
  readonly moves: number;
  readonly signals?: number | undefined;
}

/** The looks count when they come so long before the car moves at most, in seconds. */
const counts = 12;

/** What a look at a link of the chain goes to, on a side. */
export const targetOf = (link: Exclude<Link, 'signal'>, toSide: Manoeuvre['side']): LookTarget => {
  if (link === 'mirror') return 'mirror';
  if (link === 'side') return toSide === 'left' ? 'sideLeft' : 'sideRight';
  return toSide === 'left' ? 'blindLeft' : 'blindRight';
};

/**
 * Which links of the chain a driver did, and when. A look counts when it began
 * before the turn signal came on, because the signal says that one has looked
 * already. The signal counts when it came before the car moved.
 */
export function chainOf(
  { side: toSide, moves, signals }: Manoeuvre,
  looks: readonly Look[],
): readonly { readonly link: Link; readonly at: number | undefined }[] {
  const until = Math.min(signals ?? moves, moves);
  return links.map((link) => {
    if (link === 'signal') {
      return { link, at: signals !== undefined && signals < moves ? signals : undefined };
    }
    const target = targetOf(link, toSide);
    const all = looks.filter(
      ({ at, from }) => at === target && from < until && from > moves - counts,
    );
    return { link, at: all.at(-1)?.from };
  });
}
