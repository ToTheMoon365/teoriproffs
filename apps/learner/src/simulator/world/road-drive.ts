// The learner drives on a long road in the scene (SWR-APP-441 to SWR-APP-454).
import {
  clamp,
  learner,
  noticeAt,
  poseOf,
  smooth,
  type OnFootNow,
  type RoadDrive,
  type RoadDriver,
  type RoadEvent,
  type WalkerNow,
} from '@teoriproffs/simulator';

import { nameOfSign } from '../countrySigns';
import { leanFor, partOnRoad, type Part } from '../fromAbove';

import { paintOf } from './actors';
import { glanceAtLight, LookForTrain, whoIsAhead } from './country/ahead';
import { headFor, villagers, villagersAt, type InVillage } from './country/villagers';
import { DriveAct, type Seen, type Shown } from './drive';
import { nameOf, turnTo } from './film-shots';
import { haveJumped } from './jumps';
import type { Label } from './labels';
import type { Beside } from './long-road';
import type { Comes, Speed } from './lower-edge';
import { Spring } from './springs';
import type { Ahead } from './upper-edge';
import type { Walks } from './walkers';

/** How much of its way the learner sees before the car: three seconds of it, which is also the distance to keep. */
const seen = { from: 0.6, least: 14, seconds: 2.7 };
/**
 * Nobody is drawn who is farther away along the road than this, where they are
 * a dot in the haze, in metres. On a country road one drives past somebody in
 * the lane of those who come towards, and has to see them in time.
 */
const farthest = { motorway: 420, countryRoad: 640 };
/** From how far behind somebody is told of who is outside the picture, in metres. */
const behind = 120;
/** How long it is between the axles of the learner's car, in metres, and how much more the wheel turns than on a real road, where one hardly sees it. A car on its way to the other lane bends by `most` at most. */
const steers = { axles: 2.7, more: 4, most: 0.01 };
/** Whoever waits before a left turn has the wheels straight, and turns them while the car gets away, between these speeds in m/s. */
const getsAway = [0.1, 1.3] as const;
/**
 * What the learner looks at between the tap and the arrow, and from which part
 * of that time on: the mirror over the road, the one on that side, and where
 * neither reaches (SWR-APP-452, D-225). Where the two mirrors are enough, it
 * stays at the second one (D-228).
 */
const looksAt = { side: 0.1, blind: 0.34 };

/** How much of the name over who is in the blind spot lies away from the learner's car, so that it does not cover it. */
const besideCar = 0.8;

/** How fast the view from above leans forward, and after how long it does so at once, in seconds, as when one looks at another moment. */
const leaning = { beat: 1.9, jumps: 0.4 };
/** An animal has crossed the road when it is so far from its middle, in metres. */
const crossed = 9;
/** Before a left turn one looks for those who come towards, so far ahead, in metres. */
const beforeTurn = 120;

/** Whether one is in the village in a drive, where people walk beside the road. */
const isInVillage = (event: RoadEvent): event is InVillage =>
  event === 'village' || event === 'outOfVillage';
/** Who walks along the road where it has no pavement. */
const onShoulder: readonly Walks[] = [{ id: 'onFoot', looks: 'woman' }];

/** How far along the road the last thing is that one waits for there: a train or red lights, and the animals that are still to cross. */
function waitedFor({ rails, animals = [] }: Beside): number {
  const closed = rails !== undefined && (rails.red || rails.train !== undefined);
  const comes = animals.filter(({ d, looks }) => d * looks < crossed).map(({ s }) => s);
  return Math.max(-Infinity, ...(closed ? [rails.at] : []), ...comes);
}

export class RoadAct extends DriveAct<RoadDrive> {
  override get looksBack(): boolean {
    return true;
  }
  /** The highest speed that is allowed where the learner is, in km/h. */
  most = 0;
  /** How far to the left the car goes for each metre, which the wheel follows softly, however unevenly the pictures come. */
  private readonly aside = new Spring(7);
  /** The railway that the learner drives over, and the deer, in the drives that have them. */
  beside: Beside = {};
  private readonly tracks = new LookForTrain();
  /** When the picture is, in seconds into the drive, and how far the view from above leans forward there. The first picture asks for them before this class has any. */
  private time?: number;
  private leans?: { readonly spring: Spring; time: number };

