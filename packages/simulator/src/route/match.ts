// Which roads a drive followed. A phone is some metres wrong, so the nearest
// road is often not the right one. This finds the way that fits the whole drive
// the best: near the places of the phone, in the way that the car went, and with
// no jumps between roads (a hidden Markov model, Newson and Krumm 2009).
import { turnBetween, type Roads, type Spot } from './pack.ts';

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
  /** In metres a second, and whether the phone did not say it, so that it is only worked out from the places. */
  readonly speed: number;
  readonly guessed: boolean;
  /** Where the phone said that it was, in metres, which is some metres beside the way. */
  readonly heard?: Spot;
}

/** Steps of the map, one after the other. */
export interface Run {
  readonly steps: readonly number[];
  /** How far from the start each step begins, and one more for the end. */
  readonly starts: readonly number[];
}

/** A way that the drive took without a gap: its steps, and where the car was when. */
export interface Way extends Run {
  readonly moments: readonly Moment[];
}

/** A time when the car drove about in a small place, as when one practises to park. */
export interface Stay {
  /** In seconds from the start of the drive. */
  readonly at: number;
  readonly until: number;
  /** How far the car drove there, in metres. */
  readonly length: number;
  /** The middle of the place. */
  readonly x: number;
  readonly y: number;
}

/** Which step of the way a place on it is on, in metres from its start. */
export function stepAt({ steps, starts }: Run, along: number): number {
  let i = steps.length - 1;
  while (i > 0 && starts[i]! > along) i -= 1;
  return steps[i]!;
}

/** Where a place on the way is, in metres. */
export function pointOn(roads: Roads, way: Run, along: number): Spot {
  const far = Math.min(Math.max(along, way.starts[0]!), way.starts.at(-1)!);
  let i = way.steps.length - 1;
  while (i > 0 && way.starts[i]! > far) i -= 1;
  const { from, to, length } = roads.steps[way.steps[i]!]!;
  const part = length === 0 ? 0 : Math.min((far - way.starts[i]!) / length, 1);
  return {
    x: roads.x[from]! + part * (roads.x[to]! - roads.x[from]!),
    y: roads.y[from]! + part * (roads.y[to]! - roads.y[from]!),
  };
}

