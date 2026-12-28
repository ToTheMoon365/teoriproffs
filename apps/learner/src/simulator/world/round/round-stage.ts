// Plays the film of a round (EP-024). It draws the map, lets the real street
// stand up around the car, and shows at each thing to look at what the car
// needed to stop and who could have come. The film itself is in plan.ts.
import * as THREE from 'three';

import type { FilmContent, FilmOrders, FilmState } from '../../../driving/film/film';
import type { FilmScene, FilmStop } from '../../../driving/film/scene';
import { loadTypeface } from '../files';
import { Melt, screenLayer } from '../melt';
import { loadModels, type Models } from '../models';
import { Pace, type Sharpness } from '../pace';
import { shadowLayer } from '../shared';
import { skies, SkyLight } from '../sky';
import { setSeams } from '../solid';
import { Spring } from '../springs';
import { Vehicle } from '../vehicles';

import { Band, land, marks, patches, streets, WayLine } from './flat';
import { Houses } from './houses';
import { awayFrom, Parked } from './parked';
import { Film, type FilmNow, type Shot } from './plan';
import { paper, seen } from './seen';
import { Tags, type Tag } from './tags';
import { Track } from './track';
import { Trees } from './trees';

/** Half the angle of the picture from its lower to its upper edge, where nothing covers it. */
const lens = 19;
/** From how far away the real world begins to stand up, when all of it stands, and how far it reaches then, in metres. */
const stands = { from: 950, whole: 230, reach: 175 };
/** The sun's picture of the shadows reaches so far to each side, in metres. */
const shadows = 78;
/** The car grows with the height of the camera, so that one sees it on the map too: its true size is seen from so far away. */
const trueSize = 80;
const seat = [-0.13, 0.36, 0.43] as const;

export interface RoundEvents {
  readonly ready: () => void;
  readonly state: (state: FilmState) => void;
  readonly sharpness: (kept: Sharpness) => void;
}

/** What one sees at a thing to look at, beside the street itself. */
interface Shown {
  readonly stop: FilmStop;
  readonly tags: Readonly<Record<'needs' | 'calm', Tag>>;
  /** The way of somebody who could come. */
  readonly other?: Track;
}

export class RoundStage {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(2 * lens, 1, 1, 1000);
  private readonly sun = new THREE.DirectionalLight();
  private readonly melt = new Melt();
  private readonly pace: Pace;
  private readonly events: RoundEvents;
  private readonly content: FilmContent;
  private readonly tags: Tags;
  private readonly speed: Tag;
  private readonly signs: readonly { readonly tag: Tag; readonly index: number }[];
  private film: Film;
  private readonly way: WayLine;
  private readonly band: Band;
  private readonly houses: Houses;
  private readonly trees: Trees;
  private readonly parked: Parked;
  private readonly car: Vehicle;
  private readonly other: Vehicle;
  private readonly ball: THREE.Mesh;
  private readonly shown: readonly Shown[];
  private orders: FilmOrders | null = null;
  private readonly size: [wide: number, high: number, covered: number] = [1, 1, 0];
  private time = 0;
  private last = 0;
  private frame = 0;
  private told = '';
  /** The part of the film that shows, and for how long it did when it began. */
  private entered = { chapter: -1, lasts: 0 };
  /** How far the one who could come has rolled, and which stop the band lies at. */
  private laid = -1;
  private readonly springs = { pace: 0, pitch: new Spring(8.5, 0.5), roll: new Spring(8.5, 0.6) };
  private fresh = true;

