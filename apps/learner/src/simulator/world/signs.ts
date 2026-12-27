// The signs on their poles, and the sign of a bus in lamps.
import type { Post } from '@teoriproffs/simulator';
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
/** The arrow of its picture points to the left, and everyone drives to the right of an island. */
const mirrored: ReadonlySet<string> = new Set(['X1']);
/** How far it is between two signs on a pole, and how wide a board is that stands on two, in metres. */
const between = 0.05;
const boards = 2;

/** Where a sign is in the picture of them all, as parts of it, and how wide it is for its height. */
interface Tile {
  readonly left: number;
  readonly right: number;
  /** From its top, which is the top of the picture. */
  readonly high: number;
  readonly wide: number;
}
interface Plates {
  readonly tiles: ReadonlyMap<string, Tile>;
  readonly front: THREE.Material;
  readonly back: THREE.Material;
}

/** Draws the picture of a sign, at most `size` points wide and high. Gives how large it became. */
async function drawSign(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  size: number,
): Promise<readonly [width: number, height: number]> {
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

/** The pictures of the signs of a place, by the names that its posts know them by. */
type Pictures = Readonly<Record<string, string>>;

/** All the signs in one picture, so that the signs of a place are drawn at once. */
async function platesOf(pictures: Pictures): Promise<Plates> {
  const [size, room] = [512, 576];
  const signs = Object.entries(pictures);
  const [context, texture] = drawing(room * signs.length, room);
  const entries = await Promise.all(
    signs.map(async ([sign, picture], index) => {
      const x = index * room;
      const [width, height] = await drawSign(context, picture, x, size);
      const all = room * signs.length;
      const [from, to] = [x / all, (x + width) / all];
      const tile: Tile = {
        left: mirrored.has(sign) ? to : from,
        right: mirrored.has(sign) ? from : to,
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
  return { tiles: new Map(entries), front, back };
}
const plates = new Map<Pictures, Promise<Plates>>();

/** The signs of a place on their poles, each towards who comes. A place in a town has the pictures of the town. */
export async function signPosts(
  posts: readonly Post<string>[],
  pictures: Pictures = signPictures,
): Promise<THREE.Group> {
  const all = new THREE.Group();
  if (posts.length === 0) return all;
  const drawn = plates.get(pictures) ?? platesOf(pictures);
  plates.set(pictures, drawn);
  const { tiles, front, back } = await drawn;
  const sticks = new Pile();
  const faces = { front: new Quads(), back: new Quads() };
  const place = new THREE.Matrix4();
  for (const { signs, low, at, angle } of posts) {
    place.makeRotationZ(angle).setPosition(...at, 0.1);
    let top = low - between;
    for (const { code, wide } of [...signs].reverse()) {
      const tile = tiles.get(code)!;
      const from = top + between;
      top = from + wide / tile.wide;
      faces.front.add(place, -0.051, [wide / 2, -wide / 2], [from, top], tile);
      faces.back.add(place, -0.039, [wide / 2, -wide / 2], [from, top], tile);
    }
    // A board needs two poles, which it hides the ends of.
    const widest = Math.max(...signs.map(({ wide }) => wide));
    const [feet, thick, up] =
      widest > boards ? [[-0.3, 0.3], 0.055, top - 0.1] : [[0], 0.03, top + 0.03];
    for (const foot of feet) {
      const stick = new THREE.CylinderGeometry(thick, thick, up, 10)
        .rotateX(Math.PI / 2)
        .translate(thick - 0.03, foot * widest, up / 2);
      sticks.add(stick, pole, place);
    }
  }
  return all.add(
    throwsShadow(sticks.mesh()),
    faces.front.mesh(front, -1),
    throwsShadow(faces.back.mesh(back, 1)),
  );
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
