// Vad gör du? in the scene: the learner drives with a teacher beside (D-212).
// The drive goes on here, because the engine runs fast in the web view, and
// the app hears what it has come to (ride.ts). The film of an introduction goes
// on in the same way (film.ts), and its shots move the camera and the head.
// Here is what every drive has, and what a drive in a roundabout has besides. A
// drive on a long road has its own (road-drive.ts), and so have the films that
// lay something on the road (road-film.ts and crossing-film.ts).
import type {
  CrossingDrive,
  Drive,
  Moment,
  RoadDrive,
  Track,
  Turn,
  WalkerNow,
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
    this.ride.follow(props.drive);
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
    return ride.marked === undefined ? [] : [{ of: ride.marked, look: 'mark' }];
  }

  /** What has its name in the scene in this step of a film. */
  protected names(): readonly Label[] {
    return this.shots?.now.names === 'walks' ? this.whoWalks() : [];
  }

  /** The first of those who walk over a road. */
  protected get walksOver(): WalkerNow | undefined {
    return this.walked[this.walkers.findIndex(({ over }) => over !== undefined)];
  }

  /** The name of those who walk over the road, over the first of them. */
  protected whoWalks(): readonly Label[] {
    const { shots, walksOver, props } = this;
    if (shots === undefined || walksOver === undefined) return [];
    const { x, y } = walksOver;
    const text = shots.film.marks.walks;
    return [{ of: [x, y, overHead], look: 'say', text, strength: shots.strength(props.still) }];
  }
}

/** How much of its way the learner sees before the car in a roundabout: some metres, and more the faster it goes. */
const seen = { least: 13, more: 1.3, from: 0.35 };
/** From where to where the learner's head turns to those who come, in metres to the line (SWR-APP-438). */
const looks = { from: 18, to: -2.4 };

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
    const { toLine, comes } = this.drive;
    return toLine > looks.from || toLine < looks.to ? undefined : comes;
  }
}
