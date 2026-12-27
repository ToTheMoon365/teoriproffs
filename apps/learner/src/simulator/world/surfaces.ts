// What has a pattern or shows a picture: walls and roofs, the windows, the stone
// of the kerbs, the bark of the trees, the signs, and the words on a taxi and on
// a bus. One material draws all of them, because each material is a program of
// its own that the phone has to translate before the first picture.
import * as THREE from 'three';

import { noise } from './noise';
import { shared } from './shared';
import { linear, numbered } from './solid';

/** The patterns, in the order of the numbers that the shader knows them by: first those of a house, and last those that show a picture. */
const kinds = [
  'boards',
  'tiles',
  'plaster',
  'bricks',
  'kerb',
  'bark',
  'birch',
  'pane',
  'sign',
  'taxi',
  'board',
] as const;
type Kind = (typeof kinds)[number];

/** The pictures that are shown: the rooms behind the windows, the signs, and the words on a taxi and on a bus. */
export const pictures: Readonly<
  Record<'rooms' | 'signs' | 'words', { value: THREE.Texture | null }>
> = { rooms: { value: null }, signs: { value: null }, words: { value: null } };

/** What has a pattern, in a colour of its own. */
export interface Surface {
  readonly kind: Kind;
  readonly colour: string;
}

/** Pieces of one surface, as lists of numbers. */
export interface Piece {
  readonly surface: Surface;
  readonly places: ArrayLike<number>;
  readonly ways: ArrayLike<number>;
  /**
   * Where each point is on its pattern in metres, or in its picture, with two
   * numbers or three. For bark it is the place on its own tree.
   */
  readonly spots: ArrayLike<number>;
  readonly corners: ArrayLike<number>;
}

/** A shape of three's as a piece, with its own places on the pattern. */
export const pieceOf = (surface: Surface, shape: THREE.BufferGeometry): Piece => ({
  surface,
  places: shape.getAttribute('position').array,
  ways: shape.getAttribute('normal').array,
  spots: shape.getAttribute('uv').array,
  corners: shape.getIndex()!.array,
});

