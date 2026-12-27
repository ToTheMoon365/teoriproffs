// Vad gör du? in the scene: the learner drives with a teacher beside (D-212).
// The drive goes on here, because the engine runs fast in the web view, and
// the app hears what it has come to (ride.ts).
import type { Moment, RoundaboutPlace, Turn, Way } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { partOfDrive, underControls, type Part } from '../fromAbove';
import { Ride, type RideState } from '../ride';

import type { Act, Cast } from './act';
import { blinks } from './actors';
import { Band } from './band';
import type { Label } from './labels';
import type { DriveOrders, StageProps } from './stage';
import type { Sound } from './sound';

/** How much of its way the learner sees before the car: some metres, and more the faster it goes. */
const seen = { least: 13, more: 1.3, from: 0.35 };
/** Who uses the horn flashes its lights for so long, in seconds. */
const flash = 0.55;
/** From where to where the learner's head turns to those who come, in metres to the line (SWR-APP-438). */
const looks = { from: 18, to: -2.4 };

/** What the stage has for a drive. */
interface DriveParts {
  readonly sound: Sound;
  /** The drive has come to something new. */
  readonly tell: (state: RideState) => void;
  /** The drive is over, in this very picture. */
  readonly onEnd: () => void;
}

export class DriveAct implements Act {
  readonly cast: readonly Cast[];
  readonly marks = new THREE.Group();
  readonly right = false;
  now: readonly Moment[];
  way: Way;
  part: Part;
  private readonly ride: Ride;
  /** The way that the car takes now, on the road before it as on the map of a car. */
  private readonly course = new Band('#7fd0ff', 0.78);
  private readonly parts: DriveParts;
  private props: StageProps;
  private orders: DriveOrders;
  private clock = 0;
  private ended = false;
  /** Who used the horn, and until when the lights of each one flash. */
  private readonly horns = new Map<string, number>();
  /** The learner's turn signal: which one it is, since when, and whether its lamps are lit now. */
  private readonly blinker = { signal: 'straight' as Turn, since: 0, lit: false };
  private marked: string | undefined;
  private stands: readonly Label[] = [];

  constructor(place: RoundaboutPlace, props: StageProps, orders: DriveOrders, parts: DriveParts) {
    this.props = props;
    this.orders = orders;
    this.parts = parts;
    this.ride = new Ride(place, orders, parts.tell);
    const { drive, shot } = this.ride;
    this.cast = drive.movers;
    this.now = shot.moments;
    this.way = shot.way;
    this.part = this.around();
    this.marks.add(this.course.object);
    this.lay();
  }

  /** Whether the learner still drives, and does not look at a moment of the drive again. */
  private get live(): boolean {
    return !this.orders.list && this.ride.drive.ended === undefined;
  }

  get drives(): boolean {
    return this.live && this.ride.moves && !this.props.holds;
  }

  get under(): number {
    return this.live ? underControls : 0;
  }

  /** Whether this drive is the one that the app means. */
  is(run: number | undefined): boolean {
    return this.orders.run === run;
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
    this.clock += seconds;
    if (goes) ride.advance(seconds);
    const before = this.now;
    const { moments, way } = ride.shot;
    this.now = moments;
    this.way = way;
    this.part = this.around();
    this.lay();
    this.hear();
    if (ride.drive.ended !== undefined && !this.ended) {
      this.ended = true;
      this.parts.onEnd();
    }
    return goes || seconds === 0 || moments.some(({ at }, index) => at !== before[index]!.at);
  }

  private around(): Part {
    const { at, speed } = this.now[0]!;
    return partOfDrive(this.way, at, speed);
  }

  /** Lays the way before the car, while the learner drives. */
  private lay(): void {
    const { course, way, live } = this;
    course.object.visible = live;
    if (!live) return;
    const { at, speed } = this.now[0]!;
    const nose = at + this.cast[0]!.size.front;
    course.lay(way, nose + seen.from, seen.least + speed * seen.more);
  }

  /** The horns of the others, and the relay of the learner's own turn signal. */
  private hear(): void {
    const { clock, horns, blinker } = this;
    const { sound } = this.parts;
    const sounds = this.live && this.orders.sounds && !this.props.holds;
    for (const id of this.ride.drive.horns()) {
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

  facing(): string | undefined {
    const { drive } = this.ride;
    if (!this.live || drive.toLine > looks.from || drive.toLine < looks.to) return undefined;
    return drive.comes;
  }

  /** The mark of whom the teacher speaks of. */
  labels(): readonly Label[] {
    const { marked } = this.ride;
    if (marked !== this.marked) {
      this.marked = marked;
      this.stands = marked === undefined ? [] : [{ of: marked, look: 'mark' }];
    }
    return this.stands;
  }
}
