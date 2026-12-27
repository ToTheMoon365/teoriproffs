// Everything that has a colour of its own and no picture is made of one
// material, so that a whole vehicle or all the fences are drawn at once: each
// point knows its colour and how it shines.
import * as THREE from 'three';

import { carrying, poses } from './bones';
import { shadowLayer, shared } from './shared';

/** What is drawn on something, in the order of the numbers that the shaders know it by. */
const patterns = ['none', 'seams', 'lamp', 'flag', 'grain', 'wood', 'skin'] as const;

/** What something is made of. */
export interface Look {
  readonly colour: string;
  /** From 0 to 1, as three has them. */
  readonly metal?: number;
  readonly rough?: number;
  /** Under a coat of clear varnish, as the paint of a car is. */
  readonly coat?: boolean;
  /** How strongly it shines by itself, up to 2. */
  readonly glow?: number;
  /** Lit as if nothing stood round it. */
  readonly bare?: boolean;
  /**
   * What is drawn on it: the lines between the doors of a car, the light of a
   * street lamp in the dark, a flag that the wind moves, or grain, wood or skin
   * in the cabin.
   */
  readonly pattern?: (typeof patterns)[number];
}

/** What the parts of the models are made of, by the names that the models use. */
export const looks: Readonly<Record<string, Look>> = {
  plastic: { colour: '#1b1e22', rough: 0.72 },
  dark: { colour: '#0c0e11', rough: 0.85 },
  rubber: { colour: '#0b0c0e', rough: 0.6 },
  gloss: { colour: '#07090b', rough: 0.25, coat: true, bare: true },
  lamp: { colour: '#4b525a', metal: 0.85, rough: 0.28 },
  beam: { colour: '#dfe8f2', metal: 0.1, rough: 0.05, coat: true, bare: true },
  glow: { colour: '#f4f8ff', rough: 0.4, glow: 0.46, bare: true },
  tail: { colour: '#8d0f12', rough: 0.12, coat: true, bare: true },
  tailglow: { colour: '#d3201f', rough: 0.4, glow: 0.52, bare: true },
  mirror: { colour: '#c8d0d8', metal: 1, rough: 0.03, bare: true },
  cloth: { colour: '#2a2e34', rough: 0.92 },
  plate: { colour: '#f5f5f0', rough: 0.5, bare: true },
  tyre: { colour: '#17181a', rough: 0.9, bare: true },
  alloy: { colour: '#b9bfc6', metal: 0.9, rough: 0.28 },
  steel: { colour: '#5a5f66', metal: 0.8, rough: 0.45 },
  hub: { colour: '#a7adb4', metal: 0.75, rough: 0.36 },
  trim: { colour: '#b4babf', metal: 0.7, rough: 0.38 },
  load: { colour: '#f0f0ec', rough: 0.48 },
  pole: { colour: '#e8b820', rough: 0.4, bare: true },
  lining: { colour: '#8f948f', rough: 0.9 },
  skin: { colour: '#d9a382', rough: 0.6 },
  hair: { colour: '#3a2a1e', rough: 0.8 },
  coat: { colour: '#46607a', rough: 0.9 },
  // The triangle of a slow vehicle, and the lamp on the roof of a tractor.
  slow: { colour: '#ff5a24', rough: 0.55, glow: 0.3, bare: true },
  slowrim: { colour: '#b8141a', rough: 0.35, glow: 0.1, bare: true },
  beacon: { colour: '#e8861a', rough: 0.2, coat: true, bare: true },
};

/** The paint of a vehicle. */
export const paint = (colour: string, seams = false, metal = 0.25): Look => ({
  colour,
  metal,
  rough: 0.42,
  coat: true,
  ...(seams && { pattern: 'seams' }),
});

const seamMap: { value: THREE.Texture | null } = { value: null };
/** Gives the paint of the cars the picture of the lines between their doors. */
export const setSeams = (texture: THREE.Texture): void => {
  seamMap.value = texture;
};

