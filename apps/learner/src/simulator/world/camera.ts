// The three views of a scene, from above, from behind the car and from the
// driver's seat, and how the camera flies between them (SWR-APP-353).
import { clamp, mix, smooth, type Pose } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { eyeAbove, fieldAbove, zoomFor, type Part } from '../fromAbove';
import { views, type View } from '../view';
import { Glide, Spring } from './springs';

/** How the body of a car leans on its springs, in radians: with its nose up, and with its left side up. */
export interface Lean {
  readonly pitch: number;
  readonly roll: number;
}

/**
 * Where a camera stands, what it looks at, how wide it sees in degrees, and how
 * much its top leans to the east and to the north.
 */
type Shot = [
  x: number,
  y: number,
  z: number,
  atX: number,
  atY: number,
  atZ: number,
  field: number,
  east: number,
  north: number,
];
const shot = (): Shot => [0, 0, 0, 0, 0, 0, 45, 0, 0];
const shots = (): Record<View, Shot> => ({ above: shot(), behind: shot(), seat: shot() });

/**
 * The paces of a short flight, in the order of a shot. The camera first looks
 * where it goes, and comes down before it is there. A long flight is calmer.
 */
const paces: Shot = [7, 7, 8, 8.5, 8.5, 8.5, 7, 7, 7];
const calm = { from: 8, to: 34, pace: 0.76 };

/** Where the eyes of the driver are in the car: ahead of its middle, to the left, and up. */
const eyes = { ahead: -0.12, left: 0.36, high: 1.2 };
/** So near the seat the camera is in the car, and from so far away it sees the car from outside, in metres. */
const [seated, clear] = [0.45, 3.1];
/** So far over the eyes of the driver the camera comes to the roof of the car, in metres. */
const roof = 0.06;
/** The most that the camera behind the car comes after it, in metres, however fast that goes. */
const elastic = 2.4;
/** Where the camera behind the car stands and looks: so far behind it, so high, and so far ahead of it, or nearer when it has gone round to its side by so much. */
const trails = { behind: 8.4, high: 3.7, ahead: 7.5, near: 3.6, side: 0.36 };
/** How calm a film is, where the learner only looks on: how much of its pace a flight keeps. */
const film = { pace: 0.66 };
/** At what pace the head turns by one radian, in a film and in the learner's own drive. A longer turn is calmer. */
const turns = { film: 4, drive: 5.2 };
/** How fast the eyes go into a bend with the wheel. */
const intoBend = 9;
/**
 * On its way up in a film it goes back first, so that the car stays in the picture. Where the view from
 * above leans forward it has farther back to go, and keeps so much of its pace.
 */
const rises: Shot = [8.5, 8.5, 6.4, 7, 7, 7, 7, 7, 7];
const leaning = 0.82;

const far = (one: Shot, other: Shot): number =>
  Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);

export class Camera {
  readonly lens = new THREE.PerspectiveCamera(30, 1, 0.12, 900);
  view: View = 'above';
  /** How much of the screen the sheet covers from below, from 0 to 1. The picture has its middle over it. */
  covered = 0;
  /** What the view from above shows. In a drive that is another part of the place in each picture. */
  shows: Part = { middle: [0, 0], reach: 17 };
  /** Whether it moves as calmly as in a film (SWR-APP-471). */
  calm = false;
  /** How far the camera behind the car has gone round it, to its left side and in radians. */
  swing = 0;
  /** How the learner's car leans, and whether a finger holds the head. */
  lean: Lean = { pitch: 0, roll: 0 };
  held = false;
  /** Whether the camera is in the learner's car. */
  inside = false;
  /** True when the next picture is on the other side of the body of the car, which the camera does not fly through. */
  crosses = false;
  /** Whether the camera is on its way from one view to another. */
  travels = false;
  private readonly now = shot();
  /** How fast each part of the shot changes, in a second. */
  private readonly speeds = shot();
  /** Where each view has its camera, and where it had it in the last picture. */
  private readonly places = shots();
  private readonly before = shots();
  /** What is left of the flight to the view. */
  private readonly ways = paces.map(() => new Glide());
  private readonly neck = new Spring(20, 0.89);
  /** What is left of a turn of the head, which sets off softly too, and where it turns to. */
  private readonly turning = new Glide();
  private faces = 0;
  /** How far the driver looks into a bend, in radians. */
  private readonly bend = new Spring(intoBend);
  /** What the camera behind the car follows: the place of the car, and its way with some delay. */
  private readonly follows = { x: new Spring(12), y: new Spring(12), angle: new Spring(5.5) };
  /** The middle of the view from above, which follows softly. */
  private readonly middles = { x: new Spring(2.6), y: new Spring(2.6) };
  /** True when the next picture stands where the view does, without a flight to it. */
  private cut = true;
  /** True when the view has changed since the last picture. */
  private turns = false;

