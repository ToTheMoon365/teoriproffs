// The signs that a drive went past, in the order that it met them (EP-024), each
// where it stands in reality. A photograph says where that is (D-244). Where
// nobody took one, the app shows only what the rules want there, and only the
// kinds of places where the photographs of a whole region show such a sign
// (tools/roads/README.md): where a limit changes along the road, and a while after
// a roundabout or a crossroads, but never before it or in it. Where a photograph
// and the map say different things of a limit or of a main road, the photograph is
// of another day, and the map is right (D-239).
import { type Way } from './match.ts';
import type { Road, Roads } from './pack.ts';
import { realArmsOf, type Place } from './places.ts';
import type { Passed } from './standing.ts';

export interface RoadSign extends Omit<Passed, 'seen'> {
  /** When somebody photographed it last, as 2508, or nothing where only the rules say that it stands there. */
  readonly seen?: number;
  /** How far before it a sign tells of what comes, in metres, for one with a plate under it that says so. */
  readonly ahead?: number;
}

/** In metres. */
const metres = {
  /** A piece of road is no road of its own when it is shorter: for a limit, and for a main road and a road for motor vehicles. */
  limit: 50,
  road: 200,
  /** How far from where the map lets something begin its sign on a photograph may stand. */
  apart: 200,
  /** The borders of a built-up area are drawn by hand on both sides, and its signs may stand further from them. */
  town: 400,
  /** What a photograph shows has to hold so near to it. */
  holds: 60,
  /** So far before a place and after it its own sign may stand, and it is no sign of its own then. One of giving way may tell of a roundabout from further away. */
  place: 60,
  before: 150,
  /** An older photograph this near to the sign is of the same one before it was moved. */
  moved: 100,
  /** Two signs that say the same are two, and not one on two photographs, when they are this far apart. */
  again: 60,
  /** How far before the end of a motorway a sign may tell of it. */
  ahead: 1500,
  /** The first sign outside a roundabout or on a street stands so far from where that begins. */
  outside: 8,
  /** Where a sign stands that nobody has photographed: after a roundabout or a crossroads (at most 40 metres in a built-up area, TSFS 2019:74, 1 kap. 18 §), after the start of a slip road, and before the end of one. */
  after: 40,
  slip: 20,
  exit: 70,
} as const;

/** The signs that a photograph alone is enough for: they stand for themselves, and no register has them. */
const alone = /^(?:a(?!39)\d+.*|b[5678]|c2[5678].*|e17)$/u;
/** The signs that belong to a place that the drive met there. The arrow on the island of a roundabout is the sign of a one-way road. */
const ofPlaces: Readonly<Record<string, (place: Place) => boolean>> = {
  b1: ({ kind }) => kind === 'crossroads' || kind === 'ring',
  b2: ({ kind }) => kind === 'crossroads',
  b3: ({ kind }) => kind === 'walkers' || kind === 'lights',
  d3: ({ kind }) => kind === 'ring',
  e16: ({ kind }) => kind === 'ring',
  e24: ({ kind }) => kind === 'camera',
};
const kindOf = (code: string) => code.replace(/-.*$/u, '');

export function roadSignsOf(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
  passed: readonly Passed[],
): readonly RoadSign[] {
  return ways.flatMap((way, index) => {
    const reader = new Reader(
      ...([roads, way, index] as const),
      places.filter((place) => place.way === index),
      passed.filter((sign) => sign.way === index),
    );
    return [...reader.signs()].sort((one, other) => one.along - other.along);
  });
}

/** A piece of the way on which something is the same, in metres from its start. */
interface Piece<Is> {
  readonly is: Is;
  readonly from: number;
  to: number;
}

/** What a piece of the way begins after. */
type Start = 'ring' | 'crossroads' | 'road';

class Reader {
  private readonly roads: Roads;
  private readonly way: Way;
  private readonly index: number;
  private readonly places: readonly Place[];
  private readonly passed: readonly Passed[];

  constructor(
    roads: Roads,
    way: Way,
    index: number,
    places: readonly Place[],
    passed: readonly Passed[],
  ) {
    this.roads = roads;
    this.way = way;
    this.index = index;
    this.places = places;
    this.passed = passed.flatMap((sign) => this.outsideRings(sign));
  }

  signs(): readonly RoadSign[] {
    return [
      ...this.limits(),
      ...this.mainRoads(),
      ...this.towns(),
      ...this.motorRoads(),
      ...this.motorways(),
      ...this.walkingSpeed(),
      ...this.passed.filter(({ code }) => alone.test(code)),
      ...this.passed.filter((sign) => this.standsForItself(sign)),
    ];
  }

