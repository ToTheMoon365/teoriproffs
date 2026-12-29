// A drive that nobody made, for the tests and for the example: a way through
// real streets, driven as a learner drives, and what a phone would say of it
// once a second, some metres wrong. A real drive never comes here (EP-024).
import {
  placesOf,
  pointOn,
  stepAt,
  turnBetween,
  type Fix,
  type Moment,
  type Roads,
  type Way,
} from '@teoriproffs/simulator/route';

export interface Stop {
  readonly north: number;
  readonly east: number;
  /** For how long the car stands there, in seconds. */
  readonly stands: number;
}
/** Something that the learner does wrong between two places of the way, in metres from its start. */
export type Slip =
  /** Drives faster than the limit, by so many km/h. */
  | { readonly kind: 'fast'; readonly from: number; readonly to: number; readonly over: number }
  /** Does not slow down for the crossroads there, so fast in km/h. */
  | { readonly kind: 'blind'; readonly from: number; readonly to: number; readonly speed: number }
  /** Brakes late and hard there, down to a speed in km/h. */
  | { readonly kind: 'late'; readonly at: number; readonly to: number };

interface Driven {
  /** The way as it was driven, and what the phone says of it. */
  readonly way: Way;
  readonly fixes: readonly Fix[];
}

/** Drives through every stop second by second, or gives nothing when no road leads to one of them. */
export function driven(
  roads: Roads,
  stops: readonly Stop[],
  { seed, slips, wrong }: { seed: number; slips: readonly Slip[]; wrong: number },
): Driven | undefined {
  const random = numbers(seed);
  const found = through(roads, stops);
  if (found === undefined) return undefined;
  const { steps, ends } = found;
  const starts = [0];
  for (const step of steps) starts.push((starts.at(-1) ?? 0) + roads.step(step).length);
  const road: Way = { steps, starts, moments: [{ at: 0, along: 0, speed: 0, guessed: false }] };
  const waits = waitsOn(roads, road, random);
  ends.forEach((end, i) => {
    const isLast = i === ends.length - 1;
    // The last stop is where the way ends, and the others are on it.
    waits.set(Math.floor(starts[end + 1] ?? 0) - (isLast ? 1 : 2), stops[i + 1]?.stands ?? 0);
  });
  const moments = drive(road, pacesOn(roads, road, waits, slips), waits, stops[0]?.stands ?? 0);
  const way = { steps, starts, moments };
  return { way, fixes: heard(roads, way, wrong, random) };
}

/** Even numbers between 0 and 1, the same for the same seed. */
export function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The quickest way through every stop, as steps of the roads, and where on it each stop is. */
function through(
  roads: Roads,
  [first, ...others]: readonly Stop[],
): { steps: readonly number[]; ends: readonly number[] } | undefined {
  if (first === undefined) return undefined;
  const steps: number[] = [];
  const ends: number[] = [];
  let [from] = stepsNear(roads, first);
  for (const stop of others) {
    const part = quickest(roads, from, new Set(stepsNear(roads, stop)));
    if (part === undefined) return undefined;
    steps.push(...(steps.length === 0 ? part : part.slice(1)));
    ends.push(steps.length - 1);
    from = steps.at(-1) ?? from;
  }
  return { steps, ends };
}

/** The steps at a stop: the nearest one, and those as near, such as the same road the other way. */
function stepsNear(roads: Roads, { north, east }: Stop): [number, ...number[]] {
  const { x, y } = roads.placeOf(north, east);
  const [nearest, ...others] = roads.near(x, y, 60).sort((one, other) => one.away - other.away);
  if (nearest === undefined) throw new Error(`no road at ${String(north)}, ${String(east)}`);
  const near = others.filter(({ away }) => away < nearest.away + 3);
  return [nearest.step, ...near.map(({ step }) => step)];
}