const settings = {
  /**
   * How far from the phone's place a road may be, in metres, and how many of its
   * pieces count. A crossroads of great roads has many of them, so no road may
   * take more than its share.
   */
  reach: 45,
  most: 16,
  each: 3,
  /** How wrong a place usually is, in metres, and a heading, in radians: less when the car is quick. */
  place: 6,
  heading: { slow: 0.45, quick: 0.3 },
  /** Under these speeds a phone does not know its heading, and the car stands still, in metres a second. Over the last it knows it well. */
  slow: 3,
  stands: 0.6,
  quick: 6,
  /** Nobody drives faster than this round a roundabout, in km/h. */
  ring: 50,
  /** How much longer or shorter the way may be than the phone's own, in metres. */
  detour: 5,
  /** What it costs to turn back on the road, and to be on a yard or in a car park. */
  back: 9,
  yard: 0.9,
  /** The least that the car has to move for a new place to count, in metres. */
  moved: 9,
  /** How many places in a row may be wrong before the way is broken. */
  skips: 4,
  /** How much further than its speed says a car may seem to have come, in metres, and the most that it drives, in metres a second. */
  jump: 40,
  fastest: 45,
  /** How far apart two places may be, in metres, before the way between them would be a guess. */
  gap: 900,
  /**
   * A car drives about when, in so many seconds, it drives so much further than
   * the place is long, and the place is small, in metres. A queue, a turn in a
   * street and a lap in a roundabout do not.
   */
  about: { lasts: 60, times: 2.3, across: 110, least: 40 },
  /** Over a longer time than this, in seconds, the speed before it says nothing of how far the car came. */
  silent: 3,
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

const isGood = ({ accuracy }: Fix) => accuracy <= 60;

/**
 * The ways that the drive took, in parts where the phone lost it. The map has
 * no road for a car that drives about in a car park, so a way ends before each
 * such stay, and the next one begins after it.
 */
export function wayOf(
  roads: Roads,
  fixes: readonly Fix[],
  stays: readonly Stay[] = [],
): readonly Way[] {
  const good = fixes.filter(isGood);
  return [undefined, ...stays].flatMap((stay, i) => {
    const [from, until] = [stay?.until ?? -Infinity, stays[i]?.at ?? Infinity];
    return waysIn(
      roads,
      good.filter(({ at }) => at >= from && at <= until),
    );
  });
}

/** The times when the car drove about in a small place, in their order. */
export function staysOf(roads: Roads, fixes: readonly Fix[]): readonly Stay[] {
  const { lasts, times, across, least } = settings.about;
  const good = fixes
    .filter(isGood)
    .map((fix) => ({ ...fix, ...roads.placeOf(fix.north, fix.east) }));
  // How far the car had come at each place of the phone, by its speed alone.
  const driven = [0];
  for (let i = 1; i < good.length; i += 1) {
    const [last, now] = [good[i - 1]!, good[i]!];
    const seconds = Math.min(now.at - last.at, settings.silent);
    driven.push(driven[i - 1]! + (((last.speed ?? 0) + (now.speed ?? 0)) / 2) * seconds);
  }
  const found: { from: number; to: number }[] = [];
  let to = 0;
  for (let from = 0; from < good.length; from += 1) {
    while (to + 1 < good.length && good[to + 1]!.at <= good[from]!.at + lasts) to += 1;
    if (good[to]!.at - good[from]!.at < lasts * 0.8) continue;
    const length = driven[to]! - driven[from]!;
    if (length < least) continue;
    const { wide, high } = extentOf(good.slice(from, to + 1));
    const long = Math.hypot(wide, high);
    if (long > across || length < times * long) continue;
    const last = found.at(-1);
    if (last !== undefined && from <= last.to) last.to = to;
    else found.push({ from, to });
  }
  return found.map(({ from, to }) => {
    const { x, y } = extentOf(good.slice(from, to + 1));
    const [at, until] = [good[from]!.at, good[to]!.at];
    return { at, until, length: driven[to]! - driven[from]!, x, y };
  });
}

/** How large the place is that some spots lie in, and its middle. */
function extentOf(spots: readonly { readonly x: number; readonly y: number }[]) {
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [low, top] = [Math.min(...ys), Math.max(...ys)];
  return { wide: right - left, high: top - low, x: (left + right) / 2, y: (low + top) / 2 };
}

function waysIn(roads: Roads, good: readonly Fix[]): readonly Way[] {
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
    const next = isJump(from, fix) ? undefined : after(roads, last, from, fix, candidates);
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

/** Whether no car could have come from the one place to the other in that time. */
function isJump(one: Placed, other: Placed): boolean {
  const fastest = Math.max(one.speed ?? settings.fastest, other.speed ?? settings.fastest);
  const most = fastest * (other.at - one.at) + settings.jump + one.accuracy + other.accuracy;
  return Math.hypot(other.x - one.x, other.y - one.y) > most;
}

interface Placed extends Fix {
  readonly x: number;
  readonly y: number;
  /** How far the car had come by its speed alone, in metres, and how many seconds of it the phone did not say. */
  readonly driven: number;
  readonly unsaid: number;
}

/** The places that say something new. The place of a car that stands still wanders on the map. */
function thinned(roads: Roads, fixes: readonly Fix[]): readonly Placed[] {
  const kept: Placed[] = [];
  let [driven, unsaid] = [0, 0];
  let before: Fix | undefined;
  for (const fix of fixes) {
    const { x, y } = roads.placeOf(fix.north, fix.east);
    const last = kept.at(-1);
    if (before !== undefined) {
      const seconds = fix.at - before.at;
      if (before.speed === undefined || fix.speed === undefined || seconds > settings.silent) {
        unsaid += seconds;
      } else driven += ((before.speed + fix.speed) / 2) * seconds;
    }
    before = fix;
    if (last !== undefined) {
      if ((fix.speed ?? Infinity) < settings.stands) continue;
      if (Math.hypot(x - last.x, y - last.y) < settings.moved) continue;
    }
    kept.push({ ...fix, x, y, driven, unsaid });
  }
  return kept;
}

function candidatesOf(roads: Roads, fix: Placed): readonly Candidate[] {
  const wrong = Math.max(settings.place, fix.accuracy);
  const moving = (fix.speed ?? 0) >= settings.slow && fix.heading !== undefined;
  const { slow, quick } = settings.heading;
  // A phone counts degrees with the clock from the north.
  const goes = Math.PI / 2 - ((fix.heading ?? 0) * Math.PI) / 180;
  const found: Candidate[] = [];
  for (const { step, along, away } of roads.near(fix.x, fix.y, settings.reach + fix.accuracy)) {
    const turn = moving ? Math.abs(turnBetween(goes, roads.steps[step]!.bearing)) : 0;
    if (turn > 1.9) continue;
    const { kind, limit, ring } = roads.roadOf(step);
    const isYard = kind === 'service' || kind === 'aisle';
    // Nobody drives 80 on a road of 30, but there may be a road of 80 beside it.
    const most = ring ? settings.ring : (limit ?? 50) * 1.35 + 5;
    const over = Math.max(0, (fix.speed ?? 0) * 3.6 - most);
    const heading = (fix.speed ?? 0) >= settings.quick ? quick : slow;
    const cost =
      0.5 * (away / wrong) ** 2 +
      0.5 * (turn / heading) ** 2 +
      (isYard ? settings.yard : 0) +
      over / (ring ? 1.5 : 8);
    found.push({ step, along, cost });
  }
  const pieces = new Map<number, number>();
  return found
    .sort((one, other) => one.cost - other.cost)
    .filter(({ step }) => {
      const { road } = roads.step(step);
      const before = pieces.get(road) ?? 0;
      pieces.set(road, before + 1);
      return before < settings.each;
    })
    .slice(0, settings.most);
}

/**
 * How far the car drove between two places, and the longest way there that the
 * app looks for. The speed of a phone is much better than its places, so it
 * says how far the car came, where the phone has said it all the time.
 */
function farBetween(from: Placed, to: Placed): { readonly driven: number; readonly most: number } {
  const straight = Math.hypot(to.x - from.x, to.y - from.y);
  const driven = to.unsaid === from.unsaid ? to.driven - from.driven : straight;
  return { driven, most: Math.max(straight, driven) * 1.6 + 70 };
}

/** The best way on to each candidate, or nothing when no road leads to any of them. */
function after(
  roads: Roads,
  last: readonly Chosen[],
  from: Placed,
  to: Placed,
  candidates: readonly Candidate[],
): Chosen[] | undefined {
  const { driven, most } = farBetween(from, to);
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
        Math.abs(way.length - driven) / settings.detour +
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
      const { most } = farBetween(used[i - 1]!, used[i]!);
      const reached = reach(roads, last, most);
      for (const step of stepsTo(roads, reached, roads.steps[next.step]!.from)) add(step);
      add(next.step);
    }
    places.push({
      at: used[i]!.at,
      along: Math.max(places.at(-1)!.along, starts.at(-1)! + next.along),
    });
  }
  starts.push(starts.at(-1)! + roads.steps[steps.at(-1)!]!.length);
  return { steps, starts, moments: momentsOf(roads, places, fixes) };
}

