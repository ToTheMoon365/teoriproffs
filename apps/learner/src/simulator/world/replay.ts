// The replay of a turn to the right in the scene (EP-024): the drive goes on as
// it was written down, and the light of the driver's looks lies over it
// (gaze.ts). Whoever directs it says which second shows, what the eyes are on
// and what stands over the scene: the chapters of the app, or a page on which
// somebody turns their own head.
import {
  clamp,
  crossingOf,
  learner,
  mix,
  poseOf,
  sizes,
  smooth,
  type Figure,
  type Moment,
  type Point,
  type WalkerLooks,
  type WalkerNow,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { ReplayOrders } from '../../driving/chapters';
import type { Part } from '../fromAbove';

import type { Act, Cast } from './act';
import { blinks } from './blinks';
import type { GazeNow } from './gaze';
import type { Label } from './labels';
import type { StageProps } from './stage';
import type { Walks } from './walkers';

/** What a replay shows at a moment. */
export interface Directed {
  /** The learner's car first, and then the cyclist, when there is one. */
  readonly moments: readonly Moment[];
  readonly gaze: GazeNow;
  /** Seconds since the drive began, for those who only pass by. */
  readonly seconds: number;
  /** How far the camera is from what it shows, where 1 is as usual, and how far it has gone round, in radians. */
  readonly far: number;
  readonly turn: number;
  readonly labels: readonly Label[];
  /** Whether time goes on. */
  readonly moves: boolean;
  /** Whether the picture has gone to another place at once. */
  readonly leaps?: boolean;
}

/** Who says what a replay shows. */
export interface Director {
  /** The learner's car first, and then the cyclist. */
  readonly movers: readonly Figure[];
  /** Lets time pass, and gives what shows then. */
  readonly next: (seconds: number) => Directed;
  /** Takes in what the app says now. */
  readonly follow?: (orders: ReplayOrders) => void;
}

/** Those who only pass by: a car that comes towards the learner, and two who walk on the pavement. */
const passes = { speed: 7.2, from: 4 };
const strolls: readonly {
  readonly id: string;
  readonly looks: WalkerLooks;
  readonly from: Point;
  readonly to: Point;
  readonly pace: number;
}[] = [
  { id: 'woman', looks: 'woman', from: [-5, -44], to: [-5, 30], pace: 1.3 },
  { id: 'child', looks: 'child', from: [-4.4, -44.4], to: [-4.4, 30], pace: 1.3 },
  { id: 'man', looks: 'man', from: [-5.2, 34], to: [-5.2, -40], pace: 1.4 },
];

/** How far the view from above reaches round the car, and how far ahead of it its middle is, in metres. */
const above = { reach: 13.5, ahead: 4.5 };

export class ReplayAct implements Act {
  readonly cast: readonly Cast[];
  readonly marks = new THREE.Group();
  readonly right = false;
  readonly under = 0;
  readonly walkers: readonly Walks[] = strolls;
  now: readonly Moment[] = [];
  walked: readonly WalkerNow[] = [];
  part: Part = { middle: [0, 0], reach: above.reach };
  drives = true;
  private readonly director: Director;
  private shown: Directed;
  private clock = 0;

  constructor(director: Director) {
    this.director = director;
    const way = crossingOf({ signs: {}, turned: 0 }).way('north', 'south');
    this.cast = [
      ...director.movers,
      { id: 'red', kind: 'car', colour: 'red', way, size: sizes.car, at: passes.from },
    ];
    this.shown = director.next(0);
    this.take();
  }

  get gaze(): GazeNow {
    return this.shown.gaze;
  }

  get leaps(): boolean {
    return this.shown.leaps === true;
  }

  follow({ replay }: StageProps): void {
    if (replay !== undefined && !('next' in replay)) this.director.follow?.(replay);
  }

  works(): boolean {
    return false;
  }

  play(seconds: number): boolean {
    this.clock += seconds;
    this.shown = this.director.next(seconds);
    this.take();
    return true;
  }

  private take(): void {
    const { moments, seconds, far, turn } = this.shown;
    const at = passes.from + passes.speed * seconds;
    this.now = [
      ...moments,
      { at, speed: passes.speed, pull: 0, signal: 'straight', gone: at > 138 },
    ];
    this.walked = strolls.map(({ from, to, pace }): WalkerNow => {
      const metres = seconds * pace;
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      return {
        at: metres,
        speed: pace,
        x: from[0] + Math.cos(angle) * metres,
        y: from[1] + Math.sin(angle) * metres,
        angle,
        head: 0,
      };
    });
    const { x, y, angle } = poseOf(this.cast[0]!, moments[0]!.at, moments[0]);
    // In the turn the picture looks at where the two ways meet.
    const bends = smooth(Math.PI / 2, 0.3, angle);
    const ahead = above.ahead * mix(1, 0.3, bends);
    this.part = {
      middle: [
        x + Math.cos(angle) * ahead + bends * 1.5,
        y + Math.sin(angle) * ahead - bends * 0.8,
      ],
      reach: above.reach * far,
      road: { s: 0, turn },
    };
  }

  lit(): boolean {
    return blinks(this.clock);
  }

  facing(): undefined {
    return undefined;
  }

  labels(): readonly Label[] {
    return this.shown.labels;
  }
}

/** Where the cyclist is, for a light on them. */
export function placeOfCyclist(movers: readonly Figure[], moments: readonly Moment[]): Point {
  const index = movers.findIndex(({ id }) => id !== learner);
  if (index < 0) return [0, 0];
  const { x, y } = poseOf(movers[index]!, moments[index]!.at);
  return [x, y];
}

/** A share of the way between two times that sets off and stops softly. */
export const between = (from: number, to: number, now: number): number =>
  smooth(0, 1, clamp((now - from) / Math.max(to - from, 1e-6), 0, 1));
