// Plays the film of a round (EP-024). It draws the map, lets the real street
// stand up around the car, and shows at each thing to look at what the car
// needed to stop and who could have come. The film itself is in plan.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { AgainOrders, FilmContent, FilmOrders, FilmState } from '../../../driving/film/film';
import type { FilmLand, FilmScene, FilmStop } from '../../../driving/film/scene';
import { loadTypeface } from '../files';
import { Melt, screenLayer } from '../melt';
import { loadModels, type Models } from '../models';
import { Pace, type Sharpness } from '../pace';
import { shadowLayer } from '../shared';
import { skies, SkyLight } from '../sky';
import { setSeams } from '../solid';
import { Spring } from '../springs';
import { Vehicle } from '../vehicles';

import { Again, needs } from './again';
import { Band, land, marks, patches, streets, WayLine } from './flat';
import { landIn } from './area-land';
import { Houses } from './houses';
import { awayFrom, Parked } from './parked';
import { Film, type FilmNow, type Shot } from './plan';
import { paper, seen } from './seen';
import { Tags, type Tag } from './tags';
import { Track, type Pose } from './track';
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
/** The camera behind who drives the place again: how far away it is, how steeply it looks down, how far ahead of the car, and for how long it comes there, in seconds. */
const behind = { far: 42, down: 0.46, ahead: 11.5, from: 74, comes: 1.7 };
/** Where the sign of the place stands: how far to the right of the way of the car, and how high it hangs, in metres. */
const post = { aside: 3.6, high: 2.3 };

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
  /** The sign that stands there. */
  readonly sign?: Tag;
}

