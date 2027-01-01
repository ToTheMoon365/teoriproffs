// Everyone who takes part, drawn where the traffic says that they are, with the
// lamps that shine.
import {
  clamp,
  learner,
  poseOf,
  showsBrakes,
  smooth,
  type Colour,
  type Form,
  type Moment,
  type Pose,
  type RoadUserKind,
  type Turn,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { Act, Cast } from './act';
import type { Lean } from './camera';
import { blinks } from './blinks';
import type { Beam } from './lamps';
import type { Models } from './models';
import { cyclist, type Cyclist } from './people';
import { taxiSign } from './signs';
import { Spring } from './springs';
import { Vehicle } from './vehicles';
import { OnFoot } from './walkers';

type Driven = Exclude<RoadUserKind, 'bike' | 'walker'>;
/** What each vehicle looks like: as its kind does, or in a form of its own. */
type Shape = Driven | Form;
const shapeOf = ({ kind, form }: Pick<Cast, 'kind' | 'form'>): Shape => form ?? (kind as Driven);
type Spot = readonly [ahead: number, aside: number, high: number];

/** Where the lamps of each one are, on one of its sides. */
const lamps: Readonly<Record<Shape, Readonly<Record<'front' | 'back' | 'side', Spot>>>> = (() => {
  const car = {
    front: [2.12, 0.73, 0.69],
    back: [-2.24, 0.66, 0.93],
    side: [0.76, 1.14, 1.07],
  } as const;
  return {
    car,
    taxi: car,
    bus: { front: [5.9, 1.05, 0.74], back: [-6.02, 1.1, 1.1], side: [4, 1.33, 1] },
    truck: { front: [4.32, 1.02, 0.74], back: [-4.38, 1.02, 0.62], side: [3.9, 1.32, 1] },
    tractor: { front: [2, 0.22, 1.42], back: [-1.97, 1.02, 1.36], side: [0.44, 1.05, 2.04] },
    aTractor: car,
  };
})();
/** How far a cyclist has come from the line when the arm that shows the way is back, in metres. */
const armBack = 3;
/** Where the driver of each one sits. */
const seats: Readonly<Record<Shape, readonly [x: number, y: number, z: number]>> = {
  car: [-0.13, 0.36, 0.43],
  taxi: [-0.13, 0.36, 0.43],
  bus: [4.62, 0.6, 1.02],
  truck: [2.98, 0.62, 1.42],
  tractor: [-0.7, 0, 1.57],
  aTractor: [-0.13, 0.36, 0.43],
};
/** The springs under a body: how fast they swing, and how far they give way for each m/s², ahead and to the side, in radians. */
const soft = { beat: 8.5, ahead: 0.011, aside: 0.012 };
const heavy = { beat: 5.6, ahead: 0.012, aside: 0.016 };
const springs: Readonly<Record<RoadUserKind, typeof soft>> = {
  car: soft,
  taxi: soft,
  bus: heavy,
  truck: heavy,
  // A cyclist leans into the bend, as much as holds against it.
  bike: { beat: 7, ahead: 0, aside: 1 / 9.81 },
  walker: { beat: 7, ahead: 0, aside: 0 },
};
/** How far somebody who stands at the kerb turns the head to the side from which the cars come, in radians, and how fast one walks who looks ahead again, in m/s. */
const lookout = { turn: 0.55, until: 0.9 };

/** The learner's car is blue, and nobody else's is. */
const own = '#5a97cf';
const coats = {
  taxi: '#f0b61a',
  bus: '#f1efe8',
  truck: '#c4502f',
  tractor: '#b5301f',
  aTractor: own,
};
/** What is red and yellow on the white town bus, which looks as the one of the theory book. */
const busStripes = { second: '#e0262b', third: '#ffb81f' } as const;
/** The cars that the texts call by their colours. Where they do not, a car is white. */
const cars: Readonly<Record<Colour, string>> = {
  white: '#dfe2e4',
  red: '#b3281e',
  green: '#4f7a5b',
  dark: '#33383f',
  silver: '#a9b0b6',
  sand: '#c9b48a',
  brown: '#5e4334',
};

/** The colour of a vehicle. */
export const paintOf = ({
  id,
  kind,
  colour = 'white',
  form,
}: Pick<Cast, 'id' | 'kind' | 'colour' | 'form'>): string =>
  id === learner
    ? own
    : kind === 'car' || kind === 'bike' || kind === 'walker'
      ? cars[colour]
      : coats[form ?? kind];

const tone = (colour: string) => new THREE.Color(colour).toArray() as [number, number, number];
const amber = tone('#ff9a1f');
const red = tone('#ff1c12');
const white = tone('#fff3d6');

/** The least that a turn signal takes up for each metre that it is wide, as a part of the height of the picture: 15 dp on a phone for the one in front. */
const leastSignal = 0.028;

/** The colours of the lamps that shine. */
export const tones = { amber, red, white } as const;

/** The lamps that shine: the turn signals, the brake lights and the head lamps of everyone, drawn at once. */
export class Glow {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly at: THREE.BufferAttribute;
  private readonly wide: THREE.BufferAttribute;
  private readonly tint: THREE.BufferAttribute;
  private readonly most: number;
  private count = 0;

  constructor(most = 176) {
    this.most = most;
    const shape = new THREE.BufferGeometry();
    const room = (name: string, size: number): THREE.BufferAttribute => {
      const attribute = new THREE.BufferAttribute(new Float32Array(most * size), size);
      shape.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
      return attribute;
    };
    this.at = room('position', 3);
    this.wide = room('wide', 2);
    this.tint = room('tint', 4);
    const high = { value: 1 };
    const material = new THREE.ShaderMaterial({
      uniforms: { high },
      // A lamp is a core with a soft light round it. That of a turn signal is never
      // smaller than `wide.y` of the picture, and it covers what is behind it, because
      // light alone is not seen on a pale car in the sun.
      vertexShader: `attribute vec2 wide; attribute vec4 tint; varying vec4 vTint; varying vec2 vLamp; uniform float high;
void main() { vTint = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; float real = wide.x * high * 0.5 * projectionMatrix[1][1] / max(-p.z, 0.05), least = wide.y * high, size = max(real, least); gl_PointSize = size; vLamp = vec2(max(real * 0.22, least * 0.46) / size, least > 0.0 ? 0.92 : 0.0); }`,
      fragmentShader: `varying vec4 vTint; varying vec2 vLamp;
float soft(float a, float b, float x) { return clamp((x - a) / (b - a), 0.0, 1.0); }
void main() { float d = length(gl_PointCoord - 0.5) * 2.0, core = vLamp.x, mid = mix(core, 1.0, 0.36), edge = vLamp.y > 0.0 ? 1.0 : 0.75, a = d < core ? mix(1.0, edge, d / core) : d < mid ? mix(edge, 0.2, soft(core, mid, d)) : mix(0.2, 0.0, soft(mid, 1.0, d)); gl_FragColor = vec4(mix(vTint.rgb, vec3(1.0, 0.72, 0.3), vLamp.y * 0.6 * soft(core, 0.0, d)), 1.0);
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb, vLamp.y) * a * vTint.a; }`,
      // The colour is already multiplied by its strength, so that a lamp can cover or only add light.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(shape, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    // The mirror draws a smaller picture than the screen, and the dots follow its height.
    this.points.onBeforeRender = (renderer) => {
      high.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
      material.uniformsNeedUpdate = true;
    };
  }

  put(x: number, y: number, z: number, wide: number, colour: typeof amber, strength: number): void {
    if (this.count >= this.most) return;
    this.at.setXYZ(this.count, x, y, z);
    this.wide.setXY(this.count, wide, colour === amber ? wide * leastSignal : 0);
    this.tint.setXYZW(this.count, ...colour, strength);
    this.count += 1;
  }

  /** Shows those that were put there since the last time. */
  done(): void {
    this.points.geometry.setDrawRange(0, this.count);
    this.points.visible = this.count > 0;
    for (const attribute of [this.at, this.wide, this.tint]) attribute.needsUpdate = true;
    this.count = 0;
  }
}

/** What someone looks like, which stays from one situation to the next. */
interface Figure {
  readonly object: THREE.Object3D;
  readonly vehicle: Vehicle | null;
  readonly cyclist: Cyclist | null;
  readonly walker?: OnFoot;
}

/** Someone who takes part, and where they are. */
export interface Actor {
  readonly mover: Cast;
  readonly figure: Figure;
  pose: Pose;
  moment: Moment;
  /** How the body leans on its springs. */
  readonly lean: Sway;
}

/** A body on its springs. It gives way when its vehicle pulls away, brakes or turns, and swings back. */
class Sway implements Lean {
  private readonly nose: Spring;
  private readonly side: Spring;
  private readonly gives: typeof soft;

  constructor(kind: RoadUserKind) {
    this.gives = springs[kind];
    const damped = kind === 'bike' ? 1 : 0.36;
    this.nose = new Spring(this.gives.beat, damped);
    this.side = new Spring(this.gives.beat, damped);
  }

  get pitch(): number {
    return this.nose.at;
  }

  get roll(): number {
    return this.side.at;
  }

  rest(): void {
    this.nose.rest();
    this.side.rest();
  }

  /** Moves on by some seconds. `pull` is how the speed changes, and `bend` how much the way does. */
  step(seconds: number, { pull, speed }: Moment, bend: number): void {
    this.nose.step(seconds, clamp(pull, -5, 5) * this.gives.ahead);
    this.side.step(seconds, clamp(speed * speed * bend, -4, 4) * this.gives.aside);
  }
}

const waiting = (at: number): Moment => ({
  at,
  speed: 0,
  pull: 0,
  signal: 'straight',
  gone: false,
});

export class Actors {
  readonly object = new THREE.Group();
  /** Everyone in the order of the scene. */
  list: readonly Actor[] = [];
  private readonly glow = new Glow();
  private readonly figures = new Map<string, Figure>();
  private readonly models: Models;
  private readonly mirrors: THREE.Material;

  /** `mirrors` is what the mirrors on the doors of the learner's car show. */
  constructor(models: Models, mirrors: THREE.Material) {
    this.models = models;
    this.mirrors = mirrors;
    this.object.add(this.glow.points);
  }

  /** Says who takes part from now on. A figure that was made before comes back. */
  cast(movers: readonly Cast[]): void {
    for (const { figure } of this.list) figure.object.removeFromParent();
    const met = new Map<string, number>();
    this.list = movers.map((mover) => {
      const looks = [mover.form ?? mover.kind, mover.colour, mover.looks].join(' ');
      const kind = mover.id === learner ? `${learner} ${mover.form ?? ''}` : looks;
      const count = (met.get(kind) ?? 0) + 1;
      met.set(kind, count);
      const key = `${kind} ${String(count)}`;
      const figure = this.figures.get(key) ?? this.make(mover);
      this.figures.set(key, figure);
      this.object.add(figure.object);
      const lean = new Sway(mover.kind);
      return { mover, figure, pose: poseOf(mover, mover.at), moment: waiting(mover.at), lean };
    });
  }

  of(id: string): Actor | undefined {
    return this.list.find(({ mover }) => mover.id === id);
  }

  private make(one: Cast): Figure {
    const { models } = this;
    const { id, kind } = one;
    if (kind === 'bike') {
      const made = cyclist(models.bike, models.rider);
      return { object: made.object, vehicle: null, cyclist: made };
    }
    if (kind === 'walker') {
      const walker = new OnFoot(models, one.looks ?? 'woman');
      return { object: walker.object, vehicle: null, cyclist: null, walker };
    }
    const isOwn = id === learner;
    const looks = shapeOf(one);
    const shape = looks === 'taxi' || looks === 'aTractor' ? 'car' : looks;
    const vehicle = new Vehicle({
      near: models[shape],
      far: models[`${shape}Far`],
      driver: { near: models.driver, far: models.driverFar },
      seat: seats[looks],
      colour: paintOf(one),
      ...(kind === 'bus' && busStripes),
      ...(kind === 'taxi' && { roof: taxiSign() }),
      ...(looks === 'aTractor' && { isSlow: true }),
      ...(isOwn && { mirrors: this.mirrors }),
    });
    return { object: vehicle.object, vehicle, cyclist: null };
  }

  /** Shows as much of each one as one sees from there. Inside is the driver's seat of the learner's car. */
  detail(eye: THREE.Vector3, inside: boolean): void {
    for (const { mover, figure } of this.list) {
      const away = figure.object.position.distanceTo(eye);
      figure.vehicle?.detail(away, inside && mover.id === learner);
    }
  }

  /**
   * Shows everyone at a moment, so many seconds after the last one, or as a
   * still picture without any. `clock` is for what blinks, and `dark` lights the
   * lamps, from 0 to 1. Gives the head lamps, those of the learner first.
   */
  show(
    act: Act,
    { seconds, clock, dark }: { seconds: number; clock: number; dark: number },
  ): Beam[] {
    const beams: Beam[] = [];
    const lit = blinks(clock);
    this.list.forEach((actor, index) => {
      const moment = act.now[index]!;
      const { figure, lean } = actor;
      const own = actor.mover.id === learner;
      // Only the learner's car can take another way in the middle of its drive.
      const mover = own && act.way !== undefined ? { ...actor.mover, way: act.way } : actor.mover;
      const { object } = figure;
      // Who is back at the line at once stands still there.
      if (moment.at < actor.moment.at) lean.rest();
      else lean.step(seconds, moment, mover.way.at(moment.at).bend);
      actor.moment = moment;
      object.visible = !moment.gone;
      if (moment.gone) return;
      const steer = own ? act.steer?.() : undefined;
      const stands = poseOf(mover, moment.at, moment);
      const pose = (actor.pose = steer === undefined ? stands : { ...stands, steer });
      object.position.set(pose.x, pose.y, 0);
      object.rotation.set(0, 0, pose.angle);
      const { speed, signal, at } = moment;
      if (figure.walker) {
        const head = lookout.turn * (1 - smooth(0, lookout.until, speed));
        figure.walker.show({ ...pose, at, speed, head });
        return;
      }
      if (figure.cyclist) {
        figure.cyclist.ride({
          metres: at,
          stands: speed < 0.25 ? 1 - speed / 0.25 : 0,
          signal,
          // Both hands are back on the handlebars in the bend.
          out: 1 - smooth(0.4, armBack, at - mover.at),
          left: lean.roll,
        });
        return;
      }
      figure.vehicle?.roll(at, pose.steer);
      figure.vehicle?.lean(lean);
      this.light(
        shapeOf(mover),
        { ...pose, lean },
        {
          signal: (own ? (act.lit?.() ?? lit) : lit) ? signal : 'straight',
          brakes: showsBrakes(moment),
          dark,
          flashes: act.flashes?.(mover.id) === true,
        },
      );
      if (dark > 0) {
        const [ahead] = lamps[shapeOf(mover)].front;
        const beam: Beam = [
          pose.x + Math.cos(pose.angle) * ahead,
          pose.y + Math.sin(pose.angle) * ahead,
          0.68,
          1,
          pose.angle,
        ];
        if (own) beams.unshift(beam);
        else beams.push(beam);
      }
    });
    this.glow.done();
    return beams;
  }

  /** Lights the lamps of a vehicle. */
  private light(
    shape: Shape,
    { x, y, angle, lean }: Pose & { readonly lean: Lean },
    {
      signal,
      brakes,
      dark,
      flashes,
    }: { signal: Turn; brakes: boolean; dark: number; flashes: boolean },
  ): void {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const { front, back, side } = lamps[shape];
    const put = (
      [ahead, aside, high]: Spot,
      way: number,
      wide: number,
      colour: typeof amber,
      strength: number,
    ): void => {
      this.glow.put(
        x + ahead * cos - aside * way * sin,
        y + ahead * sin + aside * way * cos,
        high + ahead * lean.pitch + aside * way * lean.roll,
        wide,
        colour,
        strength,
      );
    };
    if (signal !== 'straight') {
      const way = signal === 'left' ? 1 : -1;
      put(front, way, 0.62, amber, 1);
      put(back, way, 0.68, amber, 1);
      put(side, way, 0.34, amber, 1);
    }
    for (const way of [1, -1]) {
      if (brakes || dark > 0) put(back, way, 0.62, red, brakes ? 0.95 : 0.34 * dark);
      if (flashes) put(front, way, 1.4, white, 1);
      else if (dark > 0) put(front, way, 0.9, white, 0.8 * dark);
    }
  }
}