  /** People walk beside the road through the village, and somebody on its shoulder in the drive that is about them. */
  override get walkers(): readonly Walks[] {
    const { event } = this.drive;
    return isInVillage(event) ? villagers[event] : event === 'walker' ? onShoulder : [];
  }

  /** Where they are. Whoever walks on the shoulder comes towards the learner, with the road to their right (7 kap. 1 § TF). */
  private walk(time: number, own: number, onFoot: OnFootNow | undefined): readonly WalkerNow[] {
    const { event, road } = this.drive;
    if (isInVillage(event)) return villagersAt(event, road, time, own);
    if (onFoot === undefined) return [];
    const { s, d, speed } = onFoot;
    const { x, y, angle } = road.line.at(s, d);
    const at = road.line.length - s;
    return [{ at, speed, x, y, angle: angle + Math.PI, head: -headFor(s - own) }];
  }

  protected shot(at: number | undefined): Seen {
    const { drive } = this;
    const { moments, most, ...beside } = at === undefined ? drive.now() : drive.shotAt(at);
    const time = at ?? drive.seconds;
    this.time = time;
    this.most = most;
    this.beside = beside;
    const own = moments[0]!.at;
    return {
      moments: moments.map((moment, index) => {
        const away = this.along(index, moment.at) - own;
        const most = farthest[drive.road.kind];
        return Math.abs(away) < most ? moment : { ...moment, gone: true };
      }),
      course: drive.path,
      walkers: this.walk(time, own, beside.onFoot),
    };
  }

  /** How far along the line of the road somebody is. Those who come towards the learner count their metres from its other end. */
  protected along(index: number, at: number): number {
    const { road, movers } = this.drive;
    return movers[index]!.lane.towards === true ? road.line.length - at : at;
  }

  /** The learner's car. Its way is the road, or goes round the corner to a side road when it turns off there. */
  private get car(): RoadDriver {
    return this.drive.movers[0]!;
  }

  /** Where the front of the learner's car is, in metres along the road. */
  private get nose(): number {
    return this.now[0]!.at + this.car.size.front;
  }

  /** Whether the learner's car is round the corner so far that it is in the lane of those who come towards, or past it. */
  private get hasTurned(): boolean {
    const { across } = this.car.turnsOff ?? {};
    return across !== undefined && this.now[0]!.at > across[0];
  }

  protected around(): Part {
    const { road } = this.drive;
    return partOnRoad(road, ...this.place(), this.lean());
  }

  /** Where the learner's car is, along the road and to the left of its line. */
  protected place(): readonly [s: number, d: number] {
    const { car, drive } = this;
    const moment = this.now[0]!;
    const { at, aside = 0 } = moment;
    const { from } = car.turnsOff ?? {};
    if (from === undefined || at < from) return [at, aside];
    const [here, { x, y }] = [drive.road.line.at(from), poseOf(car, at, moment)];
    const [cos, sin] = [Math.cos(here.angle), Math.sin(here.angle)];
    const [east, north] = [x - here.x, y - here.y];
    return [from + east * cos + north * sin, north * cos - east * sin];
  }

  /**
   * How far the view from above leans forward: by the speed, and as long as one waits for something
   * ahead. It goes over softly.
   */
  protected lean(): number {
    const { now, beside, car, time = 0 } = this;
    const { at, speed } = now[0]!;
    const isBefore = car.turnsOff !== undefined && !this.hasTurned;
    const to = leanFor(speed, isBefore ? beforeTurn : waitedFor(beside) - at);
    const leans = (this.leans ??= { spring: new Spring(leaning.beat), time: -Infinity });
    const passed = time - leans.time;
    leans.time = time;
    if (passed < 0 || passed > leaning.jumps) leans.spring.rest(to);
    else leans.spring.step(passed, to);
    return clamp(leans.spring.at, 0, 1);
  }

  protected ahead(nose: number, speed: number): Shown {
    return { from: nose + seen.from, metres: seen.least + speed * seen.seconds };
  }

  /** The learner looks at the road, round before an arrow comes on, and to both sides before the rails (glance). */
  protected looksAt(): undefined {
    return undefined;
  }

  override glance(): number {
    if (this.shots !== undefined) return super.glance();
    const { looks, road, seconds } = this.drive;
    const { speed } = this.now[0]!;
    const riding = { nose: this.nose, speed, seconds };
    const train = this.live ? this.tracks.glance(road, riding) : 0;
    if (train !== 0) return train;
    const light = this.live ? glanceAtLight(this.beside, riding) : 0;
    if (light !== 0) return light;
    if (!this.live || looks === undefined || looks.part < looksAt.side) return 0;
    const isInMirror = looks.inMirrors || looks.part < looksAt.blind;
    return turnTo(isInMirror ? 'side' : 'blind', looks.side);
  }

