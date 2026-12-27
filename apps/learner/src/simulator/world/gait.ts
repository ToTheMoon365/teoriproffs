// How somebody walks. How far they have come says where in a step they are, so a
// foot stands still on the ground while the body goes over it: it lands on the
// heel, lies flat, and leaves from the toes. The hips and the chest turn against
// each other, and each arm swings with the leg of the other side.
import { smooth } from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { Arm, Pair, Posture } from './people';

/** How long two steps are, in metres for a grown-up, and how large a part of the time a foot is on the ground. */
export const stride = 1.36;
const onGround = 0.6;
/** How fast somebody goes who swings the arms and the legs as far as one does, in m/s. */
const whole = 1.05;
/** How far ahead of the hips a foot lies flat when its heel lands, and until when it rolls over the heel. */
const lands = 0.325;
const rolls = 0.08;
/** From the heel to the ankle, from the ball of the foot to the ankle, and from there to the tips of the toes. */
const [heelBack, ankleHigh] = [0.055, 0.085];
const [ballAhead, ballLow, ballHigh] = [0.105, 0.065, 0.02];
const tips = 0.07;

/** Where a foot is: the ankle ahead of the hips and above the ground, and how far the heel and the toes point down. */
export interface Foot {
  readonly ahead: number;
  readonly high: number;
  readonly heel: number;
  readonly toes: number;
}

/** A foot on the ground, at a part of the time that two steps take. */
function standing(part: number): Foot {
  const under = lands - stride * part;
  if (part < rolls) {
    const heel = -0.38 * (1 - part / rolls);
    const [c, s] = [Math.cos(heel), Math.sin(heel)];
    return {
      ahead: under - heelBack + heelBack * c + ankleHigh * s,
      high: ankleHigh * c - heelBack * s,
      heel,
      toes: heel,
    };
  }
  // The heel comes up over the ball of the foot, and at last that comes up over the toes.
  const lifts = Math.min(Math.max(part - 0.3, 0), 0.2) / 0.2;
  const pushes = Math.max(part - 0.5, 0) / 0.1;
  const heel = 0.38 * lifts ** 2 + 0.38 * pushes + 0.37 * pushes ** 2;
  const toes = 0.66 * pushes ** 2;
  const [c, s] = [Math.cos(heel), Math.sin(heel)];
  return {
    ahead: under + ballAhead + tips * (1 - Math.cos(toes)) - ballAhead * c + ballLow * s,
    high: ballHigh + tips * Math.sin(toes) + ballAhead * s + ballLow * c,
    heel,
    toes,
  };
}

const leaves = standing(onGround);
const before = standing(onGround - 0.002);
const arrives = standing(0);
/** A soft way from one value to another, with how fast it goes at its ends. */
const soft = (from: number, goes: number, to: number, comes: number, on: number): number => {
  const [two, three] = [on * on, on * on * on];
  return (
    (2 * three - 3 * two + 1) * from +
    (three - 2 * two + on) * goes +
    (3 * two - 2 * three) * to +
    (three - two) * comes
  );
};
const air = 1 - onGround;
const speedOf = (what: 'ahead' | 'high'): number => ((leaves[what] - before[what]) / 0.002) * air;

/** Where a foot is at a part of the time that two steps take, from when its heel lands. */
export function footAt(part: number): Foot {
  if (part < onGround) return standing(part);
  const on = (part - onGround) / air;
  const heel = soft(leaves.heel, 1.5, arrives.heel, 0, on);
  return {
    ahead: soft(leaves.ahead, speedOf('ahead'), arrives.ahead, -0.1, on),
    high: soft(leaves.high, speedOf('high'), arrives.high, -0.03, on),
    heel,
    toes: THREE.MathUtils.lerp(leaves.toes, heel, smooth(0, 0.35, on)),
  };
}

