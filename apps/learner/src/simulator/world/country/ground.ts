// The ground beside the country road: its grass and the floor of its forest,
// the side roads with their round corners, the fields, and the gravel of the
// yards. Each point of a mesh knows where it is, and the shader of the ground
// (ground.ts) draws it as sharp as the screen.
import {
  cornerOf,
  cornerRadius,
  forestAt,
  type LongRoad,
  type Point,
  type SideRoad,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { groundOf, type GroundReads } from '../ground';
import { Part, unpainted, type OwnLand } from '../road-ground';

import { landOut, leftOf, openingsOn, sides, type Side } from './landscape';

/** Where a side road is that is not there. */
const nowhere = 900;
/** Beyond the corner a side road without asphalt has two tracks of gravel. */
const gravelFrom = cornerRadius + 1;

/** Whether a side road has asphalt only where it meets the road. */
const isGravel = ({ long }: SideRoad): boolean => long < 100;

/** The land knows how far out it is, and where it is by a side road: how far beside its middle, half its width, and from where it is gravel. */
const landReads: GroundReads = {
  name: 'country ',
  uniforms: {},
  vertex: {
    declares:
      'attribute vec4 spot; attribute float woods; varying vec4 vSpot; varying float vWoods;',
    hands: 'vWorld = position; vSpot = spot; vWoods = woods;',
  },
  fragment: `varying vec4 vSpot; varying float vWoods;
float offSide(vec2 q) { const float r = ${cornerRadius.toFixed(1)}; return max(q.x, q.y) < r ? r - length(r - q) : min(q.x, q.y); }
vec4 gmap(vec2 p) { float beside = abs(vSpot.y); vec4 n = texture2D(noiseTex, p * 0.13); float off = min(vSpot.x, offSide(vec2(beside - vSpot.z, vSpot.x))), edge = 0.55 + 0.35 * n.r, gravel = 1.0 - smoothstep(edge, edge + 0.25, off);
if (vSpot.x > vSpot.w && beside < vSpot.z + 1.5) { float wheel = abs(beside - 0.95) + 0.5 * (n.g - 0.5); gravel = smoothstep(0.62, 0.42, wheel); off = 1.0; }
return vec4(off + 0.3, 0.0, gravel, vWoods * smoothstep(10.5, 15.0, off + 4.0 * (n.r - 0.5))); }
float painted(vec2 p) { return 0.0; }
float pooled(float soft, float worn) { return 0.0; }
float ploughed() { return 0.0; }`,
};

/** Where the land has points on its way out from the asphalt, before the last ones behind the forest, in metres. */
const outwards = [0, 16, 90] as const;
/** So far to each side of a side road the land knows of it, in metres. */
const knows = 26;

/** The side road on a side that a place is by, if any. */
const sideRoadBy = ({ sideRoads = [] }: LongRoad, side: Side, s: number): SideRoad | undefined =>
  sideRoads.find((one) => one.side === side && Math.abs(s - one.at) < knows);

/** The land of the country road, from its asphalt to behind the edge of the forest. */
export function countryLand(road: LongRoad): OwnLand {
  const { line } = road;
  const openings = sides.flatMap(openingsOn);
  return {
    reads: landReads,
    rows: [
      ...openings.flatMap(({ at, half }) => [at - half - 1, at + half + 1]),
      ...(road.sideRoads ?? []).flatMap(({ at }) => [at - knows, at, at + knows]),
    ],
    lay: (part, _, rows) => {
      const middle = (rows[0] + rows[1]) / 2;
      for (const side of sides) {
        const by = sideRoadBy(road, side, middle);
        const outs = rows.map((s) => [...outwards, landOut(side, s)].sort((a, b) => a - b));
        for (let band = 0; band < outwards.length; band += 1) {
          // Against the clock from above, so that the ground looks up.
          const points = rows.flatMap((s, row) => {
            const pair = [outs[row]![band]!, outs[row]![band + 1]!].map((out) => ({ s, out }));
            return side === 'left' ? pair : pair.reverse();
          });
          part.quad(
            points.map(({ s, out }): Point => {
              const { x, y } = line.at(s, leftOf(side, s, out));
              return [x, y];
            }),
          );
          part.give(
            'spot',
            points.map(({ s, out }) => [
              out,
              by === undefined ? nowhere : s - by.at,
              by?.half ?? 0,
              by !== undefined && isGravel(by) ? gravelFrom : nowhere,
            ]),
          );
          part.give(
            'woods',
            points.map(({ s }) => [forestAt(s)]),
          );
        }
      }
    },
  };
}

/** The asphalt of a side road, whose points know the same as those of the road (road-ground.ts). */
export function laySideRoad(part: Part, { line }: LongRoad, one: SideRoad): void {
  const { at, side, half, long } = one;
  const ends = isGravel(one) ? gravelFrom + 0.4 : long;
  // The rows round the corner, and then straight on out.
  const rows: Point[] = [
    ...cornerOf(one, 10),
    ...Array.from({ length: Math.ceil((ends - cornerRadius) / 12) }, (_, index): Point => [
      half,
      Math.min(ends, cornerRadius + (index + 1) * 12),
    ]),
  ];
  // Whoever drives out along it has the one side to the right, and whoever comes back the other one.
  const way = side === 'right' ? -1 : 1;
  rows.slice(1).forEach((next, index) => {
    const points = [rows[index]!, next].flatMap(([wide, out]) =>
      [1, -1].map((beside) => ({ beside, wide, out })),
    );
    part.quad(
      points.map(({ beside, wide, out }): Point => {
        const { x, y } = line.at(at, leftOf(side, at, out));
        const { angle } = line.at(at);
        const along = way * beside * wide;
        return [x + Math.cos(angle) * along, y + Math.sin(angle) * along];
      }),
    );
    part.give(
      'spot',
      points.map(({ beside, wide, out }) => [
        out,
        -beside * wide,
        beside > 0 ? 0 : 2 * wide,
        beside > 0 ? 2 * wide : 0,
      ]),
    );
    const lanes = [-1.35, 1.35, unpainted.noLane, unpainted.noLane];
    part.give(
      'lanes',
      points.map(() => lanes),
    );
    for (const name of ['lineA', 'lineB', 'lineC']) {
      part.give(
        name,
        points.map(() => unpainted.line),
      );
    }
    part.give(
      'chevron',
      points.map(() => unpainted.chevron),
    );
  });
}

// ---------------------------------------------------------------- fields and yards

/** How high over the land a yard lies, so that one sees all of it. */
const yardHigh = 0.02;
const gravel: Colours = ['#b3aa98', '#9c9382'];

/** What a patch of ground is: a crop with the tracks of the tractor in it, grass that is cut in stripes, or the stones of a yard or a railway. */
const patchKinds = { crop: 0, cut: 1, stones: 2 } as const;
export type PatchKind = keyof typeof patchKinds;
/** The two colours that a patch has in turns. */
export type Colours = readonly [string, string];

/** A patch of ground knows where on it each of its points is, and has colours of its own. */
const patchReads: GroundReads = {
  name: 'patch ',
  uniforms: {},
  vertex: {
    declares: `attribute vec4 rim; attribute vec4 colourA; attribute vec4 colourB; uniform float snow;
varying vec4 vRim; varying float vKind; varying vec3 grassA, grassB;`,
    // The snow presses the crop down.
    hands:
      'vWorld = position; vRim = rim; vKind = colourA.w; grassA = colourA.rgb; grassB = colourB.rgb; transformed.z -= colourB.w * 0.8 * snow;',
  },
  grass: 'varying vec3 grassA, grassB;',
  fragment: `varying vec4 vRim; varying float vKind;
vec4 gmap(vec2 p) { float n = texture2D(noiseTex, p * 0.13).r; vec2 q = vRim.zw - abs(vRim.xy);
if (vKind > 1.5) { float r = 2.5, in_ = r - length(max(r - q, 0.0)); return vec4(in_ + 1.5 * (n - 0.75), 0.0, 0.0, 0.0); }
float across = vRim.y + vRim.w, tram = abs(abs(mod(across + 9.0, 24.0) - 12.0) - 0.95);
// The rows that the crop was sown in, where one is near enough to see them.
float sown = 0.5 + 0.5 * sin(across * 25.0), near = clamp(1.6 - fwidth(across) * 9.0, 0.0, 1.0);
float dark = vKind < 0.5 ? max(0.8 * smoothstep(0.42, 0.24, tram), 0.3 * mix(0.5, sown, near)) : 0.16 * step(0.5, fract(across / 7.0));
return vec4(1.0, 0.0, 0.0, dark); }
float painted(vec2 p) { return 0.0; }
float pooled(float soft, float worn) { return 0.0; }
float ploughed() { return 0.0; }`,
};

let patch: THREE.Material | undefined;
/** The material of every field and yard, whose program is the same. The sides of a field are seen from both sides. */
export function patchMaterial(): THREE.Material {
  if (patch === undefined) {
    patch = groundOf(patchReads, true);
    patch.side = THREE.DoubleSide;
  }
  return patch;
}

/** A point of a patch: where it is in the world, where on the patch from its middle, with half its two sides, in metres, and its colours. */
export interface PatchPoint {
  readonly at: readonly [x: number, y: number, z: number];
  readonly rim: readonly [along: number, across: number, halfLong: number, halfWide: number];
  readonly colours: Colours;
}

const lights = new Map<string, readonly number[]>();
/** A colour as the light that the shaders reckon with. */
function light(colour: string): readonly number[] {
  const known = lights.get(colour) ?? new THREE.Color(colour).toArray();
  lights.set(colour, known);
  return known;
}

/** Lays four points of a patch: right and left at the start, and right and left at the end. */
export function layPatch(part: Part, kind: PatchKind, points: readonly PatchPoint[]): void {
  part.quad(points.map(({ at }) => at));
  part.give(
    'rim',
    points.map(({ rim }) => rim),
  );
  part.give(
    'colourA',
    points.map(({ colours }) => [...light(colours[0]), patchKinds[kind]]),
  );
  // How high it stands goes with the other colour, because the snow presses it down.
  part.give(
    'colourB',
    points.map(({ colours, at }) => [...light(colours[1]), Math.max(0, at[2] - yardHigh)]),
  );
}

/** A yard of gravel round a place: how long and how wide it is, and which way its length goes. */
export function layYard(
  part: Part,
  [x, y]: Point,
  [long, wide]: readonly [long: number, wide: number],
  angle: number,
): void {
  const [cos, sin] = [Math.cos(angle) * long, Math.sin(angle) * long];
  layPath(part, [x - cos / 2, y - sin / 2], [x + cos / 2, y + sin / 2], wide, false);
}

/** A path of gravel from one place to another. Where it begins at a road it is cut off, and its other end is round. */
export function layPath(
  part: Part,
  [x0, y0]: Point,
  [x1, y1]: Point,
  wide: number,
  isAtRoad = true,
): void {
  const drawn = Math.hypot(x1 - x0, y1 - y0);
  const long = drawn + (isAtRoad ? 6 : 0);
  const [cos, sin] = [(x1 - x0) / drawn, (y1 - y0) / drawn];
  const corner = (along: number, across: number): PatchPoint => ({
    at: [
      x0 + cos * along - (sin * across * wide) / 2,
      y0 + sin * along + (cos * across * wide) / 2,
      yardHigh,
    ],
    rim: [along - drawn + long / 2, (across * wide) / 2, long / 2, wide / 2],
    colours: gravel,
  });
  layPatch(part, 'stones', [corner(0, -1), corner(0, 1), corner(drawn, -1), corner(drawn, 1)]);
}
