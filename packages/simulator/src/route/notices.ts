// What to look at after a drive (EP-024): what the phone itself measured, next
// to what the map says of the place. It never says that somebody broke a rule,
// because the sign on the street rules over the map, and the learner has the
// last word. It names a few things, the most dangerous first.
import { stepAt, type Moment, type Way } from './match.ts';
import type { Roads } from './pack.ts';
import { pointOn, type Place } from './places.ts';

interface Seen {
  readonly at: number;
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly along: number;
  readonly until: number;
  /** Where on the ground it was the worst. */
  readonly x: number;
  readonly y: number;
  readonly name: string;
}
export type Notice =
  /** Faster than the limit of the map, and for how long, in km/h and seconds. */
  | (Seen & {
      readonly kind: 'fast';
      readonly limit: number;
      readonly speed: number;
      readonly lasted: number;
    })
  /** So fast towards a crossroads where somebody may come from the right that the car could not have stopped. It ends where the car would have stood still. */
  | (Seen & {
      readonly kind: 'couldNotStop';
      readonly place: Place;
      readonly speed: number;
      /** How long the car needs to stop from that speed, in metres. */
      readonly needs: number;
    })
  /** Never stood still at a stop sign. The slowest that the car went there, in km/h. */
  | (Seen & { readonly kind: 'rolled'; readonly place: Place; readonly speed: number })
  /** Braked hard, from a speed to another, in km/h. */
  | (Seen & { readonly kind: 'braked'; readonly from: number; readonly to: number });

const limits = {
  /** What a phone may be wrong by, in km/h, and for how long the car has to be too fast, in seconds. */
  speed: 3,
  lasts: 4,
  /** How long it may be slower in between and still be one time, in seconds. */
  pause: 30,
  /** How far before a lower limit a drive may still be on its way down, in metres. */
  sign: 40,
  /** Where one has to be able to stop before a crossroads, in metres before the edge of the other road. */
  decides: 10,
  edge: 5,
  /** Slower than this, in km/h, a car stands still for a phone. */
  stands: 3.5,
  /** How much of its speed a car loses in a second when it brakes hard, in metres a second, and from which speed it counts, in km/h. */
  hard: 3.4,
  brakesFrom: 25,
  /** Over a longer time than this, in seconds, two speeds say nothing of how hard the car braked. */
  silent: 3,
} as const;

/** A second before the foot brakes, and the grip of a dry road (docs/03-system/simulator-rules.md). */
const stops = { reaction: 1, grip: 0.6 };
const gravity = 9.81;

/** How far a car goes before it stands still, in metres: during the reaction, and while it brakes. */
export function stoppingDistance(kmh: number): number {
  const speed = kmh / 3.6;
  return speed * stops.reaction + speed ** 2 / (2 * stops.grip * gravity);
}

export function noticesOf(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
): readonly Notice[] {
  return ways
    .flatMap((way, index) => {
      const seenAt: SeenAt = ({ at, along }, from = along, until = along) => ({
        at,
        way: index,
        along: from,
        until,
        ...pointOn(roads, way, along),
        name: roads.roadOf(stepAt(way, along)).name,
      });
      const here = places.filter((place) => place.way === index);
      return [
        ...tooFast(roads, way, seenAt),
        ...atPlaces(way, here, seenAt),
        ...hardBrakes(way, seenAt),
      ];
    })
    .sort((one, other) => one.at - other.at)
    .sort((one, other) => weightOf(other) - weightOf(one));
}

/** How much a notice says about what could have happened. The most dangerous comes first. */
function weightOf(notice: Notice): number {
  switch (notice.kind) {
    case 'rolled':
      return 90;
    case 'couldNotStop':
      return 60 + notice.needs;
    case 'fast':
      return 40 + (notice.speed - notice.limit) * 3;
    case 'braked':
      return 30 + (notice.from - notice.to) / 2;
  }
}

/** What a moment of the way looks like in a notice, with where it begins and ends on the way. */
type SeenAt = (moment: Moment, from?: number, until?: number) => Seen;

