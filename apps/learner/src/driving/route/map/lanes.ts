// The asphalt of a road where the drive changed lanes, of the roundabouts that it
// went through and of the slip roads (EP-024): as wide as it is, with its two
// edges and the broken lines between the lanes. From high above a road is only a
// line, so all of it comes when one is near, and at its ends it goes over into the
// road of the map. It lies under the way of the car.
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapView } from 'maplibre-gl';

import type { Track as Way } from '../../../simulator/world/round/track';

import type { Ground } from './ground';
import { mapInks } from './mapStyle';
import { drawn, programOf, rgbOf } from './paint';
import { smooth, stripOfLanes, stripsOfRing, stripsOfSlip, type Strip } from './strips';
import type { Asphalt, Degrees, RingRoad } from './track';

/** From which zoom one begins to see them, and from which they are all there. */
const shows = { from: 16.7, to: 17.5 };
/** The asphalt beside the outer lanes, and its rim, in metres. */
const sizes = { shoulder: 0.9, rim: 0.4 };
/** What each round of the drawing adds, for all strips at once: what is green, the rim of the asphalt, the asphalt and its lines. */
const rounds = { green: 0, rim: 1, asphalt: 2, lines: 3 } as const;

const parts = [
  ['spot', 2],
  // How far from the edge that its lanes are measured from, how far along, how much of it shows, and how wide the road is.
  ['place', 4],
  // How many lanes it has, whether the line at its edge shows, whole or broken, and the broken line: so much paint, and so much from one piece of it to the next.
  ['lines', 4],
] as const;

const vertex = `#version 300 es
in vec2 spot; in vec4 place; in vec4 lines;
uniform mat4 whole;
out vec4 there, marks;
void main() {
  there = place; marks = lines;
  gl_Position = whole * vec4(spot, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
in vec4 there, marks;
uniform float shows;
uniform int now;
uniform vec3 green, asphalt, rim, paint;
out vec4 seen;
float line(float away, float half_) {
  float soft = fwidth(there.x);
  return (1.0 - smoothstep(half_ - soft * 0.4, half_ + soft * 0.6, abs(away))) * min(1.0, 3.0 * half_ / soft);
}
void main() {
  float x = there.x, y = there.y, wide = there.w;
  float much = there.z * shows;
  if (now == ${String(rounds.green)}) {
    seen = vec4(green * much, much);
    return;
  }
  float soft = fwidth(there.x);
  float beside = max(-x, x - wide) - ${sizes.shoulder.toFixed(2)};
  if (now == ${String(rounds.lines)}) {
    float lane = wide / marks.x;
    float number = floor(x / lane + 0.5);
    float isBetween = step(0.5, number) * step(number, marks.x - 0.5);
    float piece = mod(y, marks.w);
    float along = fwidth(y);
    float dash = smoothstep(0.0, along, piece) * (1.0 - smoothstep(marks.z, marks.z + along, piece));
    float edges = max(line(x, 0.1), line(x - wide, 0.1));
    edges *= max(smoothstep(0.4, 0.8, marks.y), smoothstep(0.4, 0.8, -marks.y) * dash);
    much *= max(edges, line(x - number * lane, 0.11) * isBetween * dash) * 0.94;
    seen = vec4(paint * much, much);
    return;
  }
  much *= 1.0 - smoothstep(-soft, 0.0, beside + (now == ${String(rounds.asphalt)} ? 0.22 : 0.0));
  seen = vec4((now == ${String(rounds.asphalt)} ? asphalt : rim) * much, much);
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
  /** Where the corners of each strip begin, and how many it has. A roundabout has its strips together, and what is green in it. */
  private pieces: readonly Drawn[] = [];

  /** The pieces of road, the roundabouts and the slip roads of another drive. */
  draws(
    { lanes: roads, rings, slips }: Asphalt,
    way: Way,
    ground: Ground,
    placeOf: (x: number, y: number) => Degrees,
  ): void {
    const numbers: number[] = [];
    const corner = (x: number, y: number, ...more: readonly number[]) => {
      numbers.push(...ground.spot(placeOf(x, y)), ...more);
    };
    const begins = () => numbers.length / drawn(parts);
    const stripped = (strip: Strip): Part => {
      const { corners, from, dashes, lines } = strip;
      const first = begins();
      const more = sizes.shoulder + sizes.rim;
      corners.forEach(({ x, y, right, along, edge, wide, lanes, much }, i) => {
        const [one = 1, other = 1] = lines[i] ?? [];
        for (const [left, shown] of [
          [-more, one],
          [wide + more, other],
        ] as const) {
          const by = edge - left;
          corner(
            x + right.x * by,
            y + right.y * by,
            ...[from === 'right' ? left : wide - left, along, much, wide],
            ...[lanes, shown, ...dashes],
          );
        }
      });
      return [first, 2 * corners.length];
    };
    /** The island in the middle, as a fan from its middle. */
    const islandOf = ({ middle: [x, y] }: RingRoad, around: Strip | undefined): Part => {
      const first = begins();
      const rest = [0, 0, 0, 0, 0, 0] as const;
      corner(x, y, 0, 0, 1, ...rest.slice(1));
      for (const { x: cx, y: cy, right, edge, wide } of around?.corners ?? []) {
        const by = edge - wide;
        corner(cx + right.x * by, cy + right.y * by, 0, 0, 1, ...rest.slice(1));
      }
      return [first, begins() - first];
    };
    this.pieces = [
      ...roads.map((road) => ({ strips: [stripped(stripOfLanes(road, way))], green: undefined })),
      ...rings.map((ring) => {
        const strips = stripsOfRing(ring, way);
        return { strips: strips.map(stripped), green: islandOf(ring, strips.at(-1)) };
      }),
      ...slips.map((slip) => ({ strips: stripsOfSlip(slip, way).map(stripped), green: undefined })),
    ];
    [this.numbers, this.ground] = [Float32Array.from(numbers), ground];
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
    gl.uniform3fv(at('green'), rgbOf(mapInks.park));
    gl.uniform3fv(at('asphalt'), rgbOf(mapInks.asphalt));
    gl.uniform3fv(at('rim'), rgbOf(mapInks.asphaltEdge));
    gl.uniform3fv(at('paint'), rgbOf(mapInks.paint));
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const { strips, green } of pieces) {
      if (green !== undefined) {
        gl.uniform1i(at('now'), rounds.green);
        gl.drawArrays(gl.TRIANGLE_FAN, ...green);
      }
      for (const round of [rounds.rim, rounds.asphalt, rounds.lines]) {
        gl.uniform1i(at('now'), round);
        for (const strip of strips) gl.drawArrays(gl.TRIANGLE_STRIP, ...strip);
      }
    }
    gl.bindVertexArray(null);
  }
}

type Part = readonly [first: number, count: number];
interface Drawn {
  readonly strips: readonly Part[];
  readonly green: Part | undefined;
}
