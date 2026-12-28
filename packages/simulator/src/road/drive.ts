// A drive on a road, from the pedals to what the teacher saw. It draws nothing.
// The picture asks for the moments, and the app for what the teacher says and
// what it saw.
import { mix } from '../geometry.ts';
import { between, type Moment } from '../playback.ts';
import type { Turn } from '../scene.ts';
import type { Help } from '../teacher.ts';
import { leftOf, type Place, type Track } from '../way.ts';

import { RoadCar, type Looks, type Side } from './car.ts';
import { castOf } from './cast.ts';
import { layBy, sideRoads } from './country-road.ts';
import { decidesIn } from './decides.ts';
import { Deer, type AnimalNow, type Comes } from './deer.ts';
import { asideAhead, momentOf, noseOf, type RoadDriver } from './driver.ts';
import { isLeftTurn, startIn, type RoadEvent, type Start } from './events.ts';
import { LevelCrossing, looksAt, train, type RailsNow } from './level-crossing.ts';
import { OnFoot, type OnFootNow } from './on-foot.ts';
import { noseOfTowards } from './passing.ts';
import type { RoadJudged } from './remarks.ts';
import type { Road } from './road.ts';
import { longRoadOf } from './roads.ts';
import type { RoadLine } from './sayings.ts';
import type { RoadManner, RoadStandIn } from './stand-in.ts';
import { standInFor, teacherFor } from './teacher-for.ts';
import type { Around, RoadTeacher } from './teacher.ts';
import { RoadTraffic, type Stops } from './traffic.ts';

/** The steps in which a drive is worked out, in seconds. Every second one is written down. */
const step = 1 / 60;
const perSecond = 30;
/** A speed in km/h as metres in a second, when there is one. */
const inMetres = (kmh: number | undefined): number | undefined =>
  kmh === undefined ? undefined : kmh / 3.6;

/** Where everyone is at one moment, the learner first, and the highest speed that is allowed where the learner is then, in km/h. */
export interface RoadShot {
  readonly moments: readonly Moment[];
  readonly most: number;
  /** The railway that the learner drives over, the deer, and who walks along the road, in the drives that have them. */
  readonly rails?: RailsNow;
  readonly animals?: readonly AnimalNow[];
  readonly onFoot?: OnFootNow;
}

export class RoadDrive {
  readonly road: Road;
  readonly event: RoadEvent;
  /** Everyone in the drive, the learner first, in the order of the moments. */
  readonly movers: readonly RoadDriver[];
  readonly others: readonly RoadDriver[];
  private readonly car: RoadCar;
  private readonly around: Around;
  private readonly traffic: RoadTraffic;
  private readonly teacher: RoadTeacher;
  private standIn: RoadStandIn | undefined;
  private readonly frames: RoadShot[] = [];
  private steps = 0;
  /** The time that has passed and is not worked out yet, in seconds, and where everyone was before the last step. */
  private owed = 0;
  private last: readonly Moment[];

  /**
   * @param comesFrom In a film the car comes over to another lane from this place on, and not before, in metres along the road.
   * @param looksFor For how long the learner looks round between their tap and the arrow, in seconds (D-225).
   * @param before For how long everyone in a film has driven already where the drive of a learner begins, in seconds.
   * @param starts Where the learner's car begins in a film and how fast it goes there, in km/h, when that is not where a learner does.
   * @param deerAt In a film the first deer runs when the car is this near, in metres, so that one sees it well.
   */
  constructor(
    event: RoadEvent,
    {
      seed,
      help,
      comesFrom,
      looksFor,
      before = 0,
      starts = {},
      deerAt,
    }: {
      seed: number;
      help: Help;
      comesFrom?: number;
      looksFor?: number;
      before?: number;
      starts?: Partial<Pick<Start, 's' | 'kmh'>>;
      deerAt?: number;
    },
  ) {
    const road = longRoadOf(event);
    const { lane, s, kmh, most, gasTo } = startIn(event);
    const speed = (starts.kmh ?? kmh) / 3.6;
    const car = new RoadCar(road, {
      lane,
      s: starts.s ?? s - speed * before,
      speed,
      turns: isLeftTurn(event) ? sideRoads.across : undefined,
      comesFrom,
      looksFor,
      most: inMetres(most),
      gasTo: inMetres(gasTo),
    });
    const cast = castOf(road, event, seed, before);
    const { others, about, shadow, passer, rails, deer: herd } = cast;
    const crossing = rails && new LevelCrossing(rails.railway, rails.train);
    const deer = herd && new Deer({ ...herd, begins: deerAt ?? herd.begins });
    const onFoot = cast.onFoot && new OnFoot(cast.onFoot);
    const traffic = new RoadTraffic(road, car, others, {
      shadow,
      passer,
      stops: (ahead) =>
        stopsFor(
          crossing,
          deer,
          crossing?.hasRoomFor(car.driver, ahead) !== false,
          car.driver.lane.id === 'aside',
        ),
    });
    this.road = road;
    this.event = event;
    this.car = car;
    this.others = others;
    this.movers = [car.driver, ...others];
    this.traffic = traffic;
    this.around = { road, car, traffic, about, crossing, deer, onFoot };
    this.teacher = teacherFor(this.around, event, help);
    this.last = this.movers.map(momentOf);
    this.write();
  }

