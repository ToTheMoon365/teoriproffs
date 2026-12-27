// The inside of the learner's car, seen from the driver's seat: the wheel with
// the hands, the screens and the mirror.
import {
  clamp,
  stretchesOf,
  type Ground,
  type LongRoad,
  type Pose,
  type Track,
  type Turn,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { lampsByCorner } from './lamps';
import type { CabinMeta, Model } from './models';
import { noise } from './noise';
import { shared } from './shared';
import { drawing } from './signs';
import { Pile, looksIn, type Look } from './solid';
import type { Vehicle } from './vehicles';

/** What the cabin is made of, by the names that its model uses. */
const cloths: Readonly<Record<string, Look>> = {
  top: { colour: '#4a4f55', rough: 0.92, pattern: 'grain' },
  low: { colour: '#b3ada1', rough: 0.9, pattern: 'grain' },
  wood: { colour: '#d8b483', rough: 0.5, pattern: 'wood' },
  dark: { colour: '#101214', rough: 0.45 },
  chrome: { colour: '#b9bec3', rough: 0.3, metal: 0.85 },
  lining: { colour: '#d9d6ce', rough: 0.95, pattern: 'grain' },
  door: { colour: '#5d6166', rough: 0.9, pattern: 'grain' },
  seat: { colour: '#6d7278', rough: 0.95, pattern: 'grain' },
  leather: { colour: '#1d1f22', rough: 0.62, pattern: 'grain' },
  spoke: { colour: '#3b3f44', rough: 0.4, metal: 0.4 },
  skin: { colour: '#d6a488', rough: 0.6, pattern: 'skin' },
  nail: { colour: '#e8bfab', rough: 0.35, pattern: 'skin' },
  sleeve: { colour: '#3c6382', rough: 0.95, pattern: 'grain' },
};

/** What lies in the cabin sits in the shade of the roof, and the light comes in through the windows. */
function cabinMaterial(): THREE.Material {
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { noiseTex: noise, dark: shared.dark });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `${looksIn.vertex}\n${lampsByCorner.common.vertex}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${looksIn.begin}\n${lampsByCorner.begin_vertex}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `${looksIn.fragment} uniform sampler2D noiseTex; uniform float dark; ${lampsByCorner.common.fragment}`,
      )
      .replace(
        '#include <color_fragment>',
        `${looksIn.colour} float skin = 0.0;
if (pattern == WOOD) { float ry = vObj.y * 0.35, rz = vObj.z * 6.0 + vObj.x * 2.0; vec4 w1 = texture2D(noiseTex, vec2(ry, rz)), w2 = texture2D(noiseTex, vec2(ry * 3.0, rz * 4.0)); diffuseColor.rgb *= 0.72 + 0.5 * w1.r * (0.75 + 0.5 * w2.a); }
else if (pattern == GRAIN) { vec4 gr = texture2D(noiseTex, vObj.yx * 7.0 + vObj.z * 5.0); diffuseColor.rgb *= 0.78 + 0.44 * gr.a; }
// Light goes through the skin and comes out red, which shows in the folds between the fingers.
else if (pattern == SKIN) { skin = 1.0; vec4 sk = texture2D(noiseTex, vObj.yz * 6.0 + vObj.x * 4.0); diffuseColor.rgb *= mix(vec3(1.0, 0.6, 0.48), vec3(1.0), smoothstep(0.1, 0.85, vOpen)) * mix(vec3(1.0, 0.93, 0.9), vec3(1.0, 1.03, 1.04), sk.r); }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFeel.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFeel.x;')
      // The street lamps do not gleam on skin.
      .replace(
        '#include <lights_fragment_end>',
        `vec3 sheen = reflectedLight.directSpecular;
${lampsByCorner.lights_fragment_end}
if (skin > 0.5) reflectedLight.directSpecular = sheen;`,
      )
      .replace(
        '#include <aomap_fragment>',
        `float od = clamp(vOpen, 0.0, 1.0), lit = smoothstep(0.55, 1.05, vObj.x + vObj.z * 0.25); od = mix(0.10, 1.0, od);
float grey = dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.59, 0.11)); reflectedLight.indirectDiffuse = mix(vec3(grey) * vec3(1.03, 1.0, 0.96), reflectedLight.indirectDiffuse, mix(0.25, 0.85 - 0.45 * dark, skin)) * mix(vec3(1.0), vec3(1.05, 1.0, 0.97), skin * (1.0 - dark)) * od * mix(1.25, 1.75, lit);
reflectedLight.directDiffuse *= od * mix(0.16, 0.5, lit); reflectedLight.directSpecular *= 0.25; reflectedLight.indirectSpecular *= od * 0.55;
if (dark > 0.0) { vec3 g1 = vObj - vec3(0.50, 0.36, 1.0), g2 = vObj - vec3(0.44, -0.04, 1.02); reflectedLight.directDiffuse += dark * material.diffuseColor * vec3(0.62, 0.80, 1.0) * (0.022 + 0.010 / (0.03 + dot(g1, g1)) + 0.012 / (0.03 + dot(g2, g2))) * 0.9; }`,
      );
  };
  material.customProgramCacheKey = () => 'cabin';
  return material;
}

