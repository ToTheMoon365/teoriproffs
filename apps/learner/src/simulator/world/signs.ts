// The signs on their poles, and the sign of a bus in lamps.
import { type Crossing, type PrioritySign, roads } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { signPictures } from '../signPictures';
import { throwsShadow } from './shared';
import { Pile, type Look } from './solid';

/** A canvas to draw a picture on that the scene uses. */
export function drawing(
  width: number,
  height: number,
): [CanvasRenderingContext2D, THREE.CanvasTexture] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return [canvas.getContext('2d')!, texture];
}

const pole: Look = { colour: '#8d9398', metal: 0.65, rough: 0.42, bare: true };
/** How wide each sign is, in metres. */
const widths: Readonly<Record<PrioritySign, number>> = { B1: 0.9, B2: 0.9, B4: 0.75 };
/** How high the lower edge of a sign is, in metres. */
const low = 2.1;

/** Where a sign is in the picture of them all, as parts of it, and how wide it is for its height. */
interface Tile {
  readonly left: number;
  readonly right: number;
  /** From its top, which is the top of the picture. */
  readonly high: number;
  readonly wide: number;
}
interface Plates {
  readonly tiles: Readonly<Record<PrioritySign, Tile>>;
  readonly front: THREE.Material;
  readonly back: THREE.Material;
}

/** Draws the official picture of a sign, at most `size` points wide and high. Gives how large it became. */
async function drawSign(
  context: CanvasRenderingContext2D,
  sign: PrioritySign,
  x: number,
  size: number,
): Promise<readonly [width: number, height: number]> {
  const text = signPictures[sign];
  const [, , width, height] = /viewBox="([^"]+)"/.exec(text)![1]!.split(' ').map(Number) as [
    number,
    number,
    number,
    number,
  ];
  const scale = size / Math.max(width, height);
  const image = new Image(Math.round(width * scale), Math.round(height * scale));
  // An address that holds the picture itself, so that the canvas may be read in a release too.
  const sized = `<svg width="${String(image.width)}" height="${String(image.height)}" `;
  image.src = `data:image/svg+xml,${encodeURIComponent(text.replace('<svg ', sized))}`;
  await image.decode();
  context.drawImage(image, x, 0, image.width, image.height);
  return [image.width, image.height];
}

/** All the signs in one picture, so that the signs of a crossing are drawn at once. */
async function platesOf(): Promise<Plates> {
  const [size, room] = [512, 576];
  const signs = Object.keys(widths) as PrioritySign[];
  const [context, texture] = drawing(room * signs.length, room);
  const entries = await Promise.all(
    signs.map(async (sign, index) => {
      const x = index * room;
      const [width, height] = await drawSign(context, sign, x, size);
      const all = room * signs.length;
      const tile: Tile = {
        left: x / all,
        right: (x + width) / all,
        high: height / room,
        wide: width / height,
      };
      return [sign, tile] as const;
    }),
  );
  const front = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.5,
    roughness: 0.38,
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide,
  });
  // Grey, in the shape of the sign. It throws the shadow from whatever side the sun comes.
  const back = new THREE.MeshStandardMaterial({
    color: '#8b9095',
    map: texture,
    metalness: 0.35,
    roughness: 0.6,
    alphaTest: 0.5,
    shadowSide: THREE.DoubleSide,
  });
  back.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a = texture2D(map, vMapUv).a;',
    );
  };
  return { tiles: Object.fromEntries(entries) as Plates['tiles'], front, back };
}
let plates: Promise<Plates> | null = null;

/** The signs of a crossing on their poles, each towards who comes on its road. */
export async function signPosts({ signs, post }: Crossing): Promise<THREE.Group> {
  plates ??= platesOf();
  const { tiles, front, back } = await plates;
  const all = new THREE.Group();
  const sticks = new Pile();
  const faces = { front: new Quads(), back: new Quads() };
  const place = new THREE.Matrix4();
  for (const road of roads) {
    const sign = signs[road];
    if (sign === undefined) continue;
    const { at, angle } = post(road);
    place.makeRotationZ(angle).setPosition(...at, 0.1);
    const tile = tiles[sign];
    const wide = widths[sign];
    const top = low + wide / tile.wide;
    faces.front.add(place, -0.051, [wide / 2, -wide / 2], [low, top], tile);
    faces.back.add(place, -0.039, [wide / 2, -wide / 2], [low, top], tile);
    const stick = new THREE.CylinderGeometry(0.03, 0.03, top + 0.03, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, (top + 0.03) / 2);
    sticks.add(stick, pole, place);
  }
  if (sticks.empty) return all;
  all.add(
    throwsShadow(sticks.mesh()),
    faces.front.mesh(front, -1),
    throwsShadow(faces.back.mesh(back, 1)),
  );
  return all;
}

/** Flat plates that stand, all drawn at once. */
class Quads {
  private readonly places: number[] = [];
  private readonly ways: number[] = [];
  private readonly spots: number[] = [];

  /** A plate `x` metres in front of its place, from one side to the other and from below to its top. */
  add(
    place: THREE.Matrix4,
    x: number,
    [from, to]: readonly [number, number],
    [below, top]: readonly [number, number],
    tile: Tile,
  ): void {
    const point = new THREE.Vector3();
    for (const [y, z, u, v] of [
      [from, below, tile.left, 1 - tile.high],
      [to, below, tile.right, 1 - tile.high],
      [to, top, tile.right, 1],
      [from, top, tile.left, 1],
    ] as const) {
      point.set(x, y, z).applyMatrix4(place);
      this.places.push(point.x, point.y, point.z);
      point.set(1, 0, 0).transformDirection(place);
      this.ways.push(point.x, point.y, point.z);
      this.spots.push(u, v);
    }
  }

  /** The plates as they look from ahead of their places, -1, or from behind, 1. */
  mesh(material: THREE.Material, side: 1 | -1): THREE.Mesh {
    const shape = new THREE.BufferGeometry();
    const ways = this.ways.map((value) => value * side);
    shape.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    shape.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(this.spots, 2));
    const corners = side < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const count = this.places.length / 12;
    shape.setIndex(
      Array.from({ length: count }, (_, plate) =>
        corners.map((corner) => plate * 4 + corner),
      ).flat(),
    );
    const mesh = new THREE.Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** The sign of a bus, in lamps. */
export function busBoard(text: string): THREE.Material {
  const [context, texture] = drawing(1024, 128);
  context.fillStyle = '#0a0b0c';
  context.fillRect(0, 0, 1024, 128);
  context.fillStyle = '#ffb02e';
  context.font = '700 92px Arial, sans-serif';
  context.textBaseline = 'middle';
  context.fillText(text, 40, 68);
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = 'rgba(0,0,0,.45)';
  for (let x = 0; x < 1024; x += 8) context.fillRect(x, 0, 2, 128);
  for (let y = 0; y < 128; y += 8) context.fillRect(0, y, 1024, 2);
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#0a0b0c';
  context.fillRect(0, 0, 1024, 128);
  const board = new THREE.MeshStandardMaterial({
    color: '#0b0c0d',
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  board.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvEmissiveMapUv = vec2(position.y / 1.8 + 0.5, (position.z - 2.61) / 0.22);',
    );
  };
  return board;
}