/** Pieces of any surfaces as one thing to draw, in which each point knows its colour and its pattern. */
export function patterned(pieces: readonly Piece[]): THREE.Mesh {
  const points = pieces.reduce((sum, { places }) => sum + places.length / 3, 0);
  const total = pieces.reduce((sum, { corners }) => sum + corners.length, 0);
  const places = new Float32Array(points * 3);
  const ways = new Float32Array(points * 3);
  const spots = new Float32Array(points * 3);
  const tints = new Uint8Array(points * 4);
  const index = new (points < 65_536 ? Uint16Array : Uint32Array)(total);
  let first = 0;
  let corner = 0;
  for (const { surface, ...piece } of pieces) {
    const count = piece.places.length / 3;
    const size = piece.spots.length / count;
    places.set(piece.places, first * 3);
    ways.set(piece.ways, first * 3);
    const hex = new THREE.Color(surface.colour).getHex();
    const tint = [hex >> 16, (hex >> 8) & 255, hex & 255, kinds.indexOf(surface.kind)];
    for (let point = 0; point < count; point += 1) {
      for (let part = 0; part < size; part += 1) {
        spots[(first + point) * 3 + part] = piece.spots[point * size + part]!;
      }
      tints.set(tint, (first + point) * 4);
    }
    for (let at = 0; at < piece.corners.length; at += 1) {
      index[corner + at] = first + piece.corners[at]!;
    }
    corner += piece.corners.length;
    first += count;
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(places, 3));
  shape.setAttribute('normal', new THREE.BufferAttribute(ways, 3));
  shape.setAttribute('spot', new THREE.BufferAttribute(spots, 3));
  shape.setAttribute('tint', new THREE.BufferAttribute(tints, 4, true));
  shape.setIndex(new THREE.BufferAttribute(index, 1));
  const mesh = new THREE.Mesh(shape, material);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * `drawn` gives the colour of a point with its pattern. It also sets how rough
 * and glossy the point is, how much it shines by itself, and how far its
 * pattern tilts it aside and up.
 */
const pattern = `${numbered(kinds)}
uniform sampler2D noiseTex, rooms, signs, words; uniform float snow, wet, dark;
varying vec4 vTint; varying vec3 vSpot, vAt, vWay;
float rough = 0.92, gloss = 0.04; vec3 shining = vec3(0.0); vec2 tilt = vec2(0.0);
const vec3 snowy = vec3(0.86, 0.9, 0.96);
vec3 drawn(vec3 colour) {
  int kind = int(vTint.a * 255.0 + 0.5);
  vec2 m = vSpot.xy;
  // Which board, tile or brick it is on, and the places in the noise that it reads.
  vec2 k = vec2(0.0), a = m, b = m, c = m;
  float around = atan(vSpot.y, vSpot.x);
  if (kind == BOARDS) { k.x = m.x / 0.19; a = m * vec2(0.9, 0.06); b = vec2(floor(k.x) * 0.173, m.y * 0.021); }
  else if (kind == TILES) { k = m / vec2(0.235, 0.34); a = floor(k) * vec2(0.137, 0.211); b = m * 0.31; c = m * 0.05; }
  else if (kind == PLASTER) { a = m * 0.7; b = m * 0.05; c = m * vec2(0.4, 0.02); }
  else if (kind == BRICKS) { k.y = m.y / 0.075; k.x = m.x / 0.25 + mod(floor(k.y), 2.0) * 0.5; a = floor(k) * vec2(0.071, 0.113); }
  else if (kind == KERB) { a = vAt.xy * 5.3 + vAt.z; b = vAt.xy * 0.3; }
  else if (kind == BIRCH) { a = vec2(around * 0.12, vSpot.z * 0.9); b = vec2(around * 0.05, vSpot.z * 0.21); }
  else a = vec2(around * 0.5, vSpot.z * 0.16);
  // No point may work out how large it is inside a branch, so all of that is done here.
  vec4 q = texture2D(noiseTex, a), r = texture2D(noiseTex, b), s = texture2D(noiseTex, c);
  vec2 f = fract(k), wide = fwidth(k), dx = dFdx(m), dy = dFdy(m);
  if (kind == PANE) {
    // Glass with a room behind it, where a lamp is lit in the evening.
    vec3 room = textureGrad(rooms, m, dx, dy).rgb;
    rough = 0.08; gloss = 0.078; shining = room * vec3(1.5, 0.676, 0.16) * dark;
    colour *= room * (dark > 0.5 ? 0.215 : 1.0);
  } else if (kind == SIGN) {
    colour = textureGrad(signs, m, dx, dy).rgb;
    rough = 0.38; shining = 0.05 * colour;
  } else if (kind >= TAXI) {
    vec3 seen = textureGrad(words, m, dx, dy).rgb;
    rough = kind == TAXI ? 0.4 : 0.3; shining = (kind == TAXI ? 0.25 : 1.1) * seen;
    colour *= seen;
  } else if (kind == BOARDS) {
    // Boards that stand, with a narrow board over each joint.
    rough = 0.86;
    float e1 = smoothstep(0.0, 0.02 + wide.x, abs(f.x - 0.36)), e2 = smoothstep(0.0, 0.02 + wide.x, abs(f.x - 0.64)), fade = clamp(1.4 - wide.x * 5.0, 0.0, 1.0);
    colour *= (0.84 + 0.22 * q.a) * (0.9 + 0.2 * r.r) * mix(1.0, 0.42 + 0.58 * min(e1, e2), fade) * mix(0.72, 1.0, smoothstep(0.0, 0.7, m.y));
    tilt.x = fade * 0.55 * (smoothstep(0.0, 0.05, abs(f.x - 0.34)) - smoothstep(0.0, 0.05, abs(f.x - 0.66)));
  } else if (kind == TILES) {
    // Curved roof tiles in rows, with some moss.
    rough = 0.78;
    float fade = clamp(1.5 - max(wide.x, wide.y) * 3.0, 0.0, 1.0);
    colour *= (0.78 + 0.34 * q.r) * (0.86 + 0.24 * r.a) * mix(1.0, 0.8 + 0.2 * sin(f.x * 6.2832), fade) * mix(1.0, smoothstep(0.0, 0.16, f.y) * 0.5 + 0.5, fade);
    colour = mix(colour, vec3(0.16, 0.18, 0.12), smoothstep(0.6, 0.8, s.r) * 0.35);
    tilt = fade * vec2(-cos(f.x * 6.2832) * 0.6, f.y < 0.12 ? -0.35 : 0.1);
  } else if (kind == PLASTER) {
    colour *= (0.9 + 0.14 * q.a) * (0.92 + 0.16 * r.r) * (0.95 + 0.1 * s.r) * mix(0.75, 1.0, smoothstep(0.0, 0.9, m.y));
    tilt = (q.gb - 0.5) * 0.25;
  } else if (kind == BRICKS) {
    rough = 0.9;
    float aw = max(wide.x, wide.y), fade = clamp(1.4 - aw * 2.6, 0.0, 1.0);
    float mortar = 1.0 - smoothstep(0.03, 0.06 + aw, min(f.x, 1.0 - f.x) * 3.0) * smoothstep(0.05, 0.12 + aw, min(f.y, 1.0 - f.y));
    colour = mix(colour * (0.72 + 0.5 * q.r), vec3(0.42, 0.40, 0.37), mortar * fade * 0.8);
  } else if (kind == KERB) {
    // Stones of a metre each, that are dark where they meet and at the road.
    rough = mix(0.85, 0.3, wet);
    float joint = 1.0 - smoothstep(0.004, 0.012, abs(fract(m.x) - 0.5));
    colour *= (0.72 + 0.5 * q.a) * (0.85 + 0.3 * r.r) * (1.0 - 0.55 * joint) * mix(0.62, 1.0, smoothstep(0.0, 0.09, vAt.z)) * mix(1.0, 0.6, wet);
    // The snow on them is round towards the road, and has some shade there.
    colour = mix(colour, snowy * mix(vec3(0.5, 0.56, 0.66), vec3(1.0), smoothstep(0.0, 0.15, m.y)), smoothstep(0.35, 0.6, snow) * smoothstep(0.08, 0.11, vAt.z));
  } else if (kind == BIRCH) {
    // White, with black marks, and dark at the ground.
    float mark = smoothstep(0.60, 0.66, q.r) * smoothstep(0.42, 0.6, r.r) + smoothstep(0.7, 0.0, vSpot.z) * smoothstep(0.35, 0.6, q.a);
    colour = mix(colour * (0.86 + 0.2 * r.r), vec3(0.045, 0.04, 0.036), clamp(mark, 0.0, 1.0));
  } else colour *= 0.55 + 1.44 * q.a * q.r;
  // Snow lies on what faces up of a house, and the rain makes the rest of it dark.
  float house = kind < KERB ? 1.0 : 0.0, white = house * smoothstep(0.35, 0.75, vWay.z) * smoothstep(0.15, 0.6, snow);
  tilt *= 1.0 - 0.8 * white;
  return mix(colour, snowy, white) * mix(1.0, 0.78, house * wet * (1.0 - white));
}`;

const material = new THREE.MeshStandardMaterial();
material.onBeforeCompile = (shader) => {
  const { snow, wet, dark } = shared;
  Object.assign(shader.uniforms, { ...pictures, noiseTex: noise, snow, wet, dark });
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
attribute vec3 spot; attribute vec4 tint; varying vec4 vTint; varying vec3 vSpot, vAt, vWay;
${linear}`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
vTint = vec4(linear(tint.rgb), tint.a); vSpot = spot; vAt = position; vWay = normal;
#ifdef USE_INSTANCING
vWay = mat3(instanceMatrix) * vWay;
#endif
vWay = normalize(mat3(modelMatrix) * vWay);`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${pattern}`)
    .replace('#include <color_fragment>', 'diffuseColor.rgb = drawn(vTint.rgb);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = shining;')
    .replace(
      '#include <lights_physical_fragment>',
      `#include <lights_physical_fragment>
material.specularColor = material.specularColorBlended = vec3(gloss);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `vec3 way = normalize(vWay), aside = normalize(abs(way.z) > 0.95 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 0.0, 1.0), way));
normal = normalize((viewMatrix * vec4(way + aside * tilt.x + cross(way, aside) * tilt.y, 0.0)).xyz);`,
    );
};
material.customProgramCacheKey = () => 'patterned';
