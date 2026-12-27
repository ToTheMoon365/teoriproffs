// The people. The legs of the cyclist follow the pedals, and a foot comes down
// when the bicycle stands. A bicycle has no turn signals, so an arm shows the
// way. Those who walk set their feet where they have come.
import type { Turn } from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { BikeMeta, BodyMeta, Model } from './models';
import { throwsShadow } from './shared';
import { drawing } from './signs';
import { Pile, looks, solidMesh, type Look } from './solid';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** What the bicycle and the clothes are made of, beside what the vehicles have. */
const own: Readonly<Record<string, Look>> = {
  jacket: { colour: '#e2682c', rough: 0.78 },
  trousers: { colour: '#33415a', rough: 0.85 },
  skin: { colour: '#e0ac8a', rough: 0.55 },
  hair: { colour: '#4a3223', rough: 0.7 },
  eye: { colour: '#17120f', rough: 0.2 },
  hat: { colour: '#c23b3b', rough: 0.95 },
  pack: { colour: '#2f8f83', rough: 0.7 },
  shoe: { colour: '#e9e6df', rough: 0.6 },
  sole: { colour: '#3a3a3a', rough: 0.9 },
  helmet: { colour: '#e9eef2', rough: 0.3 },
  vest: { colour: '#d8f03a', rough: 0.6, glow: 0.11 },
  frame: { colour: '#1f9d86', rough: 0.3, metal: 0.2 },
  grip: { colour: '#1b1c1e', rough: 0.9 },
  saddle: { colour: '#3b2a20', rough: 0.6 },
  lampwhite: { colour: '#ffffff', rough: 1, glow: 0.55, bare: true },
  lampred: { colour: '#c01818', rough: 1, glow: 0.9, bare: true },
  tyre: { colour: '#1a1a1b', rough: 0.9, bare: true },
  alloy: { colour: '#c7ccd1', rough: 0.3, metal: 0.9, bare: true },
};
/** The clothes of somebody, when they are not those of the cyclist. */
export type Clothes = Readonly<Record<string, string>>;
const lookOf = (material: string, clothes: Clothes = {}): Look => {
  const look = own[material] ?? looks[material]!;
  const colour = clothes[material];
  return colour === undefined ? look : { ...look, colour };
};
/** The shadow of what is drawn at many places at once, for which three has a program of its own. */
const dark = new THREE.MeshDepthMaterial();

/** Something that throws a shadow, at each place that it has. */
export function thing(pile: Pile, places = 1): THREE.InstancedMesh {
  const mesh = throwsShadow(solidMesh(pile.shape(), places));
  mesh.customDepthMaterial = dark;
  // Its places change with every picture.
  mesh.frustumCulled = false;
  return mesh;
}

const across = V();
const aside = V();
const along = V();
const turned = new THREE.Matrix4();
/** Turns a limb that hangs down so that it reaches from one point to another, with its front towards `ahead`. */
function aim(limb: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, ahead: THREE.Vector3) {
  limb.position.copy(from);
  along.subVectors(from, to).normalize();
  aside.crossVectors(along, ahead).normalize();
  across.crossVectors(aside, along);
  limb.quaternion.setFromRotationMatrix(turned.makeBasis(across, aside, along));
}

const reach = V();
const outwards = V();
/** Where the knee or the elbow is between two ends, bent towards `pole`. */
function bend(
  from: THREE.Vector3,
  to: THREE.Vector3,
  upper: number,
  lower: number,
  pole: THREE.Vector3,
  joint: THREE.Vector3,
): THREE.Vector3 {
  reach.subVectors(to, from);
  const far = Math.min(reach.length(), (upper + lower) * 0.9995);
  const on = (upper * upper - lower * lower + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(upper * upper - on * on, 0));
  reach.normalize();
  outwards.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
  return joint.copy(from).addScaledVector(reach, on).addScaledVector(outwards, out);
}

/** Where the body is: the hips, how much the back leans, and the feet and the hands, first the left one. */
interface Posture {
  readonly hips: THREE.Vector3;
  readonly lean: number;
  readonly feet: readonly [THREE.Vector3, THREE.Vector3];
  readonly pitch: readonly [number, number];
  readonly hands: readonly [THREE.Vector3, THREE.Vector3];
  /** How far the head is turned to the left, and the shoulders, in radians. */
  readonly head?: number;
  readonly turn?: number;
  /** Which way the elbows point: back, to the side and up. On the handlebars that is down and out. */
  readonly elbows?: readonly [back: number, out: number, up: number];
}

