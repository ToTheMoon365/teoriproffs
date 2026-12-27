// Those who walk. The engine says where they are and how far they have come,
// and that says where their feet are: a foot stands still on the ground while
// the body goes over it.
import { smooth, type WalkerLooks, type WalkerNow } from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { Models } from './models';
import { person, type Clothes, type Person } from './people';

/** Somebody who walks in a scene. */
export interface Walks {
  readonly id: string;
  readonly looks: WalkerLooks;
  /** The road that they walk over, if they do. */
  readonly over?: object | undefined;
}

/** What each of them wears. Nobody has the orange jacket of the cyclist. */
const clothes: Readonly<Record<WalkerLooks, Clothes>> = {
  woman: { jacket: '#b8405e', trousers: '#2c3444', hair: '#6b4429', skin: '#d9a383' },
  man: { jacket: '#3f6f8f', trousers: '#5a5348', hair: '#2a2320', skin: '#c08a66' },
  child: { jacket: '#e3b23a', trousers: '#3d5a80', hat: '#c23b3b', pack: '#2f8f83' },
};

/** How long two steps are, in metres, and how large a part of the time a foot is on the ground. */
const stride = 1.36;
const onGround = 0.6;
/** How fast somebody goes who swings the arms and the legs as far as one does, in m/s. */
const whole = 1.1;

const up = new THREE.Vector3(0, 0, 1);

/** Sets somebody in the middle of a step, by how far they have come and how fast they go. */
function walk(who: Person, legs: Legs, { at, speed, head }: WalkerNow): void {
  const { k, long, hip, shoulder } = legs;
  const goes = smooth(0, whole, speed);
  const beat = at / (stride * k);
  const reaches = stride * k * (onGround / 2) * 0.94 * goes;
  const feet = [new THREE.Vector3(), new THREE.Vector3()] as const;
  const hands = [new THREE.Vector3(), new THREE.Vector3()] as const;
  const pitch: [number, number] = [0, 0];
  ([1, -1] as const).forEach((side, index) => {
    const part = (((beat + index / 2) % 1) + 1) % 1;
    let x: number;
    let high: number;
    if (part < onGround) {
      // From the heel to the toes, while the body goes over it.
      const on = part / onGround;
      x = reaches * (1 - 2 * on);
      const heel = on < 0.15 ? -0.26 * (1 - on / 0.15) : 0;
      const toes = Math.max(0, (on - 0.66) / 0.34);
      pitch[index] = goes * (heel + 0.72 * toes ** 1.4);
      high = 0.07 * toes ** 1.5;
    } else {
      const on = (part - onGround) / (1 - onGround);
      const over = on * on * (3 - 2 * on);
      x = reaches * (2 * over - 1);
      pitch[index] = goes * (0.72 * (1 - over) - 0.26 * over);
      high = 0.07 * (1 - over) + 0.05 * Math.sin(Math.PI * on);
    }
    // Who stands has the feet beside each other.
    feet[index]!.set(x + 0.03 * side * (1 - goes), side * hip * 0.8, (0.075 + high * goes) * k);
    const swings = goes * Math.sin(2 * Math.PI * (beat + index / 2 + 0.03));
    hands[index]!.set(
      (0.25 * swings + 0.03) * k,
      side * 0.225 * k,
      long + shoulder - 0.53 * k + Math.abs(swings) * 0.045 * k,
    );
  });
  const bobs = -0.03 - 0.016 * Math.cos(4 * Math.PI * beat);
  who.pose({
    hips: new THREE.Vector3(0, 0, long + (goes * bobs - 0.004) * k),
    lean: 0.045 * goes,
    feet,
    hands,
    pitch,
    head,
    turn: 0.06 * goes * Math.sin(2 * Math.PI * beat),
    elbows: [-0.9, 0.3, -0.3],
  });
}

/** What the steps of somebody need to know of the body: how large it is, how long its legs are, and where the hips and the shoulders are. */
interface Legs {
  readonly k: number;
  readonly long: number;
  readonly hip: number;
  readonly shoulder: number;
}

/** Somebody who walks, as the scene shows them. */
export class OnFoot {
  private readonly who: Person;
  private readonly legs: Legs;

  constructor(models: Models, looks: WalkerLooks) {
    const model = models[looks];
    const { k, thigh, shin, hip, shoulder } = model.meta;
    this.who = person(model, clothes[looks]);
    this.legs = { k, long: thigh + shin + 0.052 * k, hip, shoulder: shoulder[2] };
  }

  get object(): THREE.Group {
    return this.who.object;
  }

  /** Sets them where they are, in the middle of a step. */
  show(now: WalkerNow): void {
    const { object } = this;
    object.position.set(now.x, now.y, 0);
    object.quaternion.setFromAxisAngle(up, now.angle);
    walk(this.who, this.legs, now);
  }
}

/** Everyone who walks in the scene of a film or of a drive. */
export class Walkers {
  readonly object = new THREE.Group();
  private readonly models: Models;
  private readonly figures = new Map<string, OnFoot>();
  private list: readonly OnFoot[] = [];

  constructor(models: Models) {
    this.models = models;
  }

  /** Says who walks there from now on. A figure that was made before comes back. */
  cast(walkers: readonly Walks[]): void {
    this.object.clear();
    const met = new Map<WalkerLooks, number>();
    this.list = walkers.map(({ looks }) => {
      const count = (met.get(looks) ?? 0) + 1;
      met.set(looks, count);
      const key = `${looks} ${String(count)}`;
      const figure = this.figures.get(key) ?? new OnFoot(this.models, looks);
      this.figures.set(key, figure);
      this.object.add(figure.object);
      return figure;
    });
  }

  /** Sets everyone where they are now. */
  show(now: readonly WalkerNow[]): void {
    this.list.forEach((figure, index) => {
      const walker = now[index];
      figure.object.visible = walker !== undefined;
      if (walker !== undefined) figure.show(walker);
    });
  }
}
