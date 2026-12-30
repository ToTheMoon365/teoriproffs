// What a drive met on its way: the roundabouts, the crossroads and which rule
// holds there, the crossings, the rails, the fast roads, the changes of lanes, the
// car parks and what else stands along the road. The map says it, and not the
// street: a sign may be missing on the map. So a place says whether the map is
// sure of it, and the app counts nothing that the map only guesses (EP-024).
import type { Change, Over } from './changes.ts';
import { fastestOn, formApart } from './fits.ts';
import { pointOn, stepAt, type Moment, type Stay, type Way } from './match.ts';
import {
  roadKinds,
  turnBetween,
  type Arm,
  type Road,
  type RoadKind,
  type Roads,
  type Spot,
} from './pack.ts';
import type { RingWay } from './ringLanes.ts';
import { facedBy, type Passed, type Standing } from './standing.ts';

/** Who has to wait at a crossroads, for the learner who comes to it. */
type Rule =
  /** Traffic lights. */
  | 'signals'
  /** The learner has a stop sign, or a give-way sign. */
  | 'stop'
  | 'giveWay'
  /** The learner drives on a main road, or the others have the sign, or nobody crosses from the right. */
  | 'mainRoad'
  | 'othersWait'
  /** The learner comes in beside the others on a lane that goes on as their own, so nobody gives way. */
  | 'ownLane'
  /** The learner comes out of a car park, a yard or a walking-speed street. */
  | 'comesOut'
  /** The map shows no sign, and somebody may come from the right. Many a sign is missing on a map. */
  | 'noSign'
  /** The same place when the two in the car have seen that no sign stands there, and when they have seen one. */
  | 'rightHand'
  | 'signed'
  /** The map does not say. A greater road meets a smaller one, and there one of them often has a sign. */
  | 'unknown';

/** Which of the two lanes of a roundabout the car took. */
export interface Took extends Omit<RingWay, 'share'> {
  readonly lane: 'inner' | 'outer';
  /** Who says so: the two in the car, the map, because the outer lane led out before, the phone, or only what most people do. */
  readonly by: 'them' | 'map' | 'phone' | 'habit';
}

/** The lane beside a great road that one only drives in to come on to the road or to leave it, in metres of the way. */
export interface SlipLane {
  readonly from: number;
  readonly to: number;
  /**
   * Where the car went over between it and the road, how fast it went there, in km/h, and whether the phone saw that or
   * only most people do so. Nothing where the lane goes on with the road, so that nobody has to go over.
   */
  readonly over?: Over & { readonly speed: number; readonly by: 'phone' | 'habit' };
}

type Turn = 'right' | 'left' | 'straight' | 'back';

/** How the roads of a crossroads lie: where one ends at another that goes on, where three meet in another way, where two cross, or nothing that one can say, such as where a road has a roadway for each way. */
export type Form = 'tee' | 'three' | 'four' | 'other';

/**
 * What the two in the car say of a crossroads: whether a sign stands there, or nothing while they have not said it. Where
 * they came in beside the others it is whether they had to give way.
 */
export type Signs = (crossroads: Spot) => boolean | undefined;
/** What they say of how many lanes a roundabout has, by its middle, or nothing while they have not said it. */
export type SaidCount = (middle: Spot) => 1 | 2 | undefined;
/** What they say of the lane that they took in a roundabout, or nothing while they have not said it. */
export type SaidLane = (ring: Pick<At, 'at'>) => Took['lane'] | undefined;

interface At {
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  /** In seconds from the start of the drive. */
  readonly at: number;
  readonly x: number;
  readonly y: number;
  readonly name: string;
}
export type Place =
  | (At & {
      readonly kind: 'ring';
      readonly exit: number;
      readonly turn: Turn;
      /** The middle of the whole roundabout, by which one knows it from every side. */
      readonly middle: Spot;
      /** One lane or two around it, or so small that the map has it as a point. */
      readonly size: 'oneLane' | 'twoLanes' | 'small';
      /** Who says so, the map or the two in the car. Where nobody knows, the size is a guess. */
      readonly knownBy: 'map' | 'them' | undefined;
      /** Where the outer lane led out of it before the car left, so that only the inner one goes on: in metres of the way. */
      readonly outerEnds?: number | undefined;
      /** Where there are two lanes, the one that the car took. */
      readonly took?: Took;
    })
  | (At & {
      readonly kind: 'crossroads';
      readonly rule: Rule;
      /** Whether the learner came in beside others who go the same way, as from a slip road, and not across them. */
      readonly beside: boolean;
      readonly form: Form;
      readonly turn: Turn;
      /** The roads that lead there, as angles from the learner's own, for the simulator. */
      readonly arms: readonly number[];
    })
  /** One set of traffic lights, such as those of a crossroads: whether people walk over the road there, and for how many seconds the car stood before it. */
  | (At & { readonly kind: 'lights'; readonly walkers: boolean; readonly waited: number })
  /** A road that people walk over without lights. The map is not sure when it does not say how it is marked. */
  | (At & { readonly kind: 'walkers'; readonly sure: boolean })
  | (At & { readonly kind: 'cyclists' | 'rail' })
  /** A hump in the road, a bus stop on the learner's side and a speed camera on the right. */
  | (At & { readonly kind: 'hump' | 'busStop' | 'camera' })
  /** A road with a roadway for each way, which one joins and leaves, such as a motorway. */
  | (At & {
      readonly kind: 'fastRoad';
      readonly isMotorway: boolean;
    })
  /** Where a motorway ends and they drive on along the road, so that its rules hold no longer: from its sign. */
  | (At & { readonly kind: 'motorwayEnds' })
  /** The slip road on to such a road, and the one that leaves it, where they meet it, with the lane beside the road where one knows of it. */
  | (At & {
      readonly kind: 'joins' | 'leaves';
      readonly isMotorway: boolean;
      readonly lane?: SlipLane;
    })
  /** Where the car went over to the lane beside, and how fast it went there, in km/h. */
  | (At & Change & { readonly kind: 'changesLane'; readonly speed: number })
  /** A stretch of a main road that the map is sure of. */
  | (At & { readonly kind: 'mainRoad' })
  /** Where the car was parked, or drove about in a car park, for so many seconds. */
  | (At & { readonly kind: 'park'; readonly lasted: number });