/** A body, and what sets it. */
export interface Person {
  readonly object: THREE.Group;
  readonly pose: (to: Posture) => void;
}
/** Where the elbows of somebody point who holds the handlebars. */
const onTheBars = [-0.3, 0.75, -1] as const;

/** The body of somebody, in some clothes. */
export function person(model: Model<BodyMeta>, clothes?: Clothes): Person {
  const { meta } = model;
  const piled = (name: string): Pile => {
    const pile = new Pile();
    for (const part of model.parts) {
      if (part.piece !== name) continue;
      // The arm of the cyclist that shows the way has to be seen from far away.
      const bright = clothes === undefined && name === 'fore' && part.material === 'jacket';
      pile.add(part.geometry, lookOf(bright ? 'vest' : part.material, clothes));
    }
    return pile;
  };
  const object = new THREE.Group();
  const torso = thing(piled('torso'));
  const head = thing(piled('head'));
  head.position.z = meta.neck;
  torso.add(head);
  object.add(torso);
  // A left limb and its right one are the same shape at two places.
  const limbs = (['thigh', 'shin', 'foot', 'upper', 'fore'] as const).map((name) => {
    const mesh = thing(piled(name), 2);
    object.add(mesh);
    return { name, mesh };
  });
  const sides = ([1, -1] as const).map((side) => ({
    side,
    thigh: new THREE.Object3D(),
    shin: new THREE.Object3D(),
    foot: new THREE.Object3D(),
    upper: new THREE.Object3D(),
    fore: new THREE.Object3D(),
  }));
  const [hip, knee, shoulder, elbow] = [V(), V(), V(), V()];
  const ahead = { leg: V(1, 0, 0.001), upper: V(1, 0, 0.2), fore: V(1, 0, 0.4) };
  return {
    object,
    pose({ hips, lean, feet, pitch, hands, head: looks = 0, turn = 0, elbows = onTheBars }) {
      torso.position.copy(hips);
      torso.rotation.set(0, lean, turn, 'ZYX');
      head.rotation.set(0, 0.05 - lean * 0.75, looks - turn, 'ZYX');
      torso.updateMatrix();
      sides.forEach((limb, index) => {
        const { side } = limb;
        const [foot, hand] = [feet[index]!, hands[index]!];
        hip.set(hips.x, hips.y + side * meta.hip, hips.z);
        bend(hip, foot, meta.thigh, meta.shin, V(1, side * 0.08, 0.2), knee);
        aim(limb.thigh, hip, knee, ahead.leg);
        aim(limb.shin, knee, foot, ahead.leg);
        limb.foot.position.copy(foot);
        limb.foot.rotation.set(0, pitch[index]!, 0);
        const [x, y, z] = meta.shoulder;
        shoulder.set(x, side * y, z).applyMatrix4(torso.matrix);
        const [back, out, up] = elbows;
        bend(shoulder, hand, meta.upper, meta.fore, V(back, side * out, up), elbow);
        aim(limb.upper, shoulder, elbow, ahead.upper);
        aim(limb.fore, elbow, hand, ahead.fore);
        for (const { name, mesh } of limbs) {
          limb[name].updateMatrix();
          mesh.setMatrixAt(index, limb[name].matrix);
          mesh.instanceMatrix.needsUpdate = true;
        }
      });
    },
  };
}

/** The spokes of a wheel, in one picture. */
function spokes(): THREE.Texture {
  const [context, texture] = drawing(512, 512);
  context.translate(256, 256);
  context.lineCap = 'round';
  context.strokeStyle = '#eef1f4';
  context.lineWidth = 2.1;
  for (let index = 0; index < 28; index += 1) {
    const rim = (2 * Math.PI * index) / 28;
    const hub = rim + (index % 2 === 0 ? -0.55 : 0.55);
    context.beginPath();
    context.moveTo(Math.cos(hub) * 13, Math.sin(hub) * 13);
    context.lineTo(Math.cos(rim) * 250, Math.sin(rim) * 250);
    context.stroke();
  }
  return texture;
}

