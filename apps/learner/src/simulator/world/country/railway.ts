// A railway across the country road: its rails on their ballast, the crossing
// with its panels, and where it has them the lights, the barriers and the train
// (VMF 6 kap. 6 and 7 §§). It stands in its own frame: x goes along the road
// from the middle of the rails, and y to the left of the learner's way.
import {
  mix,
  railsPlaces,
  smooth,
  type LongRoad,
  type RailsNow,
  type Railway,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Glow, tones } from '../actors';
import type { Part } from '../road-ground';
import { shared, throwsShadow } from '../shared';
import { Pile, solidMesh, type Look } from '../solid';

import { layPatch, type Colours, type PatchPoint } from './ground';
import { box, disc, post, type Spot } from './shapes';
import { buildTrain, headLamps, tailLamps } from './train';

const look = {
  shiny: { colour: '#b4bac0', metal: 0.75, rough: 0.32, bare: true },
  rust: { colour: '#6a4b3a', rough: 0.9, bare: true },
  sleeper: { colour: '#8d8880', rough: 0.95, bare: true },
  panel: { colour: '#2b2d2f', rough: 0.88, bare: true },
  otherPanel: { colour: '#313436', rough: 0.88, bare: true },
  concrete: { colour: '#a7a59d', rough: 0.9, bare: true },
  steel: { colour: '#8d9398', metal: 0.6, rough: 0.48, bare: true },
  cabinet: { colour: '#a9aeab', metal: 0.3, rough: 0.55, bare: true },
  black: { colour: '#0d0f11', rough: 0.6, bare: true },
  white: { colour: '#f1f1ec', rough: 0.4, bare: true },
  red: { colour: '#c9201c', rough: 0.42, bare: true },
  yellow: { colour: '#f7c616', rough: 0.42, bare: true },
  redOff: { colour: '#4b0d0f', rough: 0.18, coat: true, bare: true },
  whiteOff: { colour: '#aeb4b2', rough: 0.18, coat: true, bare: true },
  redOn: { colour: '#ff1609', rough: 0.4, glow: 0.8, bare: true },
  whiteOn: { colour: '#fbfdff', rough: 0.4, glow: 0.8, bare: true },
  wall: { colour: '#c3b48f', rough: 0.85, bare: true },
  roof: { colour: '#3c4044', rough: 0.7, bare: true },
} as const satisfies Record<string, Look>;
const stones: Colours = ['#8b837a', '#76706a'];

/** Half the distance between the two rails, their width, and how high they are over the ground beside the road, in metres. */
const rail = { aside: 0.7535, wide: 0.07, high: 0.17 };
/** How far out the rails go: as far as one sees out through the forest. */
const reach = 335;
/** Over so many metres they come up from the road. */
const rises = 9;
/** Half of a sleeper, how far it is between two of them, and how far out one sees them. */
const sleeper = { half: 1.3, wide: 0.24, every: 0.65, to: 84 };
/** The ballast is so wide, and lies so high that nothing of the grass shows through. */
const ballast = { half: 2.3, high: 0.02 };
/** How far beyond the asphalt the panels of the crossing go. */
const beyond = 0.75;

/** The post with the lights stands under the crossing sign, and the barrier nearer to the rails, so far beside the asphalt, in metres. */
const beside = { signal: 1, barrier: 1.15 };
const lights = { top: 2.12, aside: 0.215, red: 1.94, white: 1.62, radius: 0.105 };
/** Where the barrier turns, how long it is from there, and how steeply it stands when it is up. */
const barrier = { high: 1.02, long: 5.15, up: (86 * Math.PI) / 180 };
/** How often the lights change, in a second: the red ones in turns, and the white one that shows that the crossing works. */
const pace = { red: 1.5, white: 1.35 };
/** So near to the road the train throws a shadow that the learner sees, in metres. */
const throwsFrom = 90;

const top = (out: number): number => 0.013 + (rail.high - 0.013) * smooth(0.6, rises, out);

