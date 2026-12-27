// The lamps of the night: street lamps and head lamps that light every
// material. A lamp of three itself would cost every point of the picture as
// much as the sun does. Here a point leaves out the lamps that do not reach it
// before it works out the light of the others.
import * as THREE from 'three';

/** The most lamps that shine at once. */
const [most, mostBeams] = [8, 5];

const vectors = (count: number): THREE.Vector4[] =>
  Array.from({ length: count }, () => new THREE.Vector4());
const uniforms = {
  /** How strongly all of them shine, from 0 to 1. */
  lampsOn: { value: 0 },
  /** How much is left of the light of the street lamps, and of the head lamps. */
  lampsLeft: { value: new THREE.Vector2(1, 1) },
  /** How many street lamps there are, and where they hang. */
  lamps: { value: 0 },
  lampAt: { value: vectors(most) },
  /** How many head lamps there are, where, how strongly they shine, and the way that they point. */
  beams: { value: 0 },
  beamAt: { value: vectors(mostBeams) },
  beamTo: { value: vectors(mostBeams) },
};

/** Where a street lamp hangs. */
export type Lamp = readonly [x: number, y: number, z: number];
/** A head lamp, with the angle that it points to. */
export type Beam = readonly [x: number, y: number, z: number, power: number, angle: number];

Object.assign(THREE.ShaderLib.physical.uniforms, uniforms);
Object.assign(THREE.ShaderLib.lambert.uniforms, uniforms);
// Every material gets a copy of the uniforms of its shader. The lamps are
// shared instead, so that they can change while the scene runs.
const copy = THREE.UniformsUtils.clone;
THREE.UniformsUtils.clone = (from) => {
  const to = copy(from);
  return 'lampAt' in from ? { ...to, ...uniforms } : to;
};
const colour = 'vec3(1.0, 0.76, 0.47)';

/** For a shader of its own: `lampLight` is the light that all the lamps give a point that faces one way. */
export const lampLight = `
uniform float lampsOn; uniform vec2 lampsLeft; uniform int lamps, beams;
uniform vec4 lampAt[${String(most)}], beamAt[${String(mostBeams)}], beamTo[${String(mostBeams)}];
vec3 lampLight(vec3 p, vec3 n) {
  float street = 0.0;
  for (int i = 0; i < lamps; i++) {
    vec3 v = lampAt[i].xyz - p;
    float d2 = dot(v, v);
    // A lamp lights what is under it. So far to the side it gives less than one sees.
    if (v.z * abs(v.z) < 0.04 * d2) continue;
    vec3 l = v * inversesqrt(d2);
    street += lampAt[i].w * max(dot(n, l) * 0.86 + 0.14, 0.0) * smoothstep(0.12, 0.85, l.z) * 105.0 / (11.0 + d2 * (1.0 + d2 * 0.006));
  }
  vec3 sum = ${colour} * lampsLeft.x * street;
  for (int i = 0; i < beams; i++) {
    vec3 v = p - beamAt[i].xyz;
    float ahead = dot(v, beamTo[i].xyz), d2 = dot(v, v);
    // It shines the other way, or past.
    if (ahead * abs(ahead) <= 0.3844 * d2) continue;
    float d = max(sqrt(d2), 0.01), a = ahead / d;
    float side = 0.10 * smoothstep(0.62, 0.95, a) + 0.90 * smoothstep(0.885, 0.992, a);
    float low = 1.0 - smoothstep(0.55, 1.35 + d * 0.035, p.z);
    sum += vec3(1.0, 0.95, 0.86) * lampsLeft.y * beamAt[i].w * side * mix(0.12, 1.0, low) * max(dot(n, -v / d) * 0.75 + 0.42, 0.0) * 5.2 / (1.0 + d2 * 0.022) * smoothstep(0.2, 2.2, d);
  }
  return lampsOn * sum;
}
`;

