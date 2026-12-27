// The leaves, the needles and the grass. The graphics chip paints them into one
// picture when the scene opens, and each card on a tree shows a part of it.
import type { Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { lampLight } from './lamps';
import { random } from './random';
import { shared } from './shared';
import { linear } from './solid';

export type Tile = 'broad' | 'birch' | 'spruce' | 'grass';
/** Where each tile begins in the picture, as a part of it. */
export const tiles: Readonly<Record<Tile, Point>> = {
  broad: [0, 0],
  birch: [0.5, 0],
  spruce: [0, 0.5],
  grass: [0.5, 0.5],
};
type Colour = readonly [number, number, number];
/** The colour that a tile has between its leaves, so that they keep theirs from far away. */
const between: Readonly<Record<Tile, Colour>> = {
  broad: [0.2, 0.27, 0.11],
  birch: [0.3, 0.38, 0.14],
  spruce: [0.1, 0.16, 0.11],
  grass: [0.27, 0.36, 0.13],
};
/** How wide a tile and the whole picture are, in points. */
const tileSize = 512;
const size = 2 * tileSize;

/** What is painted, as the shader knows it: the colour under everything, a leaf with teeth and a vein, a line, and a straw that ends in a tip. */
const kinds = { under: 0, leaf: 1, line: 2, straw: 3 } as const;
/** In how many steps a stroke goes from its start to its end. A leaf takes two for each of its seven teeth. */
const steps = 14;

const polar = (angle: number, far: number): Point => [Math.cos(angle) * far, Math.sin(angle) * far];

/** The strokes of all four tiles, in the order that they are painted. */
class Strokes {
  /** From where to where each one goes. */
  private readonly ends: number[] = [];
  /** What it bends towards on its way, half of its width, and its kind. */
  private readonly bends: number[] = [];
  /** Its hue in degrees, and its saturation and light in percent. */
  private readonly colours: number[] = [];
  private readonly chance = random(11);
  /** The middle of the tile that is painted now. */
  private middle: Point = [0, 0];

  constructor() {
    for (const [tile, [left, top]] of Object.entries(tiles) as [Tile, Point][]) {
      const far = tileSize / 2;
      this.middle = [left * size + far, top * size + far];
      this.add('under', [-far, 0], [far, 0], far, between[tile]);
      this[tile]();
    }
  }

  /** Places are counted from the middle of the tile, to the right and down. */
  private add(
    kind: keyof typeof kinds,
    from: Point,
    to: Point,
    half: number,
    colour: Colour,
    by: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
  ): void {
    const [x, y] = this.middle;
    this.ends.push(x + from[0], y + from[1], x + to[0], y + to[1]);
    this.bends.push(x + by[0], y + by[1], half, kinds[kind]);
    this.colours.push(...colour);
  }

  /** One leaf from its stalk, turned by an angle. */
  private leaf([x, y]: Point, turn: number, long: number, colour: Colour): void {
    const [right, down] = polar(turn, long);
    this.add('leaf', [x, y], [x + right, y + down], long * 0.36, colour);
  }

  /** A ball of leaves on nine twigs. */
  private broad(): void {
    const { chance } = this;
    for (let twig = 0; twig < 9; twig += 1) {
      const angle = (2 * Math.PI * twig) / 9 + chance();
      this.add('line', [0, 0], polar(angle + 0.3, 190), 2, [35, 28, 24], polar(angle, 90));
    }
    for (let number = 0; number < 118; number += 1) {
      const angle = chance() * 6.283;
      const far = 205 * Math.sqrt(chance());
      const long = 46 + chance() * 26;
      this.leaf(polar(angle, far), angle + (chance() - 0.5) * 1.8, long, [
        84 + chance() * 22,
        38 + chance() * 14,
        22 + chance() * 17 + far * 0.02,
      ]);
    }
  }

  /** Seven long twigs that hang, with a leaf on each side. */
  private birch(): void {
    const { chance } = this;
    for (let twig = 0; twig < 7; twig += 1) {
      const aim = (twig - 3) * 62 + (chance() - 0.5) * 30;
      let [x, y] = [aim * 0.35, -236];
      for (let joint = 0; joint < 15; joint += 1) {
        const from: Point = [x, y];
        x += (aim - x) * 0.14 + (chance() - 0.5) * 9;
        y += 30;
        this.add('line', from, [x, y], 1.2, [20, 20, 26]);
        for (const side of [-1, 1]) {
          if (chance() >= 0.86) continue;
          const long = 27 + chance() * 15;
          this.leaf([x, y], Math.PI / 2 + side * (0.5 + chance() * 0.8), long, [
            74 + chance() * 20,
            44 + chance() * 14,
            29 + chance() * 18,
          ]);
        }
      }
    }
  }

  /** A twig of a spruce with its needles. */
  private needles([x, y]: Point, turn: number, long: number, wide: number): void {
    const { chance } = this;
    const [cos, sin] = polar(turn, long);
    const count = Math.round(long / 3.1);
    for (let number = 0; number < count; number += 1) {
      const part = number / count;
      const from: Point = [x + cos * part, y + sin * part];
      for (const side of [-1, 1]) {
        const angle = turn + side * (0.75 + 0.35 * chance());
        const [right, down] = polar(angle, wide * (1 - 0.45 * part) * (0.75 + 0.5 * chance()));
        this.add('line', from, [from[0] + right, from[1] + down], 1.1, [
          118 + chance() * 34,
          24 + chance() * 16,
          13 + chance() * 17,
        ]);
      }
    }
    this.add('line', [x, y], [x + cos * 0.9, y + sin * 0.9], 1.5, [24, 30, 20]);
  }

  /** A branch of a spruce with twigs on both sides. */
  private spruce(): void {
    for (let twig = 0; twig < 12; twig += 1) {
      const part = twig / 12;
      for (const side of [-1, 1]) {
        const long = (205 - 145 * part) * (0.85 + 0.25 * this.chance());
        this.needles([-236 + 440 * part, 0], side * (0.95 - 0.25 * part), long, 19);
      }
    }
    this.needles([-250, 0], 0, 490, 21);
  }

  /** A tuft of grass. */
  private grass(): void {
    const { chance } = this;
    for (let straw = 0; straw < 74; straw += 1) {
      const x = (chance() - 0.5) * 330;
      const high = 190 + chance() * 270;
      const lean = (chance() - 0.5) * 150;
      const half = 4 + chance() * 4.5;
      this.add(
        'straw',
        [x, 250],
        [x + lean, 250 - high],
        half,
        [72 + chance() * 34, 36 + chance() * 20, 23 + chance() * 24],
        [x + lean * 0.25, 250 - high * 0.6],
      );
    }
  }

  /** One strip that bends, drawn once for each stroke. */
  shape(): THREE.InstancedBufferGeometry {
    const shape = new THREE.InstancedBufferGeometry();
    const spots: number[] = [];
    const corners: number[] = [];
    for (let step = 0; step <= steps; step += 1) {
      spots.push(step, -1, 0, step, 0, 0, step, 1, 0);
      if (step === steps) continue;
      for (const at of [step * 3, step * 3 + 1]) {
        corners.push(at, at + 3, at + 1, at + 1, at + 3, at + 4);
      }
    }
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.setIndex(corners);
    for (const [name, values, each] of [
      ['ends', this.ends, 4],
      ['bend', this.bends, 4],
      ['colour', this.colours, 3],
    ] as const) {
      shape.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), each));
    }
    return shape;
  }
}

