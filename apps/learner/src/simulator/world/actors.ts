// Everyone who takes part, drawn where the traffic says that they are, with the
// lamps that shine.
import {
  learner,
  poseOf,
  showsBrakes,
  smooth,
  type Colour,
  type Moment,
  type Pose,
  type RoadUserKind,
  type Turn,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { Act, Cast } from './act';
import type { Beam } from './lamps';
import type { Models } from './models';
import { cyclist, type Cyclist } from './people';
import { busBoard, drawing } from './signs';
import { Vehicle, type VehicleParts } from './vehicles';

type Driven = Exclude<RoadUserKind, 'bike'>;
type Spot = readonly [ahead: number, aside: number, high: number];

/** Where the lamps of each kind are, on one of its sides. */
const lamps: Readonly<Record<Driven, Readonly<Record<'front' | 'back' | 'side', Spot>>>> = (() => {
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
  };
})();
/** How far a cyclist has come from the line when the arm that shows the way is back, in metres. */
const armBack = 3;
/** Where the driver of each kind sits. */
const seats: Readonly<Record<Driven, readonly [x: number, y: number, z: number]>> = {
  car: [-0.13, 0.36, 0.43],
  taxi: [-0.13, 0.36, 0.43],
  bus: [4.62, 0.6, 1.02],
  truck: [2.98, 0.62, 1.42],
};
/** The learner's car is blue, and nobody else's is. */
const own = '#5a97cf';
const coats = {
  taxi: '#f0b61a',
  bus: '#f1efe8',
  truck: '#c4502f',
};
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
}: Pick<Cast, 'id' | 'kind' | 'colour'>): string =>
  id === learner ? own : kind === 'car' || kind === 'bike' ? cars[colour] : coats[kind];

const tone = (colour: string) => new THREE.Color(colour).toArray() as [number, number, number];
const amber = tone('#ff9a1f');
const red = tone('#ff1c12');
const white = tone('#fff3d6');

/** The least that a turn signal takes up for each metre that it is wide, as a part of the height of the picture: 15 dp on a phone for the one in front. */
const leastSignal = 0.028;

/** The lamps that shine: the turn signals, the brake lights and the head lamps of everyone, drawn at once. */
class Glow {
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

/** The lit sign on the roof of a taxi: its box, and the word on both sides of it. */
function roofSign(): NonNullable<VehicleParts['roof']> {
  const [context, texture] = drawing(256, 80);
  context.fillStyle = '#f7f5ec';
  context.fillRect(0, 0, 256, 80);
  context.fillStyle = '#16181b';
  context.font = '700 58px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('TAXI', 128, 43);
  const lit = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const [x, z] = [-0.15, 1.555];
  const sides = new THREE.BufferGeometry();
  const corners = [1, -1].flatMap((way) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([across, up]) => ({ way, across: across!, up: up! })),
  );
  const lay = (name: string, size: number, of: (corner: (typeof corners)[number]) => number[]) =>
    sides.setAttribute(name, new THREE.Float32BufferAttribute(corners.flatMap(of), size));
  lay('position', 3, ({ way, across, up }) => [
    x + way * 0.0665,
    way * across * 0.25,
    z + up * 0.07,
  ]);
  lay('normal', 3, ({ way }) => [way, 0, 0]);
  lay('uv', 2, ({ across, up }) => [(across + 1) / 2, (up + 1) / 2]);
  sides.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return {
    box: new THREE.BoxGeometry(0.13, 0.52, 0.15).translate(x, 0, z),
    text: new THREE.Mesh(sides, lit),
  };
}

/** What someone looks like, which stays from one situation to the next. */
interface Figure {
  readonly object: THREE.Group;
  readonly vehicle: Vehicle | null;
  readonly cyclist: Cyclist | null;
}

/** Someone who takes part, and where they are. */
export interface Actor {
  readonly mover: Cast;
  readonly figure: Figure;
  pose: Pose;
  moment: Moment;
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
      const kind = mover.id === learner ? learner : [mover.kind, mover.colour].join(' ');
      const count = (met.get(kind) ?? 0) + 1;
      met.set(kind, count);
      const key = `${kind} ${String(count)}`;
      const figure = this.figures.get(key) ?? this.make(mover);
      this.figures.set(key, figure);
      this.object.add(figure.object);
      return { mover, figure, pose: poseOf(mover, mover.at), moment: waiting(mover.at) };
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
    const isOwn = id === learner;
    const shape = kind === 'bus' || kind === 'truck' ? kind : 'car';
    const vehicle = new Vehicle({
      near: models[shape],
      far: models[`${shape}Far`],
      driver: { near: models.driver, far: models.driverFar },
      seat: seats[kind],
      colour: paintOf(one),
      ...(kind === 'bus' && { second: '#2f7f79', board: busBoard('4  Centrum') }),
      ...(kind === 'taxi' && { roof: roofSign() }),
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
   * Shows everyone at a moment. `clock` is for what blinks, and `dark` lights
   * the lamps, from 0 to 1. Gives the head lamps, those of the learner first.
   */
  show(act: Act, clock: number, dark: number): Beam[] {
    const beams: Beam[] = [];
    const lit = blinks(clock);
    this.list.forEach((actor, index) => {
      const moment = act.now[index]!;
      const { figure } = actor;
      const own = actor.mover.id === learner;
      // Only the learner's car can take another way in the middle of its drive.
      const mover = own && act.way !== undefined ? { ...actor.mover, way: act.way } : actor.mover;
      const { object } = figure;
      actor.moment = moment;
      object.visible = !moment.gone;
      if (moment.gone) return;
      const steer = own ? act.steer?.() : undefined;
      const stands = poseOf(mover, moment.at, moment);
      const pose = (actor.pose = steer === undefined ? stands : { ...stands, steer });
      object.position.set(pose.x, pose.y, 0);
      object.rotation.set(0, 0, pose.angle);
      const { speed, signal, at } = moment;
      if (figure.cyclist) {
        figure.cyclist.ride({
          metres: at,
          stands: speed < 0.25 ? 1 - speed / 0.25 : 0,
          signal,
          // Both hands are back on the handlebars in the bend.
          out: 1 - smooth(0.4, armBack, at - mover.at),
        });
        return;
      }
      figure.vehicle?.roll(at, pose.steer);
      this.light(mover.kind as Driven, pose, {
        signal: (own ? (act.lit?.() ?? lit) : lit) ? signal : 'straight',
        brakes: showsBrakes(moment),
        dark,
        flashes: act.flashes?.(mover.id) === true,
      });
      if (dark > 0) {
        const [ahead] = lamps[mover.kind as Driven].front;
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
    kind: Driven,
    { x, y, angle }: Pose,
    {
      signal,
      brakes,
      dark,
      flashes,
    }: { signal: Turn; brakes: boolean; dark: number; flashes: boolean },
  ): void {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const { front, back, side } = lamps[kind];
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
        high,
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

/** Whether the lamps of the turn signals are lit now. They blink 87 times a minute. */
export function blinks(clock: number): boolean {
  return (clock * 1.45) % 1 < 0.52;
}
