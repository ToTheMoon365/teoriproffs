// Those whom the learner meets in a drive through a roundabout. A seed gives
// the same traffic each time, and another seed another one, so that a drive is
// never the same twice and every one of them can be tested.
import type { Form } from './road/driver.ts';
import type { Roundabout } from './roundabout.ts';
import { random } from './random.ts';
import {
  colours,
  roads,
  type Colour,
  type Road,
  type RoadUserKind,
  type TrafficKind,
} from './scene.ts';

/** Someone who comes, before it is known where on its way it begins. */
export interface Comer {
  readonly id: string;
  readonly kind: RoadUserKind;
  /** The colour of a car, which the texts call it by. */
  readonly colour?: Colour;
  readonly from: Road;
  readonly to: Road;
  /** Its speed when nothing is in the way, in m/s. */
  readonly top: number;
  /** When it passes the place where the learner drives in, or how far behind the learner it is, in seconds or metres. */
  readonly passes?: number;
  readonly behind?: number;
  /** Whether it may be in the ring from the start. */
  readonly early: boolean;
}

/** What someone in a drive is called by: the colour of a car, or the kind of another vehicle. */
export type Called = Colour | Exclude<RoadUserKind, 'car'> | Form;

/** The ID of someone in a drive begins with what it is called by. */
export const calledOf = (id: string): Called => id.slice(0, id.lastIndexOf('-')) as Called;

/** How fast a car drives where nothing is in the way, in m/s: 40 km/h. */
export const carTop = 11.1;
const tops: Readonly<Record<RoadUserKind, number>> = {
  car: carTop,
  taxi: carTop,
  bus: 9,
  truck: 9,
  bike: 5.4,
  walker: 1.45,
};
const isLong = (kind: RoadUserKind): boolean => kind === 'bus' || kind === 'truck';
/** So long traffic comes, in seconds. No drive takes that long. */
const lasts = 90;

type Way = readonly [from: Road, to: Road];

/**
 * The seeds of each kind of traffic that a learner can meet. Each was tried
 * (TC-APP-318, TC-APP-319): whoever comes to the line gets room to drive in
 * within 15 seconds (SYS-258), and a driver who keeps to the rules gets out by
 * every road without a remark. With a row or with much traffic there is
 * somebody to wait for, and whoever does not wait hinders them.
 */
