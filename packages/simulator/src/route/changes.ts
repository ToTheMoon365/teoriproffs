// Where a drive changed lanes (EP-024), on roads with a roadway for each way and
// more than one lane. A phone is some metres wrong, as much as a lane is wide.
// But its error walks slowly, and a car that changes lanes goes over one lane in
// a few seconds and stays there. So this follows every story that the path may
// tell, a lane at a time: the car kept its lane while the phone's error walked,
// or it went over just there. It says a change only where the story without it is
// much worse. It never says whether they looked or gave a signal, for no phone
// knows that.
import { Line, pathsOf, type Beside, type Woven } from './beside.ts';
import type { Fix, Way } from './match.ts';
import { turnBetween, type Lanes, type Road, type Roads } from './pack.ts';
import { headingsOf, nth, turningOf, type Felt, type Heading, type Turning } from './turning.ts';

/** How wide a lane is, in metres. */
export const laneWide = 3.5;

export interface Change {
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  /** When it began, in seconds from the start of the drive, and for how long it lasted. */
  readonly at: number;
  readonly lasted: number;
  readonly side: 'left' | 'right';
  /** The lane that the car left and the one that it took, counted from the right, and how the lanes lie there. */
  readonly left: number;
  readonly took: number;
  readonly lanes: Lanes;
}

/** How far to the left of the line of the map the middle of a lane is, counted from the right. */
export const middleOf = ({ halves }: Lanes, lane: number): number =>
  (lane - 0.5 - halves / 2) * laneWide;

/**
 * Every change of lanes that the drive is sure of. Nothing at all where it went
 * on such a road but the phone could not follow the car there. That takes a phone
 * that felt how the car turned, or else a receiver that knows its heading well.
 */
export function changesOf(
  roads: Roads,
  ways: readonly Way[],
  fixes: readonly Fix[],
  turning: Turning | undefined,
): readonly Change[] | undefined {
  if (ways.every((way) => piecesOf(roads, way).length === 0)) return [];
  const demands = turning === undefined ? surer : sure;
  const told = ways.flatMap((way, index) =>
    stretchesOf(roads, way, turning ?? headingsOf(fixes)).map((stretch) =>
      changesOn(stretch, demands)?.map((change) => ({ ...change, way: index })),
    ),
  );
  const known = told.filter((changes) => changes !== undefined);
  return known.length === 0 && told.length > 0 ? undefined : known.flat();
}

/** How the car turned over its ways, as the phone felt it, or nothing when it did not lie still in the car. */
export const turningOn = (
  roads: Roads,
  ways: readonly Way[],
  fixes: readonly Fix[],
  felt: readonly Felt[],
): Turning | undefined =>
  felt.length === 0 ? undefined : turningOf(headingsOn(roads, ways, fixes), felt);

/** Which way the car went at each moment of its ways, by the road and by the phone. */
function headingsOn(roads: Roads, ways: readonly Way[], fixes: readonly Fix[]): readonly Heading[] {
  const known = new Map(fixes.map(({ at, heading }) => [at, heading]));
  return ways.flatMap((way) => {
    const line = new Line(roads, way, 0, way.starts.at(-1)!);
    return way.moments.map(({ at, speed, along }) => {
      const heading = known.get(at);
      return {
        at,
        speed,
        road: line.bearing(along),
        phone: heading === undefined ? undefined : (-heading * Math.PI) / 180,
      };
    });
  });
}

const judged = {
  /** Slower than this, in metres a second, the path is too unsure. */
  quick: 10,
  /** The road itself moves so near a slip road, and so near a place where it gets more lanes or fewer, in metres. */
  link: 160,
  lanes: 60,
  /** Where the road turns more than this, in radians, from so far before to so far after, the lines of the map are too rough. */
  bend: 0.35,
  over: 100,
  /** The car has to be followed for so many seconds, */
  least: 20,
  /** and its path is woven from so far before to so far after, in metres. */
  around: 800,
} as const;

/** A piece of the way with the same lanes all along, and the path of the car on it. */
interface Stretch {
  readonly path: readonly Woven[];
  readonly lanes: Lanes;
}