  /** Whether a photographed sign is one of a kind of place, and the drive met no such place there. */
  private standsForItself({ code, along }: Passed): boolean {
    const isOf = ofPlaces[kindOf(code)];
    return (
      isOf !== undefined &&
      !this.places.some(
        (place) =>
          isOf(place) && along > place.from - metres.before && along < place.to + metres.place,
      )
    );
  }

  /** In a roundabout only its own signs stand. A photograph puts the first one after it some metres too early, and what stands at another way out is for others. */
  private outsideRings(sign: Passed): readonly Passed[] {
    const ring = this.places.find(
      ({ kind, from, to }) => kind === 'ring' && sign.along > from && sign.along < to,
    );
    if (ring === undefined || ofPlaces[kindOf(sign.code)] !== undefined) return [sign];
    if (sign.along < this.lastWayOut(ring)) return [];
    return [{ ...sign, ...this.momentAt(ring.to + metres.outside) }];
  }

  /** Where the last way out of a roundabout is that they drove past, or where they came in. */
  private lastWayOut({ from, to }: Place): number {
    const { roads, way } = this;
    return way.steps.reduce((last, step, i) => {
      const at = way.starts[i + 1]!;
      if (at <= from || at >= to - 1) return last;
      const arms = realArmsOf(roads, roads.step(step).to);
      return arms.some(({ out, road }) => out && !roads.roads[road]!.ring) ? at : last;
    }, from);
  }

  private momentAt(along: number): { along: number; at: number } {
    const { moments } = this.way;
    const at = moments.find((moment) => moment.along >= along) ?? moments.at(-1);
    return { along, at: at?.at ?? 0 };
  }

  private at(code: string, along: number): RoadSign {
    return { code, way: this.index, ...this.momentAt(along) };
  }

  private photosOf(code: string, from: number, to: number): Passed[] {
    return this.passed.filter(
      (sign) => sign.code === code && sign.along >= from && sign.along <= to,
    );
  }

  /** The way in pieces with the same of something, without those that are only a corner of the map. A roundabout belongs to the road that goes on after it. */
  private piecesOf<Is>(is: (road: Road) => Is, least: number): readonly Piece<Is>[] {
    const { steps, starts } = this.way;
    const joined = (all: readonly Piece<Is>[]) => {
      const pieces: Piece<Is>[] = [];
      for (const piece of all) {
        const last = pieces.at(-1);
        if (last !== undefined && last.is === piece.is) last.to = piece.to;
        else pieces.push({ ...piece });
      }
      return pieces;
    };
    const all = steps.flatMap((step, i) => {
      const road = this.roads.roadOf(step);
      return road.ring ? [] : [{ is: is(road), from: starts[i]!, to: starts[i + 1]! }];
    });
    return joined(joined(all).filter(({ from, to }) => to - from >= least));
  }

  /** What a piece of the way begins after, and where that ends. The two halves of a road beside a roundabout meet a while after it. */
  private startOf(along: number): { after: Start; ends: number } {
    const { steps, starts } = this.way;
    const ring = this.places.find(
      ({ kind, to }) => kind === 'ring' && along > to - 1 && along < to + metres.place,
    );
    if (ring !== undefined) return { after: 'ring', ends: ring.to };
    const before = steps[starts.findIndex((start) => start >= along - 0.5) - 1];
    const arms = before === undefined ? 0 : this.armsAfter(before);
    return { after: arms > 2 ? 'crossroads' : 'road', ends: along };
  }

  private armsAfter(step: number): number {
    return realArmsOf(this.roads, this.roads.step(step).to).length;
  }

  /** The sign of what begins with a piece of the way: where a photograph has it, or else where the rules want it, if one can be sure that it stands there. */
  private begins(
    code: string,
    { from, to }: Piece<unknown>,
    isSure: (after: Start) => boolean = () => true,
  ): readonly RoadSign[] {
    const { after, ends } = this.startOf(from);
    const back = after === 'road' ? from - metres.apart : ends;
    const [photo] = this.photosOf(code, back, from + metres.apart).sort(
      (one, other) => Math.abs(one.along - from) - Math.abs(other.along - from),
    );
    if (photo !== undefined) return [photo];
    if (!isSure(after)) return [];
    const stands = after === 'road' ? from : Math.max(ends + metres.after, from);
    return [this.at(code, Math.min(stands, (from + to) / 2))];
  }

  /** Some signs with those on photographs that say the same once more. */
  private withMore(
    signs: readonly RoadSign[],
    photographed: readonly Passed[],
  ): readonly RoadSign[] {
    const all = [...signs];
    for (const sign of photographed) {
      const isThere = all.some(
        ({ code, along }) => code === sign.code && Math.abs(along - sign.along) < metres.again,
      );
      if (!isThere) all.push(sign);
    }
    return all;
  }