/** What is somebody's own in how they walk and stand. */
export interface Manner {
  /** How large they are, where 1 is a grown-up of 1.70 m. */
  readonly k: number;
  /** How far the arms swing, where 1 is as most people do. */
  readonly swings?: number;
  /** The leg that carries them when they stand: the left one, 1, or the right one. */
  readonly rests?: 1 | -1;
  /** Whether they hold the straps of their backpack. */
  readonly straps?: boolean;
}

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** The hands of who holds the straps of a backpack, on the chest of a grown-up: first the left one. */
const strap = (side: 1 | -1, k: number): Arm => ({
  hand: V(0.138, side * 0.118, 1.15).multiplyScalar(k),
  elbow: V(-0.6, side * 0.5, -1),
  thumb: V(-0.6, side * 0.8, 0.1),
  fingers: V(-0.12, -side * 0.22, 1),
  onChest: true,
});

/** Somebody's walk: how they hold themselves at each moment of it. */
export class Gait {
  private readonly manner: Required<Manner>;
  private readonly arms: Pair<{ swing: number; bend: number; out: number }>;
  private readonly held: Pair<Arm>;
  readonly posture: Posture;

  constructor({ k, swings = 1, rests = 1, straps = false }: Manner) {
    this.manner = { k, swings, rests, straps };
    this.arms = [
      { swing: 0, bend: 0, out: 0.1 },
      { swing: 0, bend: 0, out: 0.1 },
    ];
    this.held = straps ? [strap(1, k), strap(-1, k)] : this.arms;
    this.posture = {
      hips: V(),
      pelvis: [0, 0, 0],
      chest: [0, 0, 0],
      head: [0, 0, 0],
      tail: [0, 0, 0],
      feet: [V(), V()],
      heels: [0, 0],
      toes: [0, 0],
      arms: this.held,
    };
  }

  /** Sets the posture of who has come so far at that speed and looks to that side. `clock` lets them breathe. */
  set({ at, speed, head }: { at: number; speed: number; head: number }, clock = 0): Posture {
    const { k, swings, rests } = this.manner;
    const { hips, pelvis, chest, head: skull, tail, feet, heels, toes } = this.posture;
    const goes = smooth(0, whole, speed);
    const still = 1 - goes;
    // Who sets off has the weight on the left foot, and takes the right one ahead.
    const beat = at / (stride * k) + 0.1;
    const turn = 2 * Math.PI * beat;
    const breath = Math.sin(clock * 1.7 + rests);
    hips
      .set(
        0,
        0.018 * goes * Math.sin(turn - 0.3) +
          still * (0.026 * rests + 0.004 * Math.sin(clock * 0.8)),
        0.905 - 0.0065 * still - goes * (0.031 - 0.018 * Math.cos(2 * turn - 1.2 * Math.PI)),
      )
      .multiplyScalar(k);
    pelvis[0] = -0.09 * goes * Math.cos(turn);
    pelvis[1] = 0.03 * goes;
    pelvis[2] = 0.07 * (goes * Math.sin(turn) + still * rests);
    chest[0] = 0.1 * goes * Math.cos(turn - 0.15);
    chest[1] = 0.05 * goes + 0.008 * breath * still;
    chest[2] = -0.04 * (goes * Math.sin(turn) + still * rests);
    skull[0] = head;
    skull[1] = 0.02 * goes * Math.cos(2 * turn) - 0.01;
    tail[1] = goes * (0.1 + 0.07 * Math.cos(2 * turn - 0.8));
    tail[2] = 0.2 * goes * Math.sin(turn - 0.9);
    ([1, -1] as const).forEach((side, index) => {
      const foot = footAt((((beat + index / 2) % 1) + 1) % 1);
      const free = side !== rests;
      feet[index]!.set(
        goes * foot.ahead + still * (free ? 0.055 : -0.012),
        side * (goes * 0.052 + still * (free ? 0.125 : 0.07)),
        goes * foot.high + still * ankleHigh,
      ).multiplyScalar(k);
      heels[index] = goes * foot.heel;
      toes[index] = goes * foot.toes;
      const ahead = -side * Math.cos(turn - 0.2) * swings;
      const arm = this.arms[index]!;
      arm.swing = goes * (0.31 * ahead - 0.06) + 0.02 * still;
      arm.bend = goes * (0.36 + 0.18 * ahead) + still * (free ? 0.34 : 0.22);
    });
    return this.posture;
  }
}