/** The shaders of the strokes. Their edges fade over one point, and a tile keeps to itself. */
const strokeShaders = {
  vertexShader: `attribute vec4 ends, bend; attribute vec3 colour;
varying vec3 vColour, vSpan; varying vec4 vVein; varying vec2 vOn;
vec3 hsl(vec3 c) {
  vec3 k = mod(vec3(0.0, 8.0, 4.0) + c.x / 30.0, 12.0);
  float light = c.z / 100.0, much = c.y / 100.0 * min(light, 1.0 - light);
  return light - much * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}
void main() {
  float part = position.x / ${String(steps)}.0, side = position.y, thick = bend.z, kind = bend.w;
  if (kind == 1.0) {
    // At each of its teeth a leaf reaches its width, and falls back by a tenth.
    float tooth = ceil(position.x / 2.0) / 7.0, tip = mod(position.x, 2.0);
    thick *= sin(3.14159 * pow(tooth, 0.72)) * (1.0 - 0.15 * tooth) * (0.9 + 0.1 * tip);
    part = tooth - 0.02 * tip;
  }
  if (kind == 3.0) thick *= 1.0 - part * part;
  vec2 way = normalize(mix(bend.xy - ends.xy, ends.zw - bend.xy, part));
  float off = side * (kind == 0.0 ? thick : thick + 1.0);
  vec2 at = mix(mix(ends.xy, bend.xy, part), mix(bend.xy, ends.zw, part), part);
  at += (kind == 3.0 ? vec2(1.0, 0.0) : vec2(-way.y, way.x)) * off;
  vColour = kind == 0.0 ? colour : hsl(colour);
  vVein = vec4(vec3(0.0), kind - 1.0);
  if (kind == 1.0) {
    vec3 edge = colour + (side < 0.0 ? vec3(0.0, 0.0, 6.0) : vec3(3.0, 0.0, -6.0));
    vColour = mix(hsl(colour - vec3(4.0, 0.0, 0.0)), hsl(edge), abs(off) / bend.z);
    vVein.rgb = hsl(colour + vec3(-14.0, -6.0, 16.0));
  }
  vSpan = vec3(off, thick, max(0.5, bend.z * 0.035) * step(part, 0.94) * step(abs(kind - 1.0), 0.0));
  vOn = at - (floor(ends.xy / ${String(tileSize)}.0) + 0.5) * ${String(tileSize)}.0;
  gl_Position = vec4(at / ${String(tileSize)}.0 - 1.0, 0.0, 1.0);
}`,
  fragmentShader: `varying vec3 vColour, vSpan; varying vec4 vVein; varying vec2 vOn;
${linear}
/** How much of a point lies between two edges, where the point is so large. */
float covered(float off, float thick, float point) {
  return clamp((min(off + 0.5 * point, thick) - max(off - 0.5 * point, -thick)) / point, 0.0, 1.0);
}
void main() {
  vec2 aside = vec2(dFdx(vSpan.x), dFdy(vSpan.x)), widens = vec2(dFdx(vSpan.y), dFdy(vSpan.y));
  float solid = covered(vSpan.x, vSpan.y, length(widens - sign(vSpan.x) * aside));
  // The colour under everything is there, and is seen through.
  if (vVein.a < 0.0) { gl_FragColor = vec4(linear(vColour), 0.0); return; }
  if (max(abs(vOn.x), abs(vOn.y)) > ${String(tileSize / 2 - 2)}.0) discard;
  vec3 colour = mix(vColour, vVein.rgb, 0.7 * covered(vSpan.x, vSpan.z, length(aside)));
  gl_FragColor = vec4(linear(colour) * solid, solid);
}`,
};

