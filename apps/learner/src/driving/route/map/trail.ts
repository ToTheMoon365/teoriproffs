// The way behind the car (EP-024), which the map draws in one stroke: where they
// have been it is strong, with light at the car, and what is still ahead is pale.
// It lies on the ground, under the houses and the names of the streets.
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapView } from 'maplibre-gl';

import type { Track as Way } from '../../../simulator/world/round/track';
import { groundColours } from '../grounds';

import { Ground, metresOfDp } from './ground';
import { mapInks } from './mapStyle';
import type { Degrees, Track } from './track';

/** Half as wide as the way is, and how far its glow reaches, in dp. */
const wide = { way: 5.4, glow: 15 };
/** How many metres are between two corners of the stroke, and how many corners it has at most. */
const corners = { metres: 2, most: 12_000 };
/** The numbers of a corner: where it is, which way its side lies, how far along it is, and its colour. */
const parts = [
  ['spot', 2],
  ['side', 3],
  ['along', 1],
  ['ink', 3],
] as const;
const size = parts.reduce((sum, [, count]) => sum + count, 0);

const vertex = `#version 300 es
in vec2 spot; in vec3 side; in float along; in vec3 ink;
uniform mat4 whole; uniform float half_;
out float across, far; out vec3 colour;
void main() {
  across = side.z; far = along; colour = ink;
  gl_Position = whole * vec4(spot + side.xy * half_, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
in float across, far; in vec3 colour;
uniform float now, shows, dp, glow;
out vec4 seen;
void main() {
  float edge = abs(across);
  float soft = max(fwidth(across) * 1.2, 0.001);
  float behind = 1.0 - smoothstep(now - 1.5 * dp, now + 1.5 * dp, far);
  float near = exp(-max(now - far, 0.0) / (70.0 * dp)) * behind;
  if (glow > 0.5) {
    float shine = pow(1.0 - min(edge, 1.0), 2.0) * behind * (0.26 + 0.42 * near);
    seen = vec4(mix(colour, vec3(0.35, 0.72, 1.0), 0.55) * shine, shine) * shows;
    return;
  }
  float whole = 1.0 - smoothstep(1.0 - soft, 1.0, edge);
  float core = 1.0 - smoothstep(0.66 - soft, 0.66 + soft, edge);
  vec3 lit = mix(colour, vec3(0.80, 0.93, 1.0), near * 0.6);
  float shown = whole * mix(0.5, 1.0, behind);
  seen = vec4(mix(vec3(1.0), mix(mix(colour, vec3(1.0), 0.45), lit, behind), core) * shown, shown) * shows;
}`;

export class Trail implements CustomLayerInterface {
  readonly id = 'trail';
  readonly type = 'custom';
  /** How far the car has come, in metres, and whether one sees the stroke, from 0 to 1. */
  far = 0;
  shows = 0;
  private map: MapView | undefined;
  private gl: WebGL2RenderingContext | undefined;
  private program: WebGLProgram | undefined;
  private buffer: WebGLBuffer | undefined;
  private corners: WebGLVertexArrayObject | undefined;
  private count = 0;
  private ground: Ground | undefined;
  private fresh: Float32Array | undefined;

  /** Another drive. */
  draws(track: Track, way: Way, ground: Ground, placeOf: (x: number, y: number) => Degrees): void {
    const every = Math.max(corners.metres, way.long / corners.most);
    const count = Math.max(Math.ceil(way.long / every), 1) + 1;
    const numbers = new Float32Array(count * 2 * size);
    const inks = track.inks.map(({ way: of, from, to, ground: kind }) => ({
      from: way.on(of, from),
      to: way.on(of, to),
      colour: rgbOf(kind === 'over' ? mapInks.over : groundColours[kind]),
    }));
    // What was too fast comes last, and lies over the colour of the road.
    inks.reverse();
    const town = rgbOf(groundColours.town);
    let next = 0;
    for (let i = 0; i < count; i += 1) {
      const along = Math.min(i * every, way.long);
      const { x, y } = way.spot(along);
      const angle = way.angle(along, 3);
      const [east, north] = ground.spot(placeOf(x, y));
      const [right, up] = [Math.sin(angle), -Math.cos(angle)];
      const ink = inks.find(({ from, to }) => along >= from && along <= to)?.colour ?? town;
      for (const side of [1, -1]) {
        numbers.set([east, north, right * side, up * side, side, along, ...ink], next);
        next += size;
      }
    }
    [this.fresh, this.count, this.ground] = [numbers, count * 2, ground];
    this.map?.triggerRepaint();
  }

  onAdd(map: MapView, context: WebGLRenderingContext | WebGL2RenderingContext): void {
    const gl = context as WebGL2RenderingContext;
    [this.map, this.gl] = [map, gl];
    const program = gl.createProgram();
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    parts.forEach(([name], i) => {
      gl.bindAttribLocation(program, i, name);
    });
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'The way has no program.');
    }
    this.program = program;
    this.buffer = gl.createBuffer();
    this.corners = gl.createVertexArray();
    gl.bindVertexArray(this.corners);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    let from = 0;
    parts.forEach(([, count], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, count, gl.FLOAT, false, size * 4, from * 4);
      from += count;
    });
    gl.bindVertexArray(null);
  }

  render(
    _gl: WebGLRenderingContext | WebGL2RenderingContext,
    { defaultProjectionData }: CustomRenderMethodInput,
  ): void {
    const { gl, map, program, ground, count } = this;
    if (gl === undefined || map === undefined || program === undefined || ground === undefined) {
      return;
    }
    if (this.fresh !== undefined) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer!);
      gl.bufferData(gl.ARRAY_BUFFER, this.fresh, gl.STATIC_DRAW);
      this.fresh = undefined;
    }
    if (this.shows <= 0) return;
    const dp = metresOfDp(map, ground.at[1]);
    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.useProgram(program);
    gl.bindVertexArray(this.corners!);
    gl.uniformMatrix4fv(at('whole'), false, ground.whole(defaultProjectionData.mainMatrix));
    gl.uniform1f(at('now'), this.far);
    gl.uniform1f(at('shows'), this.shows);
    gl.uniform1f(at('dp'), dp);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const glow of [1, 0]) {
      gl.uniform1f(at('glow'), glow);
      gl.uniform1f(at('half_'), (glow === 1 ? wide.glow : wide.way) * dp);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    }
    gl.bindVertexArray(null);
  }
}

function rgbOf(colour: string): readonly number[] {
  const number = Number.parseInt(colour.slice(1), 16);
  return [16, 8, 0].map((by) => ((number >> by) & 255) / 255);
}