const metres = {
  /** Crossings of roads closer than this are one crossroads. */
  together: 26,
  /** How far before a crossroads its sign may stand, and its lights. */
  sign: 38,
  lights: 60,
  /** Lights closer than this are one set. So are those before and after one crossroads, each this near to it. */
  oneSet: 45,
  /** How far before the lights the last car of a queue stands. */
  queue: 130,
  /** How far before and after a place one sees which way the learner turns. */
  before: 22,
  after: 24,
  /** How near a car park the car has to stand to be parked in it. */
  park: 70,
  /** Two crossings on the two sides of an island are one. */
  island: 18,
  /** Shorter than this, a fast road is only a piece between two crossroads. */
  fast: 300,
  /** How far before a roundabout or a crossroads the sign stands that a motorway ends, which the map draws until there (tools/roads/README.md). */
  ends: 60,
  /** Shorter than this, a main road is only a crossroads of one. */
  main: 150,
  /** How far from the road a speed camera stands at most. */
  beside: 25,
  /** How wrong the place of a sign on a photograph may be, */
  photo: 10,
  /** and how far before the end of a motorway on the map its sign may stand. */
  beforeEnd: 400,
  /** How far a roundabout reaches that the map draws as a point. */
  smallRing: 7,
  /** How much the line of the phone and the road may differ in their form where the car really drove, */
  form: 7,
} as const;
/** and how fast nobody drives round a roundabout, in km/h. */
const ringSpeed = 52;
/**
 * How much a slip road bends where it comes in beside another road, how much any other one-way road does, and how much
 * the other road does at most, in radians.
 */
const bends = { slip: 1.2, other: 0.7, on: 0.8 };
/**
 * From which limit, in km/h, the lanes of the map say whether a road gets the lane of a slip road. In a town it often
 * gets one there for a turn, and the slip road has a sign that the map lacks.
 */
const laned = 60;
/** How long a gap may be in a main road that goes on, in metres, and how much the road turns there at most, in radians. */
const gap = { long: 150, turn: 0.5 };
/** For how long the car has to stand still to be parked, in seconds. */
const parked = 40;
/** Up to this speed the car stands still, in metres a second. A phone is never quite sure. */
const still = 0.7;

const yards: ReadonlySet<RoadKind> = new Set(['service', 'aisle']);

/** The roads out of a point that one drives on, without the yards. */
export const realArmsOf = (roads: Roads, point: number): readonly Arm[] =>
  roads.arms(point).filter(({ road }) => !yards.has(roads.roads[road]!.kind));
const greatest: ReadonlySet<RoadKind> = new Set(['motorway', 'trunk']);
const small: ReadonlySet<RoadKind> = new Set(['residential', 'walkingSpeed']);

export function placesOf(
  roads: Roads,
  ways: readonly Way[],
  stays: readonly Stay[] = [],
  signs: Signs = () => undefined,
  changes: readonly Change[] = [],
  asSaid: (ring: Ring) => Ring = (ring) => ring,
  photos: Photographed = noPhotos,
): readonly Place[] {
  const drivesAbout = stays.flatMap((stay) => parkOf(ways, stay) ?? []);
  const found = ways.flatMap((_, index) => new Reader(roads, ways, index, signs, photos).places());
  return [
    // Whoever practises in a car park often stands still there too, and that is one visit.
    ...found
      .filter(
        (place) => place.kind !== 'park' || !drivesAbout.some((about) => isOneVisit(place, about)),
      )
      .map((place) => (place.kind === 'ring' ? asSaid(place) : place)),
    ...drivesAbout,
    ...changes.map((change) => changedOn(roads, ways[change.way]!, change)),
  ]
    .sort((one, other) => one.from - other.from)
    .sort((one, other) => one.at - other.at);
}

/** The signs beside the roads that somebody has photographed, and those of them that the learner drove past. */
export interface Photographed {
  readonly standing: readonly Standing[];
  readonly passed: readonly Passed[];
}
const noPhotos: Photographed = { standing: [], passed: [] };

type Crossroads = Extract<Place, { kind: 'crossroads' }>;
export type Ring = Extract<Place, { kind: 'ring' }>;
export type Slip = Extract<Place, { kind: 'joins' | 'leaves' }>;

function centreOf(spots: readonly Spot[]): Spot {
  const sum = spots.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
  return { x: sum.x / spots.length, y: sum.y / spots.length };
}

/** The roundabouts that the map draws with their lanes. */
export const ringsOn = (roads: Roads, ways: readonly Way[]): readonly Ring[] =>
  ways.flatMap((_, index) => new Reader(roads, ways, index).rings());