/** What the screens of the car show. */
export interface Dashboard {
  readonly pose: Pose;
  /** In km/h. */
  readonly speed: number;
  /** The turn signal while it is lit, and otherwise straight. */
  readonly signal: Turn;
  /** The way of the learner, and how far along it the car has come. */
  readonly way: Track;
  readonly at: number;
  /** The speed limit as the car reads it from the signs, in km/h, when it is not that of the streets. */
  readonly limit?: number | undefined;
}

/**
 * What is behind the car. three takes the picture for a screen of its own, so
 * everything in it is drawn with the shaders of the screen, and the phone does
 * not have to make each of them twice.
 */
function behindTheCar(): THREE.WebGLRenderTarget {
  const picture = new THREE.WebGLRenderTarget(512, 124, {
    samples: 2,
    internalFormat: 'RGBA8',
    colorSpace: THREE.SRGBColorSpace,
  });
  return Object.assign(picture, { isXRRenderTarget: true });
}

/** Shows a picture that has the colours of the screen already. */
function screen(map: THREE.Texture): THREE.Material {
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '');
  };
  return material;
}

/** A canvas for one of the screens in the car. */
function display(wide: number, high: number): ReturnType<typeof drawing> {
  const [context, texture] = drawing(wide, high);
  texture.colorSpace = THREE.NoColorSpace;
  return [context, texture];
}

const roundWheel = new THREE.Vector3(1, 0, 0);
const turned = new THREE.Quaternion();
const [wristNow, elbowNow, bone] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** One of the learner's arms: a hand that holds the wheel, and the arm behind it, which bends at the wrist. */
class Arm {
  readonly hand: THREE.Object3D;
  readonly arm: THREE.Object3D;
  private readonly wrist: THREE.Vector3;
  private readonly elbow: THREE.Vector3;

  /** `side` is 1 for the left one and -1 for the right one. */
  constructor(
    hand: THREE.Object3D,
    arm: THREE.Object3D,
    { wrist, elbow }: CabinMeta,
    side: number,
  ) {
    this.hand = hand;
    this.arm = arm;
    this.wrist = new THREE.Vector3(wrist[0], wrist[1] * side, wrist[2]);
    this.elbow = new THREE.Vector3(elbow[0], elbow[1] * side, elbow[2]);
  }

  /** Turns the hand with the wheel. The elbow comes along less than half of the way. */
  hold(angle: number): void {
    const { hand, arm, wrist, elbow } = this;
    hand.rotation.x = angle;
    wristNow.copy(wrist).applyAxisAngle(roundWheel, angle);
    elbowNow.copy(elbow).applyAxisAngle(roundWheel, angle * 0.4);
    // First with the hand, and then round the wrist until the arm points at the elbow.
    bone.subVectors(elbow, wrist).applyAxisAngle(roundWheel, angle).normalize();
    arm.quaternion
      .setFromUnitVectors(bone, elbowNow.sub(wristNow).normalize())
      .multiply(turned.setFromAxisAngle(roundWheel, angle));
    arm.position.copy(wristNow).sub(bone.copy(wrist).applyQuaternion(arm.quaternion));
  }
}

