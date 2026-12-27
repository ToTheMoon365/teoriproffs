// A long road in the world, built once: its ground, the rails, the posts and
// the signs beside it, and the forest. Every situation has its own stretch of
// it, so nothing is built between two of them.
import {
  stretchesOf,
  type LongRoad,
  type Post,
  type Rail,
  type RoadShot,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { limitPicture, longRoadPictures } from '../signPictures';

import { forestAlong, type Woods } from './forest';
import type { Lamp } from './lamps';
import { makeNoise } from './noise';
import { partsOf, pieceLong, showFrom, type Piece } from './pieces';
import { rest } from './rest';
import { layRoad, type OwnLand } from './road-ground';
import { throwsShadow } from './shared';
import { signPosts, type Signs } from './signs';
import { Pile, type Look } from './solid';

const steel: Look = { colour: '#a9afb4', metal: 0.55, rough: 0.45, bare: true };
const post: Look = { colour: '#8d9398', metal: 0.6, rough: 0.5, bare: true };
const plastic: Look = { colour: '#efefec', rough: 0.55, bare: true };
const black: Look = { colour: '#17191c', rough: 0.6, bare: true };
const reflector: Look = { colour: '#f4d9a8', rough: 0.25, glow: 0.12, bare: true };

/** The section of a rail: how far out from its middle, and how high, in metres. */
const beam = [
  [-0.03, 0.44],
  [0.045, 0.49],
  [0.045, 0.545],
  [-0.03, 0.6],
  [0.045, 0.655],
  [0.045, 0.71],
  [-0.03, 0.755],
] as const;
/** How many pieces of the road the graphics chip gets at once. */
const atOnce = 4;
/** How far it is between two posts of a rail, and between two of the white posts beside the road. */
const every = { rail: 4, white: 50 };

/** The steel of a rail from one place to another. */
function rail(
  { line }: LongRoad,
  { middle }: Rail,
  from: number,
  to: number,
): THREE.BufferGeometry {
  const [places, corners]: [number[], number[]] = [[], []];
  const count = Math.round((to - from) / every.rail);
  // Each strip of the section has points of its own, so that its corners stay sharp.
  const strips = beam.slice(1).map((end, index) => [beam[index]!, end] as const);
  for (let row = 0; row <= count; row += 1) {
    const s = from + ((to - from) * row) / count;
    for (const [out, high] of strips.flat()) {
      const { x, y } = line.at(s, middle(s) + out);
      places.push(x, y, high);
    }
  }
  const wide = strips.length * 2;
  for (let row = 0; row < count; row += 1) {
    for (let strip = 0; strip < strips.length; strip += 1) {
      const a = row * wide + strip * 2;
      const b = a + wide;
      corners.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  shape.setIndex(corners);
  shape.computeVertexNormals();
  return shape;
}

/** What moves beside a road, in the drives that have it. */
export type Beside = Pick<RoadShot, 'rails' | 'animals'>;

/** What a road has of its own, when it is no motorway: its land, its forest and what stands there. */
export interface Surroundings {
  readonly land: OwnLand;
  readonly woods: Woods;
  /** Whether one of the white posts along the edges stands at a place. */
  readonly hasPost: (s: number, d: number) => boolean;
  /** The pictures of its signs, by the names that its posts know them by. */
  readonly pictures: Readonly<Record<string, string>>;
  /** The signs for others than the learner. */
  readonly posts: readonly Post<string>[];
  /** What else stands there, by the number of its piece of the road, and what of it one only sees from above. */
  readonly things: readonly (readonly THREE.Object3D[])[];
  readonly above: readonly (readonly THREE.Object3D[])[];
  readonly lamps: readonly Lamp[];
  /** Shows what moves beside the road, at a time in seconds. Gives whether it threw another shadow before. */
  readonly show: (beside: Beside, clock: number) => boolean;
}

/** The rails with their posts, and the white posts along the edges, piece after piece. */
async function furniture(
  road: LongRoad,
  hasPost: Surroundings['hasPost'] = () => true,
): Promise<THREE.Mesh[]> {
  const { line, rails, asphalt } = road;
  const place = new THREE.Matrix4();
  const put = (s: number, d: number): THREE.Matrix4 => {
    const { x, y, angle } = line.at(s, d);
    return place.makeRotationZ(angle).setPosition(x, y, 0);
  };
  const box = (deep: number, wide: number, [low, high]: readonly [number, number]) =>
    new THREE.BoxGeometry(deep, wide, high - low).translate(0, 0, (low + high) / 2);
  const parts = {
    post: box(0.06, 0.1, [0, 0.74]),
    white: box(0.05, 0.12, [0, 0.96]),
    band: box(0.056, 0.126, [0.72, 0.9]),
    shine: box(0.062, 0.05, [0.75, 0.87]),
  };
  const pieces: THREE.Mesh[] = [];
  for (let from = 0; from < line.length; from += pieceLong) {
    const pile = new Pile();
    const to = Math.min(from + pieceLong, line.length);
    for (const one of rails) {
      pile.addThin(rail(road, one, from, to), steel);
      for (let s = from; s < to; s += every.rail) pile.add(parts.post, post, put(s, one.middle(s)));
    }
    for (let s = from + 20; s < to; s += every.white) {
      // One on each outer edge of the asphalt that is there.
      const here = asphalt.filter(
        (piece) => s > piece.from && s < piece.to && piece.to - piece.from > 50,
      );
      const edges = [
        Math.max(...here.map(({ left }) => left(s))) + 0.6,
        Math.min(...here.map(({ right }) => right(s))) - 0.6,
      ];
      for (const d of edges) {
        if (!hasPost(s, d)) continue;
        const at = put(s, d);
        pile
          .add(parts.white, plastic, at)
          .add(parts.band, black, at)
          .add(parts.shine, reflector, at);
      }
    }
    pieces.push(throwsShadow(pile.mesh()));
    await rest();
  }
  return pieces;
}

/** The signs beside the road, each towards whoever comes along it. */
function postsOf({ line, posts }: LongRoad): Post<string>[] {
  return posts.map(({ s, d, code, says, wide, low }) => {
    const { x, y, angle } = line.at(s, d);
    return {
      signs: [{ code: says === undefined ? code : `${code} ${String(says)}`, wide }],
      low,
      at: [x, y],
      angle,
    };
  });
}

/** The pictures of the signs that a road has, by the names that its posts know them by. */
const picturesOf = ({ posts }: LongRoad): Readonly<Record<string, string>> =>
  Object.fromEntries(
    posts.map(({ code, says }) =>
      says === undefined
        ? [code, longRoadPictures[code as keyof typeof longRoadPictures]]
        : [`${code} ${String(says)}`, limitPicture(says)],
    ),
  );

export class LongRoadPlace {
  readonly object = new THREE.Group();
  /** Nothing lights a road between two towns but those who drive there, unless it goes through a village. */
  readonly lamps: readonly Lamp[];
  readonly picture: THREE.Texture | null;
  readonly show: Surroundings['show'];
  private readonly pieces: readonly Piece[];

  private constructor(
    pieces: readonly Piece[],
    { object, picture }: Signs,
    { lamps = [], show = () => false }: Partial<Surroundings>,
  ) {
    this.pieces = pieces;
    this.picture = picture;
    this.lamps = lamps;
    this.show = show;
    this.object.add(object, ...pieces.flatMap(partsOf));
  }

  static async build(
    road: LongRoad,
    own?: (road: LongRoad) => Promise<Surroundings>,
  ): Promise<LongRoadPlace> {
    makeNoise();
    await rest();
    const round = await own?.(road);
    const [ground, beside] = [
      await layRoad(road, round?.land),
      await furniture(road, round?.hasPost),
    ];
    const forest = await forestAlong(road, stretchesOf(road), round?.woods);
    const pieces = forest.map(({ all, ...trees }, index): Piece => {
      const { x, y } = road.line.at((index + 0.5) * pieceLong);
      const at = new THREE.Vector3(x, y, 0);
      const things = round?.things[index] ?? [];
      const high = round?.above[index] ?? [];
      return { at, all: [...ground[index]!, beside[index]!, ...things, ...all], ...trees, high };
    });
    const signs = await signPosts(
      [...postsOf(road), ...(round?.posts ?? [])],
      round?.pictures ?? picturesOf(road),
    );
    return new LongRoadPlace(pieces, signs, round ?? {});
  }

  look(eye: THREE.Vector3, haze: number): void {
    showFrom(this.pieces, eye, haze);
  }

  /** Gives the graphics chip all of the road, some pieces at a time, so that none of them has to wait for that when it comes into sight. */
  async upload(draw: () => void): Promise<void> {
    for (let first = 0; first < this.pieces.length; first += atOnce) {
      const now = this.pieces.slice(first, first + atOnce);
      const show = (seen: boolean): void => {
        for (const part of now.flatMap(partsOf)) {
          part.frustumCulled = !seen;
          part.visible = seen;
        }
      };
      for (const part of this.pieces.flatMap(partsOf)) part.visible = false;
      show(true);
      draw();
      show(false);
      await rest(0);
    }
  }
}