const picture = new THREE.WebGLRenderTarget(size, size, {
  colorSpace: THREE.SRGBColorSpace,
  depthBuffer: false,
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
  anisotropy: 4,
});

/** The painting of the leaves, which the graphics chip does once. */
export class LeafPainting {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly eye = new THREE.Camera();
  private readonly strokes = new THREE.Mesh(
    new Strokes().shape(),
    new THREE.ShaderMaterial({
      ...strokeShaders,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    }),
  );

  /** The phone translates the shader on the side, while everything else is built. */
  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.strokes.frustumCulled = false;
    renderer.setRenderTarget(picture);
    renderer.compile(this.strokes, this.eye);
    renderer.setRenderTarget(null);
  }

  paint(): void {
    const { renderer, strokes, eye } = this;
    const alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(picture);
    renderer.render(strokes, eye);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(alpha);
    strokes.geometry.dispose();
    strokes.material.dispose();
  }
}

/**
 * The shaders of the leaves: they sway, the sun shines through them, and snow
 * lies on those that face up. Leaves hide each other many times over, so a
 * point of them has to cost little. A card of leaves faces one way, so its
 * corners know all of its light except the shadow.
 */
const leafShaders = {
  vertex: `#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
${lampLight}
attribute float open; attribute vec4 tint;
uniform float clock, snow, wet, envMapIntensity; uniform vec3 sunWay, sunColour; uniform samplerCube envMap;
varying vec2 vSpot; varying vec4 vTint; varying vec3 vShade, vSunned;
void main() {
  mat4 stands = modelMatrix;
  float wind = position.x * 0.12 + position.y * 0.17;
  #ifdef USE_INSTANCING
  stands *= instanceMatrix;
  wind += instanceMatrix[3].x * 0.12 + instanceMatrix[3].y * 0.17;
  #endif
  float sway = tint.a * 2.0, gust = sin(clock * 1.3 + wind + position.z * 0.5) + 0.5 * sin(clock * 3.1 + position.x * 2.0 + wind);
  vec3 swayed = position + vec3(vec2(0.9, 0.5) * gust * 0.022 * sway, 0.012 * sway * sin(clock * 4.3 + position.x * 5.0 + position.y * 3.0));
  vec4 worldPosition = stands * vec4(swayed, 1.0), mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  vec3 way = normalize(mat3(stands) * normal), transformedNormal = mat3(viewMatrix) * way;
  #include <shadowmap_vertex>
  #include <fog_vertex>
  float opened = clamp(open, 0.0, 1.0), direct = mix(0.35, 1.0, opened);
  float cover = smoothstep(0.62 - snow * 0.6, 0.95 - snow * 0.45, way.z * 0.6 + 0.5 * open) * snow * mix(0.35, 0.92, opened);
  vSpot = uv; vTint = vec4(tint.rgb * 2.0 * mix(1.0, 0.72, wet), cover);
  // The light of the sky and of the sun, less what the surface of a leaf throws back.
  vec3 toEye = normalize(cameraPosition - worldPosition.xyz);
  float away = 1.0 - max(dot(way, toEye), 0.0), through = max(dot(-toEye, sunWay), 0.0);
  vec3 sky = textureLod(envMap, way, 99.0).rgb * envMapIntensity * (0.977 - 0.08 * away * away * away);
  float glance = 1.0 - max(dot(toEye, normalize(sunWay + toEye)), 0.0);
  vSunned = sunColour * ${(3.6 / Math.PI).toFixed(6)} * max(dot(way, sunWay), 0.0) * (0.96 - 0.96 * pow(glance, 5.0)) * direct;
  vShade = sky * opened + sunColour * vec3(1.05, 1.1, 0.45) * (0.10 + 0.5 * through * through) * opened * opened;
  if (lampsOn > 0.0) vShade += lampLight(worldPosition.xyz, way) * direct;
}`,
  fragment: `#include <common>
#include <fog_pars_fragment>
#include <shadowmap_pars_fragment>
uniform sampler2D map; uniform float alphaTest; uniform bool receiveShadow;
varying vec2 vSpot; varying vec4 vTint; varying vec3 vShade, vSunned;
void main() {
  vec4 leaf = texture2D(map, vSpot);
  // Far away the holes between the leaves would take over.
  vec2 dx = dFdx(vSpot) * ${String(size)}.0, dy = dFdy(vSpot) * ${String(size)}.0;
  leaf.a *= 1.0 + 0.28 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
  leaf.a = smoothstep(alphaTest, alphaTest + fwidth(leaf.a), leaf.a);
  if (leaf.a == 0.0) discard;
  float sunlit = 1.0;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow of = directionalLightShadows[0];
  if (receiveShadow && vSunned.g > 0.0) sunlit = getShadow(directionalShadowMap[0], of.shadowMapSize, of.shadowIntensity, of.shadowBias, of.shadowRadius, vDirectionalShadowCoord[0]);
  #endif
  gl_FragColor = vec4(mix(leaf.rgb * vTint.rgb, vec3(0.80, 0.85, 0.92), vTint.a) * (vShade + vSunned * sunlit), leaf.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
};

/** The leaves. It is a material of three's own, so that three gives it the sky, the haze and the shadows. */
export const leafMaterial = new THREE.MeshLambertMaterial({
  name: 'leaves',
  map: picture.texture,
  alphaTest: 0.45,
  alphaToCoverage: true,
  side: THREE.DoubleSide,
});
leafMaterial.onBeforeCompile = (shader) => {
  const { clock, snow, wet, sunWay, sunColour } = shared;
  Object.assign(shader.uniforms, { clock, snow, wet, sunWay, sunColour });
  shader.vertexShader = leafShaders.vertex;
  shader.fragmentShader = leafShaders.fragment;
};
