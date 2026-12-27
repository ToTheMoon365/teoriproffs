// The learner's car in a roundabout. It keeps to its lane by itself. The
// learner decides when it drives, when it brakes and which turn signal it
// shows, and the signal decides where it drives out (SYS-262).
import { carTop } from './comers.ts';
import { slowlyIn, type Roundabout, type Route } from './roundabout.ts';
import { learner, type Road, type Turn } from './scene.ts';
import { poseNow, sizes, speedsAlong, type Temper } from './traffic.ts';
import { noseOf, type Driver } from './yielding.ts';
import { goingOver } from './way.ts';

/** On the way in, in the ring, or on the way out. */
export type Where = 'in' | 'ring' | 'out';

/** What the car has just come to: on the way out, clear of the place, or past a road without driving out by it. */
export type Milestone =
  { readonly kind: 'leaves' | 'out' } | { readonly kind: 'passed'; readonly road: Road };

/** The learner gets away faster than the others, because the pedal is all the way down. */
const eager: Temper = { pull: 2.3, brake: 2.4, bend: 2.9 };
/** The brake when the learner lets go of the pedal, and the one that the teacher has, in m/s². */
export const softBrake = 4.2;
export const hardBrake = 6.8;
/** How much more gas a foot gives that glides from one step of a drive to the next, in m/s². */
const eases = 0.07;
/** How far before the line a drive begins, in metres, and how fast the car goes there, in m/s. */
const startsBefore = 34;
const startSpeed = 7.6;
/** In how many metres the car comes over to another way. */
const comesOver = 8;
/** How far behind the crossing on the way out a drive ends, in metres. */
const endsAfter = 13;

/** Where the learner's car is on its way when a drive begins, so far before the line, and how fast it drives there. */
export function startOf(
  ring: Roundabout,
  from: Road,
  before = startsBefore,
): { route: Route; at: number; speed: number } {
  const route = ring.route(from, ring.exits(from)[2]!);
  return { route, at: route.line - before, speed: startSpeed };
}

export class OwnCar {
  readonly driver: Driver;
  /** The roads out in the order in which they come. The learner's own road is the last of them. */
  readonly exits: readonly Road[];
  where: Where = 'in';
  signal: Turn = 'straight';
  /** Whether the learner holds the pedal, and whether the teacher brakes. */
  pressed = false;
  braked = false;
  /** Whether it brakes and gets away as softly as the others do, as in a film. */
  glides = false;
  private presses = 0;
  /** The road that the car drives out by, as things are now. */
  heads: Road;
  private readonly ring: Roundabout;
  private readonly from: Road;
  /** The road out that comes next. */
  private nears: Road | undefined;

  constructor(ring: Roundabout, from: Road, before?: number) {
    this.ring = ring;
    this.from = from;
    this.exits = ring.exits(from);
    const { route, at, speed } = startOf(ring, from, before);
    this.heads = route.to;
    this.driver = {
      id: learner,
      kind: 'car',
      from,
      route,
      way: route.way,
      size: sizes.car,
      temper: eager,
      allowed: speedsAlong(route.way, 'car', carTop, slowlyIn(route)),
      at,
      speed,
      pull: 0,
      gone: false,
      meets: new Map(),
      waitsFor: undefined,
    };
  }

  /** The pull of the learner's foot, or of the teacher's. */
  foot(pull: number): number {
    if (this.braked) return -hardBrake;
    if (!this.glides) return this.pressed ? pull : -softBrake;
    this.presses = Math.min(pull, Math.max(this.presses, 0) + eases);
    return this.presses;
  }

  /** Whether the car stands where nobody has to mind it. The nose may be a little over the line. */
  behindLine(): boolean {
    return this.where === 'in' && noseOf(this.driver) < this.driver.route.line + 0.3;
  }

  /** How far the nose is from the line, in metres. */
  toLine(): number {
    return this.driver.route.line - noseOf(this.driver);
  }