/** Turns a colour as people write it into light, for the shaders. */
export const linear =
  'vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }';

/** Names for a shader, each with its place in the list as its number. */
export const numbered = (names: readonly string[]): string =>
  names.map((name, number) => `#define ${name.toUpperCase()} ${String(number)}`).join('\n');

/** What the shaders read of each point: its colour, its pattern, how it shines, and the light that reaches it. */
export const looksIn = {
  vertex: `#include <common>
${numbered(patterns)}
attribute vec4 tint, feel; attribute float open; varying vec4 vTint, vFeel; varying float vOpen; varying vec3 vObj;
${linear}`,
  begin: 'vTint = vec4(linear(tint.rgb), tint.a); vFeel = feel; vOpen = open; vObj = position;',
  fragment: `#include <common>
${numbered(patterns)}
varying vec4 vTint, vFeel; varying float vOpen; varying vec3 vObj;`,
  colour: 'diffuseColor.rgb = vTint.rgb; int pattern = int(vTint.a * 255.0 + 0.5);',
} as const;

/**
 * The material of everything plain. Each material is a program of its own that
 * the phone has to translate before the first picture, so this one draws the
 * doors of the cars, the lamps in the street and the flag too.
 */
const solid = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.03 });
solid.onBeforeCompile = (shader) => {
  const { clock, dark } = shared;
  Object.assign(shader.uniforms, { seamMap, clock, dark, poses });
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `${looksIn.vertex}\n${carrying.head}\nvarying vec3 vObjN; uniform float clock;`,
    )
    .replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
vec3 moved = position;
${carrying.move('objectNormal')}
if (int(tint.a * 255.0 + 0.5) == FLAG) {
  // The flag hangs on its pole at x = 0, and the wind takes it more the farther out it is.
  float wave = position.x * 3.1 - clock * 4.6, free = smoothstep(0.0, 1.6, position.x);
  moved.y += free * (0.14 * sin(wave) + 0.03 * sin(clock * 2.1 + position.z * 2.0));
  moved.z -= 0.0315 * position.x * position.x;
  objectNormal = -sign(normal.y) * normalize(vec3(-0.42 * free * cos(wave), -1.0, 0.0));
}`,
    )
    .replace(
      '#include <begin_vertex>',
      `vec3 transformed = moved;\n${looksIn.begin} vObjN = normal;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `${looksIn.fragment}\nvarying vec3 vObjN; uniform sampler2D seamMap; uniform float dark;`,
    )
    .replace(
      '#include <color_fragment>',
      `${looksIn.colour}
// Where it is in the picture of the seams, and how large it is there, which no point may work out inside a branch.
vec3 an = abs(normalize(vObjN)); vec2 uv = an.y > max(an.x, an.z) ? vec2((vObj.x + 2.4) / 4.8, vObj.z / 1.8 * 0.375) : an.z > an.x ? vec2((vObj.x + 2.4) / 4.8, 0.375 + abs(vObj.y) * 0.25) : vObj.x < 0.0 ? vec2(abs(vObj.y), 0.625 + vObj.z / 1.6 * 0.375) : vec2(0.0, 0.62);
vec2 dx = dFdx(uv), dy = dFdy(uv); float fw = max(length(fwidth(vObj)) * 0.6, 0.0008);
if (pattern == SEAMS) {
  float sd = textureGrad(seamMap, uv, dx, dy).r * 0.032, gap = (1.0 - smoothstep(0.0022, 0.0022 + fw * 1.6, sd)) * clamp(0.0045 / fw, 0.0, 1.0);
  diffuseColor.rgb *= 1.0 - 0.86 * gap;
}`,
    )
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFeel.y;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFeel.x;')
    .replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance = pattern == LAMP ? dark * vec3(7.0, 4.86, 2.46) : vTint.rgb * vFeel.w * 2.0;',
    )
    .replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\nmaterial.clearcoat = vFeel.z;',
    )
    .replace(
      '#include <aomap_fragment>',
      `float opened = clamp(vOpen, 0.0, 1.0), shine = smoothstep(0.05, 0.75, opened); reflectedLight.indirectDiffuse *= opened; reflectedLight.directDiffuse *= mix(0.55, 1.0, smoothstep(0.0, 0.5, opened)); reflectedLight.indirectSpecular *= shine; clearcoatSpecularIndirect *= shine;`,
    );
};
solid.customProgramCacheKey = () => 'solid';