  /**
   * Where no mirror reaches has its name while the learner looks there from the
   * seat. From outside one sees all that is round the car, so only somebody who
   * is there gets the name, when the arrow points at them.
   */
  override labels(): readonly Label[] {
    const { drive, props, ride } = this;
    const { looks } = drive;
    const { blind } = props.words;
    if (!this.live || blind === undefined) return super.labels();
    if (props.view !== 'seat') {
      const who = drive.unseen;
      if (who === undefined) return super.labels();
      const others = ride.marked === who ? [] : super.labels();
      const before = drive.signal === 'left' ? besideCar : 1 - besideCar;
      return [...others, { of: who, look: 'say', text: blind, before }];
    }
    if (looks === undefined || looks.inMirrors || looks.part < looksAt.blind) {
      return super.labels();
    }
    const { side, part } = looks;
    const strength =
      smooth(looksAt.blind, looksAt.blind + 0.15, part) * (1 - smooth(0.88, 1, part));
    return [...super.labels(), nameOf('blind', side, { text: blind, strength })];
  }

  override play(seconds: number): boolean {
    const { now } = this;
    const moved = super.play(seconds);
    const { at, slant = 0 } = this.now[0]!;
    if (haveJumped(this, { now }, 0, seconds)) this.aside.rest(slant);
    else if (at !== now[0]!.at) this.aside.follow(seconds, slant);
    return moved;
  }

  steer(): number | undefined {
    const moment = this.now[0]!;
    const { at, speed } = moment;
    const { turnsOff, size } = this.car;
    if (turnsOff !== undefined && at + size.axles[0] > turnsOff.from) {
      const turned = at > turnsOff.from ? 1 : smooth(...getsAway, speed);
      if (turned === 1) return undefined;
      return turned * poseOf({ way: this.course, size }, at, moment).steer;
    }
    const { bend } = this.drive.road.line.at(at);
    const over = clamp(this.aside.speed / Math.max(speed, 5), -steers.most, steers.most);
    return steers.axles * (bend + over) * steers.more;
  }

  /** The speed over the scene. From the driver's seat one reads it on the screen behind the wheel, and there are the mirrors. */
  get speed(): Speed | undefined {
    const { now, most, props, drive, beside } = this;
    if (props.view === 'seat') return undefined;
    const { at, speed } = now[0]!;
    const notice = noticeAt(drive.road, at);
    return {
      now: speed * 3.6,
      most,
      ...(notice !== undefined && {
        signs: notice.signs.map(nameOfSign),
        red: beside.rails?.red === true,
      }),
    };
  }

  /** Who is ahead outside the picture on a country road. From the driver's seat one sees them. */
  get farAhead(): readonly Ahead[] {
    const { drive, props, now, beside, nose, hasTurned } = this;
    if (drive.road.kind !== 'countryRoad' || props.view === 'seat' || hasTurned) return [];
    return whoIsAhead({ drive, now, beside, nose }, props.view);
  }

  /** The nearest one in each lane who comes from behind outside the picture, from the left. */
  get comes(): readonly Comes[] {
    const { now, drive, props, hasTurned } = this;
    // Whoever has turned off has nobody behind on the road any more.
    if (props.view === 'seat' || hasTurned) return [];
    const { road, movers } = drive;
    const { at } = now[0]!;
    const tail = at - movers[0]!.size.rear;
    const nearest = new Map<string, Comes & { readonly aside: number }>();
    movers.forEach((mover, index) => {
      const { at: there, aside = 0, gone } = now[index]!;
      const { id, lane, size } = mover;
      const metres = tail - there - size.front;
      const nearer = nearest.get(lane.id)?.metres ?? behind;
      if (id === learner || lane.towards === true || gone) return;
      if (metres < 0 || metres > nearer) return;
      const [front, beside] = [there + size.front, at].map((s) => road.line.at(s, aside));
      nearest.set(lane.id, {
        colour: paintOf(mover),
        metres,
        front: front!,
        beside: beside!,
        aside,
      });
    });
    return [...nearest.values()].sort((one, other) => other.aside - one.aside);
  }
}
