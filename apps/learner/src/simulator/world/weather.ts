// What falls from the sky, round the camera: rain as thin lines and snow as soft flakes.
import * as THREE from 'three';

import { random } from './random';
import { shared } from './shared';

const BOX = [22, 22, 12];
export class Falling {
  readonly eye = { value: new THREE.Vector3() };
  readonly tint = { value: new THREE.Color('#cfd8e2') };
  /** How high the picture is, in points. */
  readonly high = { value: 600 };
  readonly rain: THREE.LineSegments;
  readonly snow: THREE.Points;

  constructor() {
    const r = random(9),
      n = 2600,
      P = new Float32Array(n * 6),
      E = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const p = [r(), r(), r()];
      for (const e of [0, 1]) {
        P.set(p, (2 * i + e) * 3);
        E[2 * i + e] = e;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('end', new THREE.BufferAttribute(E, 1));
    this.rain = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { clock: shared.clock, eye: this.eye, tint: this.tint },
        vertexShader: `attribute float end; uniform float clock; uniform vec3 eye; varying float vA; void main() { vec3 b = vec3(${BOX.map((q) => q.toFixed(1)).join(', ')}); float sp = 9.0 + 2.5 * fract(position.x * 91.7); vec3 p = position * b; p.z -= clock * sp; p.x += clock * 1.1; p = mod(p - eye + b * 0.5, b) - b * 0.5 + eye; p.z += end * 0.42; p.x -= end * 0.05; vec4 v = viewMatrix * vec4(p, 1.0); vA = smoothstep(11.0, 3.0, -v.z) * smoothstep(0.4, 1.6, -v.z) * (1.0 - 0.7 * end); gl_Position = projectionMatrix * v; }`,
        fragmentShader:
          'uniform vec3 tint; varying float vA; void main() { gl_FragColor = vec4(tint, vA * 0.5); }',
      }),
    );
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 20;
    const m = 3200,
      Q = new Float32Array(m * 3);
    for (let i = 0; i < m * 3; i++) Q[i] = r();
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.BufferAttribute(Q, 3));
    this.snow = new THREE.Points(
      h,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          clock: shared.clock,
          eye: this.eye,
          tint: { value: new THREE.Color('#ffffff') },
          px: this.high,
        },
        vertexShader: `uniform float clock, px; uniform vec3 eye; varying float vA; void main() { vec3 b = vec3(${BOX.map((q) => q.toFixed(1)).join(', ')}); float k = fract(position.y * 53.1), sp = 0.9 + 0.7 * k; vec3 p = position * b; p.z -= clock * sp; p.x += 0.35 * sin(clock * (0.6 + k) + position.z * 40.0) + clock * 0.5; p.y += 0.35 * cos(clock * (0.5 + k) + position.x * 40.0); p = mod(p - eye + b * 0.5, b) - b * 0.5 + eye; vec4 v = viewMatrix * vec4(p, 1.0); vA = smoothstep(11.0, 5.0, -v.z) * smoothstep(0.5, 1.8, -v.z); gl_PointSize = clamp(px * (0.018 + 0.016 * k) / -v.z, 1.0, 26.0); gl_Position = projectionMatrix * v; }`,
        fragmentShader:
          'uniform vec3 tint; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(tint, vA * smoothstep(0.5, 0.15, d) * 0.85); }',
      }),
    );
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 20;
    this.rain.visible = this.snow.visible = false;
  }
}
