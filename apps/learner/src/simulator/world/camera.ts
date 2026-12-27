// The three views of a scene, from above, from behind the car and from the
// driver's seat, and the soft moves between them (SWR-APP-353).
import { clamp, mix, type Pose } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { eyeAbove, fieldAbove, zoomFor, type Part } from '../fromAbove';
import type { View } from '../view';

/** Where a camera stands, what it looks at, and how wide it sees, in degrees. */
interface Shot {
  readonly eye: THREE.Vector3;
  readonly at: THREE.Vector3;
  fov: number;
}
const shot = (): Shot => ({ eye: new THREE.Vector3(), at: new THREE.Vector3(), fov: 45 });

const ease = (part: number): number =>
  part < 0.5 ? 4 * part * part * part : 1 - (-2 * part + 2) ** 3 / 2;

/** Where the eyes of the driver are in the car: ahead of its middle, to the left, and up. */
const eyes = { ahead: -0.12, left: 0.36, high: 1.2 };
/** How long the move from one view to another takes, in seconds. */
const travel = 1.5;
/** Behind the car the camera comes after as someone on an elastic does: how fast, for each second, and how far behind that may bring it, in metres. */
const elastic = { pace: 5, most: 2.4 };
/** A car that has come so far since the last picture has not driven there, in metres. */
const jump = 25;

export class Camera {
  readonly lens = new THREE.PerspectiveCamera(30, 1, 0.12, 900);
  view: View = 'above';
  /** How much of the screen the sheet covers from below, from 0 to 1. The picture has its middle over it. */
  covered = 0;
  /** What the view from above shows. In a drive that is another part of the place in each picture. */
  shows: Part = { middle: [0, 0], reach: 17 };
  /** The middle of the view from above, which follows softly, and how fast it moves, in m/s. */
  readonly middle: [x: number, y: number] = [0, 0];
  private readonly drift: [x: number, y: number] = [0, 0];
  private part = 1;
  private readonly now = shot();
  private readonly from = { ...shot(), zoom: 1, up: 0 };
  private readonly to = shot();
  /** Where the camera should have stood in the picture before, and where the car was. */
  private readonly before = { ...shot(), car: new THREE.Vector2() };
  private zoom = 1;
  private up = 0;
  /** How far the head is turned, against the clock and in radians, and how fast it turns. */
  private head = 0;
  private turning = 0;
  /** True when the next picture stands where the view does, without a move to it. */
  private cut = true;

  constructor() {
    this.lens.up.set(0, 0, 1);
  }

  /** Whether the camera is on its way from one view to another. */
  get travels(): boolean {
    return this.part < 1;
  }

  /** Goes to a view: softly, or at once. */
  look(view: View, atOnce = false): void {
    if (atOnce) {
      this.part = 1;
      this.cut = true;
    } else if (view !== this.view) {
      this.from.eye.copy(this.now.eye);
      this.from.at.copy(this.now.at);
      Object.assign(this.from, { fov: this.now.fov, zoom: this.zoom, up: this.up });
      this.part = 0;
    }
    this.view = view;
  }

