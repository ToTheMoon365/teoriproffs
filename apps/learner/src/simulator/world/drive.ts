// Vad gör du? in the scene: the learner drives with a teacher beside (D-212).
// The drive goes on here, because the engine runs fast in the web view, and
// the app hears what it has come to (ride.ts). The film of an introduction goes
// on in the same way (film.ts), and its shots move the camera and the head.
// Here is what every drive has, and what a drive in a roundabout has besides. A
// drive on a long road has its own (road-drive.ts), and so have the films that
// lay something on the road (road-film.ts and crossing-film.ts).
import {
  clamp,
  learnersRoad,
  poseOf,
  type CrossingDrive,
  type Drive,
  type Moment,
  type Road,
  type RoadDrive,
  type Track,
  type Turn,
  type WalkerNow,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { partOfDrive, partOfRingFilm, underControls, type Part } from '../fromAbove';
import { Ride, type Goes, type RideState } from '../ride';

import type { Act, Cast } from './act';
import { blinks } from './actors';
import { Band } from './band';
import { Film } from './film';
import { FilmShots } from './film-shots';
import type { Label } from './labels';
import type { DriveOrders, StageProps } from './stage';
import type { Sound } from './sound';
import type { Walks } from './walkers';

/** How high over the ground the name of somebody who walks is, in metres. */
const overHead = 2;
/** Whoever walks over the road has gone past the learner's car when they are so far beside its way, which one looks for so far ahead, in metres. */
const gonePast = { beside: 1.9, ahead: 40 };
/** Who uses the horn flashes its lights for so long, in seconds. */
const flash = 0.55;

/** What the stage has for a drive. */
export interface DriveParts {
  readonly sound: Sound;
  /** The drive has come to something new. */
  readonly tell: (state: RideState) => void;
  /** The drive is over, in this very picture. */
  readonly onEnd: () => void;
}

/** What the picture shows of a drive at a moment: where everyone is, the learner first, the way that the learner's car takes from there, and those who walk. */
export interface Seen {
  readonly moments: readonly Moment[];
  readonly course: Track;
  readonly walkers?: readonly WalkerNow[];
}
/** How much of the way before the car is drawn on the road, from how far along it and for how many metres. */
export interface Shown {
  readonly from: number;
  readonly metres: number;
}

/** Somebody who walks over the road, for who sits in the learner's car: how far the head turns to them, in radians, and whether they have gone past the car. */
interface FromSeat {
  readonly to: number;
  readonly past: boolean;
}

export abstract class DriveAct<Engine extends Drive | RoadDrive | CrossingDrive> implements Act {
  readonly cast: readonly Cast[];
  readonly marks = new THREE.Group();
  readonly right = false;
  now: readonly Moment[];
  walked: readonly WalkerNow[];
  course: Track;
  part: Part;
  protected readonly drive: Engine;
  protected readonly ride: Goes;
  /** How the scene shows each step of a film, when it is one. */
  protected readonly shots: FilmShots | undefined;
  /** The way before the car, on the road as on the map of a car. */
  private readonly band = new Band('#7fd0ff', 0.78);
  private readonly parts: DriveParts;
  protected props: StageProps;
  private orders: DriveOrders;
  private clock = 0;
  private ended = false;
  /** Who used the horn, and until when the lights of each one flash. */
  private readonly horns = new Map<string, number>();
  /** The learner's turn signal: which one it is, since when, and whether its lamps are lit now. */
  private readonly blinker = { signal: 'straight' as Turn, since: 0, lit: false };

  constructor(props: StageProps, orders: DriveOrders, parts: DriveParts) {
    this.props = props;
    this.orders = orders;
    this.parts = parts;
    const ride =
      orders.film === undefined ? new Ride(orders, parts.tell) : new Film(orders, parts.tell);
    this.ride = ride;
    this.shots = ride instanceof Film ? new FilmShots(ride) : undefined;
    // The place of the orders gives the engine, and the stage chose this act by it.
    this.drive = ride.drive as Engine;
    this.cast = this.drive.movers;
    const { moments, course, walkers = [] } = this.shot(ride.at);
    this.now = moments;
    this.walked = walkers;
    this.course = course;
    this.part = this.around();
    this.marks.add(this.band.object);
    this.lay();
  }

  /** The drive as it is now, or as it was so many seconds into it. */
  protected abstract shot(at: number | undefined): Seen;
  /** What the view from above shows now. */
  protected abstract around(): Part;
  /** How much of its way the learner sees before the car. */
  protected abstract ahead(nose: number, speed: number): Shown;
  /** Whom the learner's head turns to by itself while it drives, if anybody. */
  protected abstract looksAt(): string | undefined;

  /** Those who walk there. On a long road nobody does. */
  get walkers(): readonly Walks[] {
    return 'walkers' in this.drive ? this.drive.walkers : [];
  }

  /** Whether the learner still drives, and does not look at a moment of the drive again. */
  protected get live(): boolean {
    return this.ride.live;
  }

  get drives(): boolean {
    return this.live && this.ride.moves && !this.props.holds;
  }

  /** Over a film the app has no controls, only its sheet. */
  get under(): number {
    return this.live && this.shots === undefined ? underControls : 0;
  }

  get swing(): number {
    return this.shots?.swing ?? 0;
  }

  /** The mirror hangs over the road in the steps of a film in which the eyes go to it. */
  get looksBack(): boolean {
    return this.shots?.now.eyes?.includes('mirror') === true;
  }

  follow(props: StageProps): void {
    this.props = props;
    if (props.drive === undefined) return;
    this.orders = props.drive;
    this.ride.follow(props.drive, props.view !== 'seat');
  }

  works(): boolean {
    if (!this.ride.works) return false;
    this.ride.advance(0);
    return true;
  }

  play(seconds: number): boolean {
    const { ride, props } = this;
    const goes = ride.moves && !props.holds && !props.still;
    // While a film stands still, so do the lamps and the relay.
    if (goes || this.shots === undefined) this.clock += seconds;
    if (goes) ride.advance(seconds);
    const before = this.now;
    const { moments, course, walkers = [] } = this.shot(ride.at);
    this.now = moments;
    this.walked = walkers;
    this.course = course;
    this.part = this.around();
    this.lay();
    this.hear();
    if (ride.over && !this.ended) {
      this.ended = true;
      this.parts.onEnd();
    }
    return goes || seconds === 0 || moments.some(({ at }, index) => at !== before[index]!.at);
  }

  /** Lays the way before the car, while the learner drives. */
  private lay(): void {
    const { band, course, live } = this;
    band.object.visible = live;
    if (!live) return;
    const { at, speed } = this.now[0]!;
    const { from, metres } = this.ahead(at + this.cast[0]!.size.front, speed);
    band.lay(course, from, metres);
  }

  /** The horns of the others, and the relay of the learner's own turn signal. */
  private hear(): void {
    const { clock, horns, blinker } = this;
    const { sound } = this.parts;
    const sounds = this.live && this.orders.sounds && !this.props.holds;
    for (const id of this.drive.horns()) {
      horns.set(id, clock + flash);
      if (sounds) sound.horn();
    }
    const { signal } = this.now[0]!;
    if (signal !== blinker.signal) {
      // The lamps light at once when the learner taps the arrow.
      if (signal !== 'straight') blinker.since = clock;
      blinker.signal = signal;
    }
    const lit = signal !== 'straight' && blinks(clock - blinker.since);
    if (lit === blinker.lit) return;
    blinker.lit = lit;
    if (sounds) sound.tick(lit);
  }

  lit(): boolean {
    return this.blinker.lit;
  }

  flashes(id: string): boolean {
    return (this.horns.get(id) ?? 0) > this.clock;
  }

  /** A film turns the head as its step says, and nobody else does. */
  facing(): string | undefined {
    return this.live && this.shots === undefined ? this.looksAt() : undefined;
  }
  glance(): number {
    return this.shots?.glance() ?? 0;
  }

  /** The mark of whom the teacher speaks of. In a film it is the names of what the step is about. */
  labels(): readonly Label[] {
    const { shots, props, ride } = this;
    if (shots !== undefined) {
      return props.view === 'seat' ? shots.nameOfLook(props.still) : this.names();
    }
    return ride.marked === undefined ? [] : [{ of: this.placeOf(ride.marked), look: 'mark' }];
  }

  /** Whom a mark stands over. Somebody who walks is no road user of the scene, so theirs stands over a place. */
  private placeOf(id: string): Label['of'] {
    const walks = this.walked[this.walkers.findIndex((walker) => walker.id === id)];
    return walks === undefined ? id : [walks.x, walks.y, overHead];
  }

  /** Where those are who walk over a road, or over that road, for who sits in the learner's car. */
  protected fromSeat(over?: Road): readonly FromSeat[] {
    const { cast, course, now, walked, walkers } = this;
    const { x, y, angle } = poseOf({ ...cast[0]!, way: course }, now[0]!.at, now[0]);
    return walked.flatMap((one, index): FromSeat[] => {
      const road = walkers[index]!.over?.road;
      if (road === undefined || (over !== undefined && over !== road)) return [];
      const to = Math.atan2(one.y - y, one.x - x) - angle;
      return [{ to: Math.atan2(Math.sin(to), Math.cos(to)), past: this.hasGonePast(one) }];
    });
  }

  /** Whether somebody has walked over the way of the learner's car. The way bends, so where it passes them says so, and not where the car points now. */
  private hasGonePast({ x, y, angle }: WalkerNow): boolean {
    const { course, now } = this;
    const { at } = now[0]!;
    let near = course.at(at);
    let least = Infinity;
    for (let ahead = 0; ahead <= gonePast.ahead; ahead += 1) {
      const place = course.at(at + ahead);
      const far = Math.hypot(place.x - x, place.y - y);
      if (far < least) [near, least] = [place, far];
    }
    const beside = (y - near.y) * Math.cos(near.angle) - (x - near.x) * Math.sin(near.angle);
    return beside * Math.sign(Math.sin(angle - near.angle)) > gonePast.beside;
  }

  /** What has its name in the scene in this step of a film. */
  protected names(): readonly Label[] {
    return this.shots?.now.names === 'walks' ? this.whoWalks() : [];
  }

  /** The name of those who walk over a road, or over that road, over the first of them. */
  protected whoWalks(on?: Road): readonly Label[] {
    const { shots, walked, walkers, props } = this;
    const first =
      walked[
        walkers.findIndex(({ over }) => (on === undefined ? over !== undefined : over?.road === on))
      ];
    if (shots === undefined || first === undefined) return [];
    const { x, y } = first;
    const text = shots.film.marks.walks;
    return [{ of: [x, y, overHead], look: 'say', text, strength: shots.strength(props.still) }];
  }
}

/** How much of its way the learner sees before the car in a roundabout: some metres, and more the faster it goes. */
const seen = { least: 13, more: 1.3, from: 0.35 };
/** From where to where the learner's head turns to those who come, in metres to the line (SWR-APP-438). */
const looks = { from: 18, to: -2.4 };
/** How far the head turns at most after somebody who walks over the road ahead, in radians. */
const follows = 0.9;

/** The learner drives through a roundabout. */
export class RingAct extends DriveAct<Drive> {
  /** The learner can choose another road out in the middle of the drive. */
  get way(): Track {
    return this.course;
  }

  protected shot(at: number | undefined): Seen {
    const { moments, way, walkers } = at === undefined ? this.drive.now() : this.drive.shotAt(at);
    return { moments, course: way, walkers };
  }

  protected around(): Part {
    const { at, speed } = this.now[0]!;
    const { course, shots } = this;
    return shots === undefined
      ? partOfDrive(course, at, speed)
      : partOfRingFilm(course, at, speed, shots.wide);
  }

  protected ahead(nose: number, speed: number): Shown {
    return { from: nose + seen.from, metres: seen.least + speed * seen.more };
  }

  protected looksAt(): string | undefined {
    const { toLine, comes, walksOver } = this.drive;
    // Whoever walks over the road before the line comes first.
    if (walksOver !== undefined) return undefined;
    return toLine > looks.from || toLine < looks.to ? undefined : comes;
  }

  /** The road that somebody walks over, whom the learner lets pass. In a film it is where the nearest one walks. */
  private get walkedRoad(): Road | undefined {
    const { cast, course, drive, live, now, shots, walked, walkers } = this;
    if (shots === undefined) {
      const who = live ? drive.walksOver : undefined;
      return walkers.find(({ id }) => id === who)?.over?.road;
    }
    const { x, y } = poseOf({ ...cast[0]!, way: course }, now[0]!.at, now[0]);
    const near = walkers
      .map(({ over }, index) => {
        const one = walked[index]!;
        return { road: over?.road, far: Math.hypot(one.x - x, one.y - y) };
      })
      .filter(({ road }) => road !== undefined)
      .sort((one, other) => one.far - other.far);
    return near[0]?.road;
  }

  /** The head follows who walks over the road ahead until they have gone past the car, and then the eyes are on the road again. */
  override glance(): number {
    const { shots, walkedRoad } = this;
    if (walkedRoad === undefined || (shots !== undefined && shots.eyes !== 'walks')) {
      return super.glance();
    }
    const first = this.fromSeat(walkedRoad).find(({ past }) => !past);
    return clamp(first?.to ?? 0, -follows, follows);
  }

  protected override names(): readonly Label[] {
    const names = this.shots?.now.names;
    if (names === 'walks') return this.whoWalks(this.walkedRoad);
    return names === 'sign' ? this.crossings() : [];
  }

  /** The crossings for those who walk that the learner drives over, on the way in and on the way out. */
  private crossings(): readonly Label[] {
    const { drive, props } = this;
    const shots = this.shots!;
    const { on, walked } = drive.ring;
    return [learnersRoad, drive.to].map((road) => ({
      of: [...on(road, walked.out, 0), overHead],
      look: 'say',
      sign: 'B3',
      text: shots.film.marks.B3,
      strength: shots.strength(props.still),
    }));
  }
}
