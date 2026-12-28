// What a drive met on its way: the roundabouts, the crossroads and which rule
// holds there, the crossings, the rails, the fast roads and the car parks. The
// map says it, and not the street: a sign may be missing on the map. So each
// place says whether the map is sure, and the app asks the learner when it is
// not (EP-024).
import { stepAt, type Moment, type Way } from './match.ts';
import { turnBetween, type Arm, type Road, type RoadKind, type Roads, type Spot } from './pack.ts';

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
  /** The learner comes out of a car park, a yard or a walking-speed street. */
  | 'comesOut'
  /** No sign on the map, and somebody may come from the right. */
  | 'rightHand';

type Turn = 'right' | 'left' | 'straight' | 'back';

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
  | (At & { readonly kind: 'ring'; readonly exit: number; readonly turn: Turn })
  | (At & {
      readonly kind: 'crossroads';
      readonly rule: Rule;
      /** Whether the map is sure of the rule. */
      readonly sure: boolean;
      readonly turn: Turn;
      /** The roads that lead there, as angles from the learner's own, for the simulator. */
      readonly arms: readonly number[];
    })
  | (At & { readonly kind: 'walkers'; readonly signals: boolean })
  | (At & { readonly kind: 'rail' })
  /** A road with a roadway for each way, which one joins and leaves, such as a motorway. */
  | (At & { readonly kind: 'fastRoad'; readonly isMotorway: boolean })
  | (At & { readonly kind: 'park' });

const metres = {
  /** Crossings of roads closer than this are one crossroads. */
  together: 26,
  /** How far before a crossroads its sign or its lights may stand. */
  sign: 38,
  /** How far before and after a place one sees which way the learner turns. */
  before: 22,
  after: 24,
  /** How near a car park the car has to stand to be parked in it. */
  park: 70,
  /** Two crossings on the two sides of an island are one. */
  island: 18,
  /** Shorter than this, a fast road is only a piece between two crossroads. */
  fast: 300,
} as const;
/** For how long the car has to stand still to be parked, in seconds. */
const parked = 40;

const yards: ReadonlySet<RoadKind> = new Set(['service', 'aisle']);
const greatest: ReadonlySet<RoadKind> = new Set(['motorway', 'trunk']);
const small: ReadonlySet<RoadKind> = new Set(['street', 'residential', 'walkingSpeed']);