function tooFast(roads: Roads, way: Way, seenAt: SeenAt): readonly Notice[] {
  const runs: Moment[][] = [];
  let run: Moment[] = [];
  const nameAt = ({ along }: Moment) => roads.roadOf(stepAt(way, along)).name;
  const end = () => {
    const before = runs.at(-1);
    const [first, last] = [run[0], before?.at(-1)];
    // Whoever slows down for a moment on the same street is still too fast there.
    if (
      first !== undefined &&
      last !== undefined &&
      first.at - last.at < limits.pause &&
      nameAt(first) === nameAt(last)
    ) {
      before!.push(...run);
    } else if (run.length > 1) runs.push(run);
    run = [];
  };
  for (const moment of way.moments) {
    const limit = roads.roadOf(stepAt(way, moment.along)).limit;
    // A map puts the sign of a new limit some metres wrong.
    const near = [-limits.sign, limits.sign].map(
      (by) => roads.roadOf(stepAt(way, moment.along + by)).limit ?? 0,
    );
    if (limit !== undefined && moment.speed * 3.6 > Math.max(limit, ...near) + limits.speed)
      run.push(moment);
    else end();
  }
  end();
  return runs.flatMap((all): Notice[] => {
    const lasted = Math.round(all.at(-1)!.at - all[0]!.at) + 1;
    if (lasted < limits.lasts) return [];
    const top = all.reduce((best, one) => (one.speed > best.speed ? one : best));
    const { limit } = roads.roadOf(stepAt(way, top.along));
    return [
      {
        kind: 'fast',
        limit: limit!,
        speed: Math.round(top.speed * 3.6),
        lasted,
        ...seenAt(top, all[0]!.along, all.at(-1)!.along),
      },
    ];
  });
}

function atPlaces(way: Way, places: readonly Place[], seenAt: SeenAt): readonly Notice[] {
  const found: Notice[] = [];
  for (const place of places) {
    if (place.kind !== 'crossroads') continue;
    const before = way.moments.filter(
      ({ along }) => along > place.from - 40 && along <= place.from - limits.edge + 4,
    );
    const seen = before.at(-1);
    if (seen === undefined) continue;
    if (place.rule === 'rightHand') {
      const there = before.reduce((best, one) =>
        Math.abs(place.from - limits.edge - limits.decides - one.along) <
        Math.abs(place.from - limits.edge - limits.decides - best.along)
          ? one
          : best,
      );
      const speed = Math.round(there.speed * 3.6);
      const needs = stoppingDistance(speed);
      if (needs > limits.decides * 1.4) {
        found.push({
          kind: 'couldNotStop',
          place,
          speed,
          needs: Math.round(needs),
          ...seenAt(there, there.along, there.along + needs),
        });
      }
    } else if (place.rule === 'stop') {
      const slowest = Math.min(...before.map(({ speed }) => speed)) * 3.6;
      if (slowest > limits.stands) {
        found.push({
          kind: 'rolled',
          place,
          speed: Math.round(slowest),
          ...seenAt(seen),
        });
      }
    }
  }
  return found;
}

function hardBrakes({ moments }: Way, seenAt: SeenAt): readonly Notice[] {
  const found: Notice[] = [];
  /** How much slower the car got in a second before a moment. */
  const lost = (i: number) => {
    const [one, other] = [moments[i - 1]!, moments[i]!];
    const lasted = other.at - one.at;
    return lasted > limits.silent ? 0 : (one.speed - other.speed) / Math.max(lasted, 0.5);
  };
  for (let i = 1; i < moments.length; i += 1) {
    if (lost(i) < limits.hard) continue;
    const from = i - 1;
    while (i + 1 < moments.length && lost(i + 1) > 1) i += 1;
    if (moments[from]!.speed * 3.6 < limits.brakesFrom) continue;
    found.push({
      kind: 'braked',
      from: Math.round(moments[from]!.speed * 3.6),
      to: Math.round(moments[i]!.speed * 3.6),
      ...seenAt(moments[from]!, moments[from]!.along, moments[i]!.along),
    });
  }
  return found;
}
