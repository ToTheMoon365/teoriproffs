// The light of the driver's looks (EP-024). In the replay of a drive the world
// lies in the dark, and only what the eyes went to is lit: the road ahead, what
// a mirror shows behind the car, and what one sees over the shoulder. So one
// sees at once what the driver never looked at.
//
// It lies over the finished picture and changes nothing in the world: each
// point of the screen asks where its line of sight meets the ground, and which
// looks show that place.
import { lookTargets, sectorAt, sectors, type LookTarget, type Pose } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { screenLayer } from './melt';

/** What the picture of a replay needs to know of the eyes. */
export interface GazeNow {
  /** What the eyes are on. */
  readonly look: LookTarget;
  /** How far the dark lies over the scene, from 0 to 1. */
  readonly dark: number;
  /** The looks that never came, and how strongly the picture says so, from 0 to 1. */
  readonly missed?: readonly LookTarget[];
  readonly says?: number;
  /** Somebody on whom a light of their own falls, and how strong it is. */
  readonly spot?: { readonly x: number; readonly y: number; readonly strength: number } | undefined;
}

/** How fast the light of a look comes out from the car, and how long it stays when the eyes have left, in seconds. */
const comes = 0.22;
const stays = { ahead: 0.5, other: 2.1 };
/** How much one sees where the driver has not looked, and the colours of the dark, of the light and of a look that never came. */
const unseen = 0.12;
const colours = { night: '#0b1a33', light: '#fff1cf', missed: '#ff5a3c' };

const vec = (colour: string): THREE.Vector3 => {
  const { r, g, b } = new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace);
  return new THREE.Vector3(r, g, b);
};

const count = lookTargets.length;

export class Gaze {
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Where each look begins, which way it goes and how wide it is. */
  private readonly places = lookTargets.map(() => new THREE.Vector4());
  /** How strong the light of each one is, how far it has come, and how strongly the picture says that it never came. */
  private readonly lights = lookTargets.map(() => new THREE.Vector4());
  private readonly back = new THREE.Matrix4();
  private readonly eye = new THREE.Vector3();
  private readonly car = new THREE.Vector4();
  private readonly spot = new THREE.Vector3();
  private readonly dark = { value: 0 };
  private clock = 0;

  constructor() {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    );
    const { places, lights, back, eye, car, spot, dark } = this;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        places: { value: places },
        lights: { value: lights },
        back: { value: back },
        eye: { value: eye },
        car: { value: car },
        spot: { value: spot },
        dark,
        night: { value: vec(colours.night) },
        light: { value: vec(colours.light) },
        missed: { value: vec(colours.missed) },
      },
      vertexShader: `varying vec2 at;
void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `varying vec2 at; uniform mat4 back; uniform vec3 eye, spot, night, light, missed; uniform vec4 car, places[${String(count)}], lights[${String(count)}]; uniform float dark;
void main() {
  vec4 far4 = back * vec4(at, 1.0, 1.0);
  vec3 way = normalize(far4.xyz / far4.w - eye);
  // What lies over the horizon counts as far away in the same direction.
  float on = min(-eye.z / min(way.z, -0.001), 600.0 / max(length(way.xy), 0.001));
  vec2 place = eye.xy + way.xy * on;
  float lit = 0.0, never = 0.0, core = 0.0;
  for (int i = 0; i < ${String(count)}; i++) {
    vec2 to = place - places[i].xy, dir = vec2(cos(places[i].z), sin(places[i].z));
    float far = length(to), turn = atan(abs(dir.x * to.y - dir.y * to.x), dot(to, dir));
    // The edge of the light is softer near the car, as that of a lamp.
    float soft = 0.05 + 0.16 / (1.0 + far);
    float inside = 1.0 - smoothstep(places[i].w - soft, places[i].w + soft, turn);
    float reach = lights[i].y;
    float here = inside * (1.0 - smoothstep(reach * 0.45, reach, far));
    lit = max(lit, here * lights[i].x);
    core = max(core, here * lights[i].x * (1.0 - far / max(reach, 0.01)));
    if (lights[i].z > 0.0) {
      float whole = lights[i].w, line = 1.0 - smoothstep(0.0, 0.035 + 0.1 / (1.0 + far), abs(turn - places[i].w));
      float fill = inside * (1.0 - smoothstep(whole * 0.55, whole, far));
      never = max(never, lights[i].z * max(fill * 0.62, line * (1.0 - smoothstep(whole * 0.6, whole, far))));
    }
  }
  // One always sees one's own car.
  vec2 own = place - car.xy; float cosA = cos(car.z), sinA = sin(car.z);
  own = vec2(own.x * cosA + own.y * sinA, own.y * cosA - own.x * sinA);
  float body = length(max(abs(own) - vec2(1.6, 0.35), 0.0));
  lit = max(lit, 0.9 * (1.0 - smoothstep(0.6, 1.9, body)));
  lit = max(lit, spot.z * (1.0 - smoothstep(1.7, 3.3, length(place - spot.xy))));
  float keeps = mix(1.0, mix(${unseen.toFixed(2)}, 1.0, lit), dark);
  vec3 adds = dark * (night * 0.34 * (1.0 - lit) + light * 0.1 * core) + missed * never * 0.42;
  gl_FragColor = vec4(adds, keeps * (1.0 - 0.35 * never));
}`,
      // What it adds, and how much it leaves of what is there.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.SrcAlphaFactor,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.object = new THREE.Mesh(shape, material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 90;
    this.object.visible = false;
    this.object.layers.set(screenLayer);
  }

  /** Moves the light on with the eyes and with the car, for a picture from this camera. */
  show(
    now: GazeNow | undefined,
    { seconds, car, camera }: { seconds: number; car: Pose; camera: THREE.Camera },
  ): void {
    const { object, lights, places } = this;
    object.visible = now !== undefined && (now.dark > 0.002 || (now.says ?? 0) > 0.002);
    if (now === undefined) {
      for (const one of lights) one.set(0, 0, 0, 0);
      return;
    }
    this.clock += seconds;
    // Whoever turns the head away does not see the road ahead.
    lookTargets.forEach((target, index) => {
      const sector = sectors[target];
      const { x, y, angle } = sectorAt(sector, car);
      places[index]!.set(x, y, angle, sector.half);
      const one = lights[index]!;
      const isOn = now.look === target;
      const { x: strength, y: reach } = one;
      const fades = stays[target === 'ahead' ? 'ahead' : 'other'];
      one.x = isOn
        ? Math.min(1, strength + seconds / 0.12)
        : strength * Math.exp((-1.6 * seconds) / fades);
      if (!isOn && one.x < 0.01) one.set(0, 0, one.z, one.w);
      else if (isOn)
        one.y = reach + (sector.reach - reach) * (1 - Math.exp(-seconds / (comes / 2)));
      const says = now.missed?.includes(target) === true ? (now.says ?? 0) : 0;
      one.z = says * (0.78 + 0.22 * Math.sin(this.clock * 4.2));
      one.w = sector.reach;
    });
    this.dark.value = now.dark;
    this.car.set(car.x, car.y, car.angle, 0);
    this.spot.set(now.spot?.x ?? 0, now.spot?.y ?? 0, now.spot?.strength ?? 0);
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.back.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  }
}
