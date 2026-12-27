// The windscreen in rain and snow, seen from the seat: drops and flakes that
// gather on the glass until a wiper takes them.
import * as THREE from 'three';

import { random } from './random';
import { shared } from './shared';
import { Pile, solidMesh, type Look } from './solid';

/** The glass leans back. Its foot and the way up along it, in metres in the car. */
const foot = [1.003, 0, 1.021] as const;
const up = [-0.8946, 0, 0.4468] as const;
/** How wide it is to each side at its foot and at its top, and how long it is between them. */
const wide = [0.72, 0.56] as const;
const long = 0.91;
/** Where the wipers sit to the left and under the foot of the glass, how long they are, and how far they turn. */
const pivots = [0.5, -0.12] as const;
const under = 0.04;
const blade = [0.1, 0.63] as const;
const turn = 2.2;
/** A wiper goes up and back again in one part of its time, and rests in the others. */
const pace = 2.6;
const parts = 2.4;
const pieces = 3000;

const rubber: Look = { colour: '#0c0d0f', rough: 0.6 };
/** The way that three draws a rod along. */
const standing = new THREE.Vector3(0, 1, 0);

const text = (value: number): string => value.toFixed(4);
const vector = (values: readonly number[]): string =>
  `vec${String(values.length)}(${values.map(text).join(', ')})`;

/**
 * Each drop is a small square on the glass, so the graphics chip paints no
 * more than there is to see. It lies where no wiper has been since it fell, and
 * after each sweep it falls somewhere else.
 */
const vertexShader = `attribute vec4 seed; uniform float clock, snow; varying vec2 at; varying vec4 kind;
/** How many seconds ago a wiper took what lay here, and which sweep it was. Where none reaches, it is long ago. */
vec2 wiped(vec2 p) {
  float sweeps = clock / ${text(pace)}, now = fract(sweeps) * ${text(parts)}, first = 2.0 * floor(sweeps);
  vec2 last = vec2(99.0, 0.0);
  for (int side = 0; side < 2; side++) {
    vec2 from = p - vec2(side == 0 ? ${text(pivots[0])} : ${text(pivots[1])}, ${text(-under)});
    float far = length(from), way = atan(from.y, -from.x) / ${text(turn)};
    if (far < ${text(blade[0])} || far > ${text(blade[1])} || way < 0.01 || way > 1.0) continue;
    float rise = acos(1.0 - 2.0 * way) / 6.283185;
    vec2 there = now < rise ? vec2(now - rise + ${text(parts)}, first - 2.0) : vec2(now - rise, first);
    vec2 back = now < 1.0 - rise ? vec2(now + rise - 1.0 + ${text(parts)}, first - 1.0) : vec2(now + rise - 1.0, first + 1.0);
    vec2 own = there.x < back.x ? there : back;
    if (own.x < last.x) last = own;
  }
  return last * vec2(${text(pace / parts)}, 1.0);
}
void main() {
  vec2 home = vec2((2.0 * seed.x - 1.0) * mix(${text(wide[0])}, ${text(wide[1])}, seed.y), ${text(long)} * seed.y);
  vec2 last = wiped(home);
  float runs = 0.0;
  // Where no wiper reaches, a drop stays for some seconds and then runs down the glass.
  if (last.x > 90.0) {
    float life = 7.0 + 9.0 * seed.w, lives = clock / life + 9.0 * seed.z;
    last = vec2(fract(lives) * life, floor(lives));
    runs = max(0.0, last.x - life + 1.3) / 1.3 * (1.0 - snow);
  }
  vec2 dice = fract(sin(vec2(dot(seed.xy, vec2(127.1, 311.7)), dot(seed.yz, vec2(269.5, 183.3))) + last.y * vec2(1.7, 2.3)) * 43758.5453);
  float since = last.x - seed.w * mix(3.2, 5.0, snow);
  float grown = clamp(since / 0.18, 0.0, 1.0) * (1.0 - smoothstep(0.75, 1.0, runs));
  float size = mix(mix(0.0009, 0.0056, seed.z * seed.z * seed.z), mix(0.002, 0.0064, seed.z * seed.z), snow);
  size *= grown * (1.0 + 0.3 * clamp(since / 5.0, 0.0, 1.0)) * (1.0 - 0.35 * runs);
  vec2 spot = home + (dice - 0.5) * vec2(0.07, 0.05) - vec2(0.0, 0.2 * runs * runs * (0.4 + seed.z));
  at = position.xy * 1.25;
  kind = vec4(grown, seed.z, dice);
  // The glass lies down before the eye. A drop stands up from it, so it is drawn the longer the lower it sits.
  float tall = mix(2.1, 1.15, seed.y) * (1.0 + 0.8 * runs);
  vec3 place = ${vector(foot)} + vec3(0.0, spot.x + at.x * size, 0.0) + ${vector(up)} * (spot.y + at.y * size * tall);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
}`;

