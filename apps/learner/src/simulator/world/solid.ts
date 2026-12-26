// Everything that has a colour of its own and no picture is made of one
// material, so that a whole vehicle or all the fences are drawn at once: each
// point knows its colour and how it shines.
import * as THREE from 'three';

import { shadowLayer } from './shared';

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
  /** What is drawn on it: the lines between the doors of a car, or grain, wood or skin in the cabin. */
  readonly pattern?: 'seams' | 'grain' | 'wood' | 'skin';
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

/** What the shaders read of each point: its colour, how it shines, and the light that reaches it. */
export const looksIn = {
  vertex: `#include <common>
attribute vec4 tint, feel; attribute float open; varying vec4 vTint, vFeel; varying float vOpen; varying vec3 vObj;
${linear}`,
  begin: `#include <begin_vertex>
vTint = vec4(linear(tint.rgb), tint.a); vFeel = feel; vOpen = open; vObj = position;`,
  fragment: `#include <common>
varying vec4 vTint, vFeel; varying float vOpen; varying vec3 vObj;`,
} as const;

/** The material of everything plain, with the lines of the doors on the paint of a car, and seen from both sides or one. */
function plain(seams: boolean, side: THREE.Side = THREE.FrontSide): THREE.Material {
  const material = new THREE.MeshPhysicalMaterial({
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    side,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seamMap = seamMap;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `${looksIn.vertex}${seams ? ' varying vec3 vObjN;' : ''}`)
      .replace('#include <begin_vertex>', `${looksIn.begin}${seams ? ' vObjN = normal;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `${looksIn.fragment}${seams ? ' varying vec3 vObjN; uniform sampler2D seamMap;' : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `diffuseColor.rgb = vTint.rgb;${
          seams
            ? `
vec3 an = abs(normalize(vObjN)); vec2 uv = an.y > max(an.x, an.z) ? vec2((vObj.x + 2.4) / 4.8, vObj.z / 1.8 * 0.375) : an.z > an.x ? vec2((vObj.x + 2.4) / 4.8, 0.375 + abs(vObj.y) * 0.25) : vObj.x < 0.0 ? vec2(abs(vObj.y), 0.625 + vObj.z / 1.6 * 0.375) : vec2(0.0, 0.62);
float sd = texture2D(seamMap, uv).r * 0.032, fw = max(length(fwidth(vObj)) * 0.6, 0.0008), gap = (1.0 - smoothstep(0.0022, 0.0022 + fw * 1.6, sd)) * clamp(0.0045 / fw, 0.0, 1.0); diffuseColor.rgb *= 1.0 - 0.86 * gap * step(0.99, vTint.a);`
            : ''
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFeel.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFeel.x;')
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance = vTint.rgb * vFeel.w * 2.0;',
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
  material.customProgramCacheKey = () => (seams ? 'plain with seams' : 'plain');
  return material;
}
export const solid = plain(false);
export const solidWithSeams = plain(true);
/** For what is thin, and is seen from behind too. */
export const solidOnBothSides = plain(false, THREE.DoubleSide);
/**
 * The same for shapes that are drawn at many places at once. When one material
 * drew both kinds, three would look its shader up again in every picture.
 */
export const manySolid = plain(false);
export const manySolidOnBothSides = plain(false, THREE.DoubleSide);

interface Piece {
  readonly shape: THREE.BufferGeometry;
  readonly look: Look;
  readonly at: THREE.Matrix4 | undefined;
}

const still = new THREE.Matrix4();
const patterns = { seams: 1, grain: 0.5, wood: 1, skin: 0.2 };
const byte = (part: number): number => Math.round(Math.min(Math.max(part, 0), 1) * 255);

/** Gathers pieces of any looks into one shape, which is drawn at once. */
export class Pile {
  private readonly pieces: Piece[] = [];

  /** Adds a piece, where it is or moved by `at`, which may turn it and scale it evenly. */
  add(shape: THREE.BufferGeometry, look: Look, at?: THREE.Matrix4): this {
    this.pieces.push({ shape, look, at: at?.clone() });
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
    const tint = new Uint8Array(points * 4);
    const feel = new Uint8Array(points * 4);
    const index =
      points < 65_536 ? new Uint16Array(total('corners')) : new Uint32Array(total('corners'));
    let point = 0;
    let corner = 0;
    this.pieces.forEach((piece, number) => {
      const { shape, look } = piece;
      const { points: count, corners } = sizes[number]!;
      this.lay(piece, count, place.subarray(point * 3), lit.subarray(point * 4));
      const hex = new THREE.Color(look.colour).getHex();
      const own = [hex >> 16, (hex >> 8) & 255, hex & 255];
      const pattern = byte(look.pattern === undefined ? 0 : patterns[look.pattern]);
      const { metal = 0, rough = 1, coat = false, glow = 0 } = look;
      const shine = [metal, rough, coat ? 1 : 0, glow / 2];
      for (let each = point; each < point + count; each += 1) {
        tint.set(own, each * 4);
        tint[each * 4 + 3] = pattern;
        for (let part = 0; part < 4; part += 1) feel[each * 4 + part] = byte(shine[part]!);
      }
      const from = shape.getIndex();
      for (let each = 0; each < corners; each += 1) {
        index[corner + each] = point + (from ? from.array[each]! : each);
      }
      point += count;
      corner += corners;
    });
    const all = new THREE.BufferGeometry();
    const packed = new THREE.InterleavedBuffer(lit, 4);
    all.setAttribute('position', new THREE.BufferAttribute(place, 3));
    all.setAttribute('normal', new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
    all.setAttribute('open', new THREE.InterleavedBufferAttribute(packed, 1, 3, true));
    all.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true));
    all.setAttribute('feel', new THREE.BufferAttribute(feel, 4, true));
    all.setIndex(new THREE.BufferAttribute(index, 1));
    return all;
  }

  /** Where the points of a piece are, which way each one faces and how much light reaches it. */
  private lay(
    { shape, look, at }: Piece,
    count: number,
    place: Float32Array,
    lit: Int8Array,
  ): void {
    const from = shape.getAttribute('position').array;
    const normal = shape.getAttribute('normal');
    // The models have this packed already, and other shapes as three makes them.
    const packed = normal instanceof THREE.InterleavedBufferAttribute;
    const ways = packed ? normal.data.array : normal.array;
    const [size, unit] = packed ? [4, 1] : [3, 127];
    const m = (at ?? still).elements;
    const scale = unit / Math.hypot(m[0], m[1], m[2]);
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
      lit[to + 3] = packed && look.bare !== true ? ways[w + 3]! : 127;
    }
  }

  /** The pieces as one thing to draw. */
  mesh(material: THREE.Material = solid): THREE.Mesh {
    const mesh = new THREE.Mesh(this.shape(), material);
    mesh.receiveShadow = true;
    return mesh;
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