  /** The limits. At every other crossroads where the map lets one begin no such sign stands after it, so there only a photograph counts. */
  private limits(): readonly RoadSign[] {
    const pieces = this.piecesOf(({ limit }) => limit, metres.limit);
    const codeOf = (limit: number) => `c31-${String(limit)}`;
    return this.withMore(
      pieces.flatMap((piece, i) =>
        i === 0 || piece.is === undefined
          ? []
          : this.begins(codeOf(piece.is), piece, (after) => after !== 'crossroads'),
      ),
      pieces.flatMap(({ is, from, to }) =>
        is === undefined ? [] : this.photosOf(codeOf(is), from, to),
      ),
    );
  }

  /** The main roads, whose sign stands where one begins, and again after the crossroads on it. */
  private mainRoads(): readonly RoadSign[] {
    const pieces = this.piecesOf(({ mainRoad }) => mainRoad, metres.road);
    return this.withMore(
      pieces.flatMap((piece, i) =>
        i === 0 || !piece.is ? [] : this.begins('b4', piece, (after) => after !== 'road'),
      ),
      this.passed.filter(
        ({ code, along }) => code === 'b4' && this.holds(({ mainRoad }) => mainRoad, along),
      ),
    );
  }

  /** The signs of a built-up area only a photograph knows: beside most of the roads over its border on the map no sign stands. */
  private towns(): readonly RoadSign[] {
    return this.passed.filter(
      ({ code, along }) =>
        (code === 'e5' && this.holds(({ town }) => town, along, metres.town)) ||
        (code === 'e6' && this.holds(({ town }) => !town, along, metres.town)),
    );
  }

  /** Whether something holds on the road near a place. */
  private holds(is: (road: Road) => boolean, along: number, reach: number = metres.holds): boolean {
    const { steps, starts } = this.way;
    return steps.some(
      (step, i) =>
        starts[i]! < along + reach && starts[i + 1]! > along - reach && is(this.roads.roadOf(step)),
    );
  }

  /** Where a road for motor vehicles begins and ends. A motorway has signs of its own. */
  private motorRoads(): readonly RoadSign[] {
    const pieces = this.piecesOf(
      (road) => (isMotorway(road) ? undefined : road.motorRoad),
      metres.road,
    );
    return pieces.flatMap((piece, i) =>
      pieces[i - 1]?.is === undefined || piece.is === undefined
        ? []
        : this.begins(piece.is ? 'e3' : 'e4', piece),
    );
  }

  /** The sign of a motorway stands where its slip road begins, or it itself does, and that of its end where it ends (TSFS 2019:74, 6 kap. 3 and 4 §§). */
  private motorways(): readonly RoadSign[] {
    const { steps, starts } = this.way;
    const kindAt = (i: number) => {
      const step = steps[i];
      return step === undefined ? undefined : this.roads.roadOf(step).kind;
    };
    return this.places.flatMap((place): readonly RoadSign[] => {
      if (place.kind === 'fastRoad' && place.isMotorway) {
        let first = starts.findIndex((start) => start >= place.from - 1);
        const joins = first;
        while (kindAt(first - 1) === 'motorwayLink') first -= 1;
        if (first <= 0) return [];
        const from = starts[first]!;
        const [photo] = this.photosOf('e1', from - metres.place, starts[joins]! + metres.place);
        return this.withMore(
          [photo ?? this.at('e1', from + metres.slip)],
          this.photosOf('e1', starts[joins]!, place.to),
        );
      }
      if (place.kind === 'motorwayEnds') {
        const before = this.photosOf('e2', place.from - metres.ahead, place.from - metres.moved);
        const [tells] = before.sort((one, other) => other.seen - one.seen);
        const [own] = this.photosOf('e2', place.from - 1, place.from + 1);
        return [
          ...(tells === undefined ? [] : [{ ...tells, ahead: place.from - tells.along }]),
          own ?? this.at('e2', place.from),
        ];
      }
      // An exit has the sign somewhere on it.
      if (place.kind !== 'leaves' || !place.isMotorway) return [];
      let last = starts.findIndex((start) => start >= place.from - 1);
      while (kindAt(last) === 'motorwayLink') last += 1;
      const ends = starts[last] ?? place.from;
      const [photo] = this.photosOf('e2', place.from, ends);
      return [photo ?? this.at('e2', Math.max(ends - metres.exit, place.from))];
    });
  }

  /** A walking-speed area has its sign where one drives into it. That of its end need not stand there (2 kap. 12 § vägmärkesförordningen). */
  private walkingSpeed(): readonly RoadSign[] {
    return this.piecesOf(({ kind }) => kind === 'walkingSpeed', 0).flatMap(({ is, from }, i) =>
      is && i > 0 ? [this.at('e9', from + metres.outside)] : [],
    );
  }
}

const isMotorway = ({ kind }: Road) => kind === 'motorway' || kind === 'motorwayLink';