/** A drop is a lens that shows the world upside down: the road above and the sky below, with a dark rim. */
const fragmentShader = `uniform vec3 above, below; uniform float snow, dark; varying vec2 at; varying vec4 kind;
void main() {
  float angle = atan(at.y, at.x);
  float far = length(at) * (1.0 + 0.09 * sin(2.0 * angle + 6.28 * kind.z) + 0.06 * sin(3.0 * angle + 6.28 * kind.w));
  float soft = clamp(fwidth(far), 0.02, 0.6);
  float whole = 1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.5, far);
  vec3 seen = mix(below, above, smoothstep(-0.3, 0.5, -at.y)) * (1.0 - 0.6 * smoothstep(0.45, 1.0, far));
  // The sky gleams in it, and in the dark the street lamps do.
  seen += above * 0.8 * (1.0 - smoothstep(0.08, 0.3, length(at - vec2(0.3, 0.42))));
  vec2 lamp = at - vec2(0.8 * (kind.z - 0.5), -0.25 - 0.35 * kind.w);
  float lit = dark * exp(-(34.0 - 20.0 * kind.w) * dot(lamp, lamp));
  seen += 2.4 * lit * vec3(1.0, 0.7, 0.4);
  float strong = mix(0.45, 0.84, smoothstep(0.1, 0.7, kind.y)) * (1.0 - 0.35 * dark) + 0.5 * lit;
  vec4 flake = vec4(above * 0.6 + 0.45 * (1.0 - 0.8 * dark), (1.0 - smoothstep(0.3, 1.05, far)) * 0.9);
  gl_FragColor = mix(vec4(seen, whole * strong), flake, snow);
  gl_FragColor.a *= kind.x;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function drops(): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const next = random(17);
  const seeds = Float32Array.from({ length: 4 * pieces }, next);
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
  const { clock, snow, dark, above, below } = shared;
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      uniforms: { clock, snow, dark, above, below },
      vertexShader,
      fragmentShader,
    }),
  );
  mesh.renderOrder = 30;
  mesh.frustumCulled = false;
  return mesh;
}

/** A round rod from one place to another. */
function rod(thick: number, from: THREE.Vector3, to: THREE.Vector3): THREE.CapsuleGeometry {
  const way = to.clone().sub(from);
  const rod = new THREE.CapsuleGeometry(thick, way.length(), 3, 8);
  rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(standing, way.normalize()));
  return rod.translate(...from.clone().lerp(to, 0.5).toArray());
}

export class Windscreen {
  readonly object = new THREE.Group();
  private readonly arms: readonly THREE.Object3D[];

  constructor() {
    const at = (above: number, along: number): THREE.Vector3 => new THREE.Vector3(above, 0, along);
    // The blade on the glass, and the arm that presses its middle down.
    const wiper = new Pile()
      .add(rod(0.0045, at(0, blade[0]), at(0, blade[1])), rubber)
      .add(rod(0.0075, at(0.014, 0), at(0.012, (blade[0] + blade[1]) / 2)), rubber)
      .shape();
    this.arms = pivots.map((side) => {
      const [pivot, arm] = [new THREE.Group(), solidMesh(wiper)];
      arm.receiveShadow = false;
      pivot.position.set(1.038, side, 0.991);
      pivot.rotation.y = -Math.atan2(-up[0], up[2]);
      pivot.add(arm);
      this.object.add(pivot);
      return arm;
    });
    this.object.add(drops());
  }

  /** Moves the wipers to where they are after so many seconds. */
  move(seconds: number): void {
    // They turn softly at both ends, as the drops on the glass expect it.
    const way = Math.min(((seconds / pace) % 1) * parts, 1);
    const angle = (turn / 2) * (1 - Math.cos(2 * Math.PI * way));
    for (const arm of this.arms) arm.rotation.x = Math.PI / 2 - angle;
  }
}