/**
 * How far one sees in the mirror, in metres, and how high its picture is, in
 * degrees. Along a road there is more to draw, and those who matter are farther
 * away.
 */
const mirrors = { place: { far: 1500, field: 17 }, road: { far: 330, field: 11 } };
/** The speed limit in the streets of the places, in km/h. */
const inTown = 40;

const gaugeSize = [672, 202] as const;
const mapSize = [568, 328] as const;
/** How many metres the map of the place shows, in so many points. */
const mapSpan = 120;
const mapPoints = 480;
/** How far behind the car and before it the map shows a long road, and how far it is between two points of its edges, in metres. */
const along = { behind: 20, ahead: 60, step: 5 };

export class Cockpit {
  readonly object = new THREE.Group();
  /** The picture of what is behind the car, which has the colours of the screen. */
  readonly back = behindTheCar();
  /** The glass of the mirror over the windscreen, and of those on the doors. */
  readonly mirrors = screen(this.back.texture);
  private readonly gauge = display(...gaugeSize);
  private readonly map = display(...mapSize);
  private readonly wheel: THREE.Object3D;
  private readonly arms: readonly Arm[];
  private readonly eye = new THREE.PerspectiveCamera(
    mirrors.place.field,
    512 / 124,
    0.3,
    mirrors.place.far,
  );
  private readonly behind = new THREE.Vector3();
  /** Whether a mirror has been in the picture since the last time that it was drawn. */
  private looked = true;
  /** The roads that the map shows, and those that were drawn before, by the kinds of their places. */
  private roads: HTMLCanvasElement | null = null;
  private readonly maps = new Map<string, HTMLCanvasElement>();
  /** The long road that the map shows, when it shows one. */
  private long: { readonly road: LongRoad; readonly parts: ReturnType<typeof stretchesOf> } | null =
    null;
  /** What the gauge shows, and where the car is on the map, so that they are drawn only when they change. */
  private shown = '';
  private here = '';