/** The slip roads on to the great roads and off them. */
export const slipsOn = (roads: Roads, ways: readonly Way[]): readonly Slip[] =>
  ways.flatMap((_, index) => new Reader(roads, ways, index).fastRoads().filter(isSlip));

export const isSlip = (place: Place): place is Slip =>
  place.kind === 'joins' || place.kind === 'leaves';

/** A change of lanes as a place of the drive. */
function changedOn(roads: Roads, way: Way, change: Change): Place {
  const middle = (change.from + change.to) / 2;
  const { speed } = way.moments.find(({ along }) => along >= middle) ?? way.moments.at(-1)!;
  return {
    kind: 'changesLane',
    ...change,
    ...pointOn(roads, way, middle),
    speed: Math.round(speed * 3.6),
    name: roads.roadOf(stepAt(way, middle)).name,
  };
}

type Park = Extract<Place, { kind: 'park' }>;

/** A stay in a car park, at the end of the way that led there or at the start of the one that leads away. */
function parkOf(ways: readonly Way[], { at, until, x, y }: Stay): Park | undefined {
  const before = ways.filter(({ moments }) => moments.at(-1)!.at <= at + 1).length - 1;
  const way = Math.max(before, 0);
  const there = before < 0 ? ways[0]?.moments[0] : ways[before]!.moments.at(-1);
  if (there === undefined) return undefined;
  const { along } = there;
  return { kind: 'park', way, from: along, to: along, at, lasted: until - at, x, y, name: '' };
}

function isOneVisit(place: Park, about: Park): boolean {
  const apart = Math.hypot(place.x - about.x, place.y - about.y);
  return apart < metres.park && place.at < about.at + about.lasted + 60 && place.at > about.at - 60;
}

/** A crossing of roads on the way, before those close together become one. */
interface Meeting {
  /** The step before it, and where it is. */
  readonly step: number;
  readonly point: number;
  readonly along: number;
}

class Reader {
  private readonly roads: Roads;
  private readonly way: Way;
  private readonly index: number;
  private readonly said: Signs;
  private readonly passed: readonly Passed[];
  /** The steps of the map whose drivers have a sign to wait before them on a photograph. */
  private readonly waits: ReadonlySet<number>;

  constructor(
    roads: Roads,
    ways: readonly Way[],
    index: number,
    said: Signs = () => undefined,
    photos: Photographed = noPhotos,
  ) {
    this.roads = roads;
    this.way = ways[index]!;
    this.index = index;
    this.said = said;
    this.passed = photos.passed.filter(({ way }) => way === index);
    this.waits = new Set(
      photos.standing
        .filter(({ code }) => isToWait(code))
        .flatMap((sign) => facedBy(roads, sign).map(({ step }) => step)),
    );
  }

  places(): readonly Place[] {
    const rings = [...this.rings(), ...this.smallRings()];
    return [
      ...rings.filter((ring) => this.isSure(ring)),
      ...this.crossroads(rings).filter((crossroads) => this.isSure(crossroads)),
      ...this.lights(),
      ...this.crossings(),
      ...this.along(),
      ...this.cameras(),
      ...this.fastRoads(),
      ...this.mainRoads(),
      ...this.parks(),
    ];
  }

  /** Whether the car really drove there, and not on the road beside it or over it. */
  private isSure({ kind, from, to }: Place): boolean {
    if (kind === 'ring' && fastestOn(this.way, from, to) > ringSpeed) return false;
    return (formApart(this.roads, this.way, from, to) ?? 0) <= metres.form;
  }

  rings(): readonly Ring[] {
    const { roads, way } = this;
    const found: Ring[] = [];
    for (let i = 0; i < way.steps.length; i += 1) {
      if (!this.road(i).ring) continue;
      let last = i;
      while (last + 1 < way.steps.length && this.road(last + 1).ring) last += 1;
      // Each road out of the ring that the learner passed, and the one it took.
      const passed = way.steps.slice(i, last).map((step) => {
        const { to } = roads.step(step);
        return roads.arms(to).some(({ road, out }) => out && !roads.roads[road]!.ring);
      });
      const [from, to] = [way.starts[i]!, way.starts[last + 1]!];
      if (i > 0 && last + 1 < way.steps.length) {
        const turn = turnOf(
          turnBetween(this.bearing(from - 45, from - 15), this.bearing(to + 15, to + 45)),
        );
        const name = this.nameOf(last + 1, i - 1);
        const inside = way.steps.slice(i, last + 1);
        const points = roads.around(inside[0]!) ?? inside.map((step) => roads.step(step).from);
        const isKnown = (is: 'oneLane' | 'twoLanes') =>
          inside.some((step) => roads.roadOf(step)[is]);
        const isTwo = isKnown('twoLanes') || (!isKnown('oneLane') && this.hasTwoInto(points));
        const [exit, middle] = [
          1 + passed.filter(Boolean).length,
          centreOf(points.map((one) => roads.spot(one))),
        ];
        // The outer lane leads out where the map has two lanes before a road out, and one after it.
        const ends = passed.findIndex((leadsOut, k) => {
          const [before, after] = [inside[k]!, inside[k + 1]!].map((one) => roads.laneCount(one));
          return leadsOut && before !== undefined && before > 1 && after === 1;
        });
        found.push({
          ...{ kind: 'ring', exit, turn, middle },
          size: isTwo ? 'twoLanes' : 'oneLane',
          knownBy: isKnown('twoLanes') || isKnown('oneLane') ? 'map' : undefined,
          outerEnds: ends < 0 ? undefined : way.starts[i + ends + 1],
          ...this.at(from, to),
          name,
        });
      }
      i = last;
    }
    return found;
  }

