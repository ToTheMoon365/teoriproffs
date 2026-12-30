// Which lane the car took in a roundabout with two lanes (EP-024). The places of
// a phone are some metres wrong, and a lane is no wider than that. But how fast
// the car went and how it turned give its path as one stiff shape, right to
// within some decimetres. This lays the shape on the places of the phone, and
// sees how far beside the lines of the map it lies before the roundabout, in it
// and after it. Then it weighs every way to go through: from which lane, in which
// one around, and out in which one. Where the phone cannot settle it, what most
// people do does, and the app says that it guesses.
import { bent, type Corner } from './beside.ts';
import { middleOf } from './changes.ts';
import { stepAt, type Fix, type Moment, type Way } from './match.ts';
import { turnBetween, type Roads, type Spot } from './pack.ts';
import type { Ring } from './places.ts';
import type { Turning } from './turning.ts';

/** How the car went through a roundabout with two lanes, if it took this one of them. */
export interface RingWay {
  /** How likely that is, from 0 to 1. The two of a roundabout are 1 together. */
  readonly share: number;
  /** The lanes that the car came in from and went out in, counted from the right, where the map has more than one. */
  readonly came: number | undefined;
  readonly went: number | undefined;
  /** Where the car went over to the lane that it came in from, when the phone saw it: from which one, and from where to where, in metres of the way. */
  readonly over: { readonly lane: number; readonly from: number; readonly to: number } | undefined;
}

