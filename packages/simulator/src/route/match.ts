// Which roads a drive followed. A phone is some metres wrong, so the nearest
// road is often not the right one. This finds the way that fits the whole drive
// the best: near the places of the phone, in the way that the car went, and with
// no jumps between roads (a hidden Markov model, Newson and Krumm 2009).
import { turnBetween, type Roads } from './pack.ts';

/** What a phone says once a second. */
export interface Fix {
  /** In seconds from the start of the drive. */
  readonly at: number;
  readonly north: number;
  readonly east: number;
  /** In metres a second, or nothing when the phone does not know. */
  readonly speed: number | undefined;
  /** In degrees with the clock from the north, or nothing when the car stands still. */
  readonly heading: number | undefined;
  /** How far away the phone itself believes that it may be, in metres. */
  readonly accuracy: number;
}

/** Where the car was at a moment, on the way that it took. */
export interface Moment {
  readonly at: number;
  /** In metres from the start of the way. */
  readonly along: number;
  /** In metres a second. */
  readonly speed: number;
}

/** A way that the drive took without a gap: its steps, and where the car was when. */
export interface Way {
  readonly steps: readonly number[];
  /** How far from the start each step begins, and one more for the end. */
  readonly starts: readonly number[];
  readonly moments: readonly Moment[];
}

/** Which step of the way a place on it is on, in metres from its start. */
export function stepAt({ steps, starts }: Way, along: number): number {
  let i = steps.length - 1;
  while (i > 0 && starts[i]! > along) i -= 1;
  return steps[i]!;
}

const settings = {
  /** How far from the phone's place a road may be, in metres, and how many of them count. */
  reach: 45,
  most: 9,
  /** How wrong a place usually is, in metres, and a heading, in radians. */
  place: 6,
  heading: 0.45,
  /** Under these speeds a phone does not know its heading, and the car stands still, in metres a second. */
  slow: 3,
  stands: 0.6,
  /** How much longer or shorter the way may be than the phone's own, in metres. */
  detour: 5,
  /** What it costs to turn back on the road, and to be on a yard or in a car park. */
  back: 9,
  yard: 0.9,
  /** The least that the car has to move for a new place to count, in metres. */
  moved: 9,
  /** How many places in a row may be wrong before the way is broken. */
  skips: 4,
  /** How far apart two places may be, in metres, before the way between them would be a guess. */
  gap: 900,
};

interface Candidate {
  readonly step: number;
  readonly along: number;
  readonly cost: number;
}

interface Chosen {
  readonly candidate: Candidate;
  readonly total: number;
  readonly before: number | undefined;
}

export function wayOf(roads: Roads, fixes: readonly Fix[]): readonly Way[] {
  const good = fixes.filter(({ accuracy }) => accuracy <= 60);
  const ways: Way[] = [];
  let run: Chosen[][] = [];
  let used: Placed[] = [];
  let skipped = 0;
  const begin = (fix: Placed, candidates: readonly Candidate[]) => {
    if (run.length > 1) ways.push(joined(roads, run, used, good));
    run = [
      candidates.map((candidate) => ({ candidate, total: candidate.cost, before: undefined })),
    ];
    used = [fix];
    skipped = 0;
  };
  for (const fix of thinned(roads, good)) {
    const candidates = candidatesOf(roads, fix);
    if (candidates.length === 0) continue;
    const [last, from] = [run.at(-1), used.at(-1)];
    if (
      last === undefined ||
      from === undefined ||
      Math.hypot(fix.x - from.x, fix.y - from.y) > settings.gap
    ) {
      begin(fix, candidates);
      continue;
    }
    const next = after(roads, last, from, fix, candidates);
    if (next !== undefined) {
      run.push(next);
      used.push(fix);
      skipped = 0;
    } else if (skipped < settings.skips) {
      // One place that no road leads to is an error of the phone, and not a new drive.
      skipped += 1;
    } else begin(fix, candidates);
  }
  if (run.length > 1) ways.push(joined(roads, run, used, good));
  return ways;
}

interface Placed extends Fix {
  readonly x: number;
  readonly y: number;
}

