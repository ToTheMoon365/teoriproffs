// The lane beside a great road that one comes on to it by, or leaves it by
// (accelerationsfält and retardationsfält), and where the car went over between
// the two (EP-024). Whoever joins a motorway goes over from that lane once, so
// here one knows what happened and asks only where. The map has the lane at two
// of three slip roads that lead on, and at one of three that lead off
// (tools/roads/README.md). Where it has none, the path of the car shows it, for
// the car had a road under it. Where the phone cannot tell, the car does what a
// calm driver does, and the app says that it guesses.
import { Line, pathsOf } from './beside.ts';
import { glide, laneWide, middleOf, overOn, type Over } from './changes.ts';
import { pointOn, stepAt, type Fix, type Run, type Way } from './match.ts';
import { turnBetween, type Lanes, type Roads } from './pack.ts';
import type { Slip, SlipLane } from './places.ts';
import { headingsOf, type Turning } from './turning.ts';

/** The lane of one slip road, and by which place of the drive one knows it. */
export interface SlipLaneAt extends Pick<Slip, 'way' | 'from'> {
  readonly lane: SlipLane;
}

const metres = {
  /** So far one sees the great road past the place where a slip road meets it. */
  great: 260,
  /** A lane that goes on for longer than this is one of the road, and nobody has to leave it. */
  lane: 700,
  /** The path of the car is followed for so long after its lane has ended, or before it began, and for so long at least. */
  after: 200,
  least: 350,
  /** The two roads have parted where their lines are so much further from each other than two lanes. */
  parts: 0.5,
  /** The lanes of the map begin so far before and after a new step. */
  soft: 10,
  /** So long the lane goes on after the car has left it, where the map does not know it. */
  ends: 20,
} as const;
/** The great road goes on nearly straight, in radians. */
const straight = 0.6;
/** With fewer places than this nobody knows the path. */
const least = 8;
/**
 * Where a calm driver goes over, as shares of the lane and in metres at the most. One speeds up in the lane that leads
 * on and then leaves it as soon as one can, and one drives into the one that leads off at once (3 kap. 23 §
 * trafikförordningen).
 */
const habits = {
  joins: { from: 0.35, long: 0.4, most: 90 },
  leaves: { from: 0.06, long: 0.5, most: 80 },
} as const;

/** The lane at each slip road, and where the car went over. Nothing where neither the map nor the phone knows of one. */
export function slipLanesOf(
  roads: Roads,
  ways: readonly Way[],
  fixes: readonly Fix[],
  turning: Turning | undefined,
  slips: readonly Slip[],
): readonly SlipLaneAt[] {
  return slips.flatMap((slip) => {
    const way = ways[slip.way];
    const meeting = way && meetingOf(roads, way, slip);
    if (meeting === undefined) return [];
    const seen = seenOver(roads, way!, slip, meeting, turning, fixes);
    const lane = slipLaneOf(way!, slip, meeting, seen);
    return lane === undefined ? [] : [{ way: slip.way, from: slip.from, lane }];
  });
}

/** Where a slip road meets its great road. */
export interface Meeting {
  /** The great road, also where the car was not on it, in metres of the way. */
  readonly great: Run;
  /** Where on the way the two roads part, so that there is land between them. */
  readonly parts: number;
  /** How far to the right of the line of the great road that of the way lies at a place. */
  readonly apartAt: (along: number) => number;
  /** How far to the left of the line of the great road the lane beside it lies at a place, and the right one of its own. */
  readonly leftsAt: (along: number) => readonly [beside: number, road: number];
  /** Where the lane of the map ends, or begins, in metres of the way, and whether it goes on with the road. */
  readonly mapped: Mapped | undefined;
}
interface Mapped {
  readonly ends: number;
  readonly stays: boolean;
}

