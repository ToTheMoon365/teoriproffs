// The mirror over the windscreen, seen from the driver's seat on a long road
// (SWR-APP-451). A phone is too narrow to have both the road and the mirror of
// the car in its picture, so the mirror hangs over the road as long as the
// learner looks ahead. It shows the same picture as the one in the car.
import * as THREE from 'three';

import type { Cockpit } from './cockpit';
import type { Bar } from './labels';
import { screenLayer } from './melt';

/** How wide and high the mirror is, how round its corners are, how wide its frame is, how far its shadow reaches, and how far it is from the edge of the screen, in dp. */
const wide = 264;
const high = 62;
const corner = 17;
const frame = 3;
const shadow = 14;
const side = 16;
/** How far the head may turn before the mirror begins to go away, and where it is gone, in radians. The mirror in the car comes into the picture then. */
const turns = { from: 0.12, to: 0.34 };

export class RearMirror {
  readonly object: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly middle = new THREE.Vector2();
  private readonly half = new THREE.Vector2();
  private readonly screen = new THREE.Vector2(1, 1);
  private readonly seen = { value: 0 };

  constructor({ back, looks }: Cockpit) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        back: { value: back.texture },
        middle: { value: this.middle },
        half_: { value: this.half },
        screen: { value: this.screen },
        seen: this.seen,
      },
      vertexShader: `uniform vec2 middle, half_, screen; varying vec2 at;
void main() { at = position.xy * (half_ + ${shadow.toFixed(1)}); gl_Position = vec4(((middle + at) / screen) * 2.0 - 1.0, 0.0, 1.0); }`,
      fragmentShader: `uniform sampler2D back; uniform vec2 half_; uniform float seen; varying vec2 at;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() { vec2 pane = half_ - ${frame.toFixed(1)}; float outer = box(at, half_, ${corner.toFixed(1)}), inner = box(at, pane, ${(corner - frame).toFixed(1)}), soft = 0.75 * fwidth(at.x);
float body = smoothstep(soft, -soft, outer), glass = smoothstep(soft, -soft, inner); vec3 behind = texture2D(back, 0.5 + vec2(-at.x, at.y) / pane * 0.5).rgb;
// The picture has the colours of the screen already.
gl_FragColor = vec4(mix(vec3(0.09, 0.1, 0.115), behind * mix(0.86, 0.98, smoothstep(0.0, -5.0, inner)), glass) * body, max(body, 0.3 * exp(-max(outer, 0.0) * 0.26)) * seen);
}`,
    });
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.object.frustumCulled = false;
    this.object.visible = false;
    // Over all else in the picture, also the drops on the windscreen.
    this.object.renderOrder = 60;
    this.object.layers.set(screenLayer);
    this.object.onBeforeRender = looks;
  }

  /** Hangs it over the road, beside the buttons of the app. `softly` is how much of the way it comes in this picture. */
  show(
    hangs: boolean,
    head: number,
    { size, bar, softly }: { size: readonly [number, number]; bar: Bar; softly: number },
  ): void {
    const ahead = 1 - THREE.MathUtils.smoothstep(Math.abs(head), turns.from, turns.to);
    this.seen.value += ((hangs ? ahead : 0) - this.seen.value) * softly;
    this.object.visible = hangs && this.seen.value > 0.01;
    if (!this.object.visible) return;
    const free = size[0] - bar.wide - side;
    const across = Math.min(wide, free);
    const start = bar.side === 'right' ? side : bar.wide;
    this.half.set(across, (across / wide) * high).multiplyScalar(0.5);
    this.middle.set(start + free / 2, size[1] - bar.from - this.half.y);
    this.screen.set(...size);
  }
}
