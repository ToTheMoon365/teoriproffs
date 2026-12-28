// What everything in the film of a round reads (EP-024): where the real world
// stands up on the map, how large a dp is on the ground, and the sun. High up
// the film is a paper map, and around the car it is the real street.
import * as THREE from 'three';

import { skies } from '../sky';

export const seen = {
  /** The middle of the real world on the map, and how far it reaches from there, in metres. */
  middle: { value: new THREE.Vector2() },
  reach: { value: 0 },
  /** How many metres a dp is wide, for each metre from the camera. */
  dp: { value: 0.001 },
  /** The line of sight from the car towards the camera: where it begins, and its way over the ground. */
  sight: { value: new THREE.Vector4(0, 0, 1, 0) },
  sunWay: { value: skies.day.sun.clone() },
};

/** The paper of the map, as the page draws it. */
export const paper = '#dfe9f5';

/** Written for the shaders: how much of the real world stands at a place, from 0 to 1, and what nobody may stand in front of. */
export const standing = `
uniform vec2 middle; uniform float reach, dp; uniform vec4 sight; uniform vec3 sunWay;
float standing(vec2 place) { return 1.0 - smoothstep(reach * 0.55, reach * 0.94 + 0.001, distance(place, middle)); }
/** The ground is real as far out as the first houses begin to grow, and a white rim runs round it. */
float opened(vec2 place) { return 1.0 - smoothstep(reach * 0.95, reach * 0.97 + 0.001, distance(place, middle)); }
/** It grows out of the ground a little too far, and comes back. */
float pops(float part) { return part * (1.0 + 0.55 * sin(part * 3.14159) * part); }
/** What stands between the camera and the car stays low, so that one always sees the car: more of it nearer the camera. */
float clears(vec2 place, float wide) {
  vec2 from = place - sight.xy;
  float along = dot(from, sight.zw), aside = abs(dot(from, vec2(-sight.w, sight.z)));
  float free = 2.5 + wide + 0.26 * max(along, 0.0);
  float hides = smoothstep(-wide - 2.0, 2.0 - wide, along) * (1.0 - smoothstep(44.0 + wide, 58.0 + wide, along)) * (1.0 - smoothstep(free, free + 4.0, aside));
  return 1.0 - 0.93 * hides;
}`;

/** Written for the shaders: the light on something, warm in the sun and cool in the shade, and the shadow of the houses. */
const light = `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
vec3 lit(vec3 colour, vec3 way, float sun) {
  vec3 shade = mix(vec3(0.60, 0.63, 0.70), vec3(0.74, 0.79, 0.88), way.z * 0.5 + 0.5);
  return colour * (shade + vec3(0.40, 0.35, 0.25) * sun);
}
/** The light on flat ground. */
vec3 ground(vec3 colour) { return lit(colour, vec3(0.0, 0.0, 1.0), 0.78 * getShadowMask()); }`;

/** Written for the shaders: a colour as people write it. */
export function rgb(colour: string): string {
  // The shaders of the film paint with the colours of the screen, and not with light.
  const { r, g, b } = new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace);
  return `vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
}

interface Drawing {
  /** The names that both shaders read, and what the first one does. It says where a point is in `place`. */
  readonly head: string;
  readonly point: string;
  /** What the second one does. It says the colour in `gl_FragColor`. */
  readonly paint: string;
  /** Whether the shape says which way it faces. */
  readonly faces?: boolean;
  readonly uniforms?: Readonly<Record<string, { value: unknown }>>;
}

/** A material of the film. What is flat lies on the ground in the order in which it is drawn, and hides nothing. */
export function material(
  { head, point, paint, faces = false, uniforms = {} }: Drawing,
  isFlat: boolean,
): THREE.ShaderMaterial {
  const made = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.lights) as Record<string, THREE.IUniform>,
    vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
${standing}
${head}
void main() {
  vec3 place = vec3(0.0);
  ${point}
  vec4 worldPosition = vec4(place, 1.0);
  ${faces ? 'vec3 transformedNormal = normalMatrix * normal;' : ''}
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}`,
    fragmentShader: `${light}
${standing}
${head.replaceAll(/attribute [^;]+;/g, '')}
void main() {
  ${paint}
}`,
    lights: true,
    toneMapped: false,
    ...(isFlat && { transparent: true, depthWrite: false }),
  });
  Object.assign(made.uniforms, seen, uniforms);
  return made;
}

/** What throws the shadow of something that grows, which has to grow with it. */
export function shadowOf(head: string, point: string): THREE.MeshDepthMaterial {
  const made = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  made.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, seen);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${standing}\n${head}`)
      .replace(
        '#include <begin_vertex>',
        `vec3 place = vec3(0.0);\n${point}\nvec3 transformed = place;`,
      );
  };
  made.customProgramCacheKey = () => head + point;
  return made;
}
