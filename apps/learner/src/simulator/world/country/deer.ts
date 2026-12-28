// The roe deer: they stand at the edge of the forest and look at the road, and
// they leap over it. The engine says where they are and how fast they run, and
// how far they have come says where their legs are.
import { clamp, mix, smooth, type AnimalNow, type LongRoad } from '@teoriproffs/simulator';
import * as THREE from 'three';

import file from '../../../../assets/simulator/deer.bin';
import { modelOf } from '../models';
import { thing } from '../people';
import { Pile, looks, type Look } from '../solid';

type Spot = readonly [x: number, y: number, z: number];
/** Where the legs hang on the body, and where they bend, in metres. */
interface DeerMeta {
  readonly shoulder: Spot;
  readonly knee: Spot;
  readonly hip: Spot;
  readonly hock: Spot;
}

const fur: Readonly<Record<string, Look>> = {
  fur: { colour: '#a4632f', rough: 0.92 },
  furlight: { colour: '#c99a63', rough: 0.95 },
  furwhite: { colour: '#f3ead9', rough: 0.95 },
  hoof: { colour: '#2b2320', rough: 0.6 },
  nose: { colour: '#1d1613', rough: 0.45 },
  eye: { colour: '#0d0907', rough: 0.12 },
};

/**
 * The mother and the young one that follows her: how much larger each is than a
 * real one, so that one sees them in time on the small picture of a phone. High
 * above the road, between so many metres, they grow by so much more.
 */
const sizes = [1.8, 1.45];
const fromAbove = { between: [12, 40], grows: 1.3 } as const;
/** How long a leap is, in metres, and from which speed on they leap with all their strength, in m/s. */
const leap = { long: 2.9, full: 5 };
const [turn, half] = [2 * Math.PI, Math.PI / 2];

interface Leg {
  readonly from: 'shoulder' | 'hip';
  readonly side: 1 | -1;
  /** When it reaches ahead: a part of a leap after the left foreleg. */
  readonly after: number;
}
// The two forelegs reach out nearly together, and the hind ones half a leap later.
const legs: readonly Leg[] = [
  { from: 'shoulder', side: 1, after: 0 },
  { from: 'shoulder', side: -1, after: 0.07 },
  { from: 'hip', side: 1, after: 0.52 },
  { from: 'hip', side: -1, after: 0.46 },
];
/** How far a leg swings ahead and back, and how much it folds on the way ahead, in radians. */
const swings = {
  shoulder: { swing: 0.78, middle: 0.06, fold: 1.7 },
  hip: { swing: 0.72, middle: -0.04, fold: 1.15 },
};
/** How high it leaps and how much it leans, in metres and radians. */
const flies = { high: 0.3, gathered: 0.06, lean: 0.17 };

/** How a leg is at a moment: how much its upper part swings ahead, and how much its lower one folds back. */
function legAt({ from, after }: Leg, phase: number, strong: number): [ahead: number, back: number] {
  const { swing, middle, fold } = swings[from];
  const at = turn * (phase - after);
  return [
    strong * (middle + swing * Math.cos(at)),
    strong * fold * Math.max(0, -Math.sin(at + (from === 'hip' ? 0.45 : 0.1))),
  ];
}

export class Herd {
  readonly object = new THREE.Group();
  private readonly all = new THREE.Group();
  private readonly road: LongRoad;
  private readonly meta: DeerMeta;
  private readonly body: THREE.InstancedMesh;
  private readonly upper: Readonly<Record<Leg['from'], THREE.InstancedMesh>>;
  private readonly lower: Readonly<Record<Leg['from'], THREE.InstancedMesh>>;

  private constructor(road: LongRoad, model: Awaited<ReturnType<typeof modelOf>>) {
    this.road = road;
    this.meta = model.meta as DeerMeta;
    const piece = (name: string, places: number): THREE.InstancedMesh => {
      const pile = new Pile();
      for (const part of model.parts) {
        if (part.piece === name) pile.add(part.geometry, fur[part.material] ?? looks.cloth!);
      }
      const mesh = thing(pile, places);
      this.all.add(mesh);
      return mesh;
    };
    const pairs = 2 * sizes.length;
    this.body = piece('body', sizes.length);
    this.upper = { shoulder: piece('arm', pairs), hip: piece('thigh', pairs) };
    this.lower = { shoulder: piece('fore', pairs), hip: piece('hind', pairs) };
    this.all.visible = false;
    this.object.add(this.all);
  }

