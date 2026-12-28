// A vehicle in its own colours. Everything of it that moves together is drawn
// at once, and some way off a simpler shape is enough.
import * as THREE from 'three';

import type { Lean } from './camera';
import type { Model, Part, VehicleMeta } from './models';
import { busBoard } from './signs';
import { Pile, casterOf, looks, paint, solidMesh, type Look } from './solid';

/** From how far away the simpler shape is enough, in metres. */
const far = 24;

const glass = new THREE.MeshPhysicalMaterial({
  color: '#0d1417',
  roughness: 0.02,
  metalness: 0,
  transparent: true,
  opacity: 0.48,
  envMapIntensity: 1.25,
  depthWrite: false,
});
const lens = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  roughness: 0.02,
  transparent: true,
  opacity: 0.14,
  envMapIntensity: 1.2,
  depthWrite: false,
});

/** The windows of a vehicle, which are seen from behind too, or its lenses. */
export function clear(shape: THREE.BufferGeometry, material = glass): THREE.Mesh {
  const mesh = new THREE.Mesh(shape, material);
  mesh.receiveShadow = true;
  mesh.renderOrder = 5;
  return mesh;
}

/** What a vehicle is, with the driver at a place in it. */
export interface VehicleParts {
  readonly near: Model<VehicleMeta>;
  readonly far: Model<VehicleMeta>;
  readonly driver: { readonly near: Model; readonly far: Model };
  readonly seat: readonly [x: number, y: number, z: number];
  readonly colour: string;
  readonly second?: string | undefined;
  /** What stands on the roof: its box, and what is written on it. */
  readonly roof?: { readonly box: THREE.BufferGeometry; readonly text: THREE.Mesh } | undefined;
  /** What the mirrors on the doors show, in the car that one can sit in. */
  readonly mirrors?: THREE.Material | undefined;
  /** Whether a car has the triangle of a slow vehicle on its back, as an A-tractor has. */
  readonly isSlow?: true;
}

/** The triangle of a slow vehicle: how wide and high it is with its rim, how much of its corners is cut off, and how high it hangs, in metres. */
const triangle = { wide: 0.41, high: 0.36, cut: 0.045, rim: 0.045, at: 0.8 };

/** A triangle whose corners are cut off, so much smaller than the whole one all round. */
function cutTriangle(less: number): THREE.ShapeGeometry {
  const { wide, high, cut } = triangle;
  const [half, low, top] = [wide / 2 - less * 1.75, less, high - less * 2];
  const slope = (wide / 2 - cut) / high;
  return new THREE.ShapeGeometry(
    new THREE.Shape([
      new THREE.Vector2(-half + cut * 0.5, low),
      new THREE.Vector2(half - cut * 0.5, low),
      new THREE.Vector2(half, low + cut * 0.6),
      new THREE.Vector2(cut * 0.6, low + top * (0.9 + slope * 0.1)),
      new THREE.Vector2(-cut * 0.6, low + top * (0.9 + slope * 0.1)),
      new THREE.Vector2(-half, low + cut * 0.6),
    ]),
  );
}

/** How far back a model goes at the height of the triangle, in metres. */
function rearOf({ parts }: Model<VehicleMeta>): number {
  let rear = 0;
  for (const { geometry, material } of parts) {
    if (material !== 'paint') continue;
    const at = geometry.getAttribute('position');
    for (let point = 0; point < at.count; point += 1) {
      const high = at.getZ(point) - triangle.at;
      if (Math.abs(at.getY(point)) > 0.3 || high < -0.05 || high > triangle.high) continue;
      rear = Math.min(rear, at.getX(point));
    }
  }
  return rear;
}

/** Hangs the triangle of a slow vehicle on the back of a car. */
function hangTriangle(pile: Pile, car: Model<VehicleMeta>): void {
  const rear = rearOf(car) - 0.02;
  // What is to the right of it is to the right of whoever drives behind.
  const faces = (out: number): THREE.Matrix4 =>
    new THREE.Matrix4()
      .makeBasis(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(-1, 0, 0),
      )
      .setPosition(rear - out, 0, triangle.at);
  pile.add(cutTriangle(0), looks.slowrim!, faces(0));
  pile.add(cutTriangle(triangle.rim), looks.slow!, faces(0.004));
}