interface Piece {
  readonly from: number;
  readonly to: number;
  readonly lanes: Lanes;
}

/** Where a way can be judged, and how the car went there. */
function stretchesOf(roads: Roads, way: Way, turning: Turning): readonly Stretch[] {
  const runs: Piece[][] = [];
  for (const piece of piecesOf(roads, way)) {
    const run = runs.at(-1);
    if (run !== undefined && piece.from - run.at(-1)!.to < 2 * judged.around) run.push(piece);
    else runs.push([piece]);
  }
  return runs.flatMap((run) => {
    const [from, to] = [run[0]!.from - judged.around, run.at(-1)!.to + judged.around];
    const line = new Line(roads, way, from, to);
    const places = way.moments
      .filter(({ along }) => along >= from && along <= to)
      .flatMap((moment) => line.beside(moment) ?? []);
    return pathsOf(line, places, turning).flatMap((path) =>
      run.flatMap(({ lanes, ...piece }) =>
        clearOn(line, path, piece).map((part) => ({ path: part, lanes })),
      ),
    );
  });
}

/** The parts of a path on a piece of the road where the car was quick enough and the road went nearly straight on. */
function clearOn(
  line: Line,
  path: readonly Woven[],
  { from, to }: Pick<Piece, 'from' | 'to'>,
): readonly (readonly Woven[])[] {
  const parts: Woven[][] = [[]];
  for (const here of path) {
    const { along, speed } = here;
    const isClear =
      along >= from &&
      along <= to &&
      speed >= judged.quick &&
      Math.abs(turnBetween(line.bearing(along - judged.over), line.bearing(along + judged.over))) <
        judged.bend;
    if (isClear) parts.at(-1)!.push(here);
    else if (parts.at(-1)!.length > 0) parts.push([]);
  }
  return parts.filter((part) => part.length > 0 && part.at(-1)!.at - part[0]!.at >= judged.least);
}

const isLink = ({ kind }: Road): boolean => kind.endsWith('Link');

/** The pieces of a way where the road has a roadway for each way, more than one lane, and the same lanes all along. */
function piecesOf(roads: Roads, way: Way): readonly Piece[] {
  const all: { from: number; to: number; lanes: Lanes | undefined; isGreat: boolean }[] = [];
  way.steps.forEach((step, i) => {
    const road = roads.roadOf(step);
    const [from, to] = [way.starts[i]!, way.starts[i + 1]!];
    const next = { from, to, lanes: roads.lanesOf(step), isGreat: road.oneWay && !isLink(road) };
    const last = all.at(-1);
    if (last?.isGreat === next.isGreat && isSame(last.lanes, next.lanes)) last.to = to;
    else all.push(next);
  });
  return all.flatMap(({ from, to, lanes, isGreat }, i) => {
    if (!isGreat || lanes === undefined) return [];
    const [before, after] = [all.slice(0, i), all.slice(i + 1)];
    const clear = {
      from: Math.max(
        i === 0 ? from : from + judged.lanes,
        ...before.flatMap((one) => (one.isGreat ? [] : [one.to + judged.link])),
      ),
      to: Math.min(
        i === all.length - 1 ? to : to - judged.lanes,
        ...after.flatMap((one) => (one.isGreat ? [] : [one.from - judged.link])),
      ),
    };
    return clear.to - clear.from > judged.quick * judged.least ? [{ ...clear, lanes }] : [];
  });
}

const isSame = (one: Lanes | undefined, other: Lanes | undefined): boolean =>
  one?.count === other?.count &&
  one?.right === other?.right &&
  one?.left === other?.left &&
  one?.halves === other?.halves;

/**
 * How a phone and a map are wrong, in metres, and how people drive. The numbers
 * are fitted to drives on real motorways, where a film or a far better receiver
 * says when the car changed lanes (tools/roads/README.md).
 */
