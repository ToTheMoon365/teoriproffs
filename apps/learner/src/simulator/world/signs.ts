// The signs on their poles, and the words on a taxi and on a bus.
import { type Crossing, type PrioritySign, roads } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { signPictures } from '../signPictures';
import { Pile, casterOf, type Look } from './solid';
import { patterned, pieceOf, pictures, type Piece, type Surface } from './surfaces';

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
/** The back of a sign is grey. */
const back: Look = { colour: '#8b9095', metal: 0.35, rough: 0.6, bare: true };
const front: Surface = { kind: 'sign', colour: '#ffffff' };
/** How wide each sign is, in metres. */
const widths: Readonly<Record<PrioritySign, number>> = { B1: 0.9, B2: 0.9, B4: 0.75 };
/** How high the lower edge of a sign is, in metres. */
const low = 2.1;
/** How large a sign is at most in the picture of them all, and the room that it has there with its edges, in points. */
const [size, room, edge] = [512, 576, 32];

/** A sign: its shape with its places in the picture, which stands on the middle of its lower edge, and how high it is. */
interface Plate {
  readonly shape: THREE.BufferGeometry;
  readonly high: number;
}
type Plates = Readonly<Record<PrioritySign, Plate>>;

/** The outline of a sign from the steps of its picture, of which each is counted from the point before. Up is above zero. */
function outlineOf(steps: string): THREE.Shape {
  const outline = new THREE.Shape();
  let [x, y] = [0, 0];
  for (const [, step, numbers] of steps.matchAll(/([Mlhvc])([^Mlhvcz]+)/g)) {
    const by = numbers!.match(/-?[\d.]+/g)!.map(Number);
    if (step === 'h') by.push(0);
    if (step === 'v') by.unshift(0);
    if (step === 'c') {
      const [a, b, c, d, e, f] = by as [number, number, number, number, number, number];
      outline.bezierCurveTo(x + a, -y - b, x + c, -y - d, x + e, -y - f);
    }
    x += by.at(-2)!;
    y += by.at(-1)!;
    if (step === 'M') outline.moveTo(x, -y);
    else if (step !== 'c') outline.lineTo(x, -y);
  }
  return outline;
}

/** All the signs in one picture, so that the signs of a crossing are drawn at once. */
async function platesOf(): Promise<Plates> {
  const signs = Object.keys(widths) as PrioritySign[];
  const [context, texture] = drawing(room * signs.length, room);
  const plates = await Promise.all(
    signs.map(async (sign, index) => {
      const text = signPictures[sign];
      // Its size, and the steps and the colour of its outline, which its picture begins with.
      const [, wide, high, steps, colour] =
        /viewBox="0 0 ([\d.]+) ([\d.]+)"><path d="([^"]+)" fill="([^"]+)"/.exec(text)!;
      const [w, h] = [Number(wide), Number(high)];
      const scale = size / Math.max(w, h);
      const left = index * room + edge;
      // Its outer colour goes on round it, so that nothing else shows in its edge.
      context.fillStyle = colour!;
      context.fillRect(index * room, 0, room, room);
      const image = new Image(Math.round(w * scale), Math.round(h * scale));
      // An address that holds the picture itself, so that the canvas may be read in a release too.
      const sized = `<svg width="${String(image.width)}" height="${String(image.height)}" `;
      image.src = `data:image/svg+xml,${encodeURIComponent(text.replace('<svg ', sized))}`;
      await image.decode();
      context.drawImage(image, left, edge, image.width, image.height);

      const shape = new THREE.ShapeGeometry(outlineOf(steps!), 6);
      const [at, spots] = [shape.getAttribute('position'), shape.getAttribute('uv')];
      const metres = widths[sign] / w;
      for (let point = 0; point < at.count; point += 1) {
        const [x, y] = [at.getX(point), at.getY(point)];
        const [right, down] = [left + x * scale, edge - y * scale];
        spots.setXY(point, right / (room * signs.length), 1 - down / room);
        at.setXY(point, (x - w / 2) * metres, (y + h) * metres);
      }
      return [sign, { shape, high: h * metres }] as const;
    }),
  );
  pictures.signs.value = texture;
  return Object.fromEntries(plates) as unknown as Plates;
}
let plates: Promise<Plates> | null = null;