  /** How long the drive has taken, in seconds. */
  get seconds(): number {
    return this.steps * step;
  }

  /** Those whom the drive is about: the lorry to drive past, or who comes on the slip road. */
  get about(): readonly RoadDriver[] {
    return this.around.about;
  }

  /** What the teacher says now. */
  get line(): RoadLine {
    return this.teacher.line;
  }

  /** The ID of the road user to mark now: who had to brake, or whom the teacher braked for. */
  get marks(): string | undefined {
    return this.teacher.marks;
  }

  /** The IDs of those who have used their horn since the last time. */
  horns(): string[] {
    return this.teacher.heard();
  }

  /** How the drive ended, or undefined while it goes on. */
  get ended(): 'out' | 'stopped' | undefined {
    return this.teacher.ended;
  }

  /** The arrow that the learner has tapped, which shows as soon as they have looked round. */
  get signal(): Turn {
    return this.car.heads;
  }

  /** To which side the learner looks round before the arrow comes on, for how much of that time they have, from 0 to 1, and whether they only look in the two mirrors. */
  get looks(): (Pick<Looks, 'side' | 'inMirrors'> & { readonly part: number }) | undefined {
    const { looks } = this.car;
    if (looks === undefined) return undefined;
    const { side, left, lasts, inMirrors } = looks;
    return { side, part: 1 - left / lasts, inMirrors };
  }

  /** The ID of who is in the blind spot on the side of the arrow, or undefined when nobody is. */
  get unseen(): string | undefined {
    return this.car.unseen(this.others)?.id;
  }

  /** The speed of the learner's car, and the highest that is allowed where it is, in km/h. */
  get speed(): { readonly now: number; readonly most: number } {
    const { driver, limit } = this.car;
    return { now: driver.speed * 3.6, most: Math.round(limit * 3.6) };
  }

  /** Whether the drive has come to where a driver has to decide something, for the list (SYS-182). */
  get decides(): boolean {
    return decidesIn(this.event, this.around, this.seconds);
  }

  /** The way that the learner's car takes from here when it goes on as now, for the line in front of it. */
  get path(): Track {
    const { driver } = this.car;
    const { way } = driver;
    return {
      length: way.length,
      at: (s): Place => leftOf(way.at(s), asideAhead(driver, s - driver.s)),
    };
  }

  /** The learner holds the pedal, or lets go of it. */
  press(down: boolean): void {
    this.car.gas = down;
  }

  /** The learner holds the brake, or lets go of it. */
  brake(down: boolean): void {
    this.car.brake = down;
  }

  /** The learner taps an arrow, from the driver's seat or while they see the car from `outside`. */
  tap(side: Side, outside = false): void {
    if (this.ended !== undefined) return;
    this.car.tap(side, this.others, outside);
    this.teacher.signalled();
  }

  /** Somebody drives in the learner's place from now on. */
  letDrive(manner: RoadManner): void {
    this.standIn = standInFor(this.around, this.event, manner);
  }

  /** Lets time pass, in seconds. */
  step(seconds: number): void {
    this.owed += seconds;
    while (this.owed >= step && this.ended === undefined) {
      this.owed -= step;
      this.last = this.movers.map(momentOf);
      this.once();
    }
  }

  private once(): void {
    const { traffic, teacher, around, car } = this;
    const side = this.standIn?.act();
    if (side !== undefined) this.tap(side);
    around.crossing?.step(step, noseOf(car.driver));
    around.onFoot?.step(step);
    const { deer } = around;
    if (deer !== undefined) {
      deer.step(
        step,
        comesTo(deer, car.driver),
        this.others.map((one) => comesTo(deer, one)),
      );
    }
    teacher.watch(step, traffic.step(step));
    this.steps += 1;
    if (this.steps % 2 === 0 || this.ended !== undefined) this.write();
  }