  /**
   * Whether a street with two lanes leads into a roundabout, which then most often has two lanes too. That is right for
   * 83 of 100 roundabouts in Sweden whose lanes the map knows (tools/roads/README.md).
   */
  private hasTwoInto(points: readonly number[]): boolean {
    const { roads } = this;
    return points.some((point) =>
      roads.to(point).some((step) => !roads.roadOf(step).ring && (roads.laneCount(step) ?? 1) > 1),
    );
  }

  /** The roundabouts that the map draws as a point in a crossroads. */
  private smallRings(): readonly Ring[] {
    const { roads, way } = this;
    return way.steps.slice(0, -1).flatMap((step, i) => {
      const { to: point, from: before } = roads.step(step);
      if (!roads.marksAt(point).includes('smallRing')) return [];
      const along = way.starts[i + 1]!;
      const inwards = this.bearing(along - metres.before, along - 2);
      const turned = turnBetween(inwards, this.bearing(along + 3, along + metres.after));
      // One goes around against the clock, so the first way out is the one to the right.
      const passed = roads
        .arms(point)
        .filter(({ to, out }) => out && to !== before)
        .filter(({ bearing }) => turnBetween(inwards, bearing) < turned - 0.3);
      return [
        {
          kind: 'ring' as const,
          exit: passed.length + 1,
          turn: turnOf(turned),
          ...{ middle: roads.spot(point), size: 'small' as const, knownBy: 'map' as const },
          ...this.at(along - metres.smallRing, along + metres.smallRing),
          name: this.nameOf(i + 1, i),
        },
      ];
    });
  }

  private crossroads(rings: readonly Place[]): readonly Place[] {
    const { roads, way } = this;
    const groups: Meeting[][] = [];
    for (let i = 0; i < way.steps.length - 1; i += 1) {
      const { to: point } = roads.steps[way.steps[i]!]!;
      const along = way.starts[i + 1]!;
      if (rings.some(({ from, to }) => along > from - 30 && along < to + 30)) continue;
      const arms = this.realArms(point);
      const [here, next] = [this.road(i), this.road(i + 1)];
      const leavesYard = yards.has(here.kind) && !yards.has(next.kind);
      const entersYard = !yards.has(here.kind) && yards.has(next.kind);
      if (arms.length < 3 && !leavesYard && !entersYard) continue;
      const last = groups.at(-1);
      if (last !== undefined && along - last.at(-1)!.along <= metres.together) {
        last.push({ step: i, point, along });
      } else groups.push([{ step: i, point, along }]);
    }
    return groups.flatMap((group) => {
      const place = this.crossroadsOf(group);
      return place === undefined ? [] : [this.asPhotographed(place)];
    });
  }

  /** Where the map does not say who waits, a sign for the learner on a photograph does. Such a sign may be old, so the map goes before it. */
  private asPhotographed(place: Crossroads): Crossroads {
    if (place.rule !== 'unknown' && place.rule !== 'noSign') return place;
    const sign = this.passed.find(
      ({ code, along }) =>
        isToWait(code) &&
        along > place.from - metres.sign - metres.photo &&
        along < place.to + metres.photo,
    );
    return sign === undefined ? place : { ...place, rule: sign.code === 'b2' ? 'stop' : 'giveWay' };
  }