/** A slip road with its great road, or nothing where that one begins or ends there, so that nobody goes over. */
export function meetingOf(roads: Roads, way: Way, slip: Slip): Meeting | undefined {
  const great = greatRoadBy(roads, way, slip);
  if (great === undefined) return undefined;
  const mapped = laneOnMap(roads, great, slip);
  const lefts = (along: number): readonly [number, number] => {
    const lanes = roads.lanesOf(stepAt(great, along));
    if (lanes === undefined) return [-laneWide, 0];
    const isBeside = mapped !== undefined && (along - slip.from) * (along - mapped.ends) < 0;
    const own = Math.min(isBeside ? Math.max(lanes.right, 1) + 1 : lanes.right + 1, lanes.count);
    return [middleOf(lanes, own) - laneWide, middleOf(lanes, own)];
  };
  // Where the road gets another lane its line may move to the side, and does so bit by bit.
  const leftsAt = (along: number) => {
    const [one, other] = [lefts(along - metres.soft), lefts(along + metres.soft)];
    return [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2] as const;
  };
  const line = new Line(roads, great, slip.from - metres.great, slip.from + metres.great);
  const past = slip.kind === 'joins' ? -1 : 1;
  const apart: number[] = [];
  for (let far = 0; far < metres.great; far += 1) {
    const along = slip.from + past * far;
    const heard = pointOn(roads, way, along);
    const there = line.beside({ at: 0, along, speed: 0, guessed: false, heard });
    if (there === undefined || -there.left > metres.parts - leftsAt(along)[0]) break;
    apart.push(-there.left);
  }
  const apartAt = (along: number) =>
    apart[Math.min(Math.max(Math.round(past * (along - slip.from)), 0), apart.length - 1)] ?? 0;
  return { great, parts: slip.from + past * apart.length, apartAt, leftsAt, mapped };
}

/** The steps from a place on, one after the other, on the side of it where the car is on the great road. */
const ownOf = ({ steps, starts }: Run, { kind, from }: Slip): readonly number[] => {
  const meets = starts.findIndex((start) => start > from - 0.01);
  return kind === 'joins' ? steps.slice(meets) : steps.slice(0, meets).reverse();
};

/** The great road: the way where the car is on it, and past the slip road where it goes on without the car. */
function greatRoadBy(roads: Roads, way: Way, slip: Slip): Run | undefined {
  const isGreat = (step: number) => {
    const { kind, oneWay } = roads.roadOf(step);
    return oneWay && !kind.endsWith('Link');
  };
  const all = ownOf(way, slip);
  const last = all.findIndex((step) => !isGreat(step));
  const own = last < 0 ? all : all.slice(0, last);
  const others: number[] = [];
  const isOn = slip.kind === 'joins';
  let [far, next] = [0, own[0]];
  while (next !== undefined && far < metres.great) {
    const { from, to, bearing } = roads.step(next);
    const turn = (step: number) => Math.abs(turnBetween(bearing, roads.step(step).bearing));
    next = (isOn ? roads.to(from) : roads.from(to))
      .filter((step) => isGreat(step) && turn(step) < straight)
      .sort((one, other) => turn(one) - turn(other))[0];
    if (next === undefined) break;
    others.push(next);
    far += roads.step(next).length;
  }
  if (others.length === 0) return undefined;
  const [before, after] = isOn ? [others, own] : [own, others];
  const steps = [...[...before].reverse(), ...after];
  const starts = [before.reduce((at, step) => at - roads.step(step).length, slip.from)];
  for (const step of steps) starts.push(starts.at(-1)! + roads.step(step).length);
  return { steps, starts };
}

/**
 * The lane that the map has beside the road: one that leads only on or off, one that the road does not have past the slip
 * road, or one at its right that begins or ends near by.
 */
function laneOnMap(roads: Roads, great: Run, slip: Slip): Mapped | undefined {
  const own = ownOf(great, slip);
  const lanes = roads.lanesOf(own[0]!);
  if (lanes === undefined) return undefined;
  let far = 0;
  const last = own.findIndex((step) => {
    if (far > metres.lane || (roads.laneCount(step) ?? 1) < lanes.count) return true;
    far += roads.step(step).length;
    return false;
  });
  const next = last < 0 || far > metres.lane ? undefined : own[last];
  const ends = slip.kind === 'joins' ? slip.from + far : slip.from - far;
  const past = great.steps[great.steps.indexOf(own[0]!) + (slip.kind === 'joins' ? -1 : 1)]!;
  const isBeside =
    lanes.right > 0 ||
    lanes.count - (roads.laneCount(past) ?? lanes.count) === 1 ||
    (next !== undefined && isAtRight(roads.lanesOf(own[last - 1]!), roads.lanesOf(next)));
  return isBeside ? { ends, stays: next === undefined } : undefined;
}

