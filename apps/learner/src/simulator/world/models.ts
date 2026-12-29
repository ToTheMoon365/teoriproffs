// The models of the vehicles, the people and the cabin. The kit of the mockups
// makes them (docs/06-ux/mockups/src/simulator/kit), and each file holds its
// parts as numbers, with the light that reaches each point.
import * as THREE from 'three';

import child from '../../../assets/simulator/body-child.bin';
import man from '../../../assets/simulator/body-man.bin';
import rider from '../../../assets/simulator/body-rider.bin';
import woman from '../../../assets/simulator/body-woman.bin';
import bike from '../../../assets/simulator/bike.bin';
import busFar from '../../../assets/simulator/bus-far.bin';
import bus from '../../../assets/simulator/bus.bin';
import carFar from '../../../assets/simulator/car-far.bin';
import carSeams from '../../../assets/simulator/car-seams.bin';
import car from '../../../assets/simulator/car.bin';
import cockpit from '../../../assets/simulator/cockpit.bin';
import driverFar from '../../../assets/simulator/driver-far.bin';
import driver from '../../../assets/simulator/driver.bin';
import tractorFar from '../../../assets/simulator/tractor-far.bin';
import tractor from '../../../assets/simulator/tractor.bin';
import truckFar from '../../../assets/simulator/truck-far.bin';
import truck from '../../../assets/simulator/truck.bin';
import { bytesOf } from './files';

const files = {
  bike,
  bus,
  busFar,
  car,
  carFar,
  child,
  cockpit,
  driver,
  driverFar,
  man,
  rider,
  tractor,
  tractorFar,
  truck,
  truckFar,
  woman,
};
type ModelName = keyof typeof files;

/** A piece of a model, of one material. What turns with a wheel, the pedals or the steering wheel says so. */
export interface Part {
  readonly material: string;
  readonly geometry: THREE.BufferGeometry;
  /** Whether it is thin, and is seen from behind too. */
  readonly both?: 1;
  readonly wheel?: number;
  readonly deep?: boolean;
  readonly crank?: number;
  readonly turn?: number;
  /** The left hand, 1, or the right one, and whether the part is of the arm behind it. */
  readonly hand?: 1 | -1;
  readonly arm?: 1;
  readonly piece?: string;
}

/** What a vehicle tells of itself: where its wheels are, which of them are of the other kind, such as the double ones of a bus, and how large they are. */
export interface VehicleMeta {
  readonly wheels: readonly (readonly [x: number, y: number, double?: number])[];
  readonly radius: number;
  /** How large those of the other kind are, when they are larger. */
  readonly large?: number;
}
export interface BikeMeta extends VehicleMeta {
  readonly hubs: number;
  readonly crank: readonly [x: number, z: number, long: number];
}
type Joint = readonly [x: number, y: number, z: number];
/** How large a body is, where 1 is a grown-up of 1.70 m, and where its joints are when it stands upright: of two, the left one. */
export interface BodyMeta {
  readonly k: number;
  readonly hip: Joint;
  readonly knee: Joint;
  readonly ankle: Joint;
  /** Where the toes begin. */
  readonly ball: Joint;
  readonly waist: Joint;
  readonly shoulder: Joint;
  readonly elbow: Joint;
  readonly wrist: Joint;
  readonly skull: Joint;
  /** Where the hair is tied behind the head. */
  readonly tail: Joint;
}
export interface CabinMeta {
  /** Where the steering wheel is, and how much it leans. */
  readonly wheel: readonly [x: number, y: number, z: number];
  readonly tilt: number;
  /** The left wrist and elbow in the axes of the wheel. The right ones are as in a mirror. */
  readonly wrist: readonly [x: number, y: number, z: number];
  readonly elbow: readonly [x: number, y: number, z: number];
}
interface Metas {
  readonly bike: BikeMeta;
  readonly bus: VehicleMeta;
  readonly busFar: VehicleMeta;
  readonly car: VehicleMeta;
  readonly carFar: VehicleMeta;
  readonly child: BodyMeta;
  readonly cockpit: CabinMeta;
  readonly driver: object;
  readonly driverFar: object;
  readonly man: BodyMeta;
  readonly rider: BodyMeta;
  readonly tractor: VehicleMeta;
  readonly tractorFar: VehicleMeta;
  readonly truck: VehicleMeta;
  readonly truckFar: VehicleMeta;
  readonly woman: BodyMeta;
}
export interface Model<Meta = object> {
  readonly name: string;
  readonly meta: Meta;
  readonly parts: readonly Part[];
}
export type Models = { readonly [Name in ModelName]: Model<Metas[Name]> };

/** A part as the head of a file has it: how many points and corners, and where they begin. */
interface PartHead extends Omit<Part, 'geometry'> {
  readonly n: number;
  readonly i: number;
  readonly p: number;
  readonly na: number;
  readonly ix: number;
  readonly wide: boolean;
  /** The four bones that carry each point, and how much of it each: only people have them. */
  readonly b?: number;
  readonly w?: number;
}

/** Reads one model from its file. */
export async function modelOf(address: string): Promise<Model> {
  const bytes = await bytesOf(address);
  const long = new DataView(bytes).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, long))) as {
    name: string;
    meta: object;
    parts: PartHead[];
  };
  const base = 4 + long;
  const parts = head.parts.map(({ n, i, p, na, ix, wide, b, w, ...part }) => {
    const geometry = new THREE.BufferGeometry();
    const lit = new THREE.InterleavedBuffer(new Int8Array(bytes, base + na, n * 4), 4);
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(bytes, base + p, n * 3), 3),
    );
    for (const [name, from] of Object.entries({ bones: b, holds: w })) {
      if (from === undefined) continue;
      const each = new Uint8Array(bytes, base + from, n * 4);
      geometry.setAttribute(name, new THREE.BufferAttribute(each, 4));
    }
    geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(lit, 3, 0, true));
    geometry.setAttribute('open', new THREE.InterleavedBufferAttribute(lit, 1, 3, true));
    geometry.setIndex(
      new THREE.BufferAttribute(
        wide ? new Uint32Array(bytes, base + ix, i) : new Uint16Array(bytes, base + ix, i),
        1,
      ),
    );
    return { ...part, geometry };
  });
  return { name: head.name, meta: head.meta, parts };
}

/** All the models, or only those that one names, and the picture of the lines between the doors of a car. */
export async function loadModels<Name extends ModelName = ModelName>(
  names = Object.keys(files) as Name[],
): Promise<{ models: Pick<Models, Name>; seams: THREE.Texture }> {
  const [bytes, ...read] = await Promise.all([
    bytesOf(carSeams),
    ...names.map(async (name) => [name, await modelOf(files[name])] as const),
  ]);
  const seams = new THREE.DataTexture(new Uint8Array(bytes), 1024, 1024, THREE.RedFormat);
  seams.minFilter = THREE.LinearMipmapLinearFilter;
  seams.magFilter = THREE.LinearFilter;
  seams.generateMipmaps = true;
  seams.anisotropy = 8;
  seams.needsUpdate = true;
  return { models: Object.fromEntries(read) as unknown as Pick<Models, Name>, seams };
}