  private crossroadsOf(group: readonly Meeting[]): Crossroads | undefined {
    const { roads } = this;
    const [first, last] = [group[0]!, group.at(-1)!];
    const [here, next] = [this.road(first.step), this.road(last.step + 1)];
    const inwards = this.bearing(first.along - metres.before, first.along - 2);
    const outwards = this.bearing(last.along + 3, last.along + metres.after);
    const turn = turnOf(turnBetween(inwards, outwards));
    const arms = group.flatMap(({ point }) =>
      this.realArms(point)
        .filter(({ to }) => !this.isOnWay(to, first.along - 40, last.along + 40))
        .map((arm) => ({ ...arm, point, turn: turnBetween(inwards, arm.bearing) })),
    );
    const enters = yards.has(next.kind) && !yards.has(here.kind);
    // The road only goes on, or a slip road leaves it, and nobody meets.
    if (arms.length === 0 && turn === 'straight') return undefined;
    if (isGreat(here) && isGreat(next)) return undefined;
    // Whoever leaves the road for a yard meets walkers and oncoming cars, but no rule of a crossroads.
    if (enters && turn === 'straight') return undefined;
    const place = this.at(first.along, last.along);
    const comesIn = group.find((meeting) => this.comesBeside(meeting));
    const angles = arms.map((arm) => arm.turn);
    const form = formOf([Math.PI, turnBetween(inwards, outwards), ...angles]);
    const of = (rule: Rule): Crossroads => ({
      kind: 'crossroads',
      rule,
      beside: comesIn !== undefined,
      form,
      turn,
      arms: angles,
      ...place,
      name: this.nameOf(last.step + 1, first.step),
    });

    // A slip road that runs on into a great road has the others beside it, and the fast road has that.
    if (isLink(here.kind) && isGreat(next) && turn === 'straight') return undefined;
    const signs = this.signs(first, last);
    if (signs.has('signals')) return of('signals');
    if (signs.has('stop')) return of('stop');
    if (signs.has('giveWay')) return of('giveWay');
    if (yards.has(here.kind) || (here.kind === 'walkingSpeed' && next.kind !== 'walkingSpeed')) {
      return of('comesOut');
    }
    if (comesIn !== undefined && next.mainRoad) {
      // The fast road has this place, with the lane to speed up in.
      if (isFast(next)) return undefined;
      // Whoever comes in without changing lanes gives way to nobody (3 kap. 21 §). Many a sign is missing on a map, so
      // without its lanes only the two in the car can say how it was.
      const gives = this.said(place) ?? (this.getsLane(comesIn) ? false : undefined);
      return of(gives === undefined ? 'unknown' : gives ? 'giveWay' : 'ownLane');
    }
    if (here.mainRoad) return of('mainRoad');
    const others = arms.filter((arm) => arm.in);
    const mains = others.map(({ road }) => roads.roads[road]!).filter(({ mainRoad }) => mainRoad);
    // Whoever comes on to a main road gives way (3 kap. 21 §). But where one only begins, or where their own road may be
    // that main road, the map does not say who does.
    if (next.mainRoad) {
      const isTheirs = turn !== 'straight' || mains.some(({ kind }) => isGreater(kind, here.kind));
      const isSure = mains.length > 0 && isTheirs && !this.wasMain(first.step);
      return of(isSure ? 'giveWay' : 'unknown');
    }
    if (enters) return of('othersWait');
    if (mains.length > 0) return of(this.wasMain(first.step) ? 'unknown' : 'giveWay');
    if (others.some((arm) => this.armWaits(arm.point, arm))) return of('othersWait');
    // A road that leads on to a great road has a lane of its own to speed up in, or a sign.
    if (isGreat(next) || isLink(here.kind) || isLink(next.kind)) return undefined;
    const fromRight = others.filter(
      (arm) =>
        arm.turn < -0.4 &&
        arm.turn > -2.7 &&
        // Whoever comes out of a walking-speed street gives way to everybody (3 kap. 21 §).
        (roads.roads[arm.road]!.kind !== 'walkingSpeed' || here.kind === 'walkingSpeed'),
    );
    if (fromRight.length === 0 && turn === 'straight') return undefined;
    const areSmall = [here, next, ...others.map(({ road }) => roads.roads[road]!)].every(
      ({ kind }) => small.has(kind),
    );
    if (!areSmall) return of('unknown');
    // Whoever turns right never crosses the way of somebody from the right.
    if (fromRight.length === 0) return of('othersWait');
    const stands = this.said(place);
    if (stands === undefined) return of('noSign');
    return of(stands ? 'signed' : 'rightHand');
  }

  /**
   * The step of the other road where the learner comes in beside it, or nothing where they come across it or are on the
   * road that goes on. A slip road comes in on the other road. Of two roads alike it is the one that has another name
   * than the road ahead, or else the one that clearly bends more.
   */
  private besideAt({ step, point }: Meeting): number | undefined {
    const { roads, way } = this;
    const [own, next] = [roads.step(way.steps[step]!), roads.step(way.steps[step + 1]!)];
    const here = this.road(step);
    const bend = Math.abs(turnBetween(own.bearing, next.bearing));
    if (!here.oneWay || bend > (isLink(here.kind) ? bends.slip : bends.other)) return undefined;
    for (const arm of this.realArms(point)) {
      if (!arm.in || arm.to === own.from || arm.to === next.to) continue;
      const comes = roads.from(arm.to).find((one) => roads.step(one).to === point);
      if (comes === undefined) continue;
      const its = Math.abs(turnBetween(roads.step(comes).bearing, next.bearing));
      if (its < bends.on && comesInOn(here, roads.roadOf(comes), this.road(step + 1), bend - its)) {
        return comes;
      }
    }
    return undefined;
  }

  /** Whether the learner's own road was a main road shortly before, where it ran as it does now. The register has gaps in many a main road. */
  private wasMain(index: number): boolean {
    const { roads, way } = this;
    const [end, own] = [way.starts[index + 1]!, roads.step(way.steps[index]!)];
    for (let i = index; i >= 0 && end - way.starts[i + 1]! < gap.long; i -= 1) {
      const { kind, mainRoad } = this.road(i);
      const turned = Math.abs(turnBetween(roads.step(way.steps[i]!).bearing, own.bearing));
      if (kind !== this.road(index).kind || turned > gap.turn) return false;
      if (mainRoad) return true;
    }
    return false;
  }

  private comesBeside(meeting: Meeting): boolean {
    return this.besideAt(meeting) !== undefined;
  }

  /** Whether the road has as many lanes after a slip road as the two had before it, by the lanes of the map. */
  private getsLane(meeting: Meeting): boolean {
    const { roads, way } = this;
    const [own, next] = [way.steps[meeting.step]!, way.steps[meeting.step + 1]!];
    const { town, limit = 0 } = roads.roadOf(next);
    const [before, after] = [this.besideAt(meeting), next].map((step) => roads.laneCount(step!));
    if (town || limit < laned || before === undefined || after === undefined) return false;
    return after >= before + (roads.laneCount(own) ?? 1);
  }