  /** Drives on after the end, for a film that shows what comes then. The teacher has seen what it asked for. */
  goOn(seconds: number): void {
    for (let left = Math.round(seconds / step); left > 0; left -= 1) {
      this.standIn?.act();
      this.traffic.step(step);
      this.steps += 1;
      if (this.steps % 2 === 0) this.write();
    }
  }

  /** What the teacher saw, one for each subject. */
  judge(): RoadJudged[] {
    return this.teacher.judge();
  }

  /**
   * Where everyone is now. The picture lies between the last two steps, so that
   * everything in it moves evenly however unevenly the pictures come (SWR-APP-479).
   */
  now(): RoadShot {
    const part = Math.min(this.owed / step, 1);
    // Trains, deer and those who walk go evenly, so where they were follows from where they are.
    const on = (part - 1) * step;
    const { rails, animals, onFoot } = this.beside();
    return {
      ...(rails !== undefined && {
        rails:
          rails.train === undefined ? rails : { ...rails, train: rails.train + train.speed * on },
      }),
      ...(animals !== undefined && {
        animals: animals.map((one) => ({ ...one, d: one.d + one.looks * one.speed * on })),
      }),
      ...(onFoot !== undefined && {
        onFoot: { ...onFoot, s: onFoot.s - onFoot.speed * on },
      }),
      moments: this.movers.map((mover, who) => between(this.last[who]!, momentOf(mover), part)),
      most: this.speed.most,
    };
  }

  /** Where everyone was so many seconds into the drive. */
  shotAt(seconds: number): RoadShot {
    const { frames } = this;
    const place = Math.min(Math.max(seconds, 0) * perSecond, frames.length - 1);
    const index = Math.min(Math.floor(place), Math.max(frames.length - 2, 0));
    const from = frames[index]!;
    const to = frames[index + 1] ?? from;
    const part = place - index;
    return {
      ...(from.rails !== undefined && { rails: railsBetween(from.rails, to.rails, part) }),
      ...(from.animals !== undefined && {
        animals: from.animals.map((animal, which) => {
          const next = to.animals?.[which] ?? animal;
          return { ...animal, d: mix(animal.d, next.d, part), speed: next.speed };
        }),
      }),
      ...(from.onFoot !== undefined && {
        onFoot: { ...from.onFoot, s: mix(from.onFoot.s, (to.onFoot ?? from.onFoot).s, part) },
      }),
      moments: from.moments.map((moment, who) => between(moment, to.moments[who]!, part)),
      most: from.most,
    };
  }

  /** What there is beside the traffic now. */
  private beside(): Pick<RoadShot, 'rails' | 'animals' | 'onFoot'> {
    const { crossing, deer, onFoot } = this.around;
    return {
      ...(crossing !== undefined && { rails: crossing.now }),
      ...(deer !== undefined && { animals: deer.now }),
      ...(onFoot !== undefined && { onFoot: onFoot.now }),
    };
  }

  private write(): void {
    const moments = this.movers.map(momentOf);
    this.frames.push({ ...this.beside(), moments, most: this.speed.most });
  }
}

/** A railway between two moments that follow each other. */
const railsBetween = (from: RailsNow, to: RailsNow | undefined, part: number): RailsNow => ({
  ...from,
  down: mix(from.down, to?.down ?? from.down, part),
  train:
    from.train === undefined || to?.train === undefined
      ? from.train
      : mix(from.train, to.train, part),
});

/** How far it is for somebody to where the deer come over the road. */
const comesTo = ({ at }: Deer, who: RoadDriver): Comes => ({
  room: who.lane.towards === true ? noseOfTowards(who) - at : at - noseOf(who),
  speed: who.speed,
});

/** Where those have to stop who drive on the road: at a railway that is closed, for a deer, and before the end of a lay-by. */
function stopsFor(
  crossing: LevelCrossing | undefined,
  deer: Deer | undefined,
  hasRoom: boolean,
  isAside: boolean,
): Stops {
  const known = (is: boolean, place: number | undefined): number[] =>
    is && place !== undefined ? [place] : [];
  const isClosed = crossing?.isClosed === true;
  const along = [...known(isClosed, crossing?.line), ...known(true, deer?.stops)];
  // The learner stops when there is no room behind the rails too, and slows down to look for a train.
  const mustLook = crossing?.hasLights === false;
  return {
    along,
    towards: [...known(isClosed, crossing?.lineTowards), ...known(true, deer?.stopsTowards)],
    learner: [
      ...[...along, ...known(!hasRoom, crossing?.line), ...known(isAside, layBy.stops)].map(
        (at) => ({ at, speed: 0 }),
      ),
      ...known(mustLook, crossing?.looksFrom).map((at) => ({ at, speed: looksAt.kmh / 3.6 })),
    ],
  };
}
