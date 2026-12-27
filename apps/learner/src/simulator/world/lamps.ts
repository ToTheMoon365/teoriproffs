// The lamps of the night: street lamps and head lamps that light every
// material, for one small loop in the shader. A lamp of three itself would cost
// every point of the picture as much as the sun does.
import * as THREE from 'three';

/** The most lamps that shine at once. */
const [most, mostBeams] = [8, 5];
const [lampCount, beamCount] = [String(most), String(mostBeams)];
const vectors = (count: number): THREE.Vector4[] =>
  Array.from({ length: count }, () => new THREE.Vector4(0, 0, 0, 0));
/** How strongly all of them shine, as its x. */
const power = new THREE.Vector4();
const uniforms = {
  lampAt: { value: vectors(most) },
  beamAt: { value: vectors(mostBeams) },
  beamTo: { value: vectors(mostBeams) },
  lampOn: { value: [power] },
};

/** A street lamp: where it hangs, and how strongly it shines. */
export type Lamp = [x: number, y: number, z: number, power: number];
/** A head lamp, with the angle that it points to. */
export type Beam = [x: number, y: number, z: number, power: number, angle: number];

Object.assign(THREE.ShaderLib.physical.uniforms, uniforms);
// Every material gets a copy of the uniforms of its shader. The lamps are
// shared instead, so that they can change while the scene runs.
const copy = THREE.UniformsUtils.clone;
THREE.UniformsUtils.clone = (from) => {
  const to = copy(from);
  if ('lampOn' in from) Object.assign(to, uniforms);
  return to;
};
THREE.ShaderChunk.lights_pars_begin =
  `uniform vec4 lampAt[${lampCount}]; uniform vec4 beamAt[${beamCount}]; uniform vec4 beamTo[${beamCount}]; uniform vec4 lampOn[1];
vec3 lampSpot(vec3 p, vec3 n) { vec3 sum = vec3(0.0); for (int i = 0; i < ${lampCount}; i++) { if (lampAt[i].w <= 0.0) continue; vec3 v = lampAt[i].xyz - p; float d2 = dot(v, v), d = sqrt(d2); vec3 l = v / d; float down = smoothstep(0.12, 0.85, l.z); sum += vec3(1.0, 0.76, 0.47) * lampAt[i].w * max(dot(n, l) * 0.86 + 0.14, 0.0) * down * 105.0 / (11.0 + d2 * (1.0 + d2 * 0.006)); }
for (int i = 0; i < ${beamCount}; i++) { if (beamAt[i].w <= 0.0) continue; vec3 v = p - beamAt[i].xyz; float d = length(v), a = dot(v, beamTo[i].xyz) / max(d, 0.01), side = 0.10 * smoothstep(0.62, 0.95, a) + 0.90 * smoothstep(0.885, 0.992, a), low = smoothstep(1.35 + d * 0.035, 0.55, p.z); sum += vec3(1.0, 0.95, 0.86) * beamAt[i].w * side * mix(0.12, 1.0, low) * max(dot(n, -v / max(d, 0.01)) * 0.75 + 0.42, 0.0) * 5.2 / (1.0 + d * d * 0.022) * smoothstep(0.2, 2.2, d); } return sum; }
` + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.lights_fragment_end += `
if (lampOn[0].x > 0.0) { vec3 wp = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, wn = transpose(mat3(viewMatrix)) * normal; reflectedLight.directDiffuse += lampOn[0].x * material.diffuseColor * lampSpot(wp, wn);
vec3 ray = transpose(mat3(viewMatrix)) * reflect(-normalize(vViewPosition), normal); float shine = pow(1.0 - clamp(material.roughness, 0.0, 1.0), 2.0); if (shine > 0.03) { for (int i = 0; i < ${lampCount}; i++) { if (lampAt[i].w <= 0.0) continue; vec3 l = normalize(lampAt[i].xyz - wp); vec2 e = vec2(dot(l.xy, normalize(ray.xy + 1e-5)), l.z), r = vec2(length(ray.xy), ray.z); float side = length(l.xy - normalize(ray.xy + 1e-5) * e.x); reflectedLight.directSpecular += lampOn[0].x * vec3(1.0, 0.76, 0.47) * lampAt[i].w * shine * 1.6 * exp(-side * side * 260.0) * exp(-pow(e.y - r.y, 2.0) * 26.0) * step(0.0, e.x); } } }`;
/** Over so many metres a street lamp gets its light, when it comes to be one of the nearest. */
const comesOn = 7;
/**
 * Sets which lamps and head lamps shine: the street lamps that are nearest to
 * the middle of what one sees, and `strong` from 0 to 1.
 */
export function shine(
  strong: number,
  lamps: readonly Lamp[],
  beams: readonly Beam[],
  [east, north]: readonly [x: number, y: number],
): void {
  power.x = strong;
  const nearest = lamps
    .map((lamp) => ({ lamp, far: Math.hypot(lamp[0] - east, lamp[1] - north) }))
    .sort((one, other) => one.far - other.far);
  // The first one that is left out says how much the others may shine, so that none comes on at once.
  const out = nearest[most]?.far ?? Infinity;
  for (const [index, uniform] of uniforms.lampAt.value.entries()) {
    const { lamp, far } = nearest[index] ?? { lamp: [0, 0, 0, 0] as const, far: 0 };
    const [x, y, z, bright] = lamp;
    uniform.set(x, y, z, bright * Math.min(1, (out - far) / comesOn));
  }
  // The learner's own head lamps are the first, and then those that are nearest.
  const [own, ...others] = beams;
  const away = ([x, y]: Beam): number => Math.hypot(x - east, y - north);
  const near = [...(own ? [own] : []), ...others.sort((one, other) => away(one) - away(other))];
  for (const [index, from] of uniforms.beamAt.value.entries()) {
    const [x, y, z, strength, angle] = near[index] ?? [0, 0, 0, 0, 0];
    from.set(x, y, z, strength);
    const way = uniforms.beamTo.value[index]!;
    way.set(Math.cos(angle), Math.sin(angle), -0.045, 0).normalize();
  }
}