  constructor() {
    this.lens.up.set(0, 0, 1);
  }

  /** How far the head is turned, against the clock and in radians. */
  get head(): number {
    return this.neck.at;
  }

  /** The middle of what the view from above shows. */
  get middle(): readonly [x: number, y: number] {
    return [this.middles.x.at, this.middles.y.at];
  }

  /** Goes to a view: softly, or at once. */
  look(view: View, atOnce = false): void {
    if (atOnce) this.jump();
    else if (view !== this.view) this.turns = true;
    this.view = view;
  }

  /** The next picture stands where its view does, as after everyone has moved back to the line. */
  jump(): void {
    this.cut = true;
  }

  /**
   * Moves the camera on with the learner's car. `glance` is where the head
   * turns to in the driver's seat. Gives whether the camera is in the car.
   */
  step(
    seconds: number,
    car: Pose,
    glance: number,
    [wide, high]: readonly [number, number],
  ): boolean {
    const { now, ways, speeds } = this;
    this.turnHead(seconds, glance);
    const bend = clamp(car.steer * 0.9, -0.42, 0.42);
    if (this.cut) this.bend.rest(bend);
    else this.bend.follow(seconds, bend);
    this.follow(seconds, car);
    this.aim(car, wide / high);
    const [to, last] = [this.places[this.view], this.before[this.view]];
    if (this.cut) {
      for (const way of ways) way.end();
      this.inside = this.view === 'seat';
      this.cut = this.turns = this.crosses = false;
    } else if (this.turns) {
      this.turns = false;
      const long = mix(1, calm.pace, smooth(calm.from, calm.to, far(now, to)));
      const isRise = this.calm && to[2] > now[2] + 3;
      const each = isRise ? rises : paces;
      const back = isRise ? mix(1, leaning, this.shows.road?.lean ?? 0) : 1;
      const pace = this.calm ? long * film.pace * back : long;
      ways.forEach((way, part) => {
        // The view moves with the car, unless no time has passed.
        const moves = seconds > 0 ? (to[part]! - last[part]!) / seconds : 0;
        way.turn(now[part]! - last[part]!, speeds[part]! - moves, each[part]! * pace);
      });
    }
    this.fly(seconds, to);
    if (this.crosses) this.cross(to);
    this.crosses = this.shallCross();
    // The last bit of the way is less than one sees.
    this.travels = ways.some(({ left, speed }) => Math.abs(left) > 0.03 || Math.abs(speed) > 0.1);
    this.set(wide, high);
    return this.inside;
  }

  /** Turns the head softly, in a film as calmly as somebody who shows it. Under a finger it goes with that. */
  private turnHead(seconds: number, glance: number): void {
    const { neck, turning, faces } = this;
    this.faces = glance;
    if (this.cut || this.held) {
      turning.end();
      if (this.cut) neck.rest(glance);
      else neck.step(seconds, glance);
      return;
    }
    if (glance !== faces) {
      const left = neck.at - glance;
      const pace = this.calm ? turns.film : turns.drive;
      turning.turn(left, neck.speed, pace / Math.sqrt(Math.max(Math.abs(left), 0.4)));
    }
    neck.at = glance + turning.step(seconds);
    neck.speed = turning.speed;
  }

  /** Flies on for some seconds. */
  private fly(seconds: number, to: Shot): void {
    const { now, ways, speeds } = this;
    ways.forEach((way, part) => {
      const place = to[part]! + way.step(seconds);
      if (seconds > 0) speeds[part] = (place - now[part]!) / seconds;
      now[part] = place;
    });
  }

  /**
   * Whether the camera has come so near the body of the car that the next picture
   * is on its other side. In a film it goes out as soon as it leaves the seat, and
   * nobody sees it speed up in the car.
   */
  private shallCross(): boolean {
    const away = far(this.now, this.places.seat);
    return this.inside
      ? this.view !== 'seat' && (this.calm || away > seated)
      : this.view === 'seat' && away < clear;
  }

  /** Leaves out the part of the flight that goes through the body of the car. */
  private cross(to: Shot): void {
    if (this.inside === (this.view === 'seat')) return;
    this.inside = !this.inside;
    const there = (): boolean => {
      const away = far(this.now, this.places.seat);
      return this.inside ? away < seated : away > clear;
    };
    for (let count = 0; count < 120 && !there(); count += 1) this.fly(1 / 120, to);
  }