const usual = {
  /** How far off the line of the map and the phone may be from the start. */
  start: 2.38,
  /** How much their slow error walks in a second, how large the quick one is, and how much of it is left after a second. */
  walks: 0.183,
  quick: 0.256,
  stays: 0.9,
  /** How far off one place may be by itself. */
  place: 0.112,
  /** How far the places may jump, and what such a story costs. */
  jump: 2.99,
  jumps: 2.72,
  /** What a story costs for each lane that it starts from the usual one, and for each second to the left of it. */
  beside: 0.76,
  left: 0.007,
  /** What a change costs: they are rare, and this much more so when they last for so many seconds. */
  change: 5.5,
  lasts: [
    [3, 1.6],
    [4, 1],
    [5, 0.9],
    [6, 1.1],
    [8, 1.9],
  ],
  /** How far the path has to go to the side, at least. */
  least: 1,
  /** How many stories go on for each lane, and how far apart they have to be. */
  stories: 3,
  apart: 0.8,
} as const;

/** What it takes to say a change. With a phone that is worse than this the app says nothing. */
interface Demands {
  /** How much worse the story without the change has to be. It is more, the further off the path the places of the phone lie, in metres. */
  readonly wanders: readonly { readonly off: number; readonly worse: number }[];
  /** How far a path may sway to the side in the middle, in metres, where the car keeps its lane. */
  readonly sways: number;
}
const sure: Demands = {
  wanders: [
    { off: 0.3, worse: 2.5 },
    { off: 0.5, worse: 3 },
    { off: 0.8, worse: 6 },
  ],
  sways: Infinity,
};
/** Without the gyroscope the headings go wrong together with the places, and then the path itself sways. */
const surer: Demands = { wanders: [{ off: 0.3, worse: 4 }], sways: 0.4 };
/** The path sways so far as it goes to the side in this time, in seconds. */
const swaysIn = 5;
/** The story without it is told for so many seconds before and after, with no change so near its middle. */
const without = { around: 30, near: 3.1 };

/** One thing that may have happened up to a second. */
interface Story {
  readonly lane: number;
  readonly score: number;
  /** How wrong the places are: a part that walks slowly and one that soon passes, and how unsure each is and the two together. */
  readonly slow: number;
  readonly soon: number;
  readonly unsure: readonly [slow: number, both: number, soon: number];
  readonly went: Went | undefined;
}

type Told = Omit<Change, 'way'>;
/** The changes of a story, the last one first. */
interface Went {
  readonly change: Told;
  readonly before: Went | undefined;
}

/** The changes on a stretch without which its story would be much worse, or nothing at all where the phone is too poor. */
function changesOn({ path, lanes }: Stretch, demands: Demands): readonly Told[] | undefined {
  const wanders = wandersOn(path);
  const demand = demands.wanders.find(({ off }) => wanders < off);
  if (demand === undefined) return undefined;
  const changes: Told[] = [];
  for (let went = bestOf(path, lanes)?.went; went !== undefined; went = went.before) {
    changes.unshift(went.change);
  }
  if (swaysOn(path, changes) > demands.sways) return undefined;
  return changes.filter(({ at, lasted }) => {
    const middle = at + lasted / 2;
    const near = path.filter((one) => Math.abs(one.at - middle) <= without.around);
    const [best, other] = [bestOf(near, lanes), bestOf(near, lanes, middle)];
    return (best?.score ?? 0) - (other?.score ?? 0) >= demand.worse;
  });
}

/** How far a path goes to the side in some seconds where no change is, in the middle of all of them. */
function swaysOn(path: readonly Woven[], changes: readonly Told[]): number {
  let next = 0;
  const moves = path.flatMap((here) => {
    while (next < path.length && path[next]!.at < here.at + swaysIn) next += 1;
    const there = path[next];
    if (there === undefined) return [];
    const isOver = changes.some(({ at, lasted }) => at < there.at && at + lasted > here.at);
    return isOver ? [] : [Math.abs(there.left - here.left)];
  });
  return moves.length === 0 ? Infinity : nth(moves, 1 / 2);
}

/** How far off the path two of three places of the phone are at most, when the error that they have in common is taken away. */
function wandersOn(path: readonly Woven[]): number {
  const common = nth(
    path.map(({ off }) => off),
    1 / 2,
  );
  return nth(
    path.map(({ off }) => Math.abs(off - common)),
    2 / 3,
  );
}