  /** What stands on the learner's own road before a crossroads, and in it. */
  private signs(first: Meeting, last: Meeting): ReadonlySet<'signals' | 'stop' | 'giveWay'> {
    const { roads, way } = this;
    const found = new Set<'signals' | 'stop' | 'giveWay'>();
    for (let i = first.step; i >= 0 && way.starts[i + 1]! > first.along - metres.lights; i -= 1) {
      const step = roads.steps[way.steps[i]!]!;
      const isIn = i === first.step;
      const isNear = way.starts[i + 1]! > first.along - metres.sign;
      const light = this.lightAt(i);
      if (light === 'cars' || (light === 'walkers' && isNear)) found.add('signals');
      for (const mark of isNear ? roads.marksAt(step.to) : []) {
        // A sign at the crossing itself says nothing of whom it is for.
        if (mark === (step.with ? 'stopWith' : 'stopAgainst') || (mark === 'stop' && !isIn)) {
          found.add('stop');
        } else if (
          mark === (step.with ? 'giveWayWith' : 'giveWayAgainst') ||
          (mark === 'giveWay' && !isIn)
        ) {
          found.add('giveWay');
        }
      }
      // The sign of the crossroads before this one is not for this one.
      if (i < first.step && this.realArms(step.to).length >= 3) break;
    }
    for (let i = first.step; i <= last.step; i += 1) {
      if (this.lightAt(i) !== undefined) found.add('signals');
    }
    return found;
  }

  /** The light for the learner where a step ends: one for the cars, or the one of a crossing. */
  private lightAt(index: number): 'cars' | 'walkers' | undefined {
    const step = this.roads.steps[this.way.steps[index]!]!;
    const there = this.roads.marksAt(step.to);
    if (there.includes('walkersWithSignals')) return 'walkers';
    // Many a map does not say for which way a light is.
    if (there.includes('signals') || there.includes(step.with ? 'signalsWith' : 'signalsAgainst')) {
      return 'cars';
    }
    return undefined;
  }

  /** The traffic lights, a set at a time: a crossroads has lights before it, in it and at its crossings. */
  private lights(): readonly Place[] {
    const { roads, way } = this;
    const sets: { from: number; to: number; walkers: boolean; first: number }[] = [];
    /** The last crossroads after the last light. */
    let crossed: number | undefined;
    way.steps.forEach((number, i) => {
      const along = way.starts[i + 1]!;
      const light = this.lightAt(i);
      const last = sets.at(-1);
      if (light !== undefined) {
        const isSame =
          last !== undefined &&
          (along - last.to <= metres.oneSet ||
            (crossed !== undefined &&
              crossed - last.to <= metres.oneSet &&
              along - crossed <= metres.oneSet));
        if (isSame) {
          last.to = along;
          last.walkers ||= light === 'walkers';
        } else sets.push({ from: along, to: along, walkers: light === 'walkers', first: i });
        crossed = undefined;
      } else if (crossed === undefined && this.realArms(roads.steps[number]!.to).length >= 3) {
        crossed = along;
      }
    });
    return sets.map(({ from, to, walkers, first }) => ({
      kind: 'lights',
      walkers,
      waited: this.stood(from - metres.queue, to),
      ...this.at(from, to),
      name: this.nameOf(first, first),
    }));
  }

  /** Whether whoever comes in on an arm has a sign to wait. */
  private armWaits(point: number, arm: Arm): boolean {
    const { roads } = this;
    let [near, far] = [point, arm.to];
    let left: number = metres.sign;
    for (let i = 0; i < 6 && left > 0; i += 1) {
      const comes = roads.from(far).find((step) => roads.steps[step]!.to === near);
      if (comes === undefined) return false;
      if (this.waits.has(comes)) return true;
      const step = roads.steps[comes]!;
      for (const mark of roads.marksAt(far)) {
        if (mark === 'giveWay' || mark === 'stop') return true;
        if (mark === (step.with ? 'giveWayWith' : 'giveWayAgainst')) return true;
        if (mark === (step.with ? 'stopWith' : 'stopAgainst')) return true;
      }
      left -= step.length;
      const on = roads.arms(far).filter(({ to }) => to !== near);
      if (on.length !== 1) return false;
      [near, far] = [far, on[0]!.to];
    }
    return false;
  }

  /** For how many seconds the car stood still on a part of the way. */
  private stood(from: number, to: number): number {
    const { moments } = this.way;
    let seconds = 0;
    moments.forEach(({ at, along, speed }, i) => {
      if (i > 0 && speed <= still && along >= from && along <= to)
        seconds += at - moments[i - 1]!.at;
    });
    return Math.round(seconds);
  }

  private crossings(): readonly Place[] {
    const { roads, way } = this;
    const found: Place[] = [];
    let last: number | undefined;
    for (let i = 0; i < way.steps.length; i += 1) {
      const along = way.starts[i + 1]!;
      const there = roads.marksAt(roads.steps[way.steps[i]!]!.to);
      const kind = there.includes('rail') ? 'rail' : 'walkers';
      const isMarked = there.includes('walkers');
      if (kind === 'walkers' && !isMarked && !there.includes('walkersMaybe')) continue;
      const before = found.at(-1);
      if (before?.kind === kind && along - (last ?? 0) <= metres.island) {
        last = along;
        continue;
      }
      last = along;
      const place = { ...this.at(along, along), name: this.road(i).name };
      if (kind === 'rail') found.push({ kind, ...place });
      else found.push({ kind, sure: isMarked, ...place });
    }
    return found;
  }

  /** The humps, the cycle ways over the road, and the bus stops on the side of the learner. */
  private along(): readonly Place[] {
    const { roads, way } = this;
    return way.steps.flatMap((number, i): Place[] => {
      const step = roads.step(number);
      const along = way.starts[i + 1]!;
      const place = { ...this.at(along, along), name: this.road(i).name };
      return roads.marksAt(step.to).flatMap((mark): Place[] => {
        if (mark === 'hump' || mark === 'cyclists') return [{ kind: mark, ...place }];
        const isTheirs =
          mark === 'busStop' || mark === (step.with ? 'busStopWith' : 'busStopAgainst');
        return isTheirs ? [{ kind: 'busStop', ...place }] : [];
      });
    });
  }