/** The places that say something new. The place of a car that stands still wanders on the map. */
function thinned(roads: Roads, fixes: readonly Fix[]): readonly Placed[] {
  const kept: Placed[] = [];
  for (const fix of fixes) {
    const { x, y } = roads.placeOf(fix.north, fix.east);
    const last = kept.at(-1);
    if (last !== undefined) {
      if ((fix.speed ?? Infinity) < settings.stands) continue;
      if (Math.hypot(x - last.x, y - last.y) < settings.moved) continue;
    }
    kept.push({ ...fix, x, y });
  }
  return kept;
}

function candidatesOf(roads: Roads, fix: Placed): readonly Candidate[] {
  const wrong = Math.max(settings.place, fix.accuracy);
  const moving = (fix.speed ?? 0) >= settings.slow && fix.heading !== undefined;
  // A phone counts degrees with the clock from the north.
  const heading = Math.PI / 2 - ((fix.heading ?? 0) * Math.PI) / 180;
  const found: Candidate[] = [];
  for (const { step, along, away } of roads.near(fix.x, fix.y, settings.reach + fix.accuracy)) {
    const turn = moving ? Math.abs(turnBetween(heading, roads.steps[step]!.bearing)) : 0;
    if (turn > 1.9) continue;
    const { kind, limit } = roads.roadOf(step);
    const isYard = kind === 'service' || kind === 'aisle';
    // Nobody drives 80 on a road of 30, but there may be a road of 80 beside it.
    const over = Math.max(0, (fix.speed ?? 0) * 3.6 - (limit ?? 50) * 1.35 - 5);
    const cost =
      0.5 * (away / wrong) ** 2 +
      0.5 * (turn / settings.heading) ** 2 +
      (isYard ? settings.yard : 0) +
      over / 8;
    found.push({ step, along, cost });
  }
  return found.sort((one, other) => one.cost - other.cost).slice(0, settings.most);
}

/** The best way on to each candidate, or nothing when no road leads to any of them. */
function after(
  roads: Roads,
  last: readonly Chosen[],
  from: Placed,
  to: Placed,
  candidates: readonly Candidate[],
): Chosen[] | undefined {
  const straight = Math.hypot(to.x - from.x, to.y - from.y);
  const most = straight * 1.6 + 70;
  const reached = last.map(({ candidate }) => reach(roads, candidate, most));
  const next: Chosen[] = [];
  for (const candidate of candidates) {
    let best: Chosen | undefined;
    last.forEach((one, before) => {
      const way = distance(roads, one.candidate, candidate, reached[before]!);
      if (way === undefined) return;
      const total =
        one.total +
        candidate.cost +
        Math.abs(way.length - straight) / settings.detour +
        (way.turnsBack ? settings.back : 0);
      if (best === undefined || total < best.total) best = { candidate, total, before };
    });
    if (best !== undefined) next.push(best);
  }
  return next.length === 0 ? undefined : next;
}

/** How far it is to every point near the end of a step, and by which step one gets there. */
type Reached = ReadonlyMap<number, { readonly length: number; readonly by: number | undefined }>;

function reach(roads: Roads, { step, along }: Candidate, most: number): Reached {
  const { to, length } = roads.steps[step]!;
  const done = new Map<number, { length: number; by: number | undefined }>();
  const open = new Map<number, { length: number; by: number | undefined }>([
    [to, { length: length - along, by: undefined }],
  ]);
  while (open.size > 0) {
    let point = -1;
    let least = Infinity;
    for (const [one, { length: far }] of open) if (far < least) [point, least] = [one, far];
    const here = open.get(point)!;
    open.delete(point);
    done.set(point, here);
    if (least > most) break;
    for (const out of roads.from(point)) {
      const next = roads.steps[out]!;
      if (done.has(next.to)) continue;
      const far = least + next.length;
      if (far < (open.get(next.to)?.length ?? Infinity))
        open.set(next.to, { length: far, by: out });
    }
  }
  return done;
}