  /**
   * Moves the camera on with the learner's car. `glance` is where the head
   * turns to in the driver's seat. Gives whether the camera is inside the car.
   */
  step(
    seconds: number,
    car: Pose,
    glance: number,
    [wide, high]: readonly [number, number],
  ): boolean {
    // A head starts and stops softly, so it follows as a spring does.
    for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 120) {
      const time = Math.min(left, 1 / 120);
      this.turning += ((glance - this.head) * 42 - this.turning * 11.5) * time;
      this.head += this.turning * time;
    }
    const { before } = this;
    const [east, north] = [car.x - before.car.x, car.y - before.car.y];
    before.car.set(car.x, car.y);
    if (Math.hypot(east, north) > jump) this.look(this.view, true);
    // The view that the camera leaves goes with the car, which drives on meanwhile.
    for (const point of [this.from.eye, this.from.at]) {
      point.x += east;
      point.y += north;
    }
    this.follow(seconds);
    before.eye.copy(this.to.eye);
    before.at.copy(this.to.at);
    this.aim(car, wide / high);
    this.part = Math.min(1, this.part + seconds / travel);
    this.zoom = zoomFor(this.covered);
    this.up = (this.covered * high) / 2;
    const { now, from, to } = this;
    if (this.part < 1) {
      const part = ease(this.part);
      this.zoom = Math.exp(mix(Math.log(from.zoom), Math.log(this.zoom), part));
      this.up = mix(from.up, this.up, part);
      now.eye.lerpVectors(from.eye, to.eye, part);
      now.at.lerpVectors(from.at, to.at, part);
      now.eye.z += Math.sin(Math.PI * part) * from.eye.distanceTo(to.eye) * 0.06;
      now.fov = mix(from.fov, to.fov, part);
    } else {
      if (this.view === 'behind' && !this.cut) this.comeAfter(seconds);
      else {
        now.eye.copy(to.eye);
        now.at.copy(to.at);
      }
      now.fov = to.fov;
    }
    this.cut = false;
    const { lens } = this;
    lens.position.copy(now.eye);
    lens.near = this.view === 'seat' || this.part < 1 ? 0.05 : 0.5;
    lens.fov = (2 * Math.atan(Math.tan((now.fov * Math.PI) / 360) * this.zoom) * 180) / Math.PI;
    lens.aspect = wide / high;
    lens.setViewOffset(wide, high, 0, this.up, wide, high);
    lens.updateProjectionMatrix();
    lens.lookAt(now.at);
    lens.updateMatrixWorld();
    const [dx, dy] = [now.eye.x - car.x, now.eye.y - car.y];
    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    const [ahead, left] = [dx * cos + dy * sin, dy * cos - dx * sin];
    return (
      ahead > -2 && ahead < 1.2 && Math.abs(left) < 0.86 && now.eye.z > 0.4 && now.eye.z < 1.52
    );
  }

  /** Behind the car the camera comes after as on an elastic, at the same distance whatever the pace of the pictures. */
  private comeAfter(seconds: number): void {
    if (seconds === 0) return;
    const { now, to, before } = this;
    const speed = to.eye.distanceTo(before.eye) / seconds;
    const pace = Math.max(elastic.pace, speed / elastic.most) * seconds;
    const rest = Math.exp(-pace);
    for (const point of ['eye', 'at'] as const) {
      // Where it was behind goes away with time, and how far the car came just now adds to it.
      const lag = before[point].clone().sub(now[point]).multiplyScalar(rest);
      lag.addScaledVector(before[point].sub(to[point]), (rest - 1) / pace);
      now[point].copy(to[point]).sub(lag);
    }
  }

  /** Moves the middle of the view from above to where it should be, as a spring that never swings. On a long road it goes with the car. */
  private follow(seconds: number): void {
    const { middle, drift } = this;
    const { middle: to, road } = this.shows;
    if (this.cut || this.travels || seconds === 0 || road !== undefined) {
      [middle[0], middle[1]] = to;
      drift.fill(0);
      return;
    }
    for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 120) {
      const time = Math.min(left, 1 / 120);
      for (const axis of [0, 1] as const) {
        drift[axis] += ((to[axis] - middle[axis]) * 6.8 - drift[axis] * 5.2) * time;
        middle[axis] += drift[axis] * time;
      }
    }
  }

  /** Works out where the camera should stand in its view. */
  private aim(car: Pose, aspect: number): void {
    const { eye, at } = this.to;
    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    const place = (point: THREE.Vector3, ahead: number, left: number, high: number) =>
      point.set(car.x + ahead * cos - left * sin, car.y + ahead * sin + left * cos, high);
    if (this.view === 'above') {
      const [x, y] = this.middle;
      const [east, north, up] = eyeAbove(aspect, this.covered, this.shows);
      eye.set(x + east, y + north, up);
      at.set(x, y, 0);
      this.to.fov = fieldAbove;
    } else if (this.view === 'behind') {
      const turn = clamp(car.steer * 1.2, -0.5, 0.5);
      place(eye, -8.4, -turn * 3.2, 3.7);
      place(at, 7.5, turn * 6.5, 0.9);
      this.to.fov = 50;
    } else {
      // Who turns the head sees wider, and looks closer to the horizon.
      const turned = Math.min(1, Math.abs(this.head) / 0.75);
      const way = this.head + clamp(car.steer * 0.9, -0.42, 0.42) * (1 - turned);
      const down = 6 * mix(0.135, 0.085, turned);
      place(eye, eyes.ahead + 0.05 * turned, eyes.left + 0.05 * this.head, eyes.high);
      place(at, eyes.ahead + 6 * Math.cos(way), eyes.left + 6 * Math.sin(way), eyes.high - down);
      this.to.fov = mix(67, 78, turned);
    }
  }
}