  /** The next road by which the car can still drive out, and how far it is to there, in metres. */
  next(): { readonly road: Road; readonly metres: number } {
    const angle = this.angle();
    const [nearest] = this.exits
      .map((road) => ({ road, metres: this.ring.ahead(angle, road) * this.ring.driven }))
      .filter(({ metres }) => metres > 0.5)
      .sort((one, other) => one.metres - other.metres);
    return nearest!;
  }

  /**
   * How far it is to where the car stops for those who walk over a road, in metres: over its own road on
   * the way in, or over another one on the way out, by the way that the car would take there.
   */
  toWalked(road: Road, way: 'in' | 'out'): number {
    const { driver, where, ring, from } = this;
    const nose = noseOf(driver);
    if (way === 'in') return where === 'in' ? driver.route.crossingIn - nose : Infinity;
    if (where === 'out') return road === this.heads ? driver.route.crossingOut - nose : Infinity;
    const asked = ring.route(from, road);
    if (where === 'in') return this.toLine() + asked.crossingOut - asked.line;
    return ring.ahead(this.angle(), road) * ring.driven + asked.crossingOut - asked.leaves;
  }

  /** The learner taps an arrow. The same arrow once more turns the signal off. */
  show(turn: Exclude<Turn, 'straight'>): void {
    if (this.where === 'out') return;
    this.signal = this.signal === turn ? 'straight' : turn;
    this.steer();
  }

  /** Follows the car on its way. Gives what it has just come to. */
  follow(): Milestone | undefined {
    const { driver } = this;
    const { route } = driver;
    const wheels = driver.at + driver.size.axles[0];
    if (this.where === 'in') {
      if (wheels <= route.enters) return undefined;
      if (this.heads === this.exits[0]) return this.leave();
      this.where = 'ring';
      // The signal to the left has said what it should.
      if (this.signal === 'left') this.signal = 'straight';
      this.nears = this.next().road;
      this.steer();
      // Who drives into the ring has passed the first road: one turns out there without driving round.
      return { kind: 'passed', road: this.exits[0]! };
    }
    if (this.where === 'ring') {
      if (this.signal === 'right') return wheels > route.leaves ? this.leave() : undefined;
      const { road } = this.next();
      if (road === this.nears) return undefined;
      const passed = this.nears!;
      this.nears = road;
      this.steer();
      return { kind: 'passed', road: passed };
    }
    const beyond = noseOf(driver) - route.crossingOut;
    if (beyond > 1.5) this.signal = 'straight';
    return beyond > endsAfter ? { kind: 'out' } : undefined;
  }

  private leave(): Milestone {
    this.where = 'out';
    return { kind: 'leaves' };
  }

  /** The angle in the ring where the front wheels are. */
  private angle(): number {
    const { driver } = this;
    const { x, y, angle } = poseNow(driver);
    const [front] = driver.size.axles;
    return Math.atan2(y + Math.sin(angle) * front, x + Math.cos(angle) * front);
  }

  /** Lays the way that the car takes now: out by the next road when it shows to the right, and otherwise on round. */
  private steer(): void {
    const { driver, ring, exits, from } = this;
    const right = this.signal === 'right';
    if (this.where === 'in') {
      this.heads = right ? exits[0]! : exits[2]!;
      driver.route = ring.route(from, this.heads);
    } else {
      const angle = this.angle();
      const farthest = [...exits]
        .filter((road) => ring.ahead(angle, road) < 4.6)
        .sort((one, other) => ring.ahead(angle, other) - ring.ahead(angle, one));
      this.heads = right ? this.next().road : farthest[0]!;
      driver.route = ring.onwards(from, angle, this.heads);
    }
    const [front] = driver.size.axles;
    const { way, joins } = goingOver(driver.way, driver.at + front, driver.route.way, comesOver);
    driver.way = way;
    driver.at = joins - front;
    driver.allowed = speedsAlong(driver.way, 'car', carTop, slowlyIn(driver.route));
  }
}