  /** The speed cameras, which stand on the right of the road that they watch. */
  private cameras(): readonly Place[] {
    const { roads, way } = this;
    return roads.beside.flatMap((camera): Place[] => {
      let nearest = { away: Infinity, along: 0, step: 0 };
      way.steps.forEach((step, i) => {
        const { along, away } = roads.nearest(step, camera.x, camera.y);
        if (away < nearest.away) nearest = { away, along: way.starts[i]! + along, step: i };
      });
      if (nearest.away > metres.beside) return [];
      const from = roads.spot(roads.step(way.steps[nearest.step]!).from);
      const { bearing } = roads.step(way.steps[nearest.step]!);
      const left =
        Math.cos(bearing) * (camera.y - from.y) - Math.sin(bearing) * (camera.x - from.x);
      if (left > 0) return [];
      const { along, step } = nearest;
      return [{ kind: 'camera', ...this.at(along, along), name: this.road(step).name }];
    });
  }

  /** Each stretch of motorway, or of a road that is built like one, with the slip roads on to it and off it. */
  fastRoads(): readonly Place[] {
    const { way } = this;
    const found: Place[] = [];
    for (let i = 0; i < way.steps.length; i += 1) {
      if (!isFast(this.road(i))) continue;
      let last = i;
      while (last + 1 < way.steps.length && isFast(this.road(last + 1))) last += 1;
      const [from, to] = [way.starts[i]!, way.starts[last + 1]!];
      if (to - from > metres.fast) {
        const slip = (kind: 'joins' | 'leaves', on: number, by: number): Place[] => {
          if (way.steps[by] === undefined || !isLink(this.road(by).kind)) return [];
          const at = kind === 'joins' ? from : to;
          const isMotorway = this.isMotorway(on);
          return [{ kind, isMotorway, ...this.at(at, at), name: this.road(on).name }];
        };
        found.push(
          ...slip('joins', i, i - 1),
          ...this.pieces(i, last),
          ...slip('leaves', last, last + 1),
        );
      }
      i = last;
    }
    return found;
  }

  private isMotorway(step: number): boolean {
    return this.way.steps[step] !== undefined && this.road(step).kind === 'motorway';
  }

  /**
   * The pieces of a fast road that are a motorway and those that are not, and where a motorway ends. It has no end where
   * a road for motor vehicles goes on from it: that one has a sign of its own and nearly the same rules
   * (2 kap. 12 § vägmärkesförordningen, 9 kap. 2 § trafikförordningen). Nor has it one where only they leave it.
   */
  private pieces(first: number, last: number): readonly Place[] {
    const { steps, starts } = this.way;
    const all: { isMotorway: boolean; from: number; to: number }[] = [];
    for (let i = first; i <= last; i += 1) {
      const [isMotorway, before] = [this.isMotorway(i), all.at(-1)];
      if (before?.isMotorway === isMotorway) before.to = i;
      else all.push({ isMotorway, from: i, to: i });
    }
    const lengthOf = ({ from, to }: { from: number; to: number }) =>
      starts[to + 1]! - starts[from]!;
    // A short piece of the other kind is no road of its own.
    const long = all.filter((one) => lengthOf(one) > metres.fast);
    const [longest] = [...all].sort((one, other) => lengthOf(other) - lengthOf(one));
    const own: typeof all = [];
    for (const one of long.length > 0 ? long : [{ ...longest!, from: first, to: last }]) {
      const before = own.at(-1);
      if (before?.isMotorway === one.isMotorway) before.to = one.to;
      else own.push({ ...one });
    }
    return own.flatMap(({ isMotorway, from, to }): Place[] => {
      const [begins, ends] = [starts[from]!, starts[to + 1]!];
      const { name } = this.road(from);
      const next = steps[to + 1] === undefined ? undefined : this.road(to + 1);
      const isOver =
        isMotorway &&
        next !== undefined &&
        !isLink(next.kind) &&
        !next.motorRoad &&
        !this.motorwayGoesOn(steps[to]!);
      const others = this.realArms(this.roads.step(steps[to]!).to).filter(
        ({ road }) => this.roads.roads[road]!.kind !== 'motorway',
      );
      const [photo] = this.passed
        .filter(({ code, along }) => code === 'e2' && Math.abs(along - ends) < metres.beforeEnd)
        .sort((one, other) =>
          other.seen === one.seen ? other.along - one.along : other.seen - one.seen,
        );
      const sign = photo?.along ?? ends - (others.length > 1 ? metres.ends : 0);
      return [
        { kind: 'fastRoad', isMotorway, ...this.at(begins, ends), name },
        ...(isOver ? [{ kind: 'motorwayEnds' as const, ...this.at(sign, sign), name }] : []),
      ];
    });
  }

  /** Whether a motorway goes on ahead from the end of a step. */
  private motorwayGoesOn(step: number): boolean {
    const { roads } = this;
    const { to, bearing } = roads.step(step);
    return roads
      .from(to)
      .some(
        (next) =>
          roads.roadOf(next).kind === 'motorway' &&
          Math.abs(turnBetween(bearing, roads.step(next).bearing)) < 1,
      );
  }