/** Whether a road has one lane more than another one, at its right. */
const isAtRight = (more: Lanes | undefined, less: Lanes | undefined): boolean =>
  more !== undefined &&
  more.count - (less?.count ?? 1) === 1 &&
  more.halves - (less?.halves ?? 1) === 2;

/** Where the phone saw the car go over, once and by one lane. */
function seenOver(
  roads: Roads,
  way: Way,
  slip: Slip,
  { great, parts, leftsAt, mapped }: Meeting,
  turning: Turning | undefined,
  fixes: readonly Fix[],
): Over | undefined {
  const isOn = slip.kind === 'joins';
  const lane = mapped === undefined || mapped.stays ? 0 : Math.abs(mapped.ends - slip.from);
  const long = Math.max(lane + metres.after, metres.least);
  const [from, to] = isOn
    ? [parts - metres.soft, slip.from + long]
    : [slip.from - long, parts + metres.soft];
  const line = new Line(roads, great, from, to);
  const [begins, ends] = [Math.max(from, great.starts[0]!), Math.min(to, great.starts.at(-1)!)];
  const places = way.moments
    .filter(({ along, guessed }) => !guessed && along >= begins && along <= ends)
    .flatMap((moment) => line.beside(moment) ?? []);
  const [path] = pathsOf(line, places, turning ?? headingsOf(fixes))
    .filter(({ length }) => length >= least)
    .sort((one, other) => other.length - one.length);
  if (path === undefined) return undefined;
  const lefts = (along: number) => {
    const [beside, road] = leftsAt(along);
    return isOn ? ([beside, road] as const) : ([road, beside] as const);
  };
  return overOn(path, lefts, turning !== undefined);
}

/** The lane as long as the map has it, and as long as the car was in it. Without the phone it is that of a calm driver. */
export function slipLaneOf(
  way: Way,
  slip: Slip,
  { parts, mapped }: Meeting,
  seen?: Over,
): SlipLane | undefined {
  const isOn = slip.kind === 'joins';
  const laneTo = (ends: number, over?: Over): SlipLane => {
    const [from, to] = isOn ? [parts, ends] : [ends, parts];
    if (over === undefined) return { from, to };
    const held = { from: Math.max(over.from, from), to: Math.min(over.to, to) };
    const middle = (held.from + held.to) / 2;
    const { speed } = way.moments.find(({ along }) => along >= middle) ?? way.moments.at(-1)!;
    const by = seen === undefined ? 'habit' : 'phone';
    return { from, to, over: { ...held, by, speed: Math.round(speed * 3.6) } };
  };
  if (seen !== undefined) {
    const [here, more] = isOn ? [seen.to, metres.ends] : [seen.from, -metres.ends];
    const ends = mapped?.ends ?? here + more;
    return laneTo(isOn ? Math.max(ends, here) : Math.min(ends, here), seen);
  }
  if (mapped === undefined) return undefined;
  if (mapped.stays) return laneTo(mapped.ends);
  const { from, long, most } = habits[slip.kind];
  const whole = Math.abs(mapped.ends - parts);
  const begins = Math.min(parts, mapped.ends) + from * whole;
  return laneTo(mapped.ends, { from: begins, to: begins + Math.min(long * whole, most) });
}

/** How far to the left of the line of its way the car drives at a slip road, in the lane beside the great road until it goes over, or from there on. */
export function leftAtSlip(
  { kind }: Slip,
  { over }: SlipLane,
  { leftsAt, apartAt }: Meeting,
  along: number,
): number {
  const [beside, road] = leftsAt(along);
  const gone =
    over === undefined
      ? 0
      : glide(Math.min(Math.max((along - over.from) / (over.to - over.from), 0), 1));
  const isBeside = over === undefined || kind === 'joins' ? 1 - gone : gone;
  return road + isBeside * (beside - road) + apartAt(along);
}