/** What the lamps give a point of a material of three's own: `light`, and their gloss on what is shiny. */
const lit = (light: string): string => `
if (lampsOn > 0.0) {
  mat3 toWorld = transpose(mat3(viewMatrix));
  vec3 wp = cameraPosition - toWorld * vViewPosition;
  reflectedLight.directDiffuse += material.diffuseColor * ${light};
  float shine = pow(1.0 - clamp(material.roughness, 0.0, 1.0), 2.0);
  if (shine > 0.03) {
    vec3 ray = toWorld * reflect(-normalize(vViewPosition), normal);
    vec2 way = normalize(ray.xy + 1e-5);
    for (int i = 0; i < lamps; i++) {
      vec3 v = lampAt[i].xyz - wp;
      float ahead = dot(v.xy, way), d2 = dot(v, v), off = dot(v.xy, v.xy) - ahead * ahead;
      if (ahead <= 0.0 || off > 0.03 * d2) continue;
      float up = v.z / sqrt(d2) - ray.z;
      reflectedLight.directSpecular += ${colour} * lampsOn * lampsLeft.x * lampAt[i].w * shine * 1.6 * exp(-260.0 * off / d2 - 26.0 * up * up);
    }
  }
}`;

/**
 * For a material that covers much of the picture with small pieces: its corners
 * work out the light of the lamps, and its points only their gloss. Each part
 * goes with, or in place of, the part of three's shader that it is named after.
 */
export const lampsByCorner = {
  common: { vertex: `${lampLight}varying vec3 vLamps;`, fragment: 'varying vec3 vLamps;' },
  begin_vertex:
    'vLamps = lampsOn > 0.0 ? lampLight((modelMatrix * vec4(transformed, 1.0)).xyz, normalize(mat3(modelMatrix) * objectNormal)) : vec3(0.0);',
  lights_fragment_end: THREE.ShaderChunk.lights_fragment_end + lit('vLamps'),
} as const;

THREE.ShaderChunk.lights_pars_begin = lampLight + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.lights_fragment_end += lit('lampLight(wp, toWorld * normal)');

/** Over so many metres a street lamp gets its light, when it comes to be one of the nearest. */
const comesOn = 7;

/** What shines in the dark. */
export interface Shining {
  /** The street lamps of the place, and the head lamps with those of the learner first. */
  readonly lamps: readonly Lamp[];
  readonly beams: readonly Beam[];
  /** The middle of what one sees, on the ground. */
  readonly middle: readonly [x: number, y: number];
  /** How much is left of the light of the street lamps, and of the head lamps. */
  readonly left: readonly [street: number, heads: number];
}

/** Lights those lamps that are nearest to the middle of what one sees, all of them so strongly, from 0 to 1. */
export function shine(strong: number, { lamps, beams, middle, left }: Shining): void {
  uniforms.lampsOn.value = strong;
  uniforms.lampsLeft.value.set(...left);
  const away = ([x, y]: Lamp | Beam): number => Math.hypot(x - middle[0], y - middle[1]);
  const nearest = [...lamps].sort((one, other) => away(one) - away(other));
  // The first one that is left out says how much the others may shine, so that none comes on at once.
  const next = nearest[most];
  const out = next === undefined ? Infinity : away(next);
  uniforms.lamps.value = Math.min(lamps.length, most);
  for (const [index, lamp] of nearest.slice(0, most).entries()) {
    uniforms.lampAt.value[index]!.set(...lamp, Math.min(1, (out - away(lamp)) / comesOn));
  }
  // The learner's own head lamps are the first, and then those that are nearest.
  const [own, ...others] = beams;
  const near = [...(own ? [own] : []), ...others.sort((one, other) => away(one) - away(other))];
  uniforms.beams.value = Math.min(near.length, mostBeams);
  for (const [index, [x, y, z, power, angle]] of near.slice(0, mostBeams).entries()) {
    uniforms.beamAt.value[index]!.set(x, y, z, power);
    uniforms.beamTo.value[index]!.set(Math.cos(angle), Math.sin(angle), -0.045, 0).normalize();
  }
}