  static async create(
    canvas: HTMLCanvasElement,
    over: HTMLElement,
    kept: Sharpness | undefined,
    load: () => Promise<FilmContent>,
    events: RoundEvents,
  ): Promise<RoundStage> {
    const files = Promise.all([loadModels(), load(), loadTypeface()]);
    const wishes = { alpha: false, antialias: true, powerPreference: 'high-performance' } as const;
    const context = canvas.getContext('webgl2', wishes) as WebGL2RenderingContext | null;
    const renderer = new THREE.WebGLRenderer({ canvas, ...wishes, ...(context && { context }) });
    renderer.debug.checkShaderErrors = __DEV__;
    const [{ models, seams }, content] = await files;
    setSeams(seams);
    const stage = new RoundStage(
      canvas,
      over,
      renderer,
      new Pace(devicePixelRatio, kept),
      models,
      content,
      events,
    );
    await renderer.compileAsync(stage.scene, stage.camera);
    return stage;
  }

  private constructor(
    canvas: HTMLCanvasElement,
    over: HTMLElement,
    renderer: THREE.WebGLRenderer,
    pace: Pace,
    models: Models,
    content: FilmContent,
    events: RoundEvents,
  ) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.pace = pace;
    this.content = content;
    this.events = events;
    renderer.setPixelRatio(pace.ratio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = skies.day.exposure * 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;

    const { scene, sun, camera } = this;
    const film = content.scene;
    scene.background = new THREE.Color(paper);
    scene.environment = new SkyLight(renderer).of(skies.day);
    scene.environmentIntensity = skies.day.env;
    sun.color.copy(skies.day.sunColour);
    sun.intensity = skies.day.sunPower;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.06;
    sun.shadow.radius = 2.4;
    Object.assign(sun.shadow.camera, {
      left: -shadows,
      right: shadows,
      top: shadows,
      bottom: -shadows,
      near: 1,
      far: 320,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.camera.layers.set(shadowLayer);
    camera.layers.enable(screenLayer);

    this.film = new Film(film, this.lens());
    const { track } = this.film;
    this.way = new WayLine(track);
    this.band = new Band(track);
    this.houses = new Houses(film.houses);
    const along = Array.from({ length: Math.ceil(track.long / 60) }, (_, i) => track.spot(i * 60));
    this.trees = new Trees(
      film.trees,
      film.patches,
      freeOf(film),
      along.flatMap(({ x, y }) => [x, y]),
    );
    this.parked = new Parked(models.carFar, film.patches, film.streets);
    const vehicle = (colour: string) =>
      new Vehicle({
        near: models.car,
        far: models.carFar,
        driver: { near: models.driver, far: models.driverFar },
        seat,
        colour,
      });
    this.car = vehicle('#d8372f');
    this.other = vehicle('#f1f3f5');
    this.ball = ballOf();
    scene.add(
      sun,
      sun.target,
      land(),
      patches(film.patches),
      ...streets(film.streets),
      marks(film.marks),
      this.way.object,
      this.band.object,
      this.houses.object,
      this.trees.object,
      this.parked.object,
      this.car.object,
      this.other.object,
      this.ball,
      this.melt.object,
    );
    this.other.object.visible = this.ball.visible = false;

    this.tags = new Tags(over);
    this.signs = this.film.met.map(({ met, x, y }, index) => {
      const tag = this.tags.add('sign', content.signs[met] ?? '');
      tag.at.set(x, y, 0);
      return { tag, index };
    });
    this.speed = this.tags.add('pill');
    this.shown = film.stops.map((stop) => ({
      stop,
      tags: { needs: this.tags.add('pill far'), calm: this.tags.add('pill calm') },
      ...(stop.kind === 'couldNotStop' &&
        stop.comes.length >= 4 && {
          other: new Track([
            {
              line: [...stop.comes, ...stop.on.slice(2)],
              // In a roundabout with one lane it drives in the middle of it.
              aside: Array.from({ length: (stop.comes.length + stop.on.length) / 2 }, () =>
                stop.waits === 'ring' ? 0 : 1.5,
              ),
              from: 0,
              moments: [0, 0, 0],
            },
          ]),
        }),
    }));
  }

  update(orders: FilmOrders): void {
    const before = this.orders;
    this.orders = orders;
    const jumps = before !== null && orders.jumps !== before.jumps;
    const again = before !== null && orders.run !== before.run;
    if (again) this.goTo(0);
    else if (jumps) this.goTo(this.film.chapters[orders.chapter]?.lands ?? 0);
    if (before !== null) return;
    this.resize();
    this.draw(0);
    this.canvas.style.visibility = 'visible';
    this.events.ready();
    const loop = (now: number): void => {
      this.frame = requestAnimationFrame(loop);
      const gap = now - this.last;
      const moves = this.orders?.plays === true;
      if (this.pace.waits(gap, moves)) return;
      this.last = now;
      if (this.pace.next(gap, moves)) {
        this.renderer.setPixelRatio(this.pace.ratio);
        this.events.sharpness(this.pace.kept);
      }
      this.draw(Math.min(gap / 1000, 0.1));
    };
    this.last = performance.now();
    this.frame = requestAnimationFrame(loop);
  }

  /** Goes to a place in the film. The last picture melts into the new one. */
  private goTo(second: number): void {
    this.show(0);
    this.melt.take(this.renderer, 0.45);
    this.time = second;
    this.fresh = true;
  }

  /** The tangents of half the angles of the part of the picture that nothing covers. */
  private lens(): { across: number; up: number } {
    const [wide, high, covered] = this.size;
    const up = Math.tan((lens * Math.PI) / 180);
    return { up, across: (up * wide) / Math.max(high - covered, 1) };
  }

  private resize(): void {
    const { clientWidth: wide, clientHeight: high } = this.canvas;
    const covered = this.orders?.covered ?? 0;
    const [before, beforeHigh, beforeCovered] = this.size;
    if (wide === before && high === beforeHigh && covered === beforeCovered) return;
    const part = this.film.long > 0 ? this.time / this.film.long : 0;
    this.size.splice(0, 3, wide, high, covered);
    if (wide !== before || high !== beforeHigh) this.renderer.setSize(wide, high, false);
    const { camera } = this;
    const free = Math.max(high - covered, 1);
    // The picture is made for the part above the words, and goes on under them.
    camera.aspect = wide / free;
    camera.setViewOffset(wide, free, 0, 0, wide, high);
    camera.updateProjectionMatrix();
    seen.dp.value = (2 * Math.tan((lens * Math.PI) / 180)) / free;
    if (before <= 1) {
      this.film = new Film(this.content.scene, this.lens());
      this.time = part * this.film.long;
    }
  }

  private draw(seconds: number): void {
    const { orders } = this;
    if (orders === null) return;
    this.resize();
    const { long } = this.film;
    if (orders.plays) this.time = Math.min(this.time + seconds, long);
    const rest = orders.still ? this.restAt(this.time) : undefined;
    if (rest !== undefined && this.time < rest.from) this.goTo(rest.from);
    this.melt.step(seconds);
    this.tell(this.film.at(this.time), orders);
    this.show(seconds);
  }

  /** Where the film rests, or rests next. */
  private restAt(second: number): Film['rests'][number] | undefined {
    const { rests } = this.film;
    return rests.find(({ until }) => second < until) ?? rests.at(-1);
  }

  private show(seconds: number): void {
    const { film, camera, scene, renderer } = this;
    const now = film.at(this.time);
    const rest = this.orders?.still === true ? this.restAt(this.time) : undefined;
    this.look(rest === undefined ? now.shot : film.at(rest.from).shot);
    this.drive(now, seconds);
    this.explain(now);
    this.count(now);
    camera.updateMatrixWorld();
    this.tags.place(camera, this.size[0], this.size[1]);
    renderer.render(scene, camera);
  }

  private tell({ chapter, words }: FilmNow, { run }: FilmOrders): void {
    if (chapter !== this.entered.chapter || this.fresh) {
      this.entered = { chapter, lasts: this.film.chapters[chapter]!.until - this.time };
    }
    const over = this.time >= this.film.long - 0.001;
    const passed = this.film.met.filter(({ at }) => at <= this.time).length;
    const state: FilmState = { run, chapter, words, lasts: this.entered.lasts, passed, over };
    const told = JSON.stringify(state);
    if (told === this.told) return;
    this.told = told;
    this.events.state(state);
  }

  /** Puts the camera, and lets the real world stand up where it is near. */
  private look({ x, y, far, down, turn }: Shot): void {
    const { camera, sun, renderer } = this;
    const [cos, sin, flat, up] = [Math.cos(turn), Math.sin(turn), Math.cos(down), Math.sin(down)];
    camera.position.set(x - cos * flat * far, y - sin * flat * far, up * far);
    camera.up.set(cos * up, sin * up, flat);
    camera.lookAt(x, y, 0);
    camera.near = Math.max(far * 0.08, 0.5);
    camera.far = far * 5 + 300;
    camera.updateProjectionMatrix();
    const near = Math.min(
      Math.max(Math.log(stands.from / far) / Math.log(stands.from / stands.whole), 0),
      1,
    );
    seen.reach.value = stands.reach * near * near * (3 - 2 * near);
    seen.middle.value.set(x, y);
    const { value: reach } = seen.reach;
    this.houses.follow(x, y, reach);
    this.trees.follow(x, y, reach);
    this.parked.follow(x, y, reach);
    if (reach <= 0) return;
    // The square of the shadows moves by whole points of its picture, so that no shadow stirs.
    const step = (2 * shadows) / 2048;
    const [a, b] = [Math.round(x / step) * step, Math.round(y / step) * step];
    sun.target.position.set(a, b, 0);
    sun.position.copy(seen.sunWay.value).multiplyScalar(150).add(sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }

  private drive({ shot, car, speed, chapter }: FilmNow, seconds: number): void {
    const { track } = this.film;
    const { x, y, angle } = track.pose(car);
    const size = Math.max(1, shot.far / trueSize);
    const { object } = this.car;
    object.position.set(x, y, 0);
    object.rotation.z = angle;
    object.scale.setScalar(size);
    this.car.detail(shot.far / size, false);
    this.leans(car, speed, seconds);
    this.car.roll(car, turnOf(track, car));
    this.way.follow(car);
    // Nothing stands between the car and the camera.
    seen.sight.value.set(x, y, -Math.cos(shot.turn), -Math.sin(shot.turn));
    // At a thing to look at one reads the speed, and while time stands still the one that the words say.
    const { stop: times } = this.film.chapters[chapter]!;
    const stop = times && this.content.scene.stops[times.number];
    const left = beside(track, car);
    this.speed.at.set(left.x, left.y, 0.6);
    const { comes = 0, stands: still = 0 } = times ?? {};
    this.speed.write(`${String(Math.round(this.time < still ? speed : (stop?.speed ?? 0)))} km/h`);
    this.speed.show(stop !== undefined && this.time > comes - 0.3 && shot.far < 130);
  }

  /** The car leans on its springs in a bend, and dips its nose when it brakes. */
  private leans(car: number, speed: number, seconds: number): void {
    const { track } = this.film;
    const { springs } = this;
    if (seconds <= 0) return;
    const pace = Math.min(speed / 3.6, 25);
    const bend = track.angle(car + 4, 3) - track.angle(car - 4, 3);
    const aside = (Math.atan2(Math.sin(bend), Math.cos(bend)) / 8) * pace ** 2;
    const ahead = Math.min(Math.max((pace - springs.pace) / seconds, -8), 4);
    springs.pace = pace;
    const beat = Math.min(seconds, 0.05);
    this.car.lean({
      pitch: springs.pitch.step(beat, ahead * 0.011),
      roll: springs.roll.step(beat, Math.min(Math.max(aside, -6), 6) * 0.012),
    });
  }

  /** Shows at a thing to look at what the car needed to stop, and who could have come. */
  private explain({ chapter }: FilmNow): void {
    const { stop: times } = this.film.chapters[chapter]!;
    const { track } = this.film;
    this.shown.forEach(({ tags }, i) => {
      if (i === times?.number) return;
      tags.needs.show(false);
      tags.calm.show(false);
    });
    const shown = times && this.shown[times.number];
    if (times === undefined || shown === undefined || shown.stop.kind === 'rolled') {
      this.band.show(0, 0, 0);
      this.other.object.visible = this.ball.visible = false;
      return;
    }
    const { stop, tags, other } = shown;
    const at = track.on(stop.way, stop.along) + 2.1;
    // As far as the car needs to stop, or as far as three seconds are.
    const far = stop.kind === 'braked' ? stop.three : stop.needs;
    if (this.laid !== times.number || this.fresh) {
      this.laid = times.number;
      this.fresh = false;
      this.band.put(at, far + 1);
    }
    const { stands: still, later, goes = Infinity } = times;
    const second = this.time - still;
    const leaves = part(this.time, goes - 0.45, 0.45);
    if (stop.kind === 'braked') {
      const grows = soft(part(this.time, later[0]! - 0.2, 1.6));
      this.band.show(far * grows, far, 1 - leaves);
      const end = beside(track, at + far);
      tags.calm.at.set(end.x, end.y, 0.2);
      tags.calm.write(`${String(far)} m`);
      tags.calm.show(grows > 0.93 && leaves === 0);
      this.surprise(shown, second, leaves, later[0]! - still, undefined, at);
      return;
    }
    // First as far as the car needs, and then what it would have needed.
    const [grows, turns] = [
      soft(part(second, 0.5, 1.7)),
      soft(part(this.time, later.at(-1)! + (stop.kind === 'fast' ? 0 : 1.6), 0.9)),
    ];
    const long = stop.needs * grows;
    this.band.show(long, stop.calm.needs * turns, 1 - leaves);
    const end = beside(track, at + stop.needs);
    tags.needs.at.set(end.x, end.y, 0.2);
    tags.needs.write(`${String(stop.needs)} m`);
    tags.needs.show(grows > 0.93 && leaves === 0);
    const calm = beside(track, at + stop.calm.needs);
    tags.calm.at.set(calm.x, calm.y, 0.2);
    tags.calm.write(`${String(stop.calm.needs)} m`);
    tags.calm.show(turns > 0.9 && leaves === 0);
    this.surprise(shown, second, leaves, later.at(-1)! - still, other, at);
  }

  /** Somebody comes from the right, or a ball rolls out on the road. The app made them up, and says so. */
  private surprise(
    { stop }: Shown,
    second: number,
    leaves: number,
    comes: number,
    way: Track | undefined,
    at: number,
  ): void {
    const { other, ball, film } = this;
    const { track } = film;
    other.object.visible =
      (stop.kind === 'couldNotStop' && way !== undefined && second > comes - 0.6) ||
      (stop.kind === 'braked' && second > comes + 0.6);
    ball.visible = stop.kind === 'fast' && second > comes - 0.2;
    if (other.object.visible && way !== undefined && stop.kind === 'couldNotStop') {
      // It rolls in as people drive there, and stands where the two ways meet.
      const meets = meetsAt(way, track, at, stop.needs);
      const gone = soft(part(second, comes - 0.6, 3.2));
      const here = Math.max(meets - 26, 2) + (meets - Math.max(meets - 26, 2)) * gone;
      const { x, y, angle } = way.pose(here);
      other.object.position.set(x, y, 0);
      other.object.rotation.z = angle;
      other.object.scale.setScalar(Math.max(1 - soft(leaves), 0.001));
      other.detail(40, false);
      other.roll(here, 0);
    }
    if (other.object.visible && stop.kind === 'braked') {
      // The one in front, at the end of three seconds.
      const { x, y, angle } = track.pose(at + stop.three + 2.3);
      const size = soft(part(second, comes + 0.6, 0.5)) * (1 - soft(leaves));
      other.object.position.set(x, y, 0);
      other.object.rotation.z = angle;
      other.object.scale.setScalar(Math.max(size, 0.001));
      other.detail(40, false);
    }
    if (ball.visible && stop.kind === 'fast') {
      const there = track.pose(at + stop.calm.needs + 1.2);
      const gone = soft(part(second, comes - 0.2, 1.5));
      const aside = 5.2 * (1 - gone) + 0.2;
      const high = radius + 0.5 * Math.abs(Math.sin(gone * Math.PI * 2.5)) * (1 - gone);
      ball.position.set(
        there.x + Math.sin(there.angle) * aside,
        there.y - Math.cos(there.angle) * aside,
        high,
      );
      ball.rotation.set(0, 0, there.angle);
      ball.rotateX((aside / radius) * -1);
      ball.scale.setScalar(Math.max(1 - soft(leaves), 0.001));
    }
  }

  /** The signs that they met come up as the car passes them, and lie on the map at the end. */
  private count({ shot, chapter }: FilmNow): void {
    const isNear = shot.far < 110;
    const stop = this.film.chapters[chapter]!.stop !== undefined;
    for (const { tag, index } of this.signs) {
      const { at } = this.film.met[index]!;
      const since = this.time - at + 0.3;
      const isHere = since > 0 && !(isNear && stop);
      // The newest is the largest, and high up they are small enough to lie beside each other.
      tag.show(isHere, since < 1.2 && !isNear ? 1 : shot.far > 700 ? 0.42 : 0.56);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.tags.stop();
    this.renderer.dispose();
  }
}

const part = (second: number, from: number, lasts: number): number =>
  Math.min(Math.max((second - from) / lasts, 0), 1);
const soft = (value: number): number => value * value * (3 - 2 * value);

/** The place to the left of the track where something is written, beside the car and its band. */
function beside(track: Track, at: number): { x: number; y: number } {
  const { x, y, angle } = track.pose(at);
  return { x: x - Math.sin(angle) * 2.7, y: y + Math.cos(angle) * 2.7 };
}

/** How much the front wheels steer at a place of the track. */
function turnOf(track: Track, at: number): number {
  const turn = track.angle(at + 2, 1.5) - track.angle(at - 0.7, 1.5);
  const near = Math.atan2(Math.sin(turn), Math.cos(turn));
  return Math.min(Math.max(near, -0.6), 0.6);
}

/** Where on the way of the other one it stands in the way of the car, within so many metres before the car. */
function meetsAt(way: Track, track: Track, from: number, needs: number): number {
  let [best, nearest] = [way.long, Infinity];
  for (let at = 0; at <= way.long; at += 1) {
    const { x, y } = way.spot(at);
    for (let on = 2; on < needs + 6; on += 1.5) {
      const there = track.spot(from + on);
      const away = Math.hypot(there.x - x, there.y - y);
      if (away < nearest - 0.05) [best, nearest] = [at, away];
    }
  }
  return best;
}

/** The ball is larger than a real one, so that one sees it on a phone, in metres. */
const radius = 0.55;

/** A ball with a white stripe. */
function ballOf(): THREE.Mesh {
  const shape = new THREE.SphereGeometry(radius, 24, 16);
  const [red, white] = [new THREE.Color('#e4572e'), new THREE.Color('#ffffff')];
  const at = shape.getAttribute('position');
  const colours = Array.from({ length: at.count }, (_, i) =>
    (Math.abs(at.getX(i)) < 0.16 ? white : red).toArray(),
  ).flat();
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
  );
  mesh.castShadow = true;
  mesh.layers.enable(shadowLayer);
  return mesh;
}

/** Says how far a place is from the nearest road, or from the wall of a house when one is nearer. */
function freeOf({ streets: roads, houses }: FilmScene): (x: number, y: number) => number {
  return awayFrom([
    ...roads,
    // A wall is in the way as a street without any width is.
    ...houses.map(({ line }) => ({ line: [...line, ...line.slice(0, 2)], wide: 0 })),
  ]);
}
