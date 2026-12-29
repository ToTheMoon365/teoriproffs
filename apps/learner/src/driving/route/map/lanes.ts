// The lanes of a road where the drive changed lanes (EP-024): the asphalt as
// wide as it is, with its two edges and the broken lines between the lanes. From
// high above a road is only a line, so they come when one is near, and at both
// ends they go over into the road of the map. They lie under the way of the car.
import { laneWide } from '@teoriproffs/simulator/route';
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapView } from 'maplibre-gl';

import type { Track as Way } from '../../../simulator/world/round/track';

import type { Ground } from './ground';
import { mapInks } from './mapStyle';
import { drawn, programOf, rgbOf } from './paint';
import type { Degrees, LaneRoad } from './track';

/** From which zoom one begins to see them, and from which they are all there. */
const shows = { from: 16.7, to: 17.5 };
/** In metres: the asphalt beside the outer lanes, over how much of the road the ends fade, and how often there is a corner. */
const sizes = { shoulder: 0.9, ends: 70, every: 2 };

const parts = [
  ['spot', 2],
  // How far to the left of the right edge of the road, how far along, how much of it shows, and the number of the lanes.
  ['place', 4],
] as const;

const vertex = `#version 300 es
in vec2 spot; in vec4 place;
uniform mat4 whole;
out vec4 there;
void main() {
  there = place;
  gl_Position = whole * vec4(spot, 0.0, 1.0);
}`;
// The lines are as the road has them: three metres of paint every twelve.
const fragment = `#version 300 es
precision highp float;
in vec4 there;
uniform float shows;
uniform vec3 asphalt, edge, paint;
out vec4 seen;
const float lane = ${laneWide.toFixed(2)};
float line(float away, float half_) {
  float soft = fwidth(there.x);
  return (1.0 - smoothstep(half_ - soft * 0.4, half_ + soft * 0.6, abs(away))) * min(1.0, 3.0 * half_ / soft);
}
void main() {
  float x = there.x, y = there.y, wide = there.w * lane;
  float out_ = max(-x, x - wide) - ${sizes.shoulder.toFixed(2)};
  float soft = fwidth(there.x);
  float road = 1.0 - smoothstep(-soft, 0.0, out_);
  float rim = smoothstep(-0.22 - soft, -0.22, out_);
  float number = floor(x / lane + 0.5);
  float isBetween = step(0.5, number) * step(number, there.w - 0.5);
  float piece = mod(y, 12.0);
  float along = fwidth(y);
  float dash = smoothstep(0.0, along, piece) * (1.0 - smoothstep(3.0, 3.0 + along, piece));
  float white = max(max(line(x, 0.1), line(x - wide, 0.1)), line(x - number * lane, 0.11) * isBetween * dash);
  vec3 colour = mix(mix(asphalt, edge, rim), paint, white * 0.94);
  float much = road * there.z * shows;
  seen = vec4(colour * much, much);
}`;

export class LaneLayer implements CustomLayerInterface {
  readonly id = 'lanes';
  readonly type = 'custom';
  private map: MapView | undefined;
  private gl: WebGL2RenderingContext | undefined;
  private program: WebGLProgram | undefined;
  private buffer: WebGLBuffer | undefined;
  private corners: WebGLVertexArrayObject | undefined;
  private ground: Ground | undefined;
  private numbers = new Float32Array();
  private isFresh = false;
  /** Where the corners of each piece of road begin, and how many it has. */
  private pieces: readonly (readonly [first: number, count: number])[] = [];

  /** The pieces of road of another drive. */
  draws(
    roads: readonly LaneRoad[],
    way: Way,
    ground: Ground,
    placeOf: (x: number, y: number) => Degrees,
  ): void {
    const numbers: number[] = [];
    const pieces: [number, number][] = [];
    for (const { way: of, from, to, count, halves } of roads) {
      const [begins, ends] = [way.on(of, from), way.on(of, to)];
      const steps = Math.max(Math.ceil((ends - begins) / sizes.every), 1);
      const wide = count * laneWide;
      // The line of the map lies so far to the left of the right edge.
      const line = (halves / 2) * laneWide;
      pieces.push([numbers.length / drawn(parts), 2 * (steps + 1)]);
      for (let i = 0; i <= steps; i += 1) {
        const along = Math.min(begins + i * sizes.every, ends);
        const much = smooth(Math.min(along - begins, ends - along) / sizes.ends);
        for (const left of [-sizes.shoulder - 0.4, wide + sizes.shoulder + 0.4]) {
          const { x, y } = way.beside(along, line - left);
          const [east, north] = ground.spot(placeOf(x, y));
          numbers.push(east, north, left, along, much, count);
        }
      }
    }
    [this.numbers, this.pieces, this.ground] = [Float32Array.from(numbers), pieces, ground];
    this.isFresh = true;
    this.map?.triggerRepaint();
  }

  onAdd(map: MapView, context: WebGLRenderingContext | WebGL2RenderingContext): void {
    const gl = context as WebGL2RenderingContext;
    [this.map, this.gl] = [map, gl];
    ({
      program: this.program,
      buffer: this.buffer,
      corners: this.corners,
    } = programOf(gl, vertex, fragment, parts));
  }

  render(
    _gl: WebGLRenderingContext | WebGL2RenderingContext,
    { defaultProjectionData }: CustomRenderMethodInput,
  ): void {
    const { gl, map, program, ground, pieces } = this;
    if (gl === undefined || map === undefined || program === undefined || ground === undefined) {
      return;
    }
    const much = smooth((map.getZoom() - shows.from) / (shows.to - shows.from));
    if (much === 0 || pieces.length === 0) return;
    if (this.isFresh) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer!);
      gl.bufferData(gl.ARRAY_BUFFER, this.numbers, gl.STATIC_DRAW);
      this.isFresh = false;
    }
    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.useProgram(program);
    gl.bindVertexArray(this.corners!);
    gl.uniformMatrix4fv(at('whole'), false, ground.whole(defaultProjectionData.mainMatrix));
    gl.uniform1f(at('shows'), much);
    gl.uniform3fv(at('asphalt'), rgbOf(mapInks.asphalt));
    gl.uniform3fv(at('edge'), rgbOf(mapInks.asphaltEdge));
    gl.uniform3fv(at('paint'), rgbOf(mapInks.paint));
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [first, count] of pieces) gl.drawArrays(gl.TRIANGLE_STRIP, first, count);
    gl.bindVertexArray(null);
  }
}

/** Softly from 0 to 1. */
function smooth(part: number): number {
  const held = Math.min(Math.max(part, 0), 1);
  return held * held * (3 - 2 * held);
}