export function placesOf(roads: Roads, ways: readonly Way[]): readonly Place[] {
  return ways
    .flatMap((_, index) => new Reader(roads, ways, index).places())
    .sort((one, other) => one.from - other.from)
    .sort((one, other) => one.at - other.at);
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

  constructor(roads: Roads, ways: readonly Way[], index: number) {
    this.roads = roads;
    this.way = ways[index]!;
    this.index = index;
  }

  places(): readonly Place[] {
    const rings = this.rings();
    return [
      ...rings,
      ...this.crossroads(rings),
      ...this.crossings(),
      ...this.fastRoads(),
      ...this.parks(),
    ];
  }

  private rings(): readonly (Place & { kind: 'ring' })[] {
    const { roads, way } = this;
    const found: (Place & { kind: 'ring' })[] = [];
    for (let i = 0; i < way.steps.length; i += 1) {
      if (!this.road(i).ring) continue;
      let last = i;
      while (last + 1 < way.steps.length && this.road(last + 1).ring) last += 1;
      // Each road out of the ring that the learner passed, and the one it took.
      let exit = 1;
      for (let k = i; k < last; k += 1) {
        const { to } = roads.steps[way.steps[k]!]!;
        if (roads.arms(to).some(({ road, out }) => out && !roads.roads[road]!.ring)) exit += 1;
      }
      const [from, to] = [way.starts[i]!, way.starts[last + 1]!];
      if (i > 0 && last + 1 < way.steps.length) {
        const turn = turnOf(
          turnBetween(this.bearing(from - 45, from - 15), this.bearing(to + 15, to + 45)),
        );
        const name = this.nameOf(last + 1, i - 1);
        found.push({ kind: 'ring', exit, turn, ...this.at(from, to), name });
      }
      i = last;
    }
    return found;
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
    return groups.flatMap((group) => this.crossroadsOf(group) ?? []);
  }

  private crossroadsOf(group: readonly Meeting[]): Place | undefined {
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
    const angles = arms.map((arm) => arm.turn);
    const of = (rule: Rule, sure: boolean): Place => ({
      kind: 'crossroads',
      rule,
      sure,
      turn,
      arms: angles,
      ...place,
      name: this.nameOf(last.step + 1, first.step),
    });

    const signs = this.signs(first, last);
    if (signs.has('signals')) return of('signals', true);
    if (signs.has('stop')) return of('stop', true);
    if (signs.has('giveWay')) return of('giveWay', true);
    if (yards.has(here.kind) || (here.kind === 'walkingSpeed' && next.kind !== 'walkingSpeed')) {
      return of('comesOut', true);
    }
    if (here.mainRoad) return of('mainRoad', true);
    if (next.mainRoad) return of('giveWay', true);
    if (enters) return of('othersWait', true);
    const others = arms.filter((arm) => arm.in);
    if (others.some((arm) => this.armWaits(arm.point, arm))) return of('othersWait', true);
    // A road that leads on to a great road has a lane of its own to speed up in, or a sign.
    if (isGreat(next) || isLink(here.kind) || isLink(next.kind)) return undefined;
    const fromRight = others.filter((arm) => arm.turn < -0.4 && arm.turn > -2.7);
    if (fromRight.length === 0) return turn === 'straight' ? undefined : of('othersWait', false);
    const areSmall = [here, next, ...others.map(({ road }) => roads.roads[road]!)].every(
      ({ kind }) => small.has(kind),
    );
    return of('rightHand', areSmall);
  }

  /** What stands on the learner's own road before a crossroads, and in it. */
  private signs(first: Meeting, last: Meeting): ReadonlySet<'signals' | 'stop' | 'giveWay'> {
    const { roads, way } = this;
    const found = new Set<'signals' | 'stop' | 'giveWay'>();
    for (let i = first.step; i >= 0 && way.starts[i + 1]! > first.along - metres.sign; i -= 1) {
      const step = roads.steps[way.steps[i]!]!;
      const isIn = i === first.step;
      for (const mark of roads.marksAt(step.to)) {
        if (mark === 'signals' || mark === 'walkersWithSignals') found.add('signals');
        // A sign at the crossing itself says nothing of whom it is for.
        else if (mark === (step.with ? 'stopWith' : 'stopAgainst') || (mark === 'stop' && !isIn)) {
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
      const { to } = roads.steps[way.steps[i]!]!;
      if (roads.marksAt(to).includes('signals')) found.add('signals');
    }
    return found;
  }

  /** Whether whoever comes in on an arm has a sign to wait. */
  private armWaits(point: number, arm: Arm): boolean {
    const { roads } = this;
    let [near, far] = [point, arm.to];
    let left: number = metres.sign;
    for (let i = 0; i < 6 && left > 0; i += 1) {
      const comes = roads.from(far).find((step) => roads.steps[step]!.to === near);
      if (comes === undefined) return false;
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

  private crossings(): readonly Place[] {
    const { roads, way } = this;
    const found: Place[] = [];
    let last: number | undefined;
    for (let i = 0; i < way.steps.length; i += 1) {
      const along = way.starts[i + 1]!;
      const there = roads.marksAt(roads.steps[way.steps[i]!]!.to);
      const kind = there.includes('rail') ? 'rail' : 'walkers';
      if (kind === 'walkers' && !there.some((mark) => mark.startsWith('walkers'))) continue;
      const before = found.at(-1);
      if (before?.kind === kind && along - (last ?? 0) <= metres.island) {
        last = along;
        continue;
      }
      last = along;
      const place = { ...this.at(along, along), name: this.road(i).name };
      if (kind === 'rail') found.push({ kind, ...place });
      else found.push({ kind, signals: there.includes('walkersWithSignals'), ...place });
    }
    return found;
  }

  /** Each stretch of motorway, or of a road that is built like one. */
  private fastRoads(): readonly Place[] {
    const { way } = this;
    const found: Place[] = [];
    for (let i = 0; i < way.steps.length; i += 1) {
      if (!isFast(this.road(i))) continue;
      let last = i;
      while (last + 1 < way.steps.length && isFast(this.road(last + 1))) last += 1;
      const [from, to] = [way.starts[i]!, way.starts[last + 1]!];
      const isMotorway = way.steps
        .slice(i, last + 1)
        .some((_, k) => this.road(i + k).kind === 'motorway');
      if (to - from > metres.fast) {
        found.push({ kind: 'fastRoad', isMotorway, ...this.at(from, to), name: this.road(i).name });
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
      if (moments[i]!.speed > 0.7) continue;
      let last = i;
      while (last + 1 < moments.length && moments[last + 1]!.speed <= 0.7) last += 1;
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
          found.push({ kind: 'park', ...place, at: moments[i]!.at, name });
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

  /** The roads out of a point that one drives on, without the yards. */
  private realArms(point: number): readonly Arm[] {
    return this.roads.arms(point).filter(({ road }) => !yards.has(this.roads.roads[road]!.kind));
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

/** Where a place on the way is, in metres. */
export function pointOn(roads: Roads, way: Way, along: number): Spot {
  const far = Math.min(Math.max(along, 0), way.starts.at(-1)!);
  let i = way.steps.length - 1;
  while (i > 0 && way.starts[i]! > far) i -= 1;
  const { from, to, length } = roads.steps[way.steps[i]!]!;
  const part = length === 0 ? 0 : Math.min((far - way.starts[i]!) / length, 1);
  return {
    x: roads.x[from]! + part * (roads.x[to]! - roads.x[from]!),
    y: roads.y[from]! + part * (roads.y[to]! - roads.y[from]!),
  };
}

function whenAt(moments: readonly Moment[], along: number): number {
  return (moments.find((moment) => moment.along >= along) ?? moments.at(-1))?.at ?? 0;
}

function turnOf(angle: number): Turn {
  if (Math.abs(angle) > 2.5) return 'back';
  if (angle > 0.7) return 'left';
  return angle < -0.7 ? 'right' : 'straight';
}

const isLink = (kind: RoadKind) => kind.endsWith('Link');
const isGreat = ({ kind }: Road) =>
  greatest.has(kind) || kind === 'motorwayLink' || kind === 'trunkLink';
/** A motorway, or a road with two roadways and a limit from 70. */
const isFast = ({ kind, limit, oneWay }: Road) =>
  kind === 'motorway' || (kind === 'trunk' && oneWay && (limit ?? 0) >= 70);
