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
import { nth, turningOf, type Felt, type Turning } from './turning.ts';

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
 * on such a road but the phone did not feel how the car turned, because it lay
 * loosely, has no gyroscope or did not yet record it.
 */
export function changesOf(
  roads: Roads,
  ways: readonly Way[],
  fixes: readonly Fix[],
  felt: readonly Felt[],
): readonly Change[] | undefined {
  if (ways.every((way) => piecesOf(roads, way).length === 0)) return [];
  const turning = turningOf(fixes, felt);
  if (turning === undefined) return undefined;
  return ways.flatMap((way, index) =>
    stretchesOf(roads, way, turning).flatMap((stretch) =>
      changesOn(stretch).map((change) => ({ ...change, way: index })),
    ),
  );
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
export interface Stretch {
  readonly path: readonly Woven[];
  readonly lanes: Lanes;
}

interface Piece {
  readonly from: number;
  readonly to: number;
  readonly lanes: Lanes;
}

/** Where a way can be judged, and how the car went there. */
export function stretchesOf(roads: Roads, way: Way, turning: Turning): readonly Stretch[] {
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

/**
 * How much worse the story without a change has to be. The further off the path
 * the places of the phone lie, in metres, the surer it has to be, and with a
 * phone that wanders more than the last one the app says nothing.
 */
const sure = [
  { off: 0.3, worse: 2.5 },
  { off: 0.5, worse: 3 },
  { off: 0.8, worse: 6 },
] as const;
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

/** The changes on a stretch without which its story would be much worse. */
function changesOn({ path, lanes }: Stretch): readonly Told[] {
  const wanders = wandersOn(path);
  const demand = sure.find(({ off }) => wanders < off);
  if (demand === undefined) return [];
  const changes: Told[] = [];
  for (let went = bestOf(path, lanes)?.went; went !== undefined; went = went.before) {
    changes.unshift(went.change);
  }
  return changes.filter(({ at, lasted }) => {
    const middle = at + lasted / 2;
    const near = path.filter((one) => Math.abs(one.at - middle) <= without.around);
    const [best, other] = [bestOf(near, lanes), bestOf(near, lanes, middle)];
    return (best?.score ?? 0) - (other?.score ?? 0) >= demand.worse;
  });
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

function begun(lanes: Lanes, lane: number, left: number): Story {
  const story: Story = {
    lane,
    score: -usual.beside * Math.abs(lane - 1 - lanes.right),
    slow: 0,
    soon: 0,
    unsure: [usual.start ** 2, 0, usual.quick ** 2],
    went: undefined,
  };
  return heard(story, left - middleOf(lanes, lane));
}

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
const glide = (part: number): number => part - Math.sin(2 * Math.PI * part) / (2 * Math.PI);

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