/**
 * A plain shape at one or more places. three has another program for what is
 * drawn at many places at once, so everything plain is drawn that way.
 */
export function solidMesh(shape: THREE.BufferGeometry, places = 1): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(shape, solid, places);
  mesh.receiveShadow = true;
  return mesh;
}

interface Piece {
  readonly shape: THREE.BufferGeometry;
  readonly look: Look;
  readonly at?: THREE.Matrix4 | undefined;
  /** 1, or -1 for the back of a thin piece. */
  readonly side: 1 | -1;
}

const still = new THREE.Matrix4();
const byte = (part: number): number => Math.round(Math.min(Math.max(part, 0), 1) * 255);
/** Four bytes as one number, which fills a list faster. Every phone keeps the first of them lowest. */
const four = (a: number, b: number, c: number, d: number): number =>
  (a | (b << 8) | (c << 16) | (d << 24)) >>> 0;

/** Gathers pieces of any looks into one shape, which is drawn at once. */
export class Pile {
  private readonly pieces: Piece[] = [];

  /** Adds a piece, where it is or moved by `at`, which may turn it and scale it evenly. */
  add(shape: THREE.BufferGeometry, look: Look, at?: THREE.Matrix4): this {
    this.pieces.push({ shape, look, at: at?.clone(), side: 1 });
    return this;
  }

  /** Adds a thin piece that is seen from behind too. Its back is drawn first, because one sees it through the front when it is glass. */
  addThin(shape: THREE.BufferGeometry, look: Look): this {
    this.pieces.push({ shape, look, side: -1 }, { shape, look, side: 1 });
    return this;
  }

  get empty(): boolean {
    return this.pieces.length === 0;
  }