  /** Follows the car as someone on an elastic does, and with the view from above what that shows. */
  private follow(seconds: number, car: Pose): void {
    const { x, y, angle } = this.follows;
    const { middles, shows } = this;
    const [east, north] = shows.middle;
    // On a long road that view goes with the car, and in a still picture there is no time to follow in.
    if (this.cut || seconds === 0 || shows.road !== undefined) {
      middles.x.rest(east);
      middles.y.rest(north);
    } else {
      middles.x.follow(seconds, east);
      middles.y.follow(seconds, north);
    }
    if (this.cut) {
      x.rest(car.x);
      y.rest(car.y);
      angle.rest(car.angle);
      return;
    }
    const tight = Math.max(12, (2 * Math.hypot(x.speed, y.speed)) / elastic);
    x.follow(seconds, car.x, tight);
    y.follow(seconds, car.y, tight);
    angle.follow(seconds, this.angleNear(car.angle));
  }

  /** The same angle, counted so that the camera takes the short way round to it. */
  private angleNear(to: number): number {
    const from = this.follows.angle.at;
    return from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  /** Works out where the camera stands in each view. */
  private aim(car: Pose, aspect: number): void {
    const { places } = this;
    for (const view of views) {
      places[view].forEach((value, part) => {
        this.before[view][part] = value;
      });
    }
    const [middleX, middleY] = this.middle;
    const [east, north, up] = eyeAbove(aspect, this.covered, this.shows);
    places.above.splice(
      0,
      9,
      middleX + east,
      middleY + north,
      up,
      middleX,
      middleY,
      0,
      fieldAbove,
      0,
      0,
    );

    // A phone sees a narrow picture, so the camera looks along its own way more than along that of the car.
    const { x, y, angle } = this.follows;
    const ahead = mix(angle.at, this.angleNear(car.angle), 0.4);
    // The faster the car goes, the wider one sees.
    const pace = Math.min(Math.hypot(x.speed, y.speed), 14);
    // From its side one looks nearer to the car, or it would not have room in the picture.
    const from = angle.at - this.swing;
    const looks = mix(trails.ahead, trails.near, Math.min(1, Math.abs(this.swing) / trails.side));
    places.behind.splice(
      0,
      9,
      x.at - trails.behind * Math.cos(from),
      y.at - trails.behind * Math.sin(from),
      trails.high,
      car.x + looks * Math.cos(ahead),
      car.y + looks * Math.sin(ahead),
      0.9,
      50 + 0.45 * pace,
      0,
      0,
    );

    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    // Who sits in the car leans with it. Who turns the head sees wider, and looks closer to the horizon.
    const { pitch, roll } = this.lean;
    const place = (ahead: number, left: number, high: number): [number, number, number] => {
      const [on, aside] = [ahead - high * pitch, left - high * roll];
      return [
        car.x + on * cos - aside * sin,
        car.y + on * sin + aside * cos,
        high + ahead * pitch + left * roll,
      ];
    };
    const { head } = this;
    const turned = smooth(0, 0.8, Math.abs(head));
    // Over the shoulder one leans forwards, so that the pillar of the door is less in the way.
    const back = smooth(1.1, 1.9, Math.abs(head));
    const way = head + this.bend.at * (1 - turned);
    const down = 6 * mix(0.135, 0.085, turned);
    places.seat.splice(
      0,
      9,
      ...place(eyes.ahead + 0.05 * turned + 0.14 * back, eyes.left + 0.05 * head, eyes.high),
      ...place(eyes.ahead + 6 * Math.cos(way), eyes.left + 6 * Math.sin(way), eyes.high - down),
      mix(67, 78, turned) + 10 * back,
      roll * sin,
      -roll * cos,
    );
  }

  /** Sets the lens to what the camera sees now. */
  private set(wide: number, high: number): void {
    const { lens, now } = this;
    const [x, y, z, atX, atY, atZ, field, east, north] = now;
    // The camera stays under the roof of the car, and over the ground when it turns back in the middle of a dive.
    const most = this.places.seat[2] + roof;
    lens.position.set(x, y, this.inside ? Math.min(z, most) : Math.max(z, 0.9));
    lens.up.set(east, north, 1);
    lens.near = this.inside ? 0.05 : 0.4;
    const zoom = zoomFor(this.covered);
    lens.fov = (2 * Math.atan(Math.tan((field * Math.PI) / 360) * zoom) * 180) / Math.PI;
    lens.aspect = wide / high;
    lens.setViewOffset(wide, high, 0, (this.covered * high) / 2, wide, high);
    lens.updateProjectionMatrix();
    lens.lookAt(atX, atY, atZ);
    lens.updateMatrixWorld();
  }
}