  constructor(model: Model<CabinMeta>) {
    this.eye.up.set(0, 0, 1);
    this.mirrors.onBeforeRender = this.looks;
    const screens: Readonly<Record<string, THREE.Material>> = {
      map: screen(this.map[1]),
      gauge: screen(this.gauge[1]),
      rearview: this.mirrors,
    };
    const [still, wheel] = [new Pile(), new Pile()];
    const sides = [1, -1].map((side) => ({ side, hand: new Pile(), arm: new Pile() }));
    for (const { geometry, material, turn, hand, arm } of model.parts) {
      const shown = screens[material];
      if (shown === undefined) {
        const own = sides.find(({ side }) => side === hand);
        const held = own?.[arm === undefined ? 'hand' : 'arm'];
        (held ?? (turn === undefined ? still : wheel)).add(geometry, cloths[material]!);
        continue;
      }
      // The corners of the screen on its picture. The mirror shows it the other way round.
      const mirrors = material === 'rearview';
      const corners = mirrors ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1];
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners, 2));
      this.object.add(new THREE.Mesh(geometry, shown));
    }
    const cabin = cabinMaterial();
    // The roof keeps the sun out, so none of it looks for shadows.
    const made = (pile: Pile): THREE.Mesh => new THREE.Mesh(pile.shape(), cabin);
    const column = new THREE.Group();
    column.position.set(...model.meta.wheel);
    column.rotation.y = -model.meta.tilt;
    this.wheel = made(wheel);
    this.arms = sides.map(
      ({ side, hand, arm }) => new Arm(made(hand), made(arm), model.meta, side),
    );
    column.add(this.wheel, ...this.arms.flatMap(({ hand, arm }) => [hand, arm]));
    this.object.add(made(still), column);
  }

  /** Somebody sees the picture of what is behind. */
  readonly looks = (): void => {
    this.looked = true;
  };

  /** Draws the map of a place, which the screen shows from then on. Every place of a kind has the same roads. */
  place(kind: string, { road: from }: Pick<Ground, 'road'>): void {
    this.here = '';
    this.long = null;
    this.seesBack(mirrors.place);
    this.roads = this.maps.get(kind) ?? null;
    if (this.roads !== null) return;
    const [context] = drawing(mapPoints, mapPoints);
    const picture = context.createImageData(mapPoints, mapPoints);
    const land = [38, 46, 54];
    const road = [92, 100, 112];
    const edge = [126, 134, 146];
    for (let row = 0; row < mapPoints; row += 1) {
      for (let column = 0; column < mapPoints; column += 1) {
        const off = from(
          ((column + 0.5) / mapPoints - 0.5) * mapSpan,
          (0.5 - (row + 0.5) / mapPoints) * mapSpan,
        );
        const on = clamp(0.5 - off / 0.3, 0, 1);
        const line = clamp(0.5 - (Math.abs(off) - 0.35) / 0.3, 0, 1) * 0.6;
        const point = 4 * (row * mapPoints + column);
        for (let tone = 0; tone < 3; tone += 1) {
          const ground = land[tone]! + (road[tone]! - land[tone]!) * on;
          picture.data[point + tone] = ground + (edge[tone]! - ground) * line;
        }
        picture.data[point + 3] = 255;
      }
    }
    context.putImageData(picture, 0, 0);
    this.roads = context.canvas;
    this.maps.set(kind, context.canvas);
  }

  /** The map shows a long road from now on, which goes by under the car. */
  drivesAlong(road: LongRoad): void {
    this.here = '';
    this.roads = null;
    this.long = { road, parts: stretchesOf(road) };
    this.seesBack(mirrors.road);
  }

  /** What one sees in the mirror. */
  private seesBack({ far, field }: { readonly far: number; readonly field: number }): void {
    this.eye.far = far;
    this.eye.fov = field;
    this.eye.updateProjectionMatrix();
  }

  /** Draws what the screens show, and turns the wheel with the hands on it. */
  show(now: Dashboard): void {
    const { speed, signal, pose, limit = inTown } = now;
    const angle = clamp(pose.steer * -5.2, -1.9, 1.9);
    this.wheel.rotation.x = angle;
    for (const arm of this.arms) arm.hold(clamp(angle, -0.95, 0.95));
    const shown = `${String(Math.round(speed))} ${signal} ${String(limit)}`;
    if (shown !== this.shown) {
      this.shown = shown;
      this.drawGauge(Math.round(speed), signal, limit);
    }
    // A fast car needs no new map for every hand's breadth.
    const fine = this.long === null ? 8 : 2;
    const here = [pose.x * fine, pose.y * fine, pose.angle * 60].map(Math.round).join(' ');
    if (here !== this.here) {
      this.here = here;
      this.drawMap(now);
    }
  }

  /** The speed with the limit, and the arrows of the turn signals. */
  private drawGauge(speed: number, signal: Turn, limit: number): void {
    const [context, texture] = this.gauge;
    const write = (text: string, x: number, y: number, font: string, colour: string): void => {
      context.font = `${font} Arial, sans-serif`;
      context.fillStyle = colour;
      context.fillText(text, x, y);
    };
    context.fillStyle = '#0a0d10';
    context.fillRect(0, 0, ...gaugeSize);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    write(String(speed), 336, 92, '700 128px', '#f4f7f9');
    write('km/h', 336, 172, '500 30px', '#9aa7b2');
    write('D', 72, 92, '600 44px', '#9aa7b2');
    for (const [side, way, x] of [
      ['left', -1, 176],
      ['right', 1, 496],
    ] as const) {
      context.fillStyle = signal === side ? '#37d67a' : '#1b2329';
      context.beginPath();
      context.moveTo(x + way * 34, 90);
      context.lineTo(x, 58);
      context.lineTo(x, 77);
      context.lineTo(x - way * 30, 77);
      context.lineTo(x - way * 30, 103);
      context.lineTo(x, 103);
      context.lineTo(x, 122);
      context.fill();
    }
    for (const [radius, colour] of [
      [44, '#c8202a'],
      [34, '#f7d21c'],
    ] as const) {
      context.beginPath();
      context.arc(600, 92, radius, 0, 7);
      context.fillStyle = colour;
      context.fill();
    }
    write(String(limit), 600, 95, `700 ${limit > 99 ? '32' : '40'}px`, '#111111');
    texture.needsUpdate = true;
  }

  /** The place from above with the way that the learner takes, and the car in the middle of it. */
  private drawMap({ pose, way, at }: Dashboard): void {
    const { roads, long } = this;
    if (roads === null && long === null) return;
    const [context, texture] = this.map;
    const half = mapSpan / 2;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#262e36';
    context.fillRect(0, 0, ...mapSize);
    context.save();
    context.translate(284, 226);
    context.rotate(pose.angle - Math.PI / 2);
    context.scale(6.4, 6.4);
    context.translate(-pose.x, pose.y);
    context.lineJoin = context.lineCap = 'round';
    if (roads !== null) {
      context.imageSmoothingQuality = 'high';
      context.drawImage(roads, -half, -half, mapSpan, mapSpan);
    } else if (long !== null) this.drawRoad(long, at);
    for (const [colour, wide] of [
      ['#0c2b45', 2.5],
      ['#4db3ff', 1.7],
    ] as const) {
      context.strokeStyle = colour;
      context.lineWidth = wide;
      context.beginPath();
      const end = long === null ? way.length : at + along.ahead;
      for (let metres = at; metres < end; metres += long === null ? 1 : 3) {
        const { x, y } = way.at(metres);
        context.lineTo(x, -y);
      }
      context.stroke();
    }
    context.restore();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(284, 200);
    context.lineTo(304, 246);
    context.lineTo(284, 236);
    context.lineTo(264, 246);
    context.fill();
    texture.needsUpdate = true;
  }

  /** The asphalt of a long road round the car, with its edges. */
  private drawRoad({ road, parts }: NonNullable<Cockpit['long']>, at: number): void {
    const [context] = this.map;
    const [from, to] = [at - along.behind, at + along.ahead];
    for (const strip of parts.flat()) {
      const [start, end] = [Math.max(strip.from, from), Math.min(strip.to, to)];
      if (end - start < 0.5) continue;
      const count = Math.ceil((end - start) / along.step);
      const edges = [strip.right, strip.left].map((edge) =>
        Array.from({ length: count + 1 }, (_, index) => {
          const s = start + ((end - start) * index) / count;
          return road.line.at(s, edge(s));
        }),
      );
      const [right, left] = edges as [(typeof edges)[number], (typeof edges)[number]];
      context.fillStyle = '#5c6470';
      context.beginPath();
      for (const { x, y } of [...right, ...[...left].reverse()]) context.lineTo(x, -y);
      context.fill();
      context.strokeStyle = '#7e8692';
      context.lineWidth = 0.5;
      for (const edge of edges) {
        context.beginPath();
        for (const { x, y } of edge) context.lineTo(x, -y);
        context.stroke();
      }
    }
  }

  /**
   * Draws what is behind the car, unless no mirror is in the picture, as when
   * one looks straight ahead on a phone, or whenever it `must`. The car itself
   * is not in the mirror, but its shadow is.
   */
  mirror(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    { object, body }: Vehicle,
    must = false,
  ): void {
    if (!this.looked && !must) return;
    this.looked = false;
    object.updateWorldMatrix(true, false);
    object.localToWorld(this.eye.position.set(-1.9, 0, 1.32));
    this.eye.lookAt(object.localToWorld(this.behind.set(-12, 0, 1)));
    body.visible = false;
    renderer.setRenderTarget(this.back);
    renderer.render(scene, this.eye);
    renderer.setRenderTarget(null);
    body.visible = true;
  }
}