/**
 * Where the car was at each second, between the places that the way was found
 * from. It moves on as its speed says, so that it stays put while it waits.
 */
function momentsOf(
  roads: Roads,
  places: readonly { readonly at: number; readonly along: number }[],
  fixes: readonly Fix[],
): readonly Moment[] {
  const [start, end] = [places[0]!, places.at(-1)!];
  const within = fixes.filter(({ at }) => at >= start.at && at <= end.at);
  const speeds = speedsOf(within);
  // How far the car had come at each second by its speed alone.
  const driven = [0];
  for (let i = 1; i < within.length; i += 1) {
    const mean = ((speeds[i - 1] ?? 0) + (speeds[i] ?? 0)) / 2;
    driven.push(driven[i - 1]! + mean * (within[i]!.at - within[i - 1]!.at));
  }
  const indexOf = new Map(within.map(({ at }, i) => [at, i]));
  const moments: Moment[] = [];
  let k = 0;
  within.forEach(({ at, speed: said, north, east }, i) => {
    const speed = speeds[i];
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
      guessed: said === undefined,
      heard: roads.placeOf(north, east),
    });
  });
  return moments;
}

/**
 * The speed at each place of the phone. Where it missed one, the car had a speed
 * between the one before and the one after. Its places say nothing then: they
 * stand still for a moment, and leap to where the car is.
 */
function speedsOf(fixes: readonly Fix[]): readonly (number | undefined)[] {
  return fixes.map(({ at, speed }, i) => {
    const [before, after] = [fixes[i - 1], fixes[i + 1]];
    if (speed !== undefined || before?.speed === undefined || after?.speed === undefined) {
      return speed;
    }
    const lasted = after.at - before.at;
    if (lasted > settings.silent) return undefined;
    return before.speed + (after.speed - before.speed) * ((at - before.at) / lasted);
  });
}
