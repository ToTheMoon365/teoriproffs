// The people. The legs of the cyclist follow the pedals, and a foot comes down
// when the bicycle stands. A bicycle has no turn signals, so an arm shows the
// way. Those who walk set their feet where they have come.
import type { Turn } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { carrying, poses, Skeleton } from './bones';
import type { BikeMeta, BodyMeta, Model } from './models';
import { throwsShadow } from './shared';
import { drawing } from './signs';
import { Pile, looks, solidMesh, type Look } from './solid';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** What the bicycle, the clothes and the faces are made of, beside what the vehicles have. */
const own: Readonly<Record<string, Look>> = {
  jacket: { colour: '#e2682c', rough: 0.82 },
  scarf: { colour: '#f0d9a8', rough: 0.95 },
  trousers: { colour: '#33415a', rough: 0.88 },
  skin: { colour: '#e0ac8a', rough: 0.55 },
  lips: { colour: '#bb6a5c', rough: 0.5 },
  hair: { colour: '#4a3223', rough: 0.62 },
  white: { colour: '#f6f3ee', rough: 0.25 },
  iris: { colour: '#33241a', rough: 0.12 },
  lash: { colour: '#241610', rough: 0.7 },
  hat: { colour: '#d8453b', rough: 0.95 },
  pompom: { colour: '#fff4e6', rough: 1 },
  pack: { colour: '#2f8f83', rough: 0.7 },
  shoe: { colour: '#e9e6df', rough: 0.55 },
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
/** What has the colour of something else, only darker: the cuffs, the seams and the straps. */
const darker: Readonly<Record<string, readonly [of: string, share: number]>> = {
  edge: ['jacket', 0.62],
  dark: ['jacket', 0.24],
  strap: ['pack', 0.5],
};
/** The clothes of somebody, when they are not those of the cyclist. */
export type Clothes = Readonly<Record<string, string>>;
function lookOf(material: string, clothes: Clothes = {}): Look {
  const [of, share] = darker[material] ?? [];
  if (of !== undefined && clothes[material] === undefined) {
    const look = lookOf(of, clothes);
    const colour = new THREE.Color(look.colour).multiplyScalar(share!);
    return { ...look, colour: `#${colour.getHexString()}` };
  }
  const look = own[material] ?? looks[material]!;
  const colour = clothes[material];
  return colour === undefined ? look : { ...look, colour };
}
/** The shadow of what is drawn at many places at once, for which three has a program of its own. */
const dark = new THREE.MeshDepthMaterial();
dark.onBeforeCompile = (shader) => {
  shader.uniforms.poses = poses;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${carrying.head}`)
    .replace(
      '#include <begin_vertex>',
      `vec3 moved = position;\n${carrying.move()}\nvec3 transformed = moved;`,
    );
};

/** Something that throws a shadow, at each place that it has. */
function drawn(shape: THREE.BufferGeometry, places = 1): THREE.InstancedMesh {
  const mesh = throwsShadow(solidMesh(shape, places));
  mesh.customDepthMaterial = dark;
  // Its places change with every picture.
  mesh.frustumCulled = false;
  return mesh;
}
export const thing = (pile: Pile, places = 1): THREE.InstancedMesh => drawn(pile.shape(), places);

const across = V();
const aside = V();
const along = V();
const axes = new THREE.Matrix4();
/** How a limb is turned that reaches from one joint to the next, with its front towards `ahead`. */
function reaching(
  from: THREE.Vector3,
  to: THREE.Vector3,
  ahead: THREE.Vector3,
  into: THREE.Quaternion,
): THREE.Quaternion {
  along.subVectors(from, to).normalize();
  aside.crossVectors(along, ahead).normalize();
  across.crossVectors(aside, along);
  return into.setFromRotationMatrix(axes.makeBasis(across, aside, along));
}

const reach = V();
/** Where the knee or the elbow is between two ends, bent towards `pole`. `out` gets the way that it points. */
function bend(
  from: THREE.Vector3,
  to: THREE.Vector3,
  [upper, lower]: readonly [number, number],
  pole: THREE.Vector3,
  joint: THREE.Vector3,
  out: THREE.Vector3,
): void {
  reach.subVectors(to, from);
  const far = Math.min(reach.length(), (upper + lower) * 0.9995);
  const on = (upper * upper - lower * lower + far * far) / (2 * far);
  const off = Math.sqrt(Math.max(upper * upper - on * on, 0));
  reach.normalize();
  out.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
  joint.copy(from).addScaledVector(reach, on).addScaledVector(out, off);
}

/** Two of the same, first the left one. */
export type Pair<What> = [What, What];
/** How something is turned, in radians: to the left, ahead, and down on the right side. */
export type Turned = [left: number, ahead: number, down: number];
/** An arm that hangs from its shoulder: how far ahead it swings, how much its elbow is bent, and how far it is out from the body. */
interface Hanging {
  readonly swing: number;
  readonly bend: number;
  readonly out: number;
}
/** An arm whose hand holds something: where the wrist is, and which way the elbow, the thumb and the fingers point. */
interface Holding {
  readonly hand: THREE.Vector3;
  readonly elbow: THREE.Vector3;
  readonly thumb: THREE.Vector3;
  readonly fingers?: THREE.Vector3;
  /** Whether all that goes along with the chest, where somebody of one shape stands upright. */
  readonly onChest?: boolean;
}
export type Arm = Hanging | Holding;

/** How somebody holds themselves, from the ground under them. */
export interface Posture {
  /** The middle between the joints of the hips. */
  readonly hips: THREE.Vector3;
  readonly pelvis: Turned;
  readonly chest: Turned;
  readonly head: Turned;
  /** How the hair hangs that is tied behind the head, beside how the head is turned. */
  readonly tail: Turned;
  /** The ankles, and how far the heels and the toes point down, in radians. */
  readonly feet: Pair<THREE.Vector3>;
  readonly heels: Pair<number>;
  readonly toes: Pair<number>;
  readonly arms: Pair<Arm>;
}

/** A body, and what sets it. */
export interface Person {
  readonly object: THREE.Object3D;
  readonly pose: (to: Posture) => void;
}

const angles = new THREE.Euler();
const turnedBy = ([left, ahead, down]: Turned, into: THREE.Quaternion): THREE.Quaternion =>
  into.setFromEuler(angles.set(down, ahead, left, 'ZYX'));

/** The one shape of a body, in some clothes, with the bones that carry each of its points. */
function shapeOf(model: Model<BodyMeta>, line: number, clothes?: Clothes): THREE.BufferGeometry {
  const pile = new Pile();
  for (const { geometry, material } of model.parts) pile.add(geometry, lookOf(material, clothes));
  const shape = pile.shape();
  for (const name of ['bones', 'holds'] as const) {
    const all = new Uint8Array(shape.getAttribute('position').count * 4);
    let first = 0;
    for (const { geometry } of model.parts) {
      const { array } = geometry.getAttribute(name);
      all.set(array, first);
      first += array.length;
    }
    shape.setAttribute(name, new THREE.BufferAttribute(all, 4, name === 'holds'));
  }
  shape.setAttribute('line', new THREE.InstancedBufferAttribute(Float32Array.of(line), 1));
  return shape;
}

const forwards = V(1, 0, 0);
/** The bones of a side, as the kit of the mockups numbers them: the left ones, and the right ones one farther on. */
const [upperArm, foreArm, handBone, thigh, shin, footBone, toeBone] = [4, 6, 8, 10, 12, 14, 16];

/** The body of somebody, in some clothes. */
export function person(model: Model<BodyMeta>, clothes?: Clothes): Person {
  const { meta } = model;
  const bones = new Skeleton();
  const object = drawn(shapeOf(model, bones.line, clothes));
  const [waist, skull, tie] = [V(...meta.waist), V(...meta.skull), V(...meta.tail)];
  const middle = V(meta.hip[0], 0, meta.hip[2]);
  const q = () => new THREE.Quaternion();
  const sides = ([1, -1] as const).map((side, index) => {
    const at = ([x, y, z]: BodyMeta['hip']): THREE.Vector3 => V(x, side * y, z);
    const [hip, knee, ankle, ball] = [meta.hip, meta.knee, meta.ankle, meta.ball].map(at);
    const [shoulder, elbow, wrist] = [meta.shoulder, meta.elbow, meta.wrist].map(at);
    const back = (from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion =>
      reaching(from, to, forwards, q()).invert();
    return {
      side,
      index: index as 0 | 1,
      rest: {
        hip: hip!,
        knee: knee!,
        ankle: ankle!,
        ball: ball!,
        shoulder: shoulder!,
        elbow: elbow!,
        wrist: wrist!,
      },
      // What takes each limb out of the way in which it was made.
      back: {
        thigh: back(hip!, knee!),
        shin: back(knee!, ankle!),
        upper: back(shoulder!, elbow!),
        fore: back(elbow!, wrist!),
      },
      legs: [hip!.distanceTo(knee!), knee!.distanceTo(ankle!)] as const,
      arms: [shoulder!.distanceTo(elbow!), elbow!.distanceTo(wrist!)] as const,
      kneesOut: V(1, side * 0.1, 0),
    };
  });
  const [ofHips, ofChest, ofHead, turned] = [q(), q(), q(), q()];
  const [waistAt, skullAt, spot, from, joint, end, out, thumb] = Array.from({ length: 8 }, () =>
    V(),
  );
  /** Turns a limb that was made in one way so that it reaches from one joint to the next. */
  const turn = (a: THREE.Vector3, b: THREE.Vector3, ahead: THREE.Vector3, back: THREE.Quaternion) =>
    reaching(a, b, ahead, turned).multiply(back);
  const upper = V();
  const fore = V();
  return {
    object,
    pose({ hips, pelvis, chest, head, tail, feet, heels, toes, arms }) {
      bones.set(0, turnedBy(pelvis, ofHips), middle, hips);
      waistAt!.subVectors(waist, middle).applyQuaternion(ofHips).add(hips);
      bones.set(1, turnedBy(chest, ofChest), waist, waistAt!);
      skullAt!.subVectors(skull, waist).applyQuaternion(ofChest).add(waistAt!);
      bones.set(2, turnedBy(head, ofHead), skull, skullAt!);
      spot!.subVectors(tie, skull).applyQuaternion(ofHead).add(skullAt!);
      bones.set(3, turnedBy(tail, turned).premultiply(ofHead), tie, spot!);
      for (const { side, index, rest, back, legs, arms: lengths, kneesOut } of sides) {
        const foot = feet[index];
        from!.subVectors(rest.hip, middle).applyQuaternion(ofHips).add(hips);
        bend(from!, foot, legs, kneesOut, joint!, out!);
        bones.set(thigh + index, turn(from!, joint!, out!, back.thigh), rest.hip, from!);
        bones.set(shin + index, turn(joint!, foot, out!, back.shin), rest.knee, joint!);
        turnedBy([0, heels[index], 0], turned);
        bones.set(footBone + index, turned, rest.ankle, foot);
        spot!.subVectors(rest.ball, rest.ankle).applyQuaternion(turned).add(foot);
        bones.set(toeBone + index, turnedBy([0, toes[index], 0], turned), rest.ball, spot!);

        const arm = arms[index];
        from!.subVectors(rest.shoulder, waist).applyQuaternion(ofChest).add(waistAt!);
        if ('swing' in arm) {
          // It hangs from the shoulder, and the hand comes a little in front of the body.
          const { swing, bend: bent, out: aside } = arm;
          const inwards = aside - 0.3 * bent;
          upper.set(
            Math.sin(swing) * Math.cos(aside),
            side * Math.sin(aside),
            -Math.cos(swing) * Math.cos(aside),
          );
          fore.set(
            Math.sin(swing + bent) * Math.cos(inwards),
            side * Math.sin(inwards),
            -Math.cos(swing + bent) * Math.cos(inwards),
          );
          joint!.copy(upper.applyQuaternion(ofChest)).multiplyScalar(lengths[0]).add(from!);
          end!.copy(fore.applyQuaternion(ofChest)).multiplyScalar(lengths[1]).add(joint!);
          out!.set(-Math.cos(swing), 0, -Math.sin(swing)).applyQuaternion(ofChest);
          thumb!.copy(out!).negate();
        } else {
          end!.copy(arm.hand);
          spot!.copy(arm.elbow);
          thumb!.copy(arm.thumb);
          if (arm.onChest === true) {
            end!.sub(waist).applyQuaternion(ofChest).add(waistAt!);
            spot!.applyQuaternion(ofChest);
            thumb!.applyQuaternion(ofChest);
          }
          bend(from!, end!, lengths, spot!, joint!, out!);
        }
        // The front of an arm is where its elbow does not point.
        out!.negate();
        bones.set(upperArm + index, turn(from!, joint!, out!, back.upper), rest.shoulder, from!);
        bones.set(foreArm + index, turn(joint!, end!, out!, back.fore), rest.elbow, joint!);
        const fingers = 'fingers' in arm ? arm.fingers : undefined;
        if (fingers !== undefined) joint!.copy(end!).sub(fingers);
        bones.set(handBone + index, turn(joint!, end!, thumb!, back.fore), rest.wrist, end!);
      }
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

  const { k } = rider.meta;
  const holds = ([1, -1] as const).map((side) => ({
    hand: V(),
    elbow: V(),
    thumb: V(),
    fingers: V(),
    // On the handlebars, and out to the side when that arm shows the way.
    bars: {
      hand: V(0.165, side * 0.262, 1.112),
      elbow: V(-0.4, side * 0.75, -1),
      thumb: V(0.1, -side, 0.1),
      fingers: V(0.88, side * 0.06, -0.47),
    },
    shows: {
      hand: V(-0.02, side * 0.72, 1.53),
      elbow: V(-0.6, side * 0.1, -1),
      thumb: V(1, 0, 0.25),
      fingers: V(0.06, side, -0.02),
    },
  }));
  const posture: Posture = {
    hips: V(),
    pelvis: [0, 0, 0],
    chest: [0, 0, 0],
    head: [0, 0, 0],
    tail: [0, 0, 0],
    feet: [V(), V()],
    heels: [0, 0],
    toes: [0, 0],
    arms: [holds[0]!, holds[1]!],
  };
  const [ball, up] = [0.105 * k, 0.065 * k];
  const saddle = V(-0.262, 0, 1.068);
  // Who waits stands over the bicycle with the right foot on the ground.
  const over = V(0.015, -0.05, 0.945);
  const ground = V(0.01, -0.25, 0.085 * k);
  const place = new THREE.Matrix4();
  const ride = ({ metres, stands, signal, out, left }: Riding): void => {
    const spin = metres / 0.364;
    axles.forEach(([x], index) => {
      place.makeRotationY(spin).setPosition(x, 0, hubs);
      wheel.setMatrixAt(index, place);
      disc.setMatrixAt(index, place);
    });
    // The pedals come to rest with the left one up ahead, ready to set off.
    const turns = spin * 0.42;
    const rest = 2 * Math.PI * Math.round((turns + 0.5) / (2 * Math.PI)) - 0.5;
    const angle = THREE.MathUtils.lerp(turns, rest, stands);
    crank.rotation.y = angle;
    ([1, -1] as const).forEach((side, index) => {
      const x = crankAt + Math.cos(angle) * crankLong * side;
      const z = crankHigh - Math.sin(angle) * crankLong * side;
      pedal.setMatrixAt(index, place.makeTranslation(x, side * 0.105, z));
      // The ball of the foot is on the pedal, and the heel comes up as the pedal goes down.
      const heel = 0.16 + 0.2 * Math.sin(angle) * side;
      const [c, s] = [Math.cos(heel), Math.sin(heel)];
      posture.feet[index]!.set(x - ball * c + up * s, side * 0.115, z + 0.034 + ball * s + up * c);
      posture.heels[index] = heel;
      posture.toes[index] = heel * 0.4;
    });
    for (const mesh of [wheel, disc, pedal]) mesh.instanceMatrix.needsUpdate = true;
    posture.feet[1].lerp(ground, stands);
    posture.heels[1] *= 1 - stands;
    posture.toes[1] *= 1 - stands;
    leans.rotation.x = stands * 0.06 - left;
    const rolls = Math.sin(angle) * (1 - stands);
    posture.hips.lerpVectors(saddle, over, stands);
    posture.pelvis[1] = 0.3 - 0.22 * stands;
    posture.pelvis[2] = 0.03 * rolls;
    posture.chest[1] = 0.44 - 0.2 * stands;
    posture.chest[2] = -0.02 * rolls;
    posture.head[1] = 0.04;
    (['left', 'right'] as const).forEach((side, index) => {
      const { bars, shows, ...arm } = holds[index]!;
      for (const part of ['hand', 'elbow', 'thumb', 'fingers'] as const)
        arm[part].lerpVectors(bars[part], shows[part], signal === side ? out : 0);
    });
    body.pose(posture);
  };
  ride({ metres: 0, stands: 1, signal: 'straight', out: 0, left: 0 });
  return { object, ride };
}
