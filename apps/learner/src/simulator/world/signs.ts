// The signs on their poles, and the words on a taxi and on a bus.
import type { Point, Post } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { signPictures } from '../signPictures';
import { ringPictures } from '../townSigns';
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
/** The arrow of its picture points to the left, and in a town everyone drives to the right of an island. Beside a road it stands as its picture is. */
const mirrored: ReadonlySet<string> = new Set(['X1']);
/** How far it is between two signs on a pole, and how wide a board is that stands on two, in metres. */
const between = 0.05;
const boards = 2;
/** How large a sign is at most in the picture of them all, and the room that it has there with its edges, in points. */
const [size, room, edge] = [512, 576, 32];

/** A sign that is a metre wide: its shape with its places in the picture, which stands on the middle of its lower edge, and how high it is. */
interface Plate {
  readonly shape: THREE.BufferGeometry;
  readonly high: number;
}
/** The signs of a place in one picture, in rows of a few, so that they are drawn at once and no phone has to make the picture smaller. */
interface Plates {
  readonly picture: THREE.Texture;
  readonly signs: ReadonlyMap<string, Plate>;
}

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

/** The pictures of the signs of a place, by the names that its posts know them by. */
type Pictures = Readonly<Record<string, string>>;

async function platesOf(texts: Pictures): Promise<Plates> {
  const all = Object.entries(texts);
  const turns = texts === ringPictures;
  const columns = Math.ceil(Math.sqrt(all.length));
  const [across, down] = [room * columns, room * Math.ceil(all.length / columns)];
  const [context, picture] = drawing(across, down);
  const signs = await Promise.all(
    all.map(async ([sign, text], index) => {
      // Its size, and the steps and the colour of its outline, which its picture begins with.
      const [, wide, high, steps, colour] =
        /viewBox="0 0 ([\d.]+) ([\d.]+)"><path d="([^"]+)" fill="([^"]+)"/.exec(text)!;
      const [w, h] = [Number(wide), Number(high)];
      const scale = size / Math.max(w, h);
      const [x0, y0] = [(index % columns) * room, Math.floor(index / columns) * room];
      const left = x0 + edge;
      // Its outer colour goes on round it, so that nothing else shows in its edge.
      context.fillStyle = colour!;
      context.fillRect(x0, y0, room, room);
      const image = new Image(Math.round(w * scale), Math.round(h * scale));
      // An address that holds the picture itself, so that the canvas may be read in a release too.
      const sized = `<svg width="${String(image.width)}" height="${String(image.height)}" `;
      image.src = `data:image/svg+xml,${encodeURIComponent(text.replace('<svg ', sized))}`;
      await image.decode();
      context.drawImage(image, left, y0 + edge, image.width, image.height);

      const shape = new THREE.ShapeGeometry(outlineOf(steps!), 6);
      const [at, spots] = [shape.getAttribute('position'), shape.getAttribute('uv')];
      for (let point = 0; point < at.count; point += 1) {
        const [x, y] = [at.getX(point), at.getY(point)];
        const right = left + (turns && mirrored.has(sign) ? w - x : x) * scale;
        spots.setXY(point, right / across, 1 - (y0 + edge - y * scale) / down);
        at.setXY(point, x / w - 0.5, (y + h) / w);
      }
      return [sign, { shape, high: h / w }] as const;
    }),
  );
  return { picture, signs: new Map(signs) };
}
const plates = new Map<Pictures, Promise<Plates>>();

const [ahead, left, up] = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
];
/** How a sign is turned before its pole, towards who comes, and its back behind it, and how far out each of them is, in metres. */
const forth = {
  way: new THREE.Matrix4().makeBasis(left.clone().negate(), up, ahead.clone().negate()),
  out: -0.051,
};
const behind = { way: new THREE.Matrix4().makeBasis(left, up, ahead), out: -0.039 };

/** The signs of a place on their poles, and the picture that the scene reads for them (surfaces.ts). */
export interface Signs {
  readonly object: THREE.Group;
  readonly picture: THREE.Texture | null;
}

/**
 * Puts up the signs of a place, each towards who comes, and on both sides of a post that says so.
 *
 * @param grown How much larger than on a road they are, as in a picture of a small world.
 */
export async function signPosts(
  posts: readonly Post<string>[],
  texts: Pictures = signPictures,
  grown = 1,
): Promise<Signs> {
  const object = new THREE.Group();
  if (posts.length === 0) return { object, picture: null };
  const drawn = plates.get(texts) ?? platesOf(texts);
  plates.set(texts, drawn);
  const { picture, signs: made } = await drawn;
  const [metal, faces]: [Pile, Piece[]] = [new Pile(), []];
  const standing = (at: Point, angle: number): THREE.Matrix4 =>
    new THREE.Matrix4().makeRotationZ(angle).setPosition(...at, 0.1);
  for (const { signs, both = false, low, at, angle } of posts) {
    let top = low - between;
    for (const { code, wide, turned = 0 } of [...signs].reverse()) {
      const { shape, high } = made.get(code)!;
      const from = top + between;
      top = from + wide * high;
      for (const side of both ? [0, Math.PI] : [0]) {
        const [face, reverse] = [forth, behind].map(({ way, out }) =>
          standing(at, angle + turned + side)
            .multiply(way.clone().setPosition(out, 0, from))
            .scale(new THREE.Vector3(wide, wide, wide)),
        );
        faces.push(pieceOf(front, shape.clone().applyMatrix4(face!)));
        metal.add(shape, back, reverse);
      }
    }
    // A board needs two poles, which it hides the ends of.
    const widest = Math.max(...signs.map(({ wide }) => wide));
    const [feet, thick, tall] =
      widest > boards * grown
        ? [[-0.3, 0.3], 0.055 * grown, top - 0.1]
        : [[0], 0.03 * grown, top + 0.03];
    for (const foot of feet) {
      const stick = new THREE.CylinderGeometry(thick, thick, tall, 10)
        .rotateX(Math.PI / 2)
        .translate(thick - 0.03, foot * widest, tall / 2);
      metal.add(stick, pole, standing(at, angle));
    }
  }
  const poles = metal.mesh();
  // A sign is thin, so the sun finds it from whatever side it comes.
  object.add(poles, casterOf([poles.geometry], Infinity, true), patterned(faces));
  return { object, picture };
}

/** The words on a bus and on a taxi, in one picture: the lamps of the bus above, and the sign of the taxi under them. */
function words(): THREE.Texture {
  const [context, texture] = drawing(1024, 256);
  context.fillStyle = '#ffb02e';
  context.textBaseline = 'middle';
  context.font = '700 92px Arial, sans-serif';
  context.fillText('2  Jönköping', 40, 68);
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