/** The quickest way from a step to one of several, with a cost for each turn and a high one for turning back. */
function quickest(roads: Roads, from: number, to: ReadonlySet<number>): number[] | undefined {
  const done = new Set<number>();
  const before = new Map<number, number>();
  const open = new Map([[from, 0]]);
  while (open.size > 0) {
    let [step, least] = [from, Infinity];
    for (const [one, time] of open) if (time < least) [step, least] = [one, time];
    if (to.has(step)) {
      const steps = [step];
      for (let last = before.get(step); last !== undefined; last = before.get(last))
        steps.push(last);
      return steps.reverse();
    }
    open.delete(step);
    done.add(step);
    const here = roads.step(step);
    for (const next of roads.from(here.to)) {
      if (done.has(next)) continue;
      const on = roads.step(next);
      const { kind, limit } = roads.roadOf(next);
      const yard = kind === 'service' || kind === 'aisle' ? 3 : 1;
      const turns = on.to === here.from ? 60 : on.road === here.road ? 0 : 1;
      const time = least + (on.length / ((limit ?? 40) / 3.6)) * yard + turns;
      if (time >= (open.get(next) ?? Infinity)) continue;
      open.set(next, time);
      before.set(next, step);
    }
  }
  return undefined;
}

/** Where on the way the car has to wait for others, in whole metres, and for how long. */
function waitsOn(roads: Roads, { steps, starts }: Way, random: () => number): Map<number, number> {
  const waits = new Map<number, number>();
  steps.forEach((step, i) => {
    const { to, with: along } = roads.step(step);
    const at = Math.floor(starts[i + 1] ?? 0);
    const there = roads.marksAt(to);
    const isTheirs =
      there.includes('signals') || there.includes(along ? 'signalsWith' : 'signalsAgainst');
    if (isTheirs && random() < 0.45) waits.set(Math.max(1, at - 4), 8 + random() * 25);
    if (there.includes(along ? 'giveWayWith' : 'giveWayAgainst') && random() < 0.4)
      waits.set(Math.max(1, at - 1), 2 + random() * 5);
  });
  return waits;
}

/** How fast the learner goes at each metre of the way, in metres a second. */
function pacesOn(
  roads: Roads,
  way: Way,
  waits: ReadonlyMap<number, number>,
  slips: readonly Slip[],
): (along: number) => number {
  const { steps, starts } = way;
  const whole = starts.at(-1) ?? 0;
  const paces = new Float64Array(Math.ceil(whole) + 1).fill(Infinity);
  const paceAt = (at: number) => paces[at] ?? Infinity;
  const atMost = (from: number, to: number, kmh: number) => {
    for (let at = Math.max(0, Math.floor(from)); at <= Math.min(whole, to); at += 1)
      paces[at] = Math.min(paceAt(at), kmh / 3.6);
  };

  steps.forEach((step, i) => {
    const [begins, ends] = [starts[i] ?? 0, starts[i + 1] ?? 0];
    const { limit, kind, ring } = roads.roadOf(step);
    const isYard = kind === 'service' || kind === 'aisle';
    for (let at = Math.floor(begins); at <= ends; at += 1) {
      const slip = slips.find((one) => one.kind === 'fast' && at >= one.from && at <= one.to);
      const over = slip?.kind === 'fast' ? slip.over : -2.5;
      atMost(at, at, isYard ? 14 : ring ? 24 : (limit ?? 40) + over);
    }
    const next = steps[i + 1];
    if (next === undefined) return;
    const turn = Math.abs(turnBetween(roads.step(step).bearing, roads.step(next).bearing));
    if (turn > 0.6) atMost(ends - 3, ends + 5, 18);
  });
  for (const at of waits.keys()) atMost(at, at, 0.54);
  // A careful driver can stop where somebody else may have to go first.
  for (const place of placesOf(roads, [way])) {
    if (place.kind !== 'crossroads') continue;
    const { kind } = roads.roadOf(stepAt(way, place.from - 5));
    const isSmall = ['street', 'residential', 'walkingSpeed', 'service', 'aisle'].includes(kind);
    const mayWait =
      ['noSign', 'giveWay', 'stop'].includes(place.rule) || (place.rule === 'unknown' && isSmall);
    if (!mayWait) continue;
    const isBlind = slips.some(
      (slip) => slip.kind === 'blind' && place.from >= slip.from && place.from <= slip.to,
    );
    if (!isBlind) atMost(place.from - 16, place.from - 2, 21);
  }
  for (const slip of slips) if (slip.kind === 'late') paces[Math.floor(slip.at)] = slip.to / 3.6;

  // It takes time to slow down and to speed up.
  for (let at = paces.length - 2; at >= 0; at -= 1) {
    const isLate = slips.some((slip) => slip.kind === 'late' && at < slip.at && at > slip.at - 25);
    const brakes = isLate ? 6.5 : 1.9;
    paces[at] = Math.min(paceAt(at), Math.sqrt(paceAt(at + 1) ** 2 + 2 * brakes));
  }
  for (let at = 1; at < paces.length; at += 1)
    paces[at] = Math.min(paceAt(at), Math.sqrt(paceAt(at - 1) ** 2 + 2 * 1.4));
  return (along) => Math.max(0.4, paceAt(Math.floor(along)));
}