/** Where a car went over from one lane to the next, in metres of the way. */
export interface Over {
  readonly from: number;
  readonly to: number;
}

/** So near each other all the ways to have gone over have to lie that fit a path well, in metres. */
const agree = 20;

/**
 * Where a car went over to the next lane on a path, for whoever knows that it did and between which two, as everybody
 * does who joins a motorway. It is the mean of all the ways to have done so, by how well they fit. Nothing where the
 * phone is too poor to say it, or where the path does not go over at all.
 */
export function overOn(
  path: readonly Woven[],
  /** How far to the left of the line the lane before and the one after lie at a place, in metres. */
  leftsAt: (along: number) => readonly [before: number, after: number],
  hasFelt: boolean,
): Over | undefined {
  const wanders = wandersOn(path);
  const demand = (hasFelt ? sure : surer).wanders.find(({ off }) => wanders < off);
  if (demand === undefined) return undefined;
  const lefts = path.map(({ along }) => leftsAt(along));
  /** How well a story fits in which the car has gone so much of the way over at each second. */
  const told = (goneAt: (at: number) => number): number =>
    path.reduce<Story | undefined>((story, here, i) => {
      const [before, after] = lefts[i]!;
      const off = here.left - before - goneAt(here.at) * (after - before);
      return story === undefined
        ? heard(unheard(0, 0), off)
        : heard(goesOn(story, here.at - path[i - 1]!.at), off);
    }, undefined)!.score;
  const last = path.at(-1)!;
  const all = path.flatMap((start) =>
    usual.lasts.flatMap(([lasted, cost]) => {
      const end = path.find(({ at }) => at >= start.at + lasted);
      if (end === undefined) return [];
      const score = told((at) => glide(Math.min(Math.max((at - start.at) / lasted, 0), 1)));
      return [{ from: start.along, to: end.along, score: score - cost }];
    }),
  );
  const best = Math.max(...all.map(({ score }) => score));
  const never = Math.max(
    told(() => 0),
    told(() => 1),
  );
  if (last === path[0] || best - never < demand.worse) return undefined;
  const shares = all.map(({ score }) => Math.exp(score - best));
  const sum = shares.reduce((one, other) => one + other, 0);
  const mean = (of: (one: Over) => number) =>
    all.reduce((so, one, i) => so + (shares[i]! / sum) * of(one), 0);
  const middle = mean(({ from, to }) => (from + to) / 2);
  const long = mean(({ from, to }) => to - from);
  const apart = Math.sqrt(mean(({ from, to }) => ((from + to) / 2 - middle) ** 2));
  return apart > agree ? undefined : { from: middle - long / 2, to: middle + long / 2 };
}

/** The story that fits a path the best, or the best one with no change around a moment. */
function bestOf(path: readonly Beside[], lanes: Lanes, except?: number): Story | undefined {
  let now: readonly Story[] = [];
  /** The stories with a change that ends at a later second. */
  const later = new Map<number, Story[]>();
  path.forEach((here, i) => {
    const before = path[i - 1];
    if (before === undefined) {
      now = Array.from({ length: lanes.count }, (_, k) => begun(lanes, k + 1, here.left));
      return;
    }
    const lasted = here.at - before.at;
    const next = now.flatMap((story) => {
      const on = goesOn(story, lasted);
      const beside = Math.max(story.lane - 1 - lanes.right, 0);
      const kept = { ...on, score: on.score - usual.left * lasted * beside };
      const {
        unsure: [slow, both, soon],
        score,
      } = kept;
      const jumped = { ...kept, score: score - usual.jumps };
      const off = here.left - middleOf(lanes, story.lane);
      return [
        heard(kept, off),
        heard({ ...jumped, unsure: [slow + usual.jump ** 2, both, soon] }, off),
      ];
    });
    now = likeliest([...next, ...(later.get(i) ?? [])]);
    later.delete(i);
    for (const story of now) {
      for (const { ends, changed } of changedFrom(path, i, lanes, story, except)) {
        later.set(ends, [...(later.get(ends) ?? []), changed]);
      }
    }
  });
  return now.reduce<Story | undefined>(
    (best, story) => (best === undefined || story.score > best.score ? story : best),
    undefined,
  );
}