  static async build(road: LongRoad): Promise<Herd> {
    return new Herd(road, await modelOf(file));
  }

  private readonly place = new THREE.Matrix4();
  private readonly limb = new THREE.Matrix4();
  private readonly step = new THREE.Matrix4();
  private readonly foot = new THREE.Vector3();

  /**
   * Sets everyone where the drive has them, and says whether anyone moves. In a
   * picture of the situation they are larger still.
   *
   * @param high How high over the road one looks from, in metres.
   */
  show(
    animals: readonly (AnimalNow & { readonly large?: number })[] | undefined,
    high = 0,
  ): boolean {
    this.all.visible = animals !== undefined && animals.length > 0;
    if (!animals || animals.length === 0) return false;
    const grows = mix(1, fromAbove.grows, smooth(...fromAbove.between, high));
    // The first one of the drive is the mother. Those that have gone take no place.
    sizes.forEach((size, index) => {
      const animal = animals[index];
      if (animal) this.pose(animal, size * grows * (animal.large ?? 1), index);
      else this.hide(index);
    });
    for (const mesh of [this.body, ...Object.values(this.upper), ...Object.values(this.lower)]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
    return animals.some(({ speed }) => speed > 0);
  }

  private hide(index: number): void {
    this.place.makeScale(0, 0, 0);
    this.body.setMatrixAt(index, this.place);
    for (const from of ['shoulder', 'hip'] as const) {
      for (const pair of [0, 1]) {
        this.upper[from].setMatrixAt(2 * index + pair, this.place);
        this.lower[from].setMatrixAt(2 * index + pair, this.place);
      }
    }
  }

  private pose({ s, d, looks: way, speed }: AnimalNow, size: number, index: number): void {
    const strong = clamp(speed / leap.full, 0, 1);
    // How far it has run says where it is in its leap, and the young one leaps at its own time.
    const phase = (way * d) / (leap.long * size) + 0.37 * index;
    const flight = Math.cos(turn * phase);
    const lean = -strong * flies.lean * Math.sin(turn * phase);
    const high = strong * (flight > 0 ? flies.high * flight : -flies.gathered * flight) * size;
    const { x, y, angle } = this.road.line.at(s, d);
    this.place.makeRotationZ(angle + way * half).multiply(this.limb.makeRotationY(-lean));
    this.place.scale(this.foot.setScalar(size)).setPosition(x, y, 0);
    // The lowest hoof touches the ground, but for the leap.
    const low = Math.min(...legs.map((leg) => this.hoof(leg, phase, strong)));
    this.place.setPosition(x, y, high - low);
    this.body.setMatrixAt(index, this.place);
    legs.forEach((leg, one) => {
      const at = 2 * index + (one % 2);
      const [upper, lower] = this.reach(leg, phase, strong);
      this.upper[leg.from].setMatrixAt(at, upper);
      this.lower[leg.from].setMatrixAt(at, lower);
    });
  }

  /** Where the two parts of a leg are. */
  private reach(leg: Leg, phase: number, strong: number): [THREE.Matrix4, THREE.Matrix4] {
    const { meta } = this;
    const [ahead, back] = legAt(leg, phase, strong);
    const [joint, bends] =
      leg.from === 'shoulder' ? [meta.shoulder, meta.knee] : [meta.hip, meta.hock];
    const upper = this.limb
      .makeRotationY(-ahead)
      .setPosition(joint[0], leg.side * joint[1], joint[2])
      .premultiply(this.place)
      .clone();
    const lower = this.step
      .makeRotationY(back)
      .setPosition(bends[0] - joint[0], 0, bends[2] - joint[2])
      .premultiply(upper)
      .clone();
    return [upper, lower];
  }

  /** How high the hoof of a leg is, when the body is where it would stand. */
  private hoof(leg: Leg, phase: number, strong: number): number {
    const [, lower] = this.reach(leg, phase, strong);
    const { knee, hock } = this.meta;
    return this.foot.set(0, 0, -(leg.from === 'shoulder' ? knee : hock)[2]).applyMatrix4(lower).z;
  }
}