/** Where the car is at each second. */
function drive(
  { starts }: Way,
  paceAt: (along: number) => number,
  waits: ReadonlyMap<number, number>,
  stands: number,
): readonly Moment[] {
  const whole = starts.at(-1) ?? 0;
  const moments: Moment[] = [];
  let [along, at] = [1, 0];
  for (; at < stands; at += 1) moments.push({ at, along, speed: 0, guessed: false });
  const waited = new Set<number>();
  while (along < whole - 1.5 && at < 20_000) {
    const speed = paceAt(along);
    moments.push({ at, along, speed, guessed: false });
    const wait = [...waits].find(
      ([place]) => !waited.has(place) && place >= along && place < along + speed,
    );
    if (wait === undefined) along += speed;
    else {
      const [place, lasts] = wait;
      waited.add(place);
      along = place;
      for (let i = 0; i < lasts; i += 1) {
        at += 1;
        moments.push({ at, along, speed: 0, guessed: false });
      }
    }
    at += 1;
  }
  return moments;
}

/** What a phone says of a way. Its error wanders slowly: it is wrong in the same way for a while. */
function heard(roads: Roads, way: Way, wrong: number, random: () => number): readonly Fix[] {
  const keeps = Math.exp(-1 / 25);
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let [errorEast, errorNorth] = [0, 0];
  return way.moments.map(({ at, along, speed }): Fix => {
    errorEast = errorEast * keeps + bell() * wrong * Math.sqrt(1 - keeps ** 2);
    errorNorth = errorNorth * keeps + bell() * wrong * Math.sqrt(1 - keeps ** 2);
    const { bearing } = roads.step(stepAt(way, along));
    const middle = pointOn(roads, way, along);
    // One drives on the right half of the road.
    const [x, y] = [middle.x + Math.sin(bearing) * 1.7, middle.y - Math.cos(bearing) * 1.7];
    const [north, east] = earthOf(
      roads,
      x + errorEast + bell() * 0.8,
      y + errorNorth + bell() * 0.8,
    );
    const said = Math.max(0, speed + bell() * 0.18);
    const heading = 90 - ((bearing + bell() * 0.07) * 180) / Math.PI;
    return {
      at,
      north,
      east,
      speed: Math.round(said * 100) / 100,
      heading: speed > 1 ? Math.round((heading + 720) % 360) : undefined,
      accuracy: Math.round(Math.max(3, wrong * 1.1)),
    };
  });
}

/** The place on the earth, by the two places that the roads themselves know. */
function earthOf(roads: Roads, x: number, y: number): readonly [north: number, east: number] {
  const [one, other] = [roads.placeOf(57, 11), roads.placeOf(58, 12)];
  return [57 + (y - one.y) / (other.y - one.y), 11 + (x - one.x) / (other.x - one.x)];
}