/** How long the way is from one place on the roads to another. */
function distance(
  roads: Roads,
  from: Candidate,
  to: Candidate,
  reached: Reached,
): { length: number; turnsBack: boolean } | undefined {
  // The phone may believe that the car went back a few metres on its road.
  if (from.step === to.step && to.along >= from.along - 12) {
    return { length: Math.max(0, to.along - from.along), turnsBack: false };
  }
  const start = roads.steps[to.step]!.from;
  const there = reached.get(start);
  if (there === undefined) return undefined;
  const first = stepsTo(roads, reached, start)[0] ?? to.step;
  const { from: begins, to: ends } = roads.steps[from.step]!;
  const next = roads.steps[first]!;
  const turnsBack = next.from === ends && next.to === begins;
  return { length: there.length + to.along, turnsBack };
}

function stepsTo(roads: Roads, reached: Reached, point: number): number[] {
  const steps: number[] = [];
  let by = reached.get(point)?.by;
  while (by !== undefined) {
    steps.push(by);
    by = reached.get(roads.steps[by]!.from)?.by;
  }
  return steps.reverse();
}

/** The whole way, from the best end back to its start, and where the car was at each second. */
function joined(
  roads: Roads,
  run: readonly (readonly Chosen[])[],
  used: readonly Placed[],
  fixes: readonly Fix[],
): Way {
  const chosen: Candidate[] = [];
  let index = run
    .at(-1)!
    .reduce((best, one, i, all) => (one.total < all[best]!.total ? i : best), 0);
  for (let i = run.length - 1; i >= 0; i -= 1) {
    const one = run[i]![index]!;
    chosen.push(one.candidate);
    index = one.before ?? 0;
  }
  chosen.reverse();

  const steps: number[] = [chosen[0]!.step];
  const starts: number[] = [0];
  const places: { at: number; along: number }[] = [{ at: used[0]!.at, along: chosen[0]!.along }];
  const add = (step: number) => {
    starts.push(starts.at(-1)! + roads.steps[steps.at(-1)!]!.length);
    steps.push(step);
  };
  for (let i = 1; i < chosen.length; i += 1) {
    const [last, next] = [chosen[i - 1]!, chosen[i]!];
    const stays = last.step === next.step && next.along >= last.along - 12;
    if (!stays) {
      const straight = Math.hypot(used[i]!.x - used[i - 1]!.x, used[i]!.y - used[i - 1]!.y);
      const reached = reach(roads, last, straight * 1.6 + 70);
      for (const step of stepsTo(roads, reached, roads.steps[next.step]!.from)) add(step);
      add(next.step);
    }
    places.push({
      at: used[i]!.at,
      along: Math.max(places.at(-1)!.along, starts.at(-1)! + next.along),
    });
  }
  starts.push(starts.at(-1)! + roads.steps[steps.at(-1)!]!.length);
  return { steps, starts, moments: momentsOf(places, fixes) };
}

/**
 * Where the car was at each second, between the places that the way was found
 * from. It moves on as its speed says, so that it stays put while it waits.
 */
function momentsOf(
  places: readonly { readonly at: number; readonly along: number }[],
  fixes: readonly Fix[],
): readonly Moment[] {
  const [start, end] = [places[0]!, places.at(-1)!];
  const within = fixes.filter(({ at }) => at >= start.at && at <= end.at);
  // How far the car had come at each second by its speed alone.
  const driven = [0];
  for (let i = 1; i < within.length; i += 1) {
    const [last, now] = [within[i - 1]!, within[i]!];
    driven.push(driven[i - 1]! + (((last.speed ?? 0) + (now.speed ?? 0)) / 2) * (now.at - last.at));
  }
  const indexOf = new Map(within.map(({ at }, i) => [at, i]));
  const moments: Moment[] = [];
  let k = 0;
  within.forEach(({ at, speed }, i) => {
    while (k < places.length - 2 && places[k + 1]!.at <= at) k += 1;
    const [one, other] = [places[k]!, places[k + 1] ?? end];
    const [from, to] = [driven[indexOf.get(one.at)!]!, driven[indexOf.get(other.at)!]!];
    const part =
      to - from > 0.5
        ? (driven[i]! - from) / (to - from)
        : (at - one.at) / Math.max(other.at - one.at, 1);
    const along = one.along + Math.min(Math.max(part, 0), 1) * (other.along - one.along);
    const last = moments.at(-1);
    moments.push({
      at,
      along,
      speed: speed ?? (last === undefined ? 0 : (along - last.along) / Math.max(at - last.at, 1)),
    });
  });
  return moments;
}