/** The learner drives a place again. */
interface Drives {
  readonly tries: number;
  readonly drive: Again;
  readonly shown: Shown;
  /** For how long they have, in seconds, and which way the camera looks. */
  seconds: number;
  turn: number;
  /** When somebody else came up, in the same seconds. */
  came?: number;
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
  private readonly lamps: THREE.Mesh;
  private readonly post: THREE.Mesh;
  private readonly shown: readonly Shown[];
  private again: Drives | undefined;
  private orders: FilmOrders | null = null;
  private readonly size: [wide: number, high: number, covered: number] = [1, 1, 0];
  private time = 0;
  private last = 0;
  private frame = 0;
  /** What the app knows of the film. */
  private told: FilmState = { run: 1, chapter: 0, words: 0, lasts: 0, passed: -1, over: false };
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
    const loads = async () => {
      const content = await load();
      return { content, land: await landIn(content.scene.land) };
    };
    const files = Promise.all([loadModels(), loads(), loadTypeface()]);
    const wishes = { alpha: false, antialias: true, powerPreference: 'high-performance' } as const;
    const context = canvas.getContext('webgl2', wishes) as WebGL2RenderingContext | null;
    const renderer = new THREE.WebGLRenderer({ canvas, ...wishes, ...(context && { context }) });
    renderer.debug.checkShaderErrors = __DEV__;
    const [{ models, seams }, { content, land }] = await files;
    setSeams(seams);
    const stage = new RoundStage(
      canvas,
      over,
      renderer,
      new Pace(devicePixelRatio, kept),
      models,
      content,
      land,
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
    around: FilmLand,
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
    this.houses = new Houses(around.houses);
    const along = Array.from({ length: Math.ceil(track.long / 60) }, (_, i) => track.spot(i * 60));
    this.trees = new Trees(
      around.trees,
      around.patches,
      freeOf(film, around),
      along.flatMap(({ x, y }) => [x, y]),
    );
    this.parked = new Parked(models.carFar, around.patches, film.streets);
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
    this.lamps = lampsOf();
    this.car.body.add(this.lamps);
    this.post = postOf();
    scene.add(
      sun,
      sun.target,
      land(),
      patches(around.patches),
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
      this.post,
      this.melt.object,
    );
    this.other.object.visible = this.ball.visible = this.lamps.visible = false;
    this.post.visible = false;

    this.tags = new Tags(over);
    this.signs = this.film.met.map(({ met, x, y }, index) => {
      const tag = this.tags.add('sign', content.signs[met] ?? '');
      tag.at.set(x, y, 0);
      return { tag, index };
    });
    this.speed = this.tags.add('pill');
    this.shown = film.stops.map((stop) => ({
      stop,
      ...(stop.sign !== undefined && { sign: this.tags.add('sign', stop.sign) }),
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
    const afresh = before !== null && orders.run !== before.run;
    if (afresh) this.goTo(0);
    else if (jumps) this.goTo(this.film.chapters[orders.chapter]?.lands ?? 0);
    if (orders.again !== undefined && orders.again.tries !== this.again?.tries) {
      this.begins(orders.again);
    }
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
    this.melts();
    this.again = undefined;
    this.post.visible = false;
    for (const { sign } of this.shown) sign?.show(false);
    this.time = second;
    this.fresh = true;
  }

  /** Keeps the picture that one sees now, which melts into the next one. */
  private melts(): void {
    if (this.again === undefined) this.show(0);
    else this.follow(this.again, 0);
    this.melt.take(this.renderer, 0.45);
  }

  /** The learner drives the place of the film again. */
  private begins(orders: AgainOrders): void {
    const { track } = this.film;
    const [shown] = this.shown;
    if (shown === undefined || shown.stop.kind === 'braked') return;
    this.melts();
    const { stop, other } = shown;
    const at = track.on(stop.way, stop.along) + 2.1;
    const drive = new Again(
      stop,
      track,
      orders,
      stop.kind === 'couldNotStop' && other !== undefined
        ? { meets: meetsAt(other, track, at, stop.needs), long: other.long }
        : undefined,
    );
    const turn = track.angle(drive.car + behind.ahead, 16);
    this.again = { tries: orders.tries, drive, shown, seconds: 0, turn };
    this.other.object.visible = this.ball.visible = false;
    for (const tag of Object.values(shown.tags)) tag.show(false);
    this.plants(shown, drive.sign);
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
    if (this.again !== undefined) {
      this.melt.step(seconds);
      this.follow(this.again, orders.plays ? seconds : 0);
      this.tells({ ...this.told, again: this.again.drive.state() });
      return;
    }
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
    this.tells({ run, chapter, words, lasts: this.entered.lasts, passed, over });
  }

  /** Tells the app where the film is, when it is somewhere else than before. */
  private tells(state: FilmState): void {
    if (JSON.stringify(state) === JSON.stringify(this.told)) return;
    this.told = state;
    this.events.state(state);
  }

  /** Shows the learner's own drive, some seconds later. */
  private follow(again: Drives, seconds: number): void {
    const { film, camera, renderer, scene, other, ball } = this;
    const { track } = film;
    const { drive, shown } = again;
    const { stop } = shown;
    drive.step(Math.min(seconds, 0.05), this.orders?.again?.brakes === true);
    again.seconds += seconds;
    // The camera comes down behind the car, and then looks where the road goes on.
    const comes = 1 - soft(part(again.seconds, 0, behind.comes));
    const { car, speed } = drive;
    const to = track.angle(car + behind.ahead, 16);
    const off = Math.atan2(Math.sin(to - again.turn), Math.cos(to - again.turn));
    again.turn += off * (1 - Math.exp(-seconds * 3.4));
    const shot: Shot = {
      ...track.spot(car + behind.ahead),
      far: behind.far + (behind.from - behind.far) * comes,
      down: behind.down + 0.24 * comes,
      turn: again.turn,
    };
    this.look(shot);
    this.puts(car, speed * 3.6, shot, seconds);
    this.lamps.visible = drive.brakes && !drive.still;

    // What the car needs to stop now, and how much of it is free.
    const long = drive.isOver && !drive.still ? 0 : needs(speed);
    this.band.put(drive.front, long + 1);
    this.band.show(long, drive.free, 1);
    const left = beside(track, car);
    this.speed.at.set(left.x, left.y, 0.6);
    this.speed.write(`${String(Math.round(speed * 3.6))} km/h`);
    this.speed.look(long <= drive.free + 0.5 ? 'pill calm' : 'pill far');
    this.speed.show(comes < 0.5);

    other.object.visible = drive.other !== undefined && shown.other !== undefined;
    if (drive.other !== undefined && shown.other !== undefined) {
      again.came ??= again.seconds;
      const { x, y, angle } = shown.other.pose(drive.other);
      const goes = part(drive.other, shown.other.long - 7, 6);
      other.object.position.set(x, y, 0);
      other.object.rotation.z = angle;
      other.object.scale.setScalar(
        Math.max(soft(part(again.seconds, again.came, 0.35)) * (1 - soft(goes)), 0.001),
      );
      other.detail(40, false);
      other.roll(drive.other, 0);
    }
    ball.visible = drive.ball !== undefined && stop.kind === 'fast';
    if (drive.ball !== undefined) {
      this.rolls(track.pose(drive.ball.at), soft(part(drive.ball.seconds, 0, 0.9)), 1);
    }
    camera.updateMatrixWorld();
    this.tags.place(camera, this.size[0], this.size[1]);
    renderer.render(scene, camera);
  }

  /** Puts the sign of a place up beside the road, so many metres along the track. */
  private plants({ sign }: Shown, at: number): void {
    this.post.visible = sign !== undefined;
    if (sign === undefined) return;
    const { x, y, angle } = this.film.track.pose(at);
    const spot = [x + Math.sin(angle) * post.aside, y - Math.cos(angle) * post.aside] as const;
    this.post.position.set(...spot, 0);
    sign.at.set(...spot, post.high);
    sign.show(true, 0.9);
  }

  /** The ball on its way out on the road. `gone` is how much of the way it has rolled. */
  private rolls({ x, y, angle }: Pose, gone: number, size: number): void {
    const { ball } = this;
    const aside = 5.2 * (1 - gone) + 0.2;
    const high = radius + 0.5 * Math.abs(Math.sin(gone * Math.PI * 2.5)) * (1 - gone);
    ball.position.set(x + Math.sin(angle) * aside, y - Math.cos(angle) * aside, high);
    ball.rotation.set(0, 0, angle);
    ball.rotateX((aside / radius) * -1);
    ball.scale.setScalar(Math.max(size, 0.001));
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

  /** Puts the car where it is, as large as one can see it from so far away. */
  private puts(car: number, speed: number, shot: Shot, seconds: number): void {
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
  }

  private drive({ shot, car, speed, chapter }: FilmNow, seconds: number): void {
    const { track } = this.film;
    this.puts(car, speed, shot, seconds);
    this.lamps.visible = false;
    // At a thing to look at one reads the speed, and while time stands still the one that the words say.
    const { stop: times } = this.film.chapters[chapter]!;
    const stop = times && this.content.scene.stops[times.number];
    const left = beside(track, car);
    this.speed.at.set(left.x, left.y, 0.6);
    const { comes = 0, stands: still = 0 } = times ?? {};
    this.speed.write(`${String(Math.round(this.time < still ? speed : (stop?.speed ?? 0)))} km/h`);
    this.speed.look('pill');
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
      this.rolls(
        track.pose(at + stop.calm.needs + 1.2),
        soft(part(second, comes - 0.2, 1.5)),
        1 - soft(leaves),
      );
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

/** The pole of a sign. The sign itself is written over the picture. */
function postOf(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, post.high, 8)
      .rotateX(Math.PI / 2)
      .translate(0, 0, post.high / 2),
    new THREE.MeshStandardMaterial({ color: '#9aa3ab', roughness: 0.5 }),
  );
  mesh.castShadow = true;
  mesh.layers.enable(shadowLayer);
  return mesh;
}

/** The brake lights of the car, which one sees from behind and above. */
function lampsOf(): THREE.Mesh {
  const shape = mergeGeometries(
    [0.66, -0.66].map((y) =>
      new THREE.PlaneGeometry(1.1, 0.8).rotateY(-Math.PI / 2 + 0.5).translate(-2.3, y, 0.95),
    ),
  );
  const look = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 on;
void main() { on = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 on;
void main() {
  float away = length(on), core = 1.0 - smoothstep(0.24, 0.4, length(on * vec2(0.7, 1.3)));
  gl_FragColor = vec4(mix(vec3(1.0, 0.12, 0.06), vec3(1.0, 0.62, 0.5), core), max(core, 0.55 * pow(max(1.0 - away, 0.0), 1.6)));
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(shape, look);
  mesh.renderOrder = 8;
  return mesh;
}

/** Says how far a place is from the nearest road, or from the wall of a house when one is nearer. */
function freeOf(
  { streets: roads }: FilmScene,
  { houses }: FilmLand,
): (x: number, y: number) => number {
  return awayFrom([
    ...roads,
    // A wall is in the way as a street without any width is.
    ...houses.map(({ line }) => ({ line: [...line, ...line.slice(0, 2)], wide: 0 })),
  ]);
}