/** What one does not see of the car that one sits in, because the cabin takes its place. */
const outer = new Set(['cloth', 'dark', 'lining', 'rubber']);
const white: Look = { colour: '#f0eee4', rough: 0.4, bare: true };

/** Where a wheel is, and on which side: those to the right are turned round. */
type Axle = VehicleMeta['wheels'][number];
/** How large a wheel is. */
const radiusOf = ({ radius, large = radius }: VehicleMeta, [, , double]: Axle): number =>
  double === undefined ? radius : large;
const turned = (y: number): number => (y < 0 ? Math.PI : 0);

/**
 * The glass of the mirror on the left door, 1, or on the right one, -1. It shows
 * an edge of the picture of what is behind the car. Each is a shape of its own,
 * so that three knows when it is out of sight.
 */
function doorMirror(both: THREE.BufferGeometry, way: number): THREE.BufferGeometry {
  const at = both.getAttribute('position');
  const points = Array.from(both.getIndex()!.array).filter((point) => at.getY(point) * way > 0);
  const shape = new THREE.BufferGeometry().setFromPoints(
    points.map((point) => new THREE.Vector3().fromBufferAttribute(at, point)),
  );
  const spots = points.flatMap((point) => [
    0.5 + way * (0.44 - ((at.getY(point) * way - 0.9) / 0.22) * 0.36),
    0.12 + ((at.getZ(point) - 1) / 0.14) * 0.8,
  ]);
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(spots, 2));
  // Without the way that it faces, three would make shaders of its own for it.
  shape.computeVertexNormals();
  return shape;
}

/** The wheels of a kind, all drawn at once. */
interface Wheels {
  readonly mesh: THREE.InstancedMesh;
  readonly axles: readonly Axle[];
}

export class Vehicle {
  readonly object = new THREE.Group();
  /** All of it that stands on its springs. */
  readonly body = new THREE.Group();
  /** The wheels, which stay on the road when the body leans. */
  private readonly axles = new THREE.Group();
  private readonly near = new THREE.Group();
  private readonly simple = new THREE.Group();
  /** What is hidden from the driver's seat. */
  private readonly outside: THREE.Object3D[] = [];
  private readonly wheels: Wheels[] = [];
  private readonly parts: VehicleParts;
  /** How far it has come, and how much its front wheels steer. */
  private readonly rolled: [metres: number, steer: number] = [0, 0];
  private readonly place = new THREE.Matrix4();
  private readonly spin = new THREE.Matrix4();

  constructor(parts: VehicleParts) {
    this.parts = parts;
    this.object.add(this.body, this.axles, this.shadow());
    this.body.add(this.near, this.simple);
    this.simplify(parts);
    this.detail(Infinity, false);
  }

  /** The shadow, which is the same from near and from far. */
  private shadow(): THREE.Mesh {
    const { near, roof } = this.parts;
    const casters = near.parts.filter(({ material }) => material === 'caster');
    const shapes = casters.map(({ geometry }) => geometry);
    return casterOf(roof ? [roof.box, ...shapes] : shapes, Infinity, true);
  }

  /** Builds what one sees from near, unless it is there already. The first picture from above does without it. */
  finish(): void {
    if (this.wheels.length > 0) return;
    this.build(this.parts);
    this.roll(...this.rolled);
    for (const { mesh } of this.wheels) mesh.computeBoundingSphere();
  }

  /** What a part is made of, in the colours of this vehicle. */
  private static lookOf({ material }: Part, { near, colour, second }: VehicleParts): Look {
    if (material === 'paint') return paint(colour, near.name === 'car');
    if (material === 'second') return paint(second ?? colour, false, 0.1);
    return looks[material] ?? looks.gloss!;
  }

