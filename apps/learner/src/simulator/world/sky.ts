// The sky, the sun and the light that they give the scene.
import * as THREE from 'three';

/** What one sees by. */
export interface Sky {
  /** The way to the sun, its colour and its power. */
  sun: THREE.Vector3;
  sunColour: THREE.Color;
  sunPower: number;
  zenith: THREE.Color;
  horizon: THREE.Color;
  ground: THREE.Color;
  /** The colour of what is far away. */
  haze: THREE.Color;
  /** How much of the sky the clouds take, from 0 to 1. */
  cloud: number;
  /** How strongly the sky itself lights the scene, and how long the camera looks. */
  env: number;
  exposure: number;
  /** How much brighter it is from above, where one has to see who comes. */
  above?: number;
  /** From where to where, in metres, the haze takes over. */
  fog?: [near: number, far: number];
  /** How dark it is, from 0 to 1. */
  night?: number;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize(),
  C = (c: string) => new THREE.Color(c);
/** The sky and the sun for each kind of light: grey is that of rain, and white that of snow and fog. */
export const skies = {
  day: {
    sun: V(-0.62, -0.35, 0.78),
    sunColour: C('#fff1dc'),
    sunPower: 3.6,
    zenith: C('#3f7fc4'),
    horizon: C('#cfe2f0'),
    ground: C('#7d8a72'),
    haze: C('#d5e3ec'),
    cloud: 0.5,
    env: 1.15,
    exposure: 0.88,
  },
  grey: {
    sun: V(-0.5, -0.3, 0.8),
    sunColour: C('#e9eef4'),
    sunPower: 0.55,
    zenith: C('#8c9bab'),
    horizon: C('#c3ccd4'),
    ground: C('#7b8078'),
    haze: C('#bcc6ce'),
    cloud: 0.0,
    env: 1.5,
    exposure: 0.92,
    fog: [35, 210],
  },
  white: {
    sun: V(-0.5, -0.3, 0.8),
    sunColour: C('#eef3fb'),
    sunPower: 0.95,
    zenith: C('#8fa1b5'),
    horizon: C('#cdd7e0'),
    ground: C('#8e99a6'),
    haze: C('#c9d4de'),
    cloud: 0.0,
    env: 1.0,
    exposure: 0.72,
    fog: [22, 135],
  },
  dusk: {
    sun: V(-0.74, 0.6, 0.17),
    sunColour: C('#ffbd8c'),
    sunPower: 2.1,
    zenith: C('#40609a'),
    horizon: C('#f0b184'),
    ground: C('#5d5a55'),
    haze: C('#d9b19a'),
    cloud: 0.7,
    env: 1.3,
    exposure: 0.96,
    above: 0.4,
    fog: [45, 280],
    night: 0.45,
  },
  night: {
    sun: V(-0.4, 0.45, 0.8),
    sunColour: C('#9db6e8'),
    sunPower: 0.2,
    zenith: C('#050a18'),
    horizon: C('#152036'),
    ground: C('#0c1017'),
    haze: C('#0f1726'),
    cloud: 0.25,
    env: 0.95,
    exposure: 1.15,
    above: 0.75,
    fog: [30, 190],
    night: 1,
  },
} satisfies Record<string, Sky>;

/**
 * The sky as a dome round the camera, with the sun and the clouds. `melts` says
 * how much of it is `haze` at the horizon, and whether all of it is, as in fog.
 */
export function skyDome(l: Sky): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: true,
    uniforms: {
      sun: { value: l.sun },
      sunColour: { value: l.sunColour },
      zenith: { value: l.zenith },
      horizon: { value: l.horizon },
      ground: { value: l.ground },
      cloud: { value: l.cloud },
      disc: { value: 1 },
      haze: { value: new THREE.Color() },
      melts: { value: new THREE.Vector2() },
    },
    // The sky lies behind everything, however short a camera sees, as the one in the mirrors.
    vertexShader:
      'varying vec3 d; void main() { d = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, sunColour, zenith, horizon, ground, haze; uniform float cloud, disc; uniform vec2 melts;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
void main() { vec3 v = normalize(d); float up = max(v.z, 0.0), t = pow(1.0 - up, 3.2); vec3 c = mix(zenith, horizon, t); float s = max(dot(v, sun), 0.0); c += sunColour * (0.22 * pow(s, 8.0) + 0.5 * pow(s, 64.0)) * 0.55; if (v.z > 0.02) { vec2 p = v.xy / (v.z + 0.12); float k = smoothstep(0.62 - cloud * 0.22, 0.86, fb(p * 1.4 + 3.0)); c = mix(c, mix(vec3(0.96), sunColour, 0.4) * (0.82 + 0.35 * fb(p * 3.1)), k * 0.8 * smoothstep(0.02, 0.22, v.z)); } c += sunColour * disc * smoothstep(0.9994, 0.9998, s) * 30.0; if (v.z < 0.0) c = mix(horizon, ground, smoothstep(0.0, -0.06, v.z)); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, mix(melts.x * exp(-12.0 * up), 1.0 - 0.15 * smoothstep(0.3, 1.0, v.z), melts.y));
}`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m);
}
/**
 * Makes the light that comes from all of a sky, and what shines in windows and
 * paint. It is kept for every sky, because its shaders take time to translate.
 */
export class SkyLight {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly maker: THREE.PMREMGenerator;

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.maker = new THREE.PMREMGenerator(renderer);
  }

  of(l: Sky): THREE.Texture {
    const grey = (c: THREE.Color, k: number) => {
      const q = c.clone(),
        y = 0.3 * q.r + 0.59 * q.g + 0.11 * q.b;
      return q.lerp(new THREE.Color(y, y, y), k);
    };
    const s = new THREE.Scene(),
      d = skyDome({ ...l, zenith: grey(l.zenith, 0.42), horizon: grey(l.horizon, 0.3) });
    d.material.uniforms.disc!.value = 0;
    d.scale.setScalar(50);
    s.add(d);
    return this.maker.fromScene(s, 0, 0.1, 100).texture;
  }

  /**
   * Lets the phone translate the shaders on the side, while the place is built.
   * Gives a light without anything in it, which the other shaders need to know of.
   */
  prepare(): THREE.Texture {
    const { renderer } = this;
    const render = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
      renderer.compile(scene, camera);
    };
    try {
      return this.of(skies.day);
    } finally {
      renderer.render = render;
    }
  }
}