const begun = (lanes: Lanes, lane: number, left: number): Story =>
  heard(
    unheard(lane, -usual.beside * Math.abs(lane - 1 - lanes.right)),
    left - middleOf(lanes, lane),
  );

/** A story before its first place. */
const unheard = (lane: number, score: number): Story => ({
  ...{ lane, score, slow: 0, soon: 0, went: undefined },
  unsure: [usual.start ** 2, 0, usual.quick ** 2],
});

/** Every change that a story may begin with at a second, with the second where it ends. */
function changedFrom(
  path: readonly Beside[],
  i: number,
  lanes: Lanes,
  story: Story,
  except: number | undefined,
): readonly { readonly ends: number; readonly changed: Story }[] {
  const start = path[i]!;
  return usual.lasts.flatMap(([lasted, cost]) => {
    let ends = i + 1;
    while (ends < path.length && path[ends]!.at < start.at + lasted) ends += 1;
    const end = path[ends];
    const isNear = except !== undefined && Math.abs(start.at + lasted / 2 - except) < without.near;
    if (end === undefined || isNear) return [];
    const moved = end.left - start.left;
    const took = story.lane + Math.sign(moved);
    if (Math.abs(moved) < usual.least || took < 1 || took > lanes.count) return [];
    let on: Story = { ...story, score: story.score - usual.change - cost };
    for (let k = i + 1; k <= ends; k += 1) {
      const here = path[k]!;
      const over = glide(Math.min((here.at - start.at) / lasted, 1)) * laneWide * Math.sign(moved);
      const off = here.left - middleOf(lanes, story.lane) - over;
      on = heard(goesOn(on, here.at - path[k - 1]!.at), off);
    }
    const change: Told = {
      from: start.along,
      to: end.along,
      at: start.at,
      lasted,
      side: moved > 0 ? 'left' : 'right',
      left: story.lane,
      took,
      lanes,
    };
    return [{ ends, changed: { ...on, lane: took, went: { change, before: story.went } } }];
  });
}

/** How much of the way over to the next lane a car has gone, softly in and softly out. */
export const glide = (part: number): number => part - Math.sin(2 * Math.PI * part) / (2 * Math.PI);

/** Some seconds later nobody knows as well how wrong the phone is. */
function goesOn(story: Story, lasted: number): Story {
  const [slow, both, soon] = story.unsure;
  const stays = usual.stays ** lasted;
  return {
    ...story,
    soon: story.soon * stays,
    unsure: [
      slow + usual.walks ** 2 * lasted,
      both * stays,
      soon * stays ** 2 + usual.quick ** 2 * (1 - stays ** 2),
    ],
  };
}

/** What a place says: how well it fits the story, and how wrong the phone is now. */
function heard(story: Story, off: number): Story {
  const [slow, both, soon] = story.unsure;
  const wrong = off - story.slow - story.soon;
  const spread = slow + 2 * both + soon + usual.place ** 2;
  const [first, second] = [(slow + both) / spread, (both + soon) / spread];
  return {
    ...story,
    slow: story.slow + first * wrong,
    soon: story.soon + second * wrong,
    unsure: [
      slow - first * (slow + both),
      both - first * (both + soon),
      soon - second * (both + soon),
    ],
    score: story.score - Math.log(spread) / 2 - 3 * Math.log(1 + wrong ** 2 / (5 * spread)),
  };
}

/** The best stories for each lane, and none that is nearly the same as a better one. */
function likeliest(stories: readonly Story[]): readonly Story[] {
  const kept: Story[] = [];
  for (const story of [...stories].sort((one, other) => other.score - one.score)) {
    const same = kept.filter(({ lane }) => lane === story.lane);
    if (same.length >= usual.stories) continue;
    if (same.every(({ slow }) => Math.abs(slow - story.slow) >= usual.apart)) kept.push(story);
  }
  return kept;
}