export const tried: Readonly<Record<TrafficKind, readonly number[]>> = {
  none: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  leaving: [1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  row: [1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 16, 17],
  busy: [14, 19, 23, 24, 34, 36, 39, 44, 52, 54, 59, 61],
};

/** The seed for a drive by its number in a row of drives, in which 12 in a row all have different traffic. */
export function seedOf(traffic: TrafficKind, number: number): number {
  const seeds = tried[traffic];
  return seeds[number % seeds.length]!;
}

/** The ways that the others take, seen from the road of the learner: those that pass in front of it, those that turn out just before it, and those that do neither. */
function waysOf(ring: Roundabout, own: Road): { past: Way[]; before: Way[]; beside: Way[] } {
  const others = roads.filter((road) => road !== own);
  const all = others.flatMap((from) =>
    roads.filter((to) => to !== from).map((to): Way => [from, to]),
  );
  // Whoever passes the road of the learner comes to it before the road where they turn out.
  const place = ([from]: Way, road: Road): number => ring.exits(from).indexOf(road);
  const past = all.filter((way) => way[1] !== own && place(way, own) < place(way, way[1]));
  const before = all.filter(([, to]) => to === own);
  return { past, before, beside: all.filter((way) => !past.includes(way)) };
}

/** How many come before there is room for the first time, and after that, and how close they are, in seconds. */
const groups = {
  leaving: { first: [1, 1], then: [1, 3], close: [2.2, 2.8] },
  row: { first: [5, 5], then: [1, 3], close: [1.9, 2.2] },
  busy: { first: [3, 4], then: [1, 3], close: [2.2, 2.8] },
} as const;
/** The room that a careful driver needs to drive in, with some to spare, in seconds. */
const room = [5.4, 7.6] as const;

/**
 * Everyone whom the learner meets who drives in from the road `own`. They come
 * close to each other first, too close to drive in between them, and then by
 * turns there is room and a few more come. Where somebody walks over the road
 * by which the learner drives out, `walked`, the others take other roads out,
 * so that no car ahead stops there first and leaves the learner nothing to do.
 */
export function comersOf(
  ring: Roundabout,
  {
    traffic,
    own,
    seed,
    walked,
  }: { traffic: TrafficKind; own: Road; seed: number; walked?: Road | undefined },
): Comer[] {
  const chance = random(seed * 7919);
  const between = ([least, most]: readonly [number, number]): number =>
    least + chance() * (most - least);
  const oneOf = <Item>(items: readonly Item[]): Item => items[Math.floor(chance() * items.length)]!;
  const howMany = ([least, most]: readonly [number, number]): number =>
    least + Math.floor(chance() * (most - least + 1));

  const comers: Comer[] = [];
  const add = (
    [from, to]: Way,
    when: Pick<Comer, 'passes' | 'behind'>,
    kind: RoadUserKind = 'car',
    early = false,
  ): void => {
    const count = comers.length;
    const colour = kind === 'car' ? colours[(count + seed) % colours.length] : undefined;
    comers.push({
      id: `${colour ?? kind}-${String(count)}`,
      kind,
      ...(colour !== undefined && { colour }),
      from,
      to,
      top: tops[kind],
      early,
      ...when,
    });
  };

  /** How many roads someone passes before the road of the learner. */
  const roadsTo = ([from]: Way): number => ring.exits(from).indexOf(own);
  const { past, before, beside } = waysOf(ring, own);
  const free = (ways: readonly Way[]): readonly Way[] => {
    const others = ways.filter(([, to]) => to !== walked);
    return others.length > 0 ? others : ways;
  };
  if (traffic !== 'none') {
    const { first, then, close } = groups[traffic];
    const nearest = ring.exits(own).at(-2)!;
    const near = past.filter(([from]) => from === nearest);
    const far = past.filter(([from]) => from !== nearest);
    const special = new Map<number, RoadUserKind>();
    if (traffic === 'busy' && chance() < 0.4) special.set(2 + Math.floor(chance() * 5), 'bike');
    if (traffic === 'busy' && chance() < 0.75) {
      special.set(1 + Math.floor(chance() * 3), oneOf(['bus', 'truck']));
    }
    if (traffic !== 'leaving') special.set(Math.floor(chance() * 4), 'taxi');
    for (let time = between([4.8, 5.3]), group = 0; time < lasts; group += 1) {
      const size = howMany(group === 0 ? first : then);
      const members = Array.from({ length: size }, (_, index) => {
        const kind = special.get(comers.length + index) ?? 'car';
        const long = isLong(kind);
        const turnsOut = traffic === 'leaving' && (group === 0 || chance() < 0.5);
        // A bus is too long for the sharpest ways, and comes from where one sees it early.
        const ways = turnsOut
          ? before
          : long
            ? far
            : group === 0 && traffic === 'row'
              ? near
              : past;
        return { kind, way: oneOf(free(ways)) };
      });
      // Those from the roads far away come first, so that nobody in a group has to wait for another.
      members.sort((one, other) => roadsTo(other.way) - roadsTo(one.way));
      for (const { kind, way } of members) {
        // The first two may be in the ring from the start.
        add(way, { passes: time }, kind, comers.length < 2 && !isLong(kind));
        time += isLong(kind) ? between([3.4, 3.9]) : between(close);
      }
      time += between(room);
    }
  }
  // The others drive where they do not meet the learner on the way in.
  const elsewhere = free(beside.filter(([, to]) => to !== own || traffic === 'busy'));
  for (let time = 1 + between([0, 3]); time < lasts; time += between([4.5, 8])) {
    add(oneOf(elsewhere), { passes: time });
  }
  // Someone comes behind the learner, as on any road.
  add([own, oneOf(roads.filter((road) => road !== own))], { behind: between([15, 24]) });
  return comers;
}