const [ahead, left, up] = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
];
/** Puts a sign up before its pole, towards who comes, and its back behind it. */
const forth = new THREE.Matrix4()
  .makeBasis(left.clone().negate(), up, ahead.clone().negate())
  .setPosition(-0.051, 0, low);
const behind = new THREE.Matrix4().makeBasis(left, up, ahead).setPosition(-0.039, 0, low);

/** The signs of a crossing on their poles, each towards who comes on its road. */
export async function signPosts({ signs, post }: Crossing): Promise<THREE.Group> {
  plates ??= platesOf();
  const made = await plates;
  const all = new THREE.Group();
  const [metal, faces]: [Pile, Piece[]] = [new Pile(), []];
  const place = new THREE.Matrix4();
  for (const road of roads) {
    const sign = signs[road];
    if (sign === undefined) continue;
    const { at, angle } = post(road);
    place.makeRotationZ(angle).setPosition(...at, 0.1);
    const { shape, high } = made[sign];
    const top = low + high + 0.03;
    const stick = new THREE.CylinderGeometry(0.03, 0.03, top, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, top / 2);
    metal.add(stick, pole, place).add(shape, back, place.clone().multiply(behind));
    faces.push(pieceOf(front, shape.clone().applyMatrix4(place.clone().multiply(forth))));
  }
  if (metal.empty) return all;
  const posts = metal.mesh();
  // A sign is thin, so the sun finds it from whatever side it comes.
  return all.add(posts, casterOf([posts.geometry], Infinity, true), patterned(faces));
}

/** The words on a bus and on a taxi, in one picture: the lamps of the bus above, and the sign of the taxi under them. */
function words(): THREE.Texture {
  const [context, texture] = drawing(1024, 256);
  context.fillStyle = '#ffb02e';
  context.textBaseline = 'middle';
  context.font = '700 92px Arial, sans-serif';
  context.fillText('4  Centrum', 40, 68);
  // The dark between the lamps.
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = 'rgba(0,0,0,.45)';
  for (let x = 0; x < 1024; x += 8) context.fillRect(x, 0, 2, 128);
  for (let y = 0; y < 128; y += 8) context.fillRect(0, y, 1024, 2);
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#0a0b0c';
  context.fillRect(0, 0, 1024, 136);
  context.globalCompositeOperation = 'source-over';
  context.fillStyle = '#f7f5ec';
  context.fillRect(0, 136, 264, 96);
  context.fillStyle = '#16181b';
  context.font = '700 58px Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText('TAXI', 128, 187);
  return texture;
}

/** The sign of a bus, in lamps, on the shape that its model has for it. */
export function busBoard(shape: THREE.BufferGeometry): THREE.Mesh {
  pictures.words.value ??= words();
  const at = shape.getAttribute('position');
  const points = Array.from({ length: at.count }, (_, point) => point);
  return patterned([
    {
      surface: { kind: 'board', colour: '#0b0c0d' },
      places: at.array,
      ways: points.flatMap(() => [1, 0, 0]),
      spots: points.flatMap((point) => [
        0.5 + at.getY(point) / 1.8,
        0.5 + (at.getZ(point) - 2.61) / 0.44,
      ]),
      corners: shape.getIndex()!.array,
    },
  ]);
}

/** The lit sign on the roof of a taxi: its box, and the word on both sides of it. */
export function taxiSign(): { readonly box: THREE.BufferGeometry; readonly text: THREE.Mesh } {
  pictures.words.value ??= words();
  const [x, z] = [-0.15, 1.555];
  const corners = [1, -1].flatMap((way) =>
    (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
    ).map(([across, high]) => ({ way, across, high })),
  );
  return {
    box: new THREE.BoxGeometry(0.13, 0.52, 0.15).translate(x, 0, z),
    text: patterned([
      {
        surface: { kind: 'taxi', colour: '#ffffff' },
        places: corners.flatMap(({ way, across, high }) => [
          x + way * 0.0665,
          way * across * 0.25,
          z + high * 0.07,
        ]),
        ways: corners.flatMap(({ way }) => [way, 0, 0]),
        spots: corners.flatMap(({ across, high }) => [
          0.125 + across * 0.125,
          0.28125 + high * 0.15625,
        ]),
        corners: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7],
      },
    ]),
  };
}
