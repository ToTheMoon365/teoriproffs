// In which lane the car of the films drives (EP-024). Where the phone knows the
// lane, or the two in the car said it, the car is there. Everywhere else it
// drives as a calm driver does: it stays in its lane as long as that goes on,
// is in good time in the lane from which it turns (3 kap. 25 § trafikförordningen),
// and goes over to the right one only where that is of use for a while (7 §).
import {
  laneWide,
  middleOf,
  turnBetween,
  type Road,
  type Roads,
  type Way,
} from '@teoriproffs/simulator/route';

/** What the driver sees of the roads. */
type Land = Pick<Roads, 'lanesOf' | 'roadOf' | 'step' | 'spot'>;

/** The car is in a lane from one place to another, in metres of the way. The lanes are counted from the right. Number 0 is one beside the road that the map does not have. */
export interface Known {
  readonly lane: number;
  readonly from: number;
  readonly to: number;
  /** From where to where it came there from the lane before, when the phone felt it. */
  readonly goes?: { readonly from: number; readonly to: number };
}

/** Where the car goes over from one place beside the line of its road to another, in metres of the way. */
export interface Shift {
  readonly from: number;
  readonly to: number;
  /** How far to the right it comes, in metres, and less than nothing to the left. */
  readonly by: number;
  /** Whether it goes over to another lane, and does not only follow its road as that gets wider or turns. */
  readonly isChange: boolean;
}

export interface Calm {
  readonly shifts: readonly Shift[];
  /** How far to the right of the line of its road the car drives at a place, in metres. */
  readonly at: (along: number) => number;
}

/** For so long a lane at the right has to go on, so long before a turn the car goes to the lane for it, and so long it takes to go there, or only to follow the road, in metres. Where a lane begins it takes so long until one can go there. */
const metres = { worth: 300, turn: 150, change: 45, soft: 20, begins: 10 };
/** Two places beside the line of a road that lie nearer each other than this are one lane, in metres. */
const same = 2.2;
/** Where the way turns so much it comes on to another road, in radians. */
const turns = 0.6;

/** How wide the asphalt of a road usually is, in metres, which the map seldom says. */
export function widthOf({ kind, oneWay, ring }: Road): number {
  if (ring) return 6.4;
  if (kind === 'service') return 4.2;
  if (kind === 'aisle') return 5.4;
  if (kind.endsWith('Link')) return 5;
  if (kind === 'residential' || kind === 'walkingSpeed') return oneWay ? 4.4 : 6;
  if (kind === 'street') return oneWay ? 4.4 : 6.4;
  return oneWay ? 7.2 : 7.8;
}

/** The lanes of a road from the right, each by how far to the right of the line of the road it lies, in metres. */
interface Beside {
  readonly all: readonly number[];
  /** Those that go on with the road. */
  readonly on: readonly number[];
}

function besideOf(roads: Land, step: number): Beside {
  const lanes = roads.lanesOf(step);
  if (lanes === undefined) {
    // It has one for each way.
    const road = roads.roadOf(step);
    const all = [road.oneWay || road.kind === 'aisle' ? 0 : widthOf(road) / 4];
    return { all, on: all };
  }
  const { count, left, right } = lanes;
  const all = Array.from({ length: count }, (_, i) => -middleOf(lanes, i + 1));
  const on = all.slice(right, count - left);
  return { all, on: on.length > 0 ? on : all };
}

/** Where the way comes on to another road, and to which side it leaves the one before. */
type Leaves = 'left' | 'right' | 'on';

function leavesAt(roads: Land, before: number | undefined, step: number): Leaves | undefined {
  if (before === undefined) return 'on';
  const [road, last] = [roads.roadOf(step), roads.roadOf(before)];
  if (road.ring || last.ring) return 'on';
  const isLink = ({ kind }: Road) => kind.endsWith('Link');
  if (isLink(road) !== isLink(last)) return isLink(road) ? 'right' : 'on';
  const turn = turnBetween(headingOf(roads, before), headingOf(roads, step));
  if (Math.abs(turn) < turns) return undefined;
  return turn > 0 ? 'left' : 'right';
}

function headingOf(roads: Land, step: number): number {
  const { from, to } = roads.step(step);
  const [here, there] = [roads.spot(from), roads.spot(to)];
  return Math.atan2(there.y - here.y, there.x - here.x);
}

