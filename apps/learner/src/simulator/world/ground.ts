// The ground of a place: the asphalt with its paint, the pavements, the grass
// and the kerbs. It is one drawing, in which every point knows from a map what
// it is.
import { clamp, edgesOf, type Ground } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { noise } from './noise';
import { rest } from './rest';
import { shared } from './shared';
import { patterned, type Surface } from './surfaces';

/** So many metres of the ground are in its maps. */
const SPAN = 120;

/**
 * What each point of the ground is, in a map that is drawn soft between its
 * points: how far it is from the edge of the road in metres, below zero on it,
 * how worn the asphalt is, and how much of a pavement it is.
 */
export async function fieldMap({ road, worn, pavement }: Ground): Promise<THREE.DataTexture> {
  const points = 512;
  const step = SPAN / points;
  const half = (value: number): number => THREE.DataUtils.toHalfFloat(value);
  const field = new Uint16Array(points * points * 4);
  for (let row = 0; row < points; row += 1) {
    for (let column = 0; column < points; column += 1) {
      const x = (column + 0.5) * step - SPAN / 2;
      const y = (row + 0.5) * step - SPAN / 2;
      const at = 4 * (row * points + column);
      const off = road(x, y);
      field[at] = half(off);
      if (off < 1) field[at + 1] = half(worn(x, y));
      const paved = off > -1 ? pavement(off, x, y) : 0;
      if (paved > 0) field[at + 2] = half(Math.min(paved, 1));
    }
    if (row % 4 === 3) await rest();
  }
  const map = new THREE.DataTexture(field, points, points, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** How far each point is from the edge of the paint, below zero on it. Only what is near paint is worked out. */
export async function paintMap({ paint }: Pick<Ground, 'paint'>): Promise<THREE.DataTexture> {
  const points = 2048;
  const step = SPAN / points;
  const margin = 0.3;
  const field = new Uint8Array(points * points).fill(255);
  const at = (metres: number): number => clamp((metres + SPAN / 2) / step, 0, points - 1);
  for (const { box, distance } of paint) {
    const [west, south] = [Math.floor(at(box[0] - margin)), Math.floor(at(box[1] - margin))];
    const [east, north] = [Math.ceil(at(box[2] + margin)), Math.ceil(at(box[3] + margin))];
    for (let row = south; row <= north; row += 1) {
      for (let column = west; column <= east; column += 1) {
        const off = distance((column + 0.5) * step - SPAN / 2, (row + 0.5) * step - SPAN / 2);
        const value = Math.max(128 + (off / 0.25) * 127, 0);
        const point = row * points + column;
        if (value < field[point]!) field[point] = value;
      }
    }
    await rest();
  }
  const map = new THREE.DataTexture(field, points, points, THREE.RedFormat);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}
/** The section of a kerb: how far each of its points is from the road and how high, and the way that it faces. */
const kerbHigh = 0.12;
const section = [
  { out: 0, high: -0.02, aside: -1, up: 0 },
  { out: 0, high: kerbHigh * 0.8, aside: -1, up: 0.1 },
  { out: 0.012, high: kerbHigh * 0.94, aside: -0.75, up: 0.65 },
  { out: 0.035, high: kerbHigh + 0.004, aside: -0.15, up: 1 },
  { out: 0.165, high: kerbHigh + 0.004, aside: 0, up: 1 },
  { out: 0.165, high: kerbHigh - 0.03, aside: 1, up: 0 },
] as const;

/** Granite, lighter than the pavement, so that one sees where the road ends. */
const stone: Surface = { kind: 'kerb', colour: '#c9c4b9' };

/** The kerbs: a stone edge with a round corner, along the lines where the road ends. */
export function kerbs(ground: Ground): THREE.Mesh {
  const places: number[] = [];
  const ways: number[] = [];
  const spots: number[] = [];
  const corners: number[] = [];
  const across = section.length;
  for (const line of edgesOf(ground)) {
    const first = places.length / 3;
    let long = 0;
    for (const [index, [x, y]] of line.entries()) {
      const [x0, y0] = line[Math.max(index - 1, 0)]!;
      long += Math.hypot(x - x0, y - y0);
      // Away from the road is the way that one gets farther from it.
      const e = 0.05;
      const east = ground.road(x + e, y) - ground.road(x - e, y);
      const north = ground.road(x, y + e) - ground.road(x, y - e);
      const steep = Math.max(Math.hypot(east, north), 1e-6);
      const [cos, sin] = [east / steep, north / steep];
      for (const { out, high, aside, up } of section) {
        places.push(x + cos * out, y + sin * out, high);
        ways.push(cos * aside, sin * aside, up);
        spots.push(long, out);
      }
      if (index === 0) continue;
      for (let part = 0; part < across - 1; part += 1) {
        const b = first + index * across + part;
        const a = b - across;
        corners.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  return patterned([{ surface: stone, places, ways, spots, corners }]);
}

/**
 * What every ground knows. `gravelled` says how much of a point is the gravel beside a road, by how far it is
 * from the asphalt. A pavement ends within 0.08 of a half, and the gravel takes half a metre for that, so it
 * goes over into the grass as softly as on a real road.
 */
const COMMON = `uniform sampler2D noiseTex; uniform float wet, snow, rainy, clock; varying vec3 vWorld;
vec4 nz(vec2 p) { return texture2D(noiseTex, p); }
float gravelled(float off, vec4 n) { return 0.5 + 0.15 * (0.8 + 0.25 * (n.r - 0.5) + 0.2 * (n.a - 0.5) - off); }
float ripple(vec2 p, float t) { vec2 c = floor(p), f = fract(p) - 0.5; vec4 r = nz(c * 0.0371 + 0.013); float k = fract(t * 1.3 + r.r * 7.0 + r.a * 3.0), d = length(f - (r.gb - 0.5) * 0.5); return sin((d - k * 0.45) * 60.0) * smoothstep(0.06, 0.0, abs(d - k * 0.45)) * (1.0 - k); }`;
/** The maps that tell the ground what it is. The paint changes from one crossing to the next. */
export interface GroundMaps {
  readonly field: { value: THREE.Texture | null };
  readonly paint: { value: THREE.Texture | null };
}
/**
 * How a ground tells what each of its points is, in the language of the graphics
 * chip. `gmap` gives how far it is from the edge of the road in metres, below
 * zero on it, how worn the asphalt is, how much of a pavement it is, and how much
 * of the floor of a forest. `painted` gives how much of it is paint, from 0 to 1.
 * `pooled` gives where water stands in the rain, which it does from 0.5, and
 * `ploughed` how much of the snow is gone from the road, from 0 to 1.
 */
export interface GroundReads {
  readonly name: string;
  readonly uniforms: Readonly<Record<string, { value: unknown }>>;
  readonly fragment: string;
  /** What the points of its mesh say of themselves: declared, and handed on. */
  readonly vertex?: { readonly declares: string; readonly hands: string };
  /** How its two colours of grass are declared, when they are not the same everywhere. */
  readonly grass?: string;
}
/**
 * From here on the dashes in the middle of a road go on as the last of them does, in metres from the middle
 * of the place: one every four metres. The map of the paint does not reach that far.
 */
const dashes = { from: 48, each: 4 };
/** The ground of a place in a town, which reads its maps. */
const fromMaps = ({ field, paint }: GroundMaps): GroundReads => ({
  name: '',
  uniforms: { groundTex: field, paintTex: paint },
  fragment: `uniform sampler2D groundTex, paintTex;
vec4 gmap(vec2 p) { return vec4(texture2D(groundTex, p / ${SPAN.toFixed(1)} + 0.5).rgb, 0.0); }
vec2 near(vec2 p) { vec2 a = abs(p); return sign(p) * mix(a, ${dashes.from.toFixed(1)} + mod(a - ${dashes.from.toFixed(1)}, ${dashes.each.toFixed(1)}), step(${(dashes.from + dashes.each).toFixed(1)}, a)); }
float painted(vec2 p) { float pd = (texture2D(paintTex, near(p) / ${SPAN.toFixed(1)} + 0.5).r * 255.0 - 128.0) / 127.0 * 0.25, aa = max(fwidth(pd), 0.002); return 1.0 - smoothstep(-aa, aa, pd); }
float pooled(float soft, float worn) { return soft + 0.05 * worn; }
float ploughed() { return 0.0; }`,
});
/** The road or the land of a place in a town: each of its points knows what it is from the maps. */
export const groundMaterial = (maps: GroundMaps, land: boolean): THREE.Material =>
  groundOf(fromMaps(maps), land);

/** The road or the land of a ground that tells what each of its points is. */
export function groundOf(reads: GroundReads, land: boolean): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    u = {
      ...reads.uniforms,
      noiseTex: noise,
      wet: shared.wet,
      snow: shared.snow,
      rainy: shared.rain,
      clock: shared.clock,
      grassA: { value: new THREE.Color('#5f8a35') },
      grassB: { value: new THREE.Color('#8f9a4a') },
    };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vWorld; ${reads.vertex?.declares ?? ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz; ${reads.vertex?.hands ?? ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${COMMON}\n${reads.fragment}\n${reads.grass ?? 'uniform vec3 grassA, grassB;'} float gRough; vec3 gNorm; float gMetal;`,
      )
      .replace(
        '#include <color_fragment>',
        land
          ? `
vec2 p = vWorld.xy; vec4 m = gmap(p); float d = m.r; if (d < 0.13) discard; vec4 a = nz(p * 0.021), b = nz(p * 0.13), c = nz(p * 0.9), e = nz(p * 3.1); float walk = smoothstep(0.46, 0.54, m.b);
vec3 grass = mix(grassA, grassB, smoothstep(0.35, 0.75, a.r + (b.r - 0.5) * 0.7)); grass *= 0.62 + 0.75 * (c.a * 0.55 + e.a * 0.45); grass = mix(grass, vec3(0.20, 0.15, 0.09), smoothstep(0.66, 0.8, b.r + (e.a - 0.5) * 0.25) * 0.35); grass = mix(grass, vec3(0.052, 0.058, 0.026) * (0.5 + e.a + 0.6 * b.r), m.a);
vec3 path = vec3(0.36, 0.355, 0.345) * (0.8 + 0.28 * e.a + 0.16 * (c.a - 0.5)) * (0.88 + 0.24 * a.r); vec3 col = mix(grass, path, walk); gNorm = normalize(vec3((e.gb - 0.5) * mix(1.1, 0.35, walk) + (c.gb - 0.5) * mix(0.9, 0.1, walk), 1.0)); gRough = mix(0.95, 0.88, walk);
col = mix(col, col * vec3(0.5, 0.52, 0.56), wet * mix(0.4, 0.85, walk)); gRough = mix(gRough, mix(0.8, 0.22 + 0.3 * smoothstep(0.35, 0.6, b.r), walk), wet);
float cover = smoothstep(0.0, 0.35, snow * 1.5 - (e.a * 0.35 + b.r * 0.35) * (1.0 - walk * 0.2)); col = mix(col, vec3(0.86, 0.9, 0.96) * (0.93 + 0.09 * c.a), cover); gNorm = normalize(mix(gNorm, vec3((b.gb - 0.5) * 0.35 + (c.gb - 0.5) * 0.12, 1.0), cover)); gRough = mix(gRough, 0.72, cover); diffuseColor.rgb = col;`
          : `
vec2 p = vWorld.xy; vec4 m = gmap(p); float d = m.r, tr = m.g; vec4 a = nz(p * 0.017), b = nz(p * 0.11), c = nz(p * 1.3), e = nz(p * 4.7), g = nz(p * 0.043 + 0.4);
vec4 h = nz(p * 9.7 + 0.3); float old = 0.86 + 0.42 * (a.r - 0.5) + 0.26 * (b.r - 0.5) + 0.12 * (c.r - 0.5), chip = e.a * 0.5 + h.a * 0.5; vec3 col = vec3(0.168, 0.164, 0.157) * old * (0.42 + 1.16 * chip); col += vec3(0.20, 0.19, 0.17) * smoothstep(0.70, 0.86, chip); col *= 1.0 + tr * (0.10 + 0.10 * (b.r - 0.5)); float oil = smoothstep(0.62, 0.8, nz(p * 0.31 + 0.7).r) * (1.0 - tr); col *= 1.0 - 0.16 * oil; col *= mix(1.0, 0.74, smoothstep(0.55, 0.0, -d) * (0.5 + 0.5 * b.r));
vec4 g2 = nz(p * 0.21 + g.rg * 0.4); float blur = 0.8 * fwidth(g2.r); float crack = (1.0 - smoothstep(0.0, 0.006 + blur, abs(g2.r - 0.5))) * smoothstep(0.60, 0.72, a.r) * 0.006 / (0.006 + blur); col *= 1.0 - 0.42 * crack;
gNorm = normalize(vec3((e.gb - 0.5) * 0.62 + (c.gb - 0.5) * 0.22, 1.0)); gRough = 0.93 - 0.08 * tr; float mark = painted(p) * (1.0 - 0.75 * smoothstep(0.55, 0.78, c.a * 0.5 + b.r * 0.62 + tr * 0.06)); col = mix(col, vec3(0.80, 0.80, 0.77) * (0.86 + 0.2 * e.a), mark * 0.94); gRough = mix(gRough, 0.62, mark);
float pool = smoothstep(0.50, 0.60, pooled(a.r * 0.55 + b.r * 0.45 + 0.10 * smoothstep(0.9, 0.0, -d), tr)) * wet; col *= mix(vec3(1.0), vec3(0.50, 0.51, 0.54), wet * (1.0 - 0.45 * mark)); gRough = mix(gRough, mix(0.34, 0.035, pool), wet * 0.96); gNorm = normalize(mix(gNorm, vec3(0.0, 0.0, 1.0), max(pool, wet * 0.6))); if (rainy > 0.0) { float r1 = ripple(p * 3.1, clock) + ripple(p * 4.3 + 9.0, clock * 1.2 + 0.4); gNorm = normalize(gNorm + vec3(vec2(dFdx(r1), dFdy(r1)) * 0.0 + r1 * 0.10 * (b.gb - 0.2), 0.0) * rainy * (0.35 + pool)); }
float ruts = smoothstep(0.30, 0.75, tr + (b.r - 0.5) * 0.5), lay = smoothstep(0.05, 0.75, snow * (1.25 - ploughed()) - ruts * 0.72 + (c.a - 0.5) * 0.35 + (b.r - 0.5) * 0.45); vec3 sno = mix(vec3(0.60, 0.63, 0.68), vec3(0.86, 0.9, 0.96), smoothstep(0.25, 0.95, lay)) * (0.92 + 0.1 * e.a); col = mix(col * mix(1.0, 0.72, snow), sno, lay); gRough = mix(mix(gRough, 0.42, snow), 0.66, lay); gNorm = normalize(mix(gNorm, vec3((c.gb - 0.5) * 0.5 + (b.gb - 0.5) * 0.4, 1.0), lay)); diffuseColor.rgb = col;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(normalize(gNorm), 0.0)).xyz); vec3 nonPerturbedNormal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);',
      )
      .replace('#include <normal_fragment_maps>', '');
  };
  m.customProgramCacheKey = () => `${reads.name}${land ? 'land' : 'road'}`;
  return m;
}