  shape(): THREE.BufferGeometry {
    const sizes = this.pieces.map(({ shape }) => {
      const points = shape.getAttribute('position').count;
      return { points, corners: shape.getIndex()?.count ?? points };
    });
    const total = (of: 'points' | 'corners'): number =>
      sizes.reduce((sum, size) => sum + size[of], 0);
    const points = total('points');
    const place = new Float32Array(points * 3);
    const lit = new Int8Array(points * 4);
    const tint = new Uint32Array(points);
    const feel = new Uint32Array(points);
    const index =
      points < 65_536 ? new Uint16Array(total('corners')) : new Uint32Array(total('corners'));
    let point = 0;
    let corner = 0;
    this.pieces.forEach((piece, number) => {
      const { shape, look, side } = piece;
      const { points: count, corners } = sizes[number]!;
      this.lay(piece, count, place.subarray(point * 3), lit.subarray(point * 4));
      const hex = new THREE.Color(look.colour).getHex();
      const { metal = 0, rough = 1, coat = false, glow = 0, pattern = 'none' } = look;
      const own = four(hex >> 16, (hex >> 8) & 255, hex & 255, patterns.indexOf(pattern));
      tint.fill(own, point, point + count);
      const shine = four(byte(metal), byte(rough), coat ? 255 : 0, byte(glow / 2));
      feel.fill(shine, point, point + count);
      const from = shape.getIndex();
      for (let each = 0; each < corners; each += 1) {
        // The corners of a back go round the other way.
        const next = side > 0 ? each : corners - 1 - each;
        index[corner + each] = point + (from ? from.array[next]! : next);
      }
      point += count;
      corner += corners;
    });
    const all = new THREE.BufferGeometry();
    const packed = new THREE.InterleavedBuffer(lit, 4);
    all.setAttribute('position', new THREE.BufferAttribute(place, 3));
    all.setAttribute('normal', new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
    all.setAttribute('open', new THREE.InterleavedBufferAttribute(packed, 1, 3, true));
    all.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(tint.buffer), 4, true));
    all.setAttribute('feel', new THREE.BufferAttribute(new Uint8Array(feel.buffer), 4, true));
    all.setIndex(new THREE.BufferAttribute(index, 1));
    return all;
  }

  /** Where the points of a piece are, which way each one faces and how much light reaches it. */
  private lay(
    { shape, look, at, side }: Piece,
    count: number,
    place: Float32Array,
    lit: Int8Array,
  ): void {
    const from = shape.getAttribute('position').array;
    const normal = shape.getAttribute('normal');
    // The models have this packed already, and other shapes as three makes them.
    const packed = normal instanceof THREE.InterleavedBufferAttribute;
    const ways = packed ? normal.data.array : normal.array;
    const bare = !packed || look.bare === true;
    if (at === undefined && packed && side === 1) {
      place.set(from);
      lit.set(ways);
      if (bare) for (let each = 3; each < count * 4; each += 4) lit[each] = 127;
      return;
    }
    const [size, unit] = packed ? [4, 1] : [3, 127];
    const m = (at ?? still).elements;
    const scale = (side * unit) / Math.hypot(m[0], m[1], m[2]);
    for (let each = 0; each < count; each += 1) {
      const p = each * 3;
      const x = from[p]!;
      const y = from[p + 1]!;
      const z = from[p + 2]!;
      place[p] = m[0] * x + m[4] * y + m[8] * z + m[12];
      place[p + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      place[p + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const w = each * size;
      const a = ways[w]!;
      const b = ways[w + 1]!;
      const c = ways[w + 2]!;
      const to = each * 4;
      lit[to] = Math.round((m[0] * a + m[4] * b + m[8] * c) * scale);
      lit[to + 1] = Math.round((m[1] * a + m[5] * b + m[9] * c) * scale);
      lit[to + 2] = Math.round((m[2] * a + m[6] * b + m[10] * c) * scale);
      lit[to + 3] = bare ? 127 : ways[w + 3]!;
    }
  }

  /** The pieces as one thing to draw. */
  mesh(): THREE.InstancedMesh {
    return solidMesh(this.shape());
  }
}

/** What throws a shadow and is not seen: its far side does it, so that nothing darkens itself, or both sides of what is open. */
const closed = new THREE.MeshBasicMaterial();
const open = new THREE.MeshBasicMaterial({ shadowSide: THREE.DoubleSide });

/**
 * Throws the shadows of many shapes at once, without being seen. What lies more
 * than `reach` metres from the middle to any side is left out.
 */
export function casterOf(
  shapes: readonly THREE.BufferGeometry[],
  reach = Infinity,
  bothSides = false,
): THREE.Mesh {
  const total = shapes.reduce((sum, shape) => sum + shape.getAttribute('position').count, 0);
  const places = new Float32Array(total * 3);
  const corners: number[] = [];
  const near = (point: number): boolean =>
    Math.abs(places[3 * point]!) < reach && Math.abs(places[3 * point + 1]!) < reach;
  let first = 0;
  for (const shape of shapes) {
    const position = shape.getAttribute('position');
    places.set(position.array, first * 3);
    const index = shape.getIndex()!.array;
    for (let at = 0; at < index.length; at += 3) {
      const a = first + index[at]!;
      const b = first + index[at + 1]!;
      const c = first + index[at + 2]!;
      if (near(a) || near(b) || near(c)) corners.push(a, b, c);
    }
    first += position.count;
  }
  const all = new THREE.BufferGeometry();
  all.setAttribute('position', new THREE.BufferAttribute(places, 3));
  all.setIndex(corners);
  const mesh = new THREE.Mesh(all, bothSides ? open : closed);
  mesh.castShadow = true;
  mesh.layers.set(shadowLayer);
  return mesh;
}