/** A bar along y with its height at each of its places: its upper face, or its two sides. */
function bar(
  x: number,
  wide: number,
  rows: readonly (readonly [y: number, low: number, high: number])[],
  isTop: boolean,
): THREE.BufferGeometry {
  const [places, ways, corners]: [number[], number[], number[]] = [[], [], []];
  const strips = isTop ? [0] : [-1, 1];
  for (const way of strips) {
    const first = places.length / 3;
    for (const [y, low, high] of rows) {
      if (isTop) places.push(x - wide / 2, y, high, x + wide / 2, y, high);
      else places.push(x + (way * wide) / 2, y, low, x + (way * wide) / 2, y, high);
      ways.push(...(isTop ? [0, 0, 1, 0, 0, 1] : [way, 0, 0, way, 0, 0]));
    }
    for (let row = 0; row < rows.length - 1; row += 1) {
      const a = first + row * 2;
      const quad = [a, a + 1, a + 2, a + 1, a + 3, a + 2];
      // Seen from the west the low point stands to the right of the next one.
      corners.push(...(way < 0 ? quad.reverse() : quad));
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
  shape.setIndex(corners);
  return shape;
}

/** Everything of it that lies on the ground. */
function layRails(right: number, left: number): Pile {
  const pile = new Pile();
  const out = (y: number): number => Math.max(right - y, y - left, 0);
  const ys = [-reach, -60, ...[9, 7, 5, 3, 1.5, 0.6].map((more) => right - more), right];
  const rows = [
    ...ys,
    ...[...ys].reverse().map((y) => (y === right ? left : left + right - y)),
  ].map((y): [number, number, number] => [Math.min(Math.max(y, -reach), reach), 0, top(out(y))]);
  for (const way of [-1, 1]) {
    pile
      .add(bar(way * rail.aside, rail.wide, rows, true), look.shiny)
      .add(bar(way * rail.aside, rail.wide * 0.8, rows, false), look.rust);
  }
  for (const [from, way] of [
    [left, 1],
    [right, -1],
  ] as const) {
    for (let more = 3.2; more < sleeper.to; more += sleeper.every) {
      const y = from + way * more;
      const high = top(more) - 0.075;
      if (high < ballast.high + 0.015) continue;
      pile.add(
        box([-sleeper.half, y - sleeper.wide / 2, 0], [sleeper.half, y + sleeper.wide / 2, high]),
        look.sleeper,
      );
    }
  }
  // The panels between the rails and beside them, which one drives on.
  const [from, to] = [right - beyond, left + beyond];
  const count = Math.round((to - from) / 1.2);
  const each = (to - from) / count;
  for (let panel = 0; panel < count; panel += 1) {
    const [y0, y1] = [from + panel * each + 0.008, from + (panel + 1) * each - 0.008];
    for (const [x0, x1] of [
      [-1.42, -0.8],
      [-0.66, 0.66],
      [0.8, 1.42],
    ] as const) {
      const shape = new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate(
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        0.011,
      );
      pile.add(shape, panel % 2 === 0 ? look.panel : look.otherPanel);
    }
  }
  return pile;
}

/** The stones that the rails lie on, on both sides of the road, as a part of the ground. */
export function layBallast(part: Part, { line, asphalt }: LongRoad, { at }: Railway): void {
  const strip = asphalt[0]!;
  for (const [near, far] of [
    [strip.right(at) - 0.3, -reach],
    [strip.left(at) + 0.3, reach],
  ] as const) {
    // It is cut off at the road, and so its round end lies under the asphalt.
    const half = Math.abs(far - near) / 2 + 3;
    const middle = far - Math.sign(far) * half;
    const point = (along: number, d: number): PatchPoint => {
      const { x, y } = line.at(at + along * ballast.half, d);
      return {
        at: [x, y, ballast.high],
        rim: [d - middle, along * ballast.half, half, ballast.half],
        colours: stones,
      };
    };
    const rows = [near, mix(near, far, 0.08), mix(near, far, 0.3), far];
    for (const [index, next] of rows.slice(1).entries()) {
      const from = rows[index]!;
      const pair = far < near ? [-1, 1] : [1, -1];
      layPatch(
        part,
        'stones',
        [from, next].flatMap((d) => pair.map((along) => point(along, d))),
      );
    }
  }
}

/** The screen behind the lights: a triangle with round corners that points down, by half its width and its height. */
function screen(half: number, high: number, round: number): THREE.Shape {
  const shape = new THREE.Shape();
  const corners = [
    [-half, 0],
    [half, 0],
    [0, -high],
  ] as const;
  corners.forEach(([x, y], index) => {
    const [before, after] = [corners[(index + 2) % 3]!, corners[(index + 1) % 3]!];
    const towards = ([a, b]: readonly [number, number]): [number, number] => {
      const away = Math.hypot(a - x, b - y);
      return [x + ((a - x) / away) * round, y + ((b - y) / away) * round];
    };
    const [from, to] = [towards(before), towards(after)];
    if (index === 0) shape.moveTo(...from);
    else shape.lineTo(...from);
    shape.quadraticCurveTo(x, y, ...to);
  });
  shape.closePath();
  return shape;
}

/** The two frames of what stands on each side of the rails: the learner's side, and the side of those who come towards. */
const frames = (right: number, left: number) =>
  [
    { frame: new THREE.Matrix4(), edge: right },
    { frame: new THREE.Matrix4().makeRotationZ(Math.PI), edge: -left },
  ] as const;

/** What is lit of the lights in turns. */
interface Lit {
  readonly one: Pile;
  readonly other: Pile;
  readonly white: Pile;
}

/** The lights under a crossing sign, towards who comes. */
function putLights(pile: Pile, lit: Lit, frame: THREE.Matrix4, edge: number): Spot[] {
  const [x, y] = [-railsPlaces.signal, edge - beside.signal];
  /** Turns a flat shape towards who comes: its right is to the right of them. */
  const faces = (out: number): THREE.Matrix4 =>
    frame
      .clone()
      .multiply(
        new THREE.Matrix4()
          .makeBasis(
            new THREE.Vector3(0, -1, 0),
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(-1, 0, 0),
          )
          .setPosition(x - out, y, lights.top),
      );
  const [outer, inner] = [screen(0.5, 0.84, 0.13), screen(0.455, 0.76, 0.11)];
  pile
    .add(post([x + 0.03, y, 0], 2.3, 0.055), look.steel, frame)
    .add(post([x + 0.03, y, 0], 0.16, 0.2, 0.17), look.concrete, frame)
    .add(box([x - 0.03, y - 0.1, 0.9], [x + 0.14, y + 0.1, 1.3]), look.cabinet, frame)
    .add(
      new THREE.ExtrudeGeometry(outer, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }),
      look.black,
      faces(0.03),
    )
    .add(new THREE.ShapeGeometry(outer, 6), look.white, faces(0.083))
    .add(new THREE.ShapeGeometry(inner, 6).translate(0, -0.028, 0), look.black, faces(0.086));
  const lamp = (aside: number, high: number, off: Look, on: Pile, shines: Look): Spot => {
    const at: Spot = [x - 0.09, y + aside, high];
    const lens = disc(at, lights.radius, 0.02, 'x');
    pile.add(lens, off, frame);
    on.add(disc([x - 0.104, at[1], high], lights.radius * 0.97, 0.012, 'x'), shines, frame);
    // A hood keeps the sun away from it.
    const hood = new THREE.CylinderGeometry(
      lights.radius + 0.015,
      lights.radius + 0.015,
      0.17,
      14,
      1,
      true,
      Math.PI * 0.42,
      Math.PI * 1.16,
    )
      .rotateZ(Math.PI / 2)
      .translate(at[0] - 0.085, at[1], high)
      .applyMatrix4(frame);
    pile.addThin(hood, look.black);
    return new THREE.Vector3(...at)
      .setX(at[0] - 0.12)
      .applyMatrix4(frame)
      .toArray();
  };
  return [
    lamp(lights.aside, lights.red, look.redOff, lit.one, look.redOn),
    lamp(-lights.aside, lights.red, look.redOff, lit.other, look.redOn),
    lamp(0, lights.white, look.whiteOff, lit.white, look.whiteOn),
  ];
}

/** The barrier over the lane of who comes: it lies along y from where it turns, in red and yellow. */
function buildBoom(): Pile {
  const pile = new Pile();
  const [from, count] = [0.42, 9];
  const each = (barrier.long - from) / count;
  for (let part = 0; part < count; part += 1) {
    const [y0, y1] = [from + part * each, from + (part + 1) * each];
    const high = 0.075 - 0.028 * (part / count);
    pile.add(box([-0.03, y0, -high], [0.03, y1, high]), part % 2 === 0 ? look.red : look.yellow);
  }
  // Two arms with a weight on the other side of where it turns.
  for (const x of [-0.27, 0.27]) {
    pile.add(box([x - 0.025, -0.82, -0.06], [x + 0.025, 0.5, 0.06]), look.steel);
  }
  return pile
    .add(box([-0.3, 0.36, -0.07], [0.3, 0.5, 0.07]), look.steel)
    .add(box([-0.31, -0.95, -0.15], [0.31, -0.62, 0.15]), look.black);
}
/** Where the lamps of a barrier are, from where it turns, and how large they are. */
const boomLamps = [2.75, barrier.long - 0.12] as const;

/** A railway across the road, and everything of it that moves or shines. */
export class RailwayCrossing {
  /** What is drawn of it. */
  readonly objects: readonly THREE.Object3D[];
  private readonly railway: Railway;
  private readonly glow = new Glow(24);
  private readonly booms: readonly { readonly object: THREE.Group; readonly lit: THREE.Object3D }[];
  private readonly lit: Readonly<Record<keyof Lit, THREE.Object3D>>;
  /** The posts with the lights where there are no barriers, which only stand there in the drives that have them. */
  private readonly signals: THREE.Object3D | undefined;
  /** Where its lights are: for each side the two red ones and the white one. */
  private readonly lamps: readonly (readonly Spot[])[];
  private readonly train = buildTrain();
  private last = { down: Number.NaN, train: undefined as number | undefined, hasLights: true };

  constructor({ line, asphalt }: LongRoad, railway: Railway) {
    this.railway = railway;
    const { at, barriers } = railway;
    const [right, left] = [asphalt[0]!.right(at), asphalt[0]!.left(at)];
    const stands = new Pile();
    const signals = barriers ? stands : new Pile();
    const lit: Lit = { one: new Pile(), other: new Pile(), white: new Pile() };
    const lamps: Spot[][] = [];
    const booms: THREE.Group[] = [];
    for (const { frame, edge } of frames(right, left)) {
      lamps.push(putLights(signals, lit, frame, edge));
      if (barriers) {
        const y = edge - beside.barrier;
        const x = -railsPlaces.barrier;
        stands
          .add(box([x - 0.32, y - 0.32, 0], [x + 0.32, y + 0.32, 0.14]), look.concrete, frame)
          .add(box([x - 0.21, y - 0.24, 0.14], [x + 0.21, y + 0.24, 1.18]), look.cabinet, frame);
        const boom = new THREE.Group();
        boom.position.set(x, y, barrier.high).applyMatrix4(frame);
        boom.rotation.set(0, 0, edge === right ? 0 : Math.PI);
        booms.push(boom);
      }
    }
    if (barriers) {
      // The house for its machines.
      stands
        .add(box([7.4, right - 8.4, 0], [9.8, right - 6.4, 2.35]), look.wall)
        .add(box([7.25, right - 8.55, 2.35], [9.95, right - 6.25, 2.5]), look.roof)
        .add(box([7.38, right - 7.8, 0.1], [7.42, right - 6.95, 2.05]), look.cabinet);
    }
    this.lamps = lamps;

    const lamp = new Pile();
    for (const y of boomLamps) {
      lamp.add(disc([-0.05, y, 0.12], 0.07, 0.05, 'x', 12), look.redOn);
    }
    const [shape, lampShape] = [buildBoom().shape(), lamp.shape()];
    this.booms = booms.map((object) => {
      // It turns about the way of the road, which is the x of its frame.
      const turns = new THREE.Group();
      const shines = solidMesh(lampShape);
      turns.add(throwsShadow(solidMesh(shape)), shines);
      object.add(turns);
      return { object: turns, lit: shines };
    });
    this.lit = { one: lit.one.mesh(), other: lit.other.mesh(), white: lit.white.mesh() };
    this.signals = barriers ? undefined : throwsShadow(signals.mesh());

    const { x, y, angle } = line.at(at);
    const moving = new THREE.Group();
    moving.add(...booms, ...Object.values(this.lit), this.train.body, this.train.lit);
    if (this.signals !== undefined) moving.add(this.signals);
    moving.add(this.glow.points);
    throwsShadow(this.train.body);
    this.train.body.frustumCulled = this.train.lit.frustumCulled = false;
    const still = [layRails(right, left).mesh()];
    if (!stands.empty) still.push(throwsShadow(stands.mesh()));
    this.objects = [...still, moving];
    for (const object of this.objects) {
      object.position.set(x, y, 0);
      object.rotation.set(0, 0, angle);
    }
    this.show(undefined, 0);
  }

  /** Shows it at a moment of a drive over it, or at rest. Gives whether it throws another shadow than before. */
  show(now: RailsNow | undefined, clock: number): boolean {
    const { last, glow, lit, railway, signals } = this;
    const { red = false, down = 0, train, lights } = now ?? {};
    const hasLights = railway.barriers || lights === true;
    if (signals !== undefined) signals.visible = hasLights;
    const turn = Math.floor(clock * pace.red) % 2 === 0;
    const isOn = {
      one: red && turn,
      other: red && !turn,
      white: hasLights && !red && (clock * pace.white) % 1 < 0.5,
    };
    for (const [name, on] of Object.entries(isOn)) lit[name as keyof Lit].visible = on;
    for (const [one, other, white] of this.lamps) {
      if (isOn.one) glow.put(...one!, 0.62, tones.red, 0.95);
      if (isOn.other) glow.put(...other!, 0.62, tones.red, 0.95);
      if (isOn.white) glow.put(...white!, 0.42, tones.white, 0.7);
    }
    for (const { object, lit: shines } of this.booms) {
      object.rotation.x = mix(barrier.up, 0, down);
      shines.visible = red && turn;
    }
    this.showTrain(train);
    glow.done();
    const near = (at: number | undefined): boolean =>
      at !== undefined && at > -throwsFrom && at < throwsFrom + 74;
    const moved =
      down !== last.down ||
      hasLights !== last.hasLights ||
      (train !== last.train && (near(train) || near(last.train)));
    this.last = { down, train, hasLights };
    return moved;
  }

  private showTrain(at: number | undefined): void {
    const { body, lit } = this.train;
    body.visible = at !== undefined;
    lit.visible = at !== undefined && shared.dark.value > 0.35;
    if (at === undefined) return;
    const way = this.railway.train === 'left' ? -1 : 1;
    for (const part of [body, lit]) {
      part.position.set(0, way * at, 0);
      part.rotation.set(0, 0, (way * Math.PI) / 2);
    }
    for (const [lamps, colour, wide] of [
      [headLamps, tones.white, 0.75],
      [tailLamps, tones.red, 0.5],
    ] as const) {
      for (const [along, aside, high] of lamps) {
        this.glow.put(-way * aside, way * (at + along), high, wide, colour, 0.9);
      }
    }
  }
}