  private build(parts: VehicleParts): void {
    const { near, driver, seat, roof, mirrors } = parts;
    const [body, cabin, panes] = [new Pile(), new Pile(), new Pile()];
    const wheels = new Map<string, { pile: Pile; axles: Axle[] }>();
    for (const part of near.parts) {
      const { material, geometry, wheel, deep } = part;
      if (wheel !== undefined) {
        const kind = String(deep);
        if (!wheels.has(kind)) {
          const axles = near.meta.wheels.filter(
            ([, , double]) => deep === undefined || deep === (double !== undefined),
          );
          wheels.set(kind, { pile: new Pile(), axles });
        }
        wheels.get(kind)!.pile.add(geometry, Vehicle.lookOf(part, parts));
      } else if (material === 'glass') panes.addThin(geometry, looks.gloss!);
      else if (material === 'lens') this.near.add(clear(geometry, lens));
      else if (material === 'board') this.near.add(busBoard(geometry));
      else if (material === 'mirror' && mirrors) {
        this.near.add(...[1, -1].map((way) => new THREE.Mesh(doorMirror(geometry, way), mirrors)));
      } else if (material !== 'caster') {
        const pile = mirrors && outer.has(material) ? cabin : body;
        pile.add(geometry, Vehicle.lookOf(part, parts));
      }
    }
    this.place.makeTranslation(...seat);
    for (const { material, geometry } of driver.near.parts) {
      (mirrors ? cabin : body).add(geometry, looks[material]!, this.place);
    }
    if (roof) {
      body.add(roof.box, white);
      this.near.add(roof.text);
    }
    if (parts.isSlow) hangTriangle(body, near);
    this.near.add(body.mesh());
    if (!panes.empty) {
      const windows = clear(panes.shape());
      this.outside.push(windows);
      this.near.add(windows);
    }
    if (!cabin.empty) {
      const seats = cabin.mesh();
      this.outside.push(seats);
      this.near.add(seats);
    }
    for (const { pile, axles } of wheels.values()) {
      const mesh = solidMesh(pile.shape(), axles.length);
      this.wheels.push({ mesh, axles });
      this.axles.add(mesh);
    }
  }

  /** The simpler shape, whose wheels do not turn. */
  private simplify(parts: VehicleParts): void {
    const { far: model, driver, seat, roof } = parts;
    const [body, panes] = [new Pile(), new Pile()];
    for (const part of model.parts) {
      const { material, geometry, wheel, deep } = part;
      if (material === 'caster') continue;
      if (material === 'glass') panes.addThin(geometry, looks.gloss!);
      else if (wheel === undefined) body.add(geometry, Vehicle.lookOf(part, parts));
      else {
        for (const axle of model.meta.wheels) {
          const [x, y, double] = axle;
          if (deep !== undefined && deep !== (double !== undefined)) continue;
          this.place.makeRotationZ(turned(y)).setPosition(x, y, radiusOf(model.meta, axle));
          body.add(geometry, Vehicle.lookOf(part, parts), this.place);
        }
      }
    }
    this.place.makeTranslation(...seat);
    for (const { material, geometry } of driver.far.parts) {
      body.add(geometry, looks[material]!, this.place);
    }
    if (roof) body.add(roof.box, white);
    if (parts.isSlow) hangTriangle(body, parts.near);
    this.simple.add(body.mesh(), clear(panes.shape()));
  }

  /** Turns the wheels: how far the vehicle has come, and how much the front ones steer. */
  roll(metres: number, steer: number): void {
    this.rolled.splice(0, 2, metres, steer);
    for (const { mesh, axles } of this.wheels) {
      axles.forEach((axle, index) => {
        const [x, y] = axle;
        const [side, radius] = [y < 0 ? -1 : 1, radiusOf(this.parts.near.meta, axle)];
        this.place
          .makeRotationZ(turned(y) + (x > 0 ? steer : 0))
          .setPosition(x, y, radius)
          .multiply(this.spin.makeRotationY((metres / radius) * side));
        mesh.setMatrixAt(index, this.place);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Leans the body on its springs: with its nose up, and with its left side up, in radians. */
  lean({ pitch, roll }: Lean): void {
    this.body.rotation.set(roll, -pitch, 0);
  }

  /** Shows as much as one sees from so many metres away, or from the driver's seat. */
  detail(away: number, inside: boolean): void {
    this.near.visible = inside || away < far;
    // From the seat one would see the wheels through the wall that the cabin leaves out there.
    this.axles.visible = !inside && this.near.visible;
    if (this.near.visible) this.finish();
    this.simple.visible = !this.near.visible;
    for (const part of this.outside) part.visible = !inside;
  }
}