export interface RingLanes {
  /** The roundabout: which of the ways it is on, and where it begins there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly inner: RingWay;
  readonly outer: RingWay;
}

/** How far apart the middles of the two lanes of a roundabout are, in metres. They are wider than those of a road. */
export const ringLaneWide = 4.5;

const metres = {
  /** The path is followed from so far before the roundabout to so far after it. */
  before: 95,
  after: 60,
  /**
   * Where the car lies in its lane and drives along it, from and to: well before the roundabout, just before it, in it,
   * from where it begins and to where it ends, and after it.
   */
  zones: { far: [-92, -52], near: [-34, -9], ring: [11, -13], out: [11, 42] },
} as const;
type Zone = keyof typeof metres.zones;
const zones = ['far', 'near', 'ring', 'out'] as const satisfies readonly Zone[];

/** How wrong everything is, fitted to real drives of a phone. */
const wrong = {
  /** A place by itself, in metres, and how many places in a row are wrong in the same way. */
  place: 0.5,
  alike: 4,
  /** All places of one roundabout together, in metres. */
  phone: 3,
  /** The length of the path, as a share of it. */
  scale: 0.012,
  /** How much later than its places the speed and the headings of a phone come, in seconds, and how sure that is. */
  late: 0.5,
  lates: 0.25,
  /** How far beside the middle of its lane a car drives, in metres, and over how long a way it does so in the same way. */
  drives: 0.8,
  along: 14,
  /** How far beside its place on the earth a line of the map lies, against the others, in metres. */
  map: 0.8,
  /** How much of that the two parts of the way in have in common, as a share. */
  same: 0.85,
  /** The same where nobody knows the lanes. */
  unknown: 2.5,
} as const;

/** How often the path has a point, in seconds. */
const each = 0.25;
/** Without a gyroscope nobody knows how the car turned between two headings that are further apart than both of these, in seconds and in metres. */
const gap = { lasts: 3, long: 20 };
/** Slower than this, in metres a second, a phone does not know its heading, and standing still it says nothing new of its place. */
const slow = { heading: 1.5, place: 0.7 };
/** With fewer places than this, or none so good, in metres, the phone says nothing. */
const least = { places: 6, good: 1.4 };
/** What most people do in Sweden. Nobody has counted it, so these shares are those of a traffic teacher. */
const habits = {
  /** To take the left one of two lanes, or the inner one from a road with one lane, by where they are going. */
  left: { right: 0.03, straight: 0.25, left: 0.85, back: 0.95 },
  /** To come into the inner lane from the left lane, from the right one, and from one between two others. */
  inner: { left: 0.96, right: 0.05, between: 0.5 },
  /** To go out in the left lane from the inner one and from the outer one. */
  out: { inner: 0.65, outer: 0.07 },
  /** To have been in the right lane already well before, for whoever comes in from the right one and from another one. */
  far: { right: 0.93, other: 0.6 },
  /** To drive on in the roundabout from its outer lane where that leads out. */
  ends: 0.02,
} as const;

/** How the car went through each roundabout, if it has two lanes. The map does not know that of all of them. */
export function ringLanesOf(
  roads: Roads,
  ways: readonly Way[],
  fixes: readonly Fix[],
  turning: Turning | undefined,
  rings: readonly Ring[],
): readonly RingLanes[] {
  const headings = new Map(fixes.map(({ at, heading }) => [at, heading]));
  return rings.flatMap((ring) => {
    const way = ways[ring.way];
    if (way === undefined) return [];
    const seen = seenAt(roads, way, ring, headings, turning);
    const stories = weighed(storiesOf(lanesAround(roads, way, ring), ring), seen);
    const wayIn = (lane: Story['ring']): RingWay => {
      const those = stories.filter(({ story }) => story.ring === lane);
      const share = those.reduce((sum, one) => sum + one.share, 0);
      const { story } = those.reduce((best, one) => (one.share > best.share ? one : best));
      return { share, came: story.near, went: story.out, over: overIn(those, story, seen, ring) };
    };
    return [{ way: ring.way, from: ring.from, outer: wayIn(1), inner: wayIn(2) }];
  });
}

/** How likely it has to be that the car went over to another lane on the way in, and how long that takes at least, in metres. */
const goesOver = { share: 0.6, long: 24 };

/** Where the car went over to the lane that it came in from, in the middle of all the ways to have done so. */
function overIn(
  stories: readonly Weighed[],
  { far, near }: Story,
  seen: Seen | undefined,
  { from: entry }: Ring,
): RingWay['over'] {
  if (seen === undefined || far === undefined || near === undefined || far === near)
    return undefined;
  const sum = (of: readonly Weighed[]) => of.reduce((all, { share }) => all + share, 0);
  if (
    sum(stories.filter(({ story }) => story.far !== story.near)) <
    goesOver.share * sum(stories)
  ) {
    return undefined;
  }
  // Three quarters of the way over lie between the last place where one quarter was left behind, and the next one.
  const [began, ended] = [seen.left[0]!, seen.left[1]!];
  const gone = seen.sides.map(({ along, left }) => ({
    along,
    share: (left - began) / (ended - began),
  }));
  const first = gone.filter(({ share }) => share < 1 / 4).at(-1);
  const last = gone.find(({ along, share }) => share > 3 / 4 && along > (first?.along ?? 0));
  if (first === undefined || last === undefined) return undefined;
  const [middle, long] = [
    (first.along + last.along) / 2,
    Math.max(2 * (last.along - first.along), goesOver.long),
  ];
  return { lane: far, from: middle - long / 2, to: Math.min(middle + long / 2, entry) };
}

// ---- The lanes of the map

/** How far to the left of the line of the map the middles of the lanes are, from the right. Nothing where the map does not know them. */
interface Lanes {
  readonly far: readonly number[] | undefined;
  readonly near: readonly number[] | undefined;
  readonly ring: readonly [outer: number, inner: number];
  readonly out: readonly number[] | undefined;
}

function lanesAround(roads: Roads, way: Way, { from, to }: Ring): Lanes {
  const at = (along: number): readonly number[] | undefined => {
    if (along < 0 || along > way.starts.at(-1)!) return undefined;
    const lanes = roads.lanesOf(stepAt(way, along));
    return lanes === undefined
      ? undefined
      : Array.from({ length: lanes.count }, (_, k) => middleOf(lanes, k + 1));
  };
  const { zones: where } = metres;
  const [near, far] = [at(from + where.near[1] - 5), at(from + where.far[1] - 5)];
  return {
    // Only between the same lanes does one see that the car went over.
    far: far?.length === near?.length ? far : undefined,
    near,
    ring: [-ringLaneWide / 2, ringLaneWide / 2],
    out: at(to + where.out[0] + 5),
  };
}

// ---- The stories

/** The lane in each part, counted from the right. Nothing where the map does not have more than one. */
interface Story {
  readonly far: number | undefined;
  readonly near: number | undefined;
  readonly ring: 1 | 2;
  readonly out: number | undefined;
  /** How far to the left of the line of the map that is in each part, where it is known, in metres. */
  readonly lefts: Readonly<Record<Zone, number | undefined>>;
  /** How many of a hundred people do so, as a share. */
  readonly habit: number;
}

function storiesOf(lanes: Lanes, { turn, outerEnds }: Ring): readonly Story[] {
  const numbers = (of: readonly number[] | undefined) =>
    of === undefined || of.length < 2 ? [undefined] : of.map((_, i) => i + 1);
  /** The share of the lane furthest to the left, and the others have the rest. */
  const shares = (lane: number, of: readonly number[] | undefined, left: number) => {
    const count = of?.length ?? 1;
    return lane === count ? left : (1 - left) / Math.max(count - 1, 1);
  };
  const leftOf = (of: readonly number[] | undefined, lane: number | undefined) =>
    of?.[(lane ?? 1) - 1];
  return numbers(lanes.far).flatMap((far) =>
    numbers(lanes.near).flatMap((near) =>
      ([1, 2] as const).flatMap((ring) =>
        numbers(lanes.out).map((out) => {
          const count = lanes.near?.length ?? 1;
          const side = near === count ? 'left' : near === 1 ? 'right' : 'between';
          const inner = near === undefined ? habits.left[turn] : habits.inner[side];
          const toRight = habits.far[near === 1 ? 'right' : 'other'];
          const habit =
            (near === undefined ? 1 : shares(near, lanes.near, habits.left[turn])) *
            (ring === 2 ? inner : (1 - inner) * (outerEnds === undefined ? 1 : habits.ends)) *
            (out === undefined
              ? 1
              : shares(out, lanes.out, habits.out[ring === 2 ? 'inner' : 'outer'])) *
            (far === undefined
              ? 1
              : far === 1
                ? toRight
                : (1 - toRight) / Math.max((lanes.far?.length ?? 2) - 1, 1));
          const lefts = {
            far: leftOf(lanes.far, far),
            near: leftOf(lanes.near, near),
            ring: lanes.ring[ring - 1],
            out: leftOf(lanes.out, out),
          };
          return { far, near, ring, out, lefts, habit };
        }),
      ),
    ),
  );
}

interface Weighed {
  readonly story: Story;
  readonly share: number;
}

/** How likely each story is, by what most people do and by what the phone saw. */
function weighed(stories: readonly Story[], seen: Seen | undefined): readonly Weighed[] {
  const scores = stories.map(
    (story) => Math.log(story.habit) - (seen === undefined ? 0 : cost(story, seen)),
  );
  const best = Math.max(...scores);
  const all = scores.map((score) => Math.exp(score - best));
  const sum = all.reduce((total, one) => total + one, 0);
  return stories.map((story, i) => ({ story, share: all[i]! / sum }));
}

/** Whether a part is on the way in. */
const zoneIn = (zone: Zone): boolean => zone === 'far' || zone === 'near';

/** How badly a story fits where the path lies, as the logarithm of how unlikely that is. */
function cost({ lefts }: Story, { left, unsure }: Seen): number {
  const isKnown = (zone: Zone) => lefts[zone] !== undefined;
  const spread = unsure.map((row, i) =>
    row.map((value, k) => {
      const [one, other] = [zones[i]!, zones[k]!];
      if (one === other) return value + (isKnown(one) ? wrong.map : wrong.unknown) ** 2;
      const isIn = zoneIn(one) && zoneIn(other) && isKnown(one) && isKnown(other);
      return value + (isIn ? wrong.same * wrong.map ** 2 : 0);
    }),
  );
  const { inverse, size } = inverted(spread);
  const off = zones.map((zone, i) => left[i]! - (lefts[zone] ?? 0));
  const fits = off.reduce(
    (sum, one, i) => sum + one * inverse[i]!.reduce((all, value, k) => all + value * off[k]!, 0),
    0,
  );
  return fits / 2 + Math.log(size) / 2;
}

// ---- The path

/** How far to the left of the lines of the map the path lies in each part, in metres, and how unsure that is with the others. */
interface Seen {
  readonly left: readonly number[];
  readonly unsure: readonly (readonly number[])[];
  /** How far beside the places of the phone the path lies, in metres. */
  readonly apart: number;
  /** How far to the left of the line of the map the path lies on the way in, point by point, in metres of the way. */
  readonly sides: readonly { readonly along: number; readonly left: number }[];
}

/** A point of the path from its own start, with when it was, how far the car had gone, and where that is on the way. */
interface Point extends Spot {
  readonly at: number;
  readonly gone: number;
  readonly along: number;
}

/** The path of the car through a roundabout, as its speed and its turning give it, or nothing where the phone lost one of them. */
function pathOf(
  moments: readonly Moment[],
  headings: ReadonlyMap<number, number | undefined>,
  turning: Turning | undefined,
): readonly Point[] | undefined {
  const [first, last] = [moments[0], moments.at(-1)];
  if (first === undefined || last === undefined) return undefined;
  const steps: { at: number; gone: number; speed: number; along: number }[] = [];
  let gone = 0;
  let k = 0;
  for (let at = first.at + each / 2; at < last.at; at += each) {
    while (k < moments.length - 2 && moments[k + 1]!.at <= at) k += 1;
    const [one, other] = [moments[k]!, moments[k + 1]!];
    const share = (at - one.at) / (other.at - one.at);
    const speed = one.speed + share * (other.speed - one.speed);
    gone += speed * each;
    const along = one.along + share * (other.along - one.along);
    steps.push({ at, gone: gone - (speed * each) / 2, speed, along });
  }
  const course = turning === undefined ? byHeadings(moments, steps, headings) : undefined;
  const points: Point[] = [{ at: first.at, gone: 0, along: first.along, x: 0, y: 0 }];
  for (const { at, gone: far, speed, along } of steps) {
    const turned = course === undefined ? turning?.(at) : course(far);
    if (turned === undefined) return undefined;
    const { x, y } = points.at(-1)!;
    points.push({
      ...{ at: at + each / 2, gone: far + (speed * each) / 2, along },
      x: x + speed * each * Math.cos(turned),
      y: y + speed * each * Math.sin(turned),
    });
  }
  return points;
}

/** Which way the car pointed after so many metres, by the headings of the phone. A car that stands still does not turn, so it counts metres and not seconds. */
function byHeadings(
  moments: readonly Moment[],
  steps: readonly { readonly at: number; readonly gone: number }[],
  headings: ReadonlyMap<number, number | undefined>,
): (gone: number) => number | undefined {
  const known: { at: number; gone: number; turned: number }[] = [];
  let i = 0;
  for (const { at, speed } of moments) {
    const heading = headings.get(at);
    if (heading === undefined || speed <= slow.heading) continue;
    while (i < steps.length - 1 && steps[i + 1]!.at <= at) i += 1;
    const bearing = Math.PI / 2 - (heading * Math.PI) / 180;
    const before = known.at(-1)?.turned;
    const turned = before === undefined ? bearing : before + turnBetween(before, bearing);
    known.push({ at, gone: steps[i]?.gone ?? 0, turned });
  }
  return (gone) => {
    const next = known.findIndex((one) => one.gone > gone);
    const [before, after] = [known.at(next === -1 ? -1 : next - 1), known[next]];
    if (next === 0 || after === undefined || before === undefined) {
      const end = next === 0 ? after : before;
      return end !== undefined && Math.abs(end.gone - gone) < gap.long / 2 ? end.turned : undefined;
    }
    const long = after.gone - before.gone;
    if (long > gap.long && after.at - before.at > gap.lasts) return undefined;
    return before.turned + ((gone - before.gone) / long) * (after.turned - before.turned);
  };
}

/** The line of the map as a soft curve, metre by metre. */
type Line = readonly Spot[];

/** How far to the left of a line a place lies, and which way left is there. */
function besideLine(line: Line, { x, y }: Spot): Spot & { readonly left: number } {
  let best = { away: Infinity, left: 0, x: 0, y: 0 };
  for (let i = 1; i < line.length; i += 1) {
    const [from, to] = [line[i - 1]!, line[i]!];
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const long = Math.max(Math.hypot(dx, dy), 1e-6);
    // The first and the last piece of a line go on.
    const part = ((x - from.x) * dx + (y - from.y) * dy) / long ** 2;
    const held = Math.min(
      Math.max(part, i === 1 ? -Infinity : 0),
      i === line.length - 1 ? Infinity : 1,
    );
    const away = Math.hypot(x - from.x - held * dx, y - from.y - held * dy);
    if (away < best.away) {
      const left = (dx * (y - from.y) - dy * (x - from.x)) / long;
      best = { away, left, x: -dy / long, y: dx / long };
    }
  }
  return best;
}

/** So near a corner of the map the road bends, in metres. A longer piece between two of them is straight, or the map would have a corner there. */
const bends = 12;

/** The line of a piece of the way through the corners of the map. */
function lineOn(roads: Roads, way: Way, from: number, to: number): Line {
  const corners: Corner[] = [];
  way.steps.forEach((step, i) => {
    const [begins, ends] = [way.starts[i]!, way.starts[i + 1]!];
    if (ends < from - 1 || begins > to + 1) return;
    const [one, other] = [roads.spot(roads.step(step).from), roads.spot(roads.step(step).to)];
    if (corners.length === 0) corners.push({ along: begins, ...one });
    if (ends - begins > 3 * bends) {
      for (const along of [begins + bends, ends - bends]) {
        const part = (along - begins) / (ends - begins);
        const [x, y] = [one.x + part * (other.x - one.x), one.y + part * (other.y - one.y)];
        corners.push({ along, x, y });
      }
    }
    if (ends - corners.at(-1)!.along >= 0.5) corners.push({ along: ends, ...other });
  });
  const [xs, ys] = [bent(corners, 'x'), bent(corners, 'y')];
  const start = corners[0]?.along ?? 0;
  return Array.from(xs, (x, i) => ({ x, y: ys[i]!, along: start + i })).filter(
    ({ along }) => along >= from && along <= to,
  );
}

/** The path laid on the places of the phone and on the lines of the map at the same time, or nothing where the phone is too poor. */
function seenAt(
  roads: Roads,
  way: Way,
  ring: Ring,
  headings: ReadonlyMap<number, number | undefined>,
  turning: Turning | undefined,
): Seen | undefined {
  const { before, after, zones: where } = metres;
  const moments = way.moments.filter(
    ({ along, guessed }) => !guessed && along > ring.from - before && along < ring.to + after,
  );
  const path = pathOf(moments, headings, turning);
  if (path === undefined) return undefined;
  const inWay = lineOn(roads, way, Math.max(ring.from - before - 15, 0), ring.from);
  const lines: Record<Zone, Line> = {
    ...{ far: inWay, near: inWay },
    ring: lineOn(roads, way, ring.from, ring.to),
    out: lineOn(roads, way, ring.to, ring.to + after + 15),
  };
  const zoneOf = (along: number): number =>
    zones.findIndex((zone) => {
      const [from, to] = where[zone];
      const [begins, ends] =
        zone === 'out' ? [ring.to, ring.to] : [ring.from, zone === 'ring' ? ring.to : ring.from];
      return along >= begins + from && along <= ends + to && lines[zone].length > 1;
    });
  const heard = moments.flatMap((moment) => {
    if (moment.heard === undefined || moment.speed < slow.place) return [];
    const i = Math.min(Math.round((moment.at - path[0]!.at) / each), path.length - 1);
    return [{ ...moment.heard, i }];
  });
  if (heard.length < least.places) return undefined;
  return laid(path, heard, lines, zoneOf, ring.from);
}

/** What one looks for: where the path lies, how it is turned, how much longer it is, how wrong the phone is, how late, and how far beside its line it is in each zone. */
const sought = 7 + zones.length;

function laid(
  path: readonly Point[],
  heard: readonly (Spot & { readonly i: number })[],
  lines: Readonly<Record<Zone, Line>>,
  zoneOf: (along: number) => number,
  entry: number,
): Seen | undefined {
  const mean = (of: readonly number[]) => of.reduce((sum, one) => sum + one, 0) / of.length;
  const middle = {
    x: mean(heard.map(({ i }) => path[i]!.x)),
    y: mean(heard.map(({ i }) => path[i]!.y)),
  };
  const there = { x: mean(heard.map(({ x }) => x)), y: mean(heard.map(({ y }) => y)) };
  // The turn that lays the path on the places the best.
  let [ahead, aside] = [0, 0];
  for (const { x, y, i } of heard) {
    const [a, b] = [path[i]!.x - middle.x, path[i]!.y - middle.y];
    ahead += a * (x - there.x) + b * (y - there.y);
    aside += a * (y - there.y) - b * (x - there.x);
  }
  const found = new Float64Array(sought);
  found[2] = Math.atan2(aside, ahead);
  found[6] = wrong.late;
  let made = { inverse: [] as readonly (readonly number[])[], size: 0 };
  let apart = Infinity;
  let sides: { along: number; left: number }[] = [];
  for (let time = 0; time < 8; time += 1) {
    const [tx, ty, turn, scale, bx, by, late] = found as unknown as readonly number[] as readonly [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const [cos, sin] = [Math.cos(turn) * (1 + scale), Math.sin(turn) * (1 + scale)];
    const placed = path.map(({ x, y }) => {
      const [a, b] = [x - middle.x, y - middle.y];
      return { x: there.x + tx + cos * a - sin * b, y: there.y + ty + sin * a + cos * b };
    });
    const sums = Array.from({ length: sought }, () => new Float64Array(sought + 1));
    /** One thing that is so far off, by how unsure it is, and how that changes with each number that one looks for. */
    const tells = (off: number, by: readonly (readonly [number: number, change: number])[]) => {
      const counts = 1 / (1 + off ** 2 / 9);
      for (const [one, change] of by) {
        const row = sums[one]!;
        for (const [other, also] of by) row[other]! += counts * change * also;
        row[sought]! -= counts * change * off;
      }
    };
    const [px, py] = [there.x + tx, there.y + ty];
    const place = 1 / (wrong.place * Math.sqrt(wrong.alike));
    let all = 0;
    for (const { x, y, i } of heard) {
      const [one, other] = [Math.max(i - 1, 0), Math.min(i + 1, path.length - 1)];
      const lasts = (other - one) * each;
      const here = placed[i]!;
      const [vx, vy] = [
        (placed[other]!.x - placed[one]!.x) / lasts,
        (placed[other]!.y - placed[one]!.y) / lasts,
      ];
      const [ox, oy] = [here.x + late * vx + bx - x, here.y + late * vy + by - y];
      all += ox ** 2 + oy ** 2;
      tells(ox * place, [
        [0, place],
        [2, -(here.y - py) * place],
        [3, (here.x - px) * place],
        [4, place],
        [6, vx * place],
      ]);
      tells(oy * place, [
        [1, place],
        [2, (here.x - px) * place],
        [3, (here.y - py) * place],
        [5, place],
        [6, vy * place],
      ]);
    }
    apart = Math.sqrt(all / (2 * heard.length));
    tells(bx / wrong.phone, [[4, 1 / wrong.phone]]);
    tells(by / wrong.phone, [[5, 1 / wrong.phone]]);
    tells(scale / wrong.scale, [[3, 1 / wrong.scale]]);
    tells((late - wrong.late) / wrong.lates, [[6, 1 / wrong.lates]]);
    zones.forEach((_, i) => {
      // Where the path does not reach, nothing is known.
      tells(found[7 + i]! / 30, [[7 + i, 1 / 30]]);
    });
    path.forEach(({ along, gone }, i) => {
      const long = gone - (path[i - 1]?.gone ?? gone);
      const zone = long < 0.02 ? -1 : zoneOf(along);
      if (zone < 0) return;
      const here = placed[i]!;
      const { left, x, y } = besideLine(lines[zones[zone]!], here);
      const counts = Math.sqrt(long / wrong.along) / wrong.drives;
      tells((left - found[7 + zone]!) * counts, [
        [0, x * counts],
        [1, y * counts],
        [2, (-x * (here.y - py) + y * (here.x - px)) * counts],
        [3, (x * (here.x - px) + y * (here.y - py)) * counts],
        [7 + zone, -counts],
      ]);
    });
    made = inverted(sums.map((row) => Array.from(row.subarray(0, sought))));
    sides = path.flatMap(({ along }, i) =>
      along < entry ? [{ along, left: besideLine(lines.near, placed[i]!).left }] : [],
    );
    let most = 0;
    for (let i = 0; i < sought; i += 1) {
      const by = made.inverse[i]!.reduce((sum, value, k) => sum + value * sums[k]![sought]!, 0);
      found[i]! += by;
      most = Math.max(most, Math.abs(by));
    }
    if (most < 1e-3) break;
  }
  if (!(apart < least.good)) return undefined;
  // Where the path does not lie well on the places, all of it is less sure.
  const more = Math.max((apart / wrong.place) ** 2, 1);
  return {
    left: zones.map((_, i) => found[7 + i]!),
    unsure: zones.map((_, i) => zones.map((__, k) => made.inverse[7 + i]![7 + k]! * more)),
    apart,
    sides,
  };
}

/** A square of numbers the other way round (Gauss and Jordan), and its determinant. */
function inverted(square: readonly (readonly number[])[]): {
  readonly inverse: readonly (readonly number[])[];
  readonly size: number;
} {
  const count = square.length;
  const rows = square.map((row, i) => [...row, ...row.map((_, k) => (i === k ? 1 : 0))]);
  let size = 1;
  for (let i = 0; i < count; i += 1) {
    let top = i;
    for (let k = i + 1; k < count; k += 1) {
      if (Math.abs(rows[k]![i]!) > Math.abs(rows[top]![i]!)) top = k;
    }
    if (top !== i) {
      [rows[i], rows[top]] = [rows[top]!, rows[i]!];
      size = -size;
    }
    const head = rows[i]![i]!;
    size *= head;
    const row = rows[i]!.map((value) => value / head);
    rows[i] = row;
    for (let k = 0; k < count; k += 1) {
      const by = rows[k]![i]!;
      if (k === i || by === 0) continue;
      rows[k] = rows[k]!.map((value, at) => value - by * row[at]!);
    }
  }
  return { inverse: rows.map((row) => row.slice(count)), size };
}