/** How a cyclist is at one moment. */
interface Riding {
  /** How far the bicycle has come, in metres. */
  readonly metres: number;
  /** How much it stands: 1 is still, with a foot on the ground. */
  readonly stands: number;
  /** Where an arm points, and how far out it is, from 0 to 1. */
  readonly signal: Turn;
  readonly out: number;
  /** How much the bicycle leans to the left in a bend, in radians. */
  readonly left: number;
}

export interface Cyclist {
  readonly object: THREE.Group;
  /** Sets the wheels, the pedals, the legs and the arms. */
  readonly ride: (now: Riding) => void;
}

export function cyclist(bike: Model<BikeMeta>, rider: Model<BodyMeta>): Cyclist {
  const object = new THREE.Group();
  const leans = new THREE.Group();
  object.add(leans);
  const { wheels: axles, hubs, crank: pedalling } = bike.meta;
  const spoked = new THREE.MeshStandardMaterial({
    map: spokes(),
    transparent: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    roughness: 0.4,
    metalness: 0.6,
    depthWrite: false,
  });
  const [frame, cranks, wheels] = [new Pile(), new Pile(), new Pile()];
  for (const { geometry, material, wheel, crank, both } of bike.parts) {
    const pile = wheel !== undefined ? wheels : crank !== undefined ? cranks : frame;
    pile[both === undefined ? 'add' : 'addThin'](geometry, lookOf(material));
  }
  const still = thing(frame);
  const [crankAt, crankHigh, crankLong] = pedalling;
  const crank = cranks.mesh();
  crank.position.set(crankAt, 0, crankHigh);
  const wheel = thing(wheels, axles.length);
  const disc = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.318, 40).rotateX(Math.PI / 2),
    spoked,
    axles.length,
  );
  disc.frustumCulled = false;
  const pedal = thing(new Pile().add(new THREE.BoxGeometry(0.09, 0.09, 0.02), own.grip!), 2);
  leans.add(still, crank, wheel, disc, pedal);
  const body = person(rider);
  leans.add(body.object);

  const posture = {
    hips: V(),
    lean: 0.36,
    feet: [V(), V()] as const,
    pitch: [0.05, 0.05] as [number, number],
    hands: [V(), V()] as const,
  };
  /** Where a hand is on the handlebars, and where it is when that arm shows the way: first the left one. */
  const holds = [V(0.225, 0.268, 1.082), V(0.225, -0.268, 1.082)] as const;
  const shows = [V(-0.02, 0.86, 1.52), V(-0.02, -0.86, 1.52)] as const;
  const ground = V(-0.02, -0.3, 0.075);
  const place = new THREE.Matrix4();
  const ride = ({ metres, stands, signal, out, left }: Riding): void => {
    const spin = metres / 0.364;
    axles.forEach(([x], index) => {
      place.makeRotationY(spin).setPosition(x, 0, hubs);
      wheel.setMatrixAt(index, place);
      disc.setMatrixAt(index, place);
    });
    const angle = stands > 0.5 ? -0.5 : spin * 0.42;
    crank.rotation.y = angle;
    ([1, -1] as const).forEach((side, index) => {
      const x = crankAt + Math.cos(angle) * crankLong * side;
      const z = crankHigh - Math.sin(angle) * crankLong * side;
      pedal.setMatrixAt(index, place.makeTranslation(x, side * 0.105, z));
      posture.feet[index]!.set(x - 0.045, side * 0.11, z + 0.085);
    });
    for (const mesh of [wheel, disc, pedal]) mesh.instanceMatrix.needsUpdate = true;
    // The right foot goes to the ground.
    posture.feet[1].lerp(ground, stands);
    posture.pitch[1] = stands > 0 ? 0 : 0.05;
    leans.rotation.x = stands * 0.07 - left;
    const bob = Math.sin(angle * 2) * 0.004 * (1 - stands);
    posture.hips.set(-0.265 + stands * 0.03, 0, 1.075 + bob - stands * 0.02);
    (['left', 'right'] as const).forEach((side, index) => {
      posture.hands[index]!.lerpVectors(holds[index]!, shows[index]!, signal === side ? out : 0);
    });
    body.pose(posture);
  };
  ride({ metres: 0, stands: 1, signal: 'straight', out: 0, left: 0 });
  return { object, ride };
}