  /** Each stretch of a main road, also over the crossroads in it. */
  private mainRoads(): readonly Place[] {
    const { way } = this;
    const found: Place[] = [];
    for (let i = 0; i < way.steps.length; i += 1) {
      if (!this.road(i).mainRoad) continue;
      let last = i;
      while (last + 1 < way.steps.length && this.road(last + 1).mainRoad) last += 1;
      const [from, to] = [way.starts[i]!, way.starts[last + 1]!];
      if (to - from > metres.main) {
        found.push({ kind: 'mainRoad', ...this.at(from, to), name: this.road(i).name });
      }
      i = last;
    }
    return found;
  }

  /** Where the car stood still for long in a car park, or began or ended the drive in one. */
  private parks(): readonly Place[] {
    const { roads, way } = this;
    const { moments } = way;
    const found: Place[] = [];
    for (let i = 0; i < moments.length; i += 1) {
      if (moments[i]!.speed > still) continue;
      let last = i;
      while (last + 1 < moments.length && moments[last + 1]!.speed <= still) last += 1;
      const stands = moments[last]!.at - moments[i]!.at;
      const isEnd = i <= 2 || last >= moments.length - 3;
      if (stands >= parked || (isEnd && stands >= 3)) {
        const { along } = moments[last]!;
        const place = this.at(along, along);
        const { kind, name } = roads.roadOf(stepAt(way, along));
        const near = roads.parks.some(
          ({ x, y }) => Math.hypot(x - place.x, y - place.y) < metres.park,
        );
        if (kind === 'aisle' || (yards.has(kind) && near)) {
          found.push({ kind: 'park', ...place, at: moments[i]!.at, lasted: stands, name });
        }
      }
      i = last;
    }
    return found;
  }

  private road(index: number): Road {
    return this.roads.roadOf(this.way.steps[index]!);
  }

  /** The street that they drive on to, or the one that they come from when it has no name. */
  private nameOf(to: number, from: number): string {
    const { name } = this.road(to);
    return name === '' ? this.road(from).name : name;
  }

  private realArms(point: number): readonly Arm[] {
    return realArmsOf(this.roads, point);
  }

  private isOnWay(point: number, from: number, to: number): boolean {
    const { way, roads } = this;
    return way.steps.some((step, i) => {
      if (way.starts[i + 1]! < from || way.starts[i]! > to) return false;
      return roads.steps[step]!.to === point || roads.steps[step]!.from === point;
    });
  }

  /** The way from one place on the learner's way to another, as an angle. */
  private bearing(from: number, to: number): number {
    const [one, other] = [this.pointAt(from), this.pointAt(to)];
    return Math.atan2(other.y - one.y, other.x - one.x);
  }

  private pointAt(along: number): Spot {
    return pointOn(this.roads, this.way, along);
  }

  private at(from: number, to: number): At {
    const middle = this.pointAt((from + to) / 2);
    const at = whenAt(this.way.moments, from);
    return { way: this.index, from, to, at, ...middle, name: '' };
  }
}

/** The signs of giving way and of stopping. */
const isToWait = (code: string) => code === 'b1' || code === 'b2';

function whenAt(moments: readonly Moment[], along: number): number {
  return (moments.find((moment) => moment.along >= along) ?? moments.at(-1))?.at ?? 0;
}

/** Roads closer to each other than this, in radians, are the two roadways of one. */
const oneRoad = 0.5;
/** A road goes on where the others leave so much room on one side of it, and it meets the one that ends as squarely as this, in radians. */
const tee = { room: 2.6, square: 0.95 };

/** What a crossroads looks like from the directions of its roads, as angles from the learner's own. */
function formOf(directions: readonly number[]): Form {
  const whole = 2 * Math.PI;
  const all = directions.map((angle) => ((angle % whole) + whole) % whole).sort((a, b) => a - b);
  const gaps = all.map((angle, i) => (all[i + 1] ?? all[0]! + whole) - angle);
  const apart = gaps.filter((gap) => gap > oneRoad);
  if (apart.length === 4) return Math.min(...apart) > tee.square ? 'four' : 'other';
  if (apart.length !== 3) return 'other';
  return Math.max(...apart) > tee.room && Math.min(...apart) > tee.square ? 'tee' : 'three';
}

function turnOf(angle: number): Turn {
  if (Math.abs(angle) > 2.5) return 'back';
  if (angle > 0.7) return 'left';
  return angle < -0.7 ? 'right' : 'straight';
}

const isLink = (kind: RoadKind) => kind.endsWith('Link');
const isGreater = (one: RoadKind, other: RoadKind) =>
  roadKinds.indexOf(one) < roadKinds.indexOf(other);
/** How much more one of two roads alike has to bend to be the one that comes in, in radians. */
const clearly = 0.25;

/** Whether a road comes in on another where they run together, and does not go on itself. */
function comesInOn(own: Road, other: Road, next: Road, more: number): boolean {
  if (isLink(own.kind) !== isLink(other.kind)) return isLink(own.kind);
  const [ownGoesOn, otherGoesOn] = [own, other].map(
    ({ name }) => name !== '' && name === next.name,
  );
  return ownGoesOn === otherGoesOn ? more > clearly : otherGoesOn === true;
}
const isGreat = ({ kind }: Road) =>
  greatest.has(kind) || kind === 'motorwayLink' || kind === 'trunkLink';
/** A motorway, or a road with two roadways and a limit from 70. */
const isFast = ({ kind, limit, oneWay }: Road) =>
  kind === 'motorway' || (kind === 'trunk' && oneWay && (limit ?? 0) >= 70);