export function calmOn(
  roads: Land,
  way: Pick<Way, 'steps' | 'starts'>,
  known: readonly Known[] = [],
): Calm {
  const { steps, starts } = way;
  const begins = (i: number) => starts[i] ?? 0;
  const lanes = steps.map((step) => besideOf(roads, step));
  const leaves = steps.map((step, i) => leavesAt(roads, steps[i - 1], step));
  /** Where the road that a step is on ends for the car. */
  const endOf = (i: number) => {
    const next = leaves.findIndex((side, k) => k > i && side !== undefined);
    return next < 0 ? undefined : { at: begins(next), side: leaves[next] };
  };
  /** Whether a lane at the right of the car goes on for so long that it is of use. */
  const isWorth = (i: number, along: number, mine: number, right: number): boolean => {
    let [here, there] = [mine, right];
    for (let k = i + 1; k < steps.length && leaves[k] === undefined; k += 1) {
      if (begins(k) - along >= metres.worth) return true;
      const { on } = lanes[k] ?? { on: [] };
      const [next, beside] = [nearest(on, here), nearest(on, there)];
      if (next === beside || Math.abs(beside - there) > same) return false;
      [here, there] = [next, beside];
    }
    return true;
  };

  /** Every place where the car may have to go over: where a road has other lanes, where one knows the lane, and in good time before a turn. */
  const places = [
    ...starts.slice(0, steps.length),
    ...known.flatMap(({ from, to, goes }) => [goes?.from ?? from, to]),
    ...steps.flatMap((_, i) => (leaves[i] === undefined ? [] : [begins(i) - metres.turn])),
  ]
    .filter((along) => along >= 0)
    .sort((one, other) => one - other);
  /** From where to where the car only follows its road, around the start of a step. In a roundabout it does so in there, and not on the way to it or from it. */
  const follows = (along: number, i: number) => {
    const isRing = (step: number | undefined) => step !== undefined && roads.roadOf(step).ring;
    const before = isRing(steps[i]) ? 0 : isRing(steps[i - 1]) ? metres.soft : metres.soft / 2;
    return { from: along - before, to: along - before + metres.soft };
  };
  /** From where to where it goes over to a lane that is there from a place on, before another one. */
  const goesOver = (along: number, until: number) => {
    const from = Math.min(along + metres.begins, Math.max(until - metres.change, along));
    const to = Math.min(from + metres.change, until);
    return { from: Math.min(from, to - metres.soft), to };
  };

  const shifts: Shift[] = [];
  let first: number | undefined;
  let right = 0;
  let before: readonly number[] = [];
  let i = 0;
  for (const along of new Set(places)) {
    while (i + 1 < steps.length && begins(i + 1) <= along) i += 1;
    const { all, on } = lanes[i] ?? { all: [0], on: [0] };
    const isNew = begins(i) === along && leaves[i] !== undefined;
    // A road with as many lanes as before may make room beside them for one that turns off.
    const number = on.length === before.length ? before.indexOf(right) : -1;
    const mine = on[number] ?? nearest(on, right);
    const isOver = !isNew && number < 0 && Math.abs(mine - right) > same;
    before = on;

    const outer = on[0] ?? 0;
    const there = known.find(({ from, to, goes }) => along >= (goes?.from ?? from) && along < to);
    const end = endOf(i);
    const wants = () => {
      if (there?.lane === 0) return (all[0] ?? outer) + laneWide;
      if (there !== undefined) return all[Math.min(there.lane, all.length) - 1] ?? outer;
      if (end !== undefined && end.side !== 'on' && end.at - along <= metres.turn + 0.01) {
        return (end.side === 'left' ? all.at(-1) : all[0]) ?? outer;
      }
      if (isNew) return outer;
      return mine !== outer && isWorth(i, along, mine, outer) ? outer : mine;
    };
    const goes = wants();
    const by = goes - right;
    if (first === undefined) first = goes;
    else if (Math.abs(by) > 0.05) {
      // Whoever takes another lane than the right one where the road gets wider goes over to it as well.
      const isChosen = there !== undefined && goes !== outer && Math.abs(by) > 1;
      const isOther = !isNew && goes !== mine && (Math.abs(by) > same || isChosen);
      const over = isOver
        ? { from: along - metres.change, to: along }
        : isOther
          ? goesOver(along, there?.to ?? Infinity)
          : follows(along, i);
      shifts.push({ ...(there?.goes ?? over), by, isChange: isOver || isOther });
    }
    right = goes;
  }
  return {
    shifts,
    at: (along) =>
      shifts.reduce(
        (sum, { from, to, by }) => sum + by * glide((along - from) / (to - from)),
        first ?? 0,
      ),
  };
}

/** The one of some places that lies nearest to another, and the right one of two that lie as near. */
function nearest(all: readonly number[], to: number): number {
  return all.reduce(
    (best, one) => (Math.abs(one - to) < Math.abs(best - to) - 0.01 ? one : best),
    all[0] ?? to,
  );
}

/** Softly from 0 to 1. */
export function glide(part: number): number {
  const held = Math.min(Math.max(part, 0), 1);
  return held - Math.sin(2 * Math.PI * held) / (2 * Math.PI);
}
