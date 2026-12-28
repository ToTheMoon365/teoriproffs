// What lies on the ground in the film of a round (EP-024): the land, the
// streets with their paint, the crossings, the way of the drive and the band
// that shows how far a car goes before it stands still. Each is flat, so the
// order in which they are drawn says what lies on what.
import * as THREE from 'three';

import type { FilmMark, FilmPatch, FilmStreet } from '../../../driving/film/scene';

import { material, paper, rgb } from './seen';
import type { Track } from './track';

/** In which order the ground is drawn, all of it before the glass of the car. */
const order = { ground: -10, patches: -9, streets: -8, marks: -5, way: -4, band: -3 };

function flat(shape: THREE.BufferGeometry, look: THREE.Material, at: number): THREE.Mesh {
  const mesh = new THREE.Mesh(shape, look);
  mesh.renderOrder = at;
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

/** The square of two triangles that every small flat thing is drawn on. */
function square(): THREE.InstancedBufferGeometry {
  const shape = new THREE.InstancedBufferGeometry();
  const corners = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  return shape;
}

const each = (numbers: readonly number[], size: number) =>
  new THREE.InstancedBufferAttribute(Float32Array.from(numbers), size);

/** The paper of the map, and the grass that it becomes. */
export function land(): THREE.Mesh {
  const shape = new THREE.BufferGeometry();
  const far = 60_000;
  const corners = [-far, -far, 0, far, -far, 0, far, far, 0, -far, far, 0];
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const look = material(
    {
      head: `varying vec2 spot;
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cloudy(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(chance(i), chance(i + vec2(1.0, 0.0)), f.x), mix(chance(i + vec2(0.0, 1.0)), chance(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
      point: 'place = position; spot = position.xy;',
      paint: `float real = opened(spot);
  vec3 colour = ${rgb(paper)};
  if (real > 0.0) {
    float grown = 0.6 * cloudy(spot * 0.043) + 0.4 * cloudy(spot * 0.27);
    colour = mix(colour, ground(mix(${rgb('#98b373')}, ${rgb('#b4c68a')}, grown)), real);
  }
  // The white rim round the real world.
  float rim = abs(distance(spot, middle) - reach * 0.985) / max(reach * 0.015, 0.01);
  colour = mix(colour, vec3(1.0), (1.0 - smoothstep(0.7, 1.0, rim)) * step(1.0, reach));
  gl_FragColor = vec4(colour, 1.0);`,
    },
    true,
  );
  return flat(shape, look, order.ground);
}

/** The colours of a piece of land on the paper and in the real world. */
const patchColours: Readonly<Record<FilmPatch['kind'], readonly [paper: string, real: string]>> = {
  grass: ['#d3e6d3', '#a9c47c'],
  forest: ['#c6ddc9', '#7f9a5c'],
  water: ['#b4d2ee', '#7fb2d2'],
  pitch: ['#cfe6cb', '#93bf6a'],
  parking: ['#eef3f9', '#878d94'],
  rock: ['#dde0e2', '#b4b0a4'],
};

export function patches(all: readonly FilmPatch[]): THREE.Mesh {
  const [places, colours, corners]: [number[], number[], number[]] = [[], [], []];
  for (const { kind, line } of all) {
    const contour = Array.from(
      { length: line.length / 2 },
      (_, i) => new THREE.Vector2(line[2 * i], line[2 * i + 1]),
    );
    const first = places.length / 3;
    const both = patchColours[kind].flatMap((colour) =>
      new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace).toArray(),
    );
    for (const { x, y } of contour) {
      places.push(x, y, 0);
      colours.push(...both);
    }
    for (const triangle of THREE.ShapeUtils.triangulateShape(contour, [])) {
      corners.push(...triangle.map((corner) => first + corner));
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  const packed = new THREE.InterleavedBuffer(
    Uint8Array.from(colours, (part) => Math.round(part * 255)),
    6,
  );
  shape.setAttribute('onPaper', new THREE.InterleavedBufferAttribute(packed, 3, 0, true));
  shape.setAttribute('inReality', new THREE.InterleavedBufferAttribute(packed, 3, 3, true));
  shape.setIndex(corners);
  const look = material(
    {
      head: `attribute vec3 onPaper; attribute vec3 inReality;
varying vec2 spot; varying vec3 vPaper, vReal;`,
      point: 'place = position; spot = position.xy; vPaper = onPaper; vReal = inReality;',
      paint: `float real = opened(spot);
  gl_FragColor = vec4(mix(vPaper, ground(vReal), real), 1.0);`,
    },
    true,
  );
  look.side = THREE.DoubleSide;
  return flat(shape, look, order.patches);
}

const sizes = ['yard', 'small', 'middle', 'great'] as const;

/** The streets: first their edges, then their asphalt and then the line down their middle, so that crossroads are open. */
export function streets(all: readonly FilmStreet[]): readonly THREE.Mesh[] {
  const [ends, own]: [number[], number[]] = [[], []];
  const sorted = [...all].sort((one, other) => sizes.indexOf(one.size) - sizes.indexOf(other.size));
  for (const { size, wide, twoWays, ring, town, line, meets } of sorted) {
    // Only a road that is not a small street has a line down its middle.
    const isPainted = twoWays && !ring && (size === 'middle' || size === 'great');
    let along = 0;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [x, y, nextX, nextY] = [line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!];
      const isMet = meets.includes(i / 2) || meets.includes(i / 2 + 1);
      ends.push(x, y, nextX, nextY);
      own.push(
        wide / 2,
        sizes.indexOf(size),
        (town ? 1 : 0) + (isPainted ? (isMet ? 4 : 2) : 0),
        along,
      );
      along += Math.hypot(nextX - x, nextY - y);
    }
  }
  const shape = square();
  shape.setAttribute('ends', each(ends, 4));
  shape.setAttribute('own', each(own, 4));
  shape.instanceCount = own.length / 4;
  return [0, 1, 2].map((layer) =>
    flat(
      shape,
      material(
        {
          uniforms: { layer: { value: layer } },
          head: `attribute vec4 ends; attribute vec4 own; uniform float layer;
varying vec2 spot; varying vec4 vEnds, vOwn; varying float broad, dot1;`,
          point: `vec2 way = ends.zw - ends.xy; float far = max(length(way), 0.01); way /= far;
  vec2 at = position.x < 0.0 ? ends.xy : ends.zw;
  float real = opened(at), least = own.y < 0.5 ? 0.4 : own.y < 1.5 ? 0.85 : own.y < 2.5 ? 1.4 : 2.1;
  bool town = mod(own.z, 2.0) > 0.5;
  dot1 = dp * distance(cameraPosition, vec3(at, 0.0));
  broad = mix(max(own.x, least * dot1), own.x, real);
  if (layer < 0.5) broad += own.y < 0.5 ? 0.25 : mix(max(0.7 * dot1, 0.4), town && own.y < 2.5 ? 1.9 : 0.8, real);
  else if (layer > 1.5) broad = 0.08;
  float reachOut = broad + dot1;
  place = vec3(at + reachOut * (way * position.x + vec2(-way.y, way.x) * position.y), 0.0);
  if (layer > 1.5 && own.z < 1.5) place = vec3(0.0, 0.0, -1e5);
  spot = place.xy; vEnds = ends; vOwn = own;`,
          paint: `vec2 way = vEnds.zw - vEnds.xy;
  float part = clamp(dot(spot - vEnds.xy, way) / max(dot(way, way), 1e-4), 0.0, 1.0);
  float away = distance(spot, vEnds.xy + way * part), real = opened(spot);
  float shows = 1.0 - smoothstep(broad - 0.6 * dot1, broad + 0.4 * dot1, away);
  bool town = mod(vOwn.z, 2.0) > 0.5;
  vec3 onPaper, inReality;
  if (layer < 0.5) {
    onPaper = ${rgb('#c3d3e6')};
    // A yard has no edge of its own.
    if (vOwn.y < 0.5) shows *= 1.0 - real;
    inReality = town && vOwn.y < 2.5 ? ${rgb('#cfccc3')} : ${rgb('#a3a49a')};
  } else if (layer < 1.5) {
    onPaper = vec3(1.0);
    inReality = vOwn.y < 0.5 ? ${rgb('#878d94')} : ${rgb('#6d737b')};
  } else {
    float along = vOwn.w + part * length(way), dashes = fract(along / 12.0);
    float soft = max(dot1 / 12.0, 0.004);
    shows *= real * smoothstep(0.0, soft, dashes) * (1.0 - smoothstep(0.25, 0.25 + soft, dashes)) * (1.0 - smoothstep(0.05, 0.4, dot1));
    // The paint ends some metres before a crossroads.
    if (vOwn.z > 3.5) shows *= step(9.0, min(part, 1.0 - part) * length(way));
    onPaper = inReality = ${rgb('#f3f3ee')};
  }
  if (shows < 0.004) discard;
  gl_FragColor = vec4(mix(onPaper, ground(inReality), real), shows);`,
        },
        true,
      ),
      order.streets + layer,
    ),
  );
}

/** The white lines between the bays of the car parks. */
export function bays(
  all: readonly { readonly x: number; readonly y: number; readonly angle: number }[],
  { wide, deep }: { readonly wide: number; readonly deep: number },
): THREE.Mesh {
  const shape = square();
  shape.setAttribute(
    'spots',
    each(
      all.flatMap(({ x, y, angle }) => [x, y, Math.cos(angle), Math.sin(angle)]),
      4,
    ),
  );
  shape.instanceCount = all.length;
  const look = material(
    {
      head: `attribute vec4 spots; varying vec2 spot, on; varying float dot1;`,
      point: `on = position.xy * vec2(${(deep / 2).toFixed(2)}, ${(wide / 2 + 0.06).toFixed(2)});
  place = vec3(spots.xy + on.x * spots.zw + on.y * vec2(-spots.w, spots.z), 0.0);
  spot = place.xy; dot1 = dp * distance(cameraPosition, place);
  if (opened(spots.xy) < 0.01) place = vec3(0.0, 0.0, -1e5);`,
      paint: `float line = abs(abs(on.y) - ${(wide / 2).toFixed(2)});
  float shows = (1.0 - smoothstep(0.05, 0.06 + dot1, line)) * opened(spot) * 0.75 * (1.0 - smoothstep(0.2, 0.5, dot1));
  if (shows < 0.004) discard;
  gl_FragColor = vec4(ground(${rgb('#f0f0ec')}), shows);`,
    },
    true,
  );
  return flat(shape, look, order.marks);
}

const markKinds: readonly FilmMark['kind'][] = ['walkers', 'giveWay', 'stop', 'ring', 'limit'];

/** The paint across the roads: the crossings, and the lines where somebody gives way or stops. */
export function marks(all: readonly FilmMark[]): THREE.Mesh {
  const [spots, own]: [number[], number[]] = [[], []];
  for (const { kind, x, y, angle, wide, twoWays } of all) {
    if (kind === 'limit') continue;
    // The line before a roundabout lies outside of it, and the map has its point on it.
    const back = kind === 'ring' ? 4.9 : 0;
    // Only the half of the road on which they come has the line.
    const aside = kind === 'walkers' || !twoWays ? 0 : wide / 4;
    const across = kind === 'walkers' || !twoWays ? wide / 2 : wide / 4;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    spots.push(x - cos * back + sin * aside, y - sin * back - cos * aside, cos, sin);
    own.push(markKinds.indexOf(kind), kind === 'walkers' ? 1.6 : 0.45, across - 0.12);
  }
  const shape = square();
  shape.setAttribute('spots', each(spots, 4));
  shape.setAttribute('own', each(own, 3));
  shape.instanceCount = own.length / 3;
  const look = material(
    {
      head: `attribute vec4 spots; attribute vec3 own;
varying vec2 spot, on; varying vec3 vOwn; varying float dot1;`,
      point: `on = position.xy * own.yz;
  place = vec3(spots.xy + on.x * spots.zw + on.y * vec2(-spots.w, spots.z), 0.0);
  spot = place.xy; vOwn = own; dot1 = dp * distance(cameraPosition, place);
  if (opened(spots.xy) < 0.01) place = vec3(0.0, 0.0, -1e5);`,
      paint: `float soft = 0.7 * dot1, shows;
  if (vOwn.x < 0.5) {
    float stripe = abs(fract(on.y + 0.5) - 0.5);
    shows = 1.0 - smoothstep(0.25 - soft, 0.25 + soft, stripe);
  } else if (vOwn.x > 1.5 && vOwn.x < 2.5) shows = 1.0;
  else {
    // A row of triangles that point at whoever comes.
    float tooth = abs(fract(on.y / 0.75 + 0.5) - 0.5) * 0.75, high = (on.x + vOwn.y) / (2.0 * vOwn.y);
    shows = 1.0 - smoothstep(0.30 * high - soft, 0.30 * high + soft, tooth);
  }
  shows *= opened(spot) * (1.0 - smoothstep(0.25, 0.6, dot1));
  if (shows < 0.004) discard;
  gl_FragColor = vec4(ground(${rgb('#f5f5f1')}), shows);`,
    },
    true,
  );
  return flat(shape, look, order.marks);
}

/** A ribbon along the track, from one place on it to another, with a corner every so many metres. */
function ribbon(track: Track, from: number, to: number, step: number, spare = 0) {
  const count = Math.max(2, Math.ceil((to - from) / step) + 1);
  const most = Math.max(count, spare);
  const shape = new THREE.BufferGeometry();
  const spots = new THREE.Float32BufferAttribute(new Float32Array(most * 2 * 3), 3);
  const ways = new THREE.Float32BufferAttribute(new Float32Array(most * 2 * 4), 4);
  const lay = (begins: number, ends: number) => {
    for (let i = 0; i < most; i += 1) {
      const at = begins + ((ends - begins) * i) / (most - 1);
      const { x, y } = track.spot(at);
      const angle = track.angle(at, Math.max(step / 2, 1));
      for (const side of [0, 1]) {
        spots.setXYZ(2 * i + side, x, y, 0);
        ways.setXYZW(2 * i + side, -Math.sin(angle), Math.cos(angle), side * 2 - 1, at);
      }
    }
    spots.needsUpdate = ways.needsUpdate = true;
  };
  lay(from, to);
  shape.setAttribute('position', spots);
  shape.setAttribute('ways', ways);
  shape.setIndex(
    Array.from({ length: most - 1 }, (_, i) => [0, 2, 1, 1, 2, 3].map((k) => 2 * i + k)).flat(),
  );
  return { shape, lay };
}

/** The way of the drive: pale where the car has not been yet, and blue behind it. */
export class WayLine {
  readonly object: THREE.Mesh;
  private readonly gone = { value: 0 };

  constructor(track: Track) {
    const look = material(
      {
        uniforms: { gone: this.gone },
        head: `attribute vec4 ways; uniform float gone;
varying vec2 spot; varying float side, along, broad, dot1;`,
        point: `float real = opened(position.xy);
  dot1 = dp * distance(cameraPosition, position); along = ways.w;
  broad = mix(max(2.4 * dot1, 1.0), 0.5, real);
  side = ways.z * (broad + dot1);
  place = position + vec3(ways.xy * side, 0.0); spot = place.xy;`,
        paint: `float real = opened(spot), been = 1.0 - smoothstep(gone - 0.5, gone, along);
  float shows = 1.0 - smoothstep(broad - 0.6 * dot1, broad + 0.4 * dot1, abs(side));
  shows *= mix(mix(0.5, 0.0, real), mix(1.0, 0.62, real), been);
  if (shows < 0.004) discard;
  gl_FragColor = vec4(${rgb('#2c66ab')}, shows);`,
      },
      true,
    );
    const { shape } = ribbon(track, 0, track.long, 3);
    this.object = flat(shape, look, order.way);
  }

  /** Says how far the car has come, in metres. */
  follow(car: number): void {
    this.gone.value = car;
  }
}

/** How far a car goes before it stands still: green for as long as it is from the right speed, and orange beyond. */
export class Band {
  readonly object: THREE.Mesh;
  private readonly lay: (from: number, to: number) => void;
  private readonly from = { value: 0 };
  /** How far the band has come, how much of it is green, and how much one sees of it. */
  private readonly now = { value: new THREE.Vector3() };

  constructor(track: Track) {
    const { shape, lay } = ribbon(track, 0, 1, 1, 90);
    this.lay = lay;
    const { from, now } = this;
    const look = material(
      {
        uniforms: { from, now },
        head: `attribute vec4 ways; uniform float from; uniform vec3 now;
varying float side, along, dot1;`,
        point: `side = ways.z * 1.06; along = ways.w - from;
  place = position + vec3(ways.xy * side, 0.0); dot1 = dp * distance(cameraPosition, place);`,
        paint: `float rim = 1.06 - abs(side), end = now.x - along;
  float shows = smoothstep(0.0, dot1, rim) * smoothstep(0.0, dot1, end) * smoothstep(0.0, 0.8, along) * now.z;
  if (shows < 0.004) discard;
  vec3 colour = mix(${rgb('#e8791a')}, ${rgb('#1fa35a')}, 1.0 - smoothstep(now.y - dot1, now.y, along));
  // Arrows that say which way it goes, and a line where the car stands still.
  float arrow = fract((along + abs(side) * 0.75) / 2.4), line = 1.0 - smoothstep(0.22, 0.22 + dot1, min(end, rim * 2.0));
  float pale = max(0.34 * smoothstep(0.62, 0.66, arrow) * (1.0 - smoothstep(0.94, 0.98, arrow)), 0.8 * line);
  gl_FragColor = vec4(mix(colour, vec3(1.0), pale), shows * mix(0.80, 0.96, line));`,
      },
      true,
    );
    this.object = flat(shape, look, order.band);
    this.object.visible = false;
  }

  /** Lays the band from a place on the track, as far as it can come. */
  put(from: number, most: number): void {
    this.from.value = from;
    this.lay(from, from + most);
  }

  show(long: number, calm: number, shows: number): void {
    this.now.value.set(long, calm, shows);
    this.object.visible = shows > 0 && long > 0;
  }
}
