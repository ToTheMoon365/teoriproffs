// The scene on the screen: the place, everyone in it, the camera and the loop
// that draws them. The app says what the scene shows, and the stage answers
// with who was tapped and when everyone has driven (ADR-013).
import {
  RightOfWay,
  clamp,
  crossingOf,
  learner,
  momentsAt,
  playMistake,
  playOrder,
  wayStart,
  type Duty,
  type Light,
  type Moment,
  type Playback,
  type Scene,
  type Weather,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { View } from '../view';
import { Actors, blinks, type Actor } from './actors';
import { Camera } from './camera';
import { Cockpit, doorMirror } from './cockpit';
import { Labels, anchorOf, type Bar, type Label, type LabelWords } from './labels';
import { loadTypeface } from './files';
import { Daylight } from './light';
import { marksOf } from './marks';
import { loadModels } from './models';
import { Pace, type Sharpness } from './pace';
import { CrossingPlace } from './place';
import { rest } from './rest';
import { shared } from './shared';
import { setSeams } from './solid';
import { windscreen } from './weather';

/**
 * What the scene shows: everyone at the line while the learner gives the order,
 * the drive, the moment before two would touch, or everyone at the line again
 * with the right numbers.
 */
export type Phase = 'ask' | 'drive' | 'mistake' | 'solved';

/** All that the app tells the scene. */
export interface StageProps {
  readonly scene: Scene;
  readonly light: Light;
  readonly weather: Weather;
  readonly view: View;
  readonly phase: Phase;
  /** Those who have a number, from the first. */
  readonly order: readonly string[];
  /** Goes up by one each time that everyone shall drive. */
  readonly run: number;
  /** How much of the picture a sheet covers from below, in dp. */
  readonly covered: number;
  readonly bar: Bar;
  readonly words: LabelWords;
  /** True while everyone waits, as they do under the sheet of the light and the weather. */
  readonly holds: boolean;
  /** True when the scene shows still pictures only (SWR-APP-371). */
  readonly still: boolean;
  /** True while something else covers the scene, which is then not drawn. */
  readonly sleeps: boolean;
}

export interface StageEvents {
  /** The scene is built, and its first picture is drawn. */
  readonly ready: () => void;
  /** The learner tapped a road user. */
  readonly pick: (id: string) => void;
  /** Everyone has driven, or two almost touch. */
  readonly played: () => void;
  /** The phone keeps up with another sharpness than before. */
  readonly sharpness: (kept: Sharpness) => void;
  /** The learner turned the head with a finger. */
  readonly turned: () => void;
}

/** The most that the head turns to each side: 90 degrees (SWR-APP-355). */
const headMost = Math.PI / 2;

const standing = (task: RightOfWay): Moment[] =>
  task.waiting.map(({ at }) => ({ at, speed: 0, pull: 0, signal: 'straight', gone: false }));

/** The app sends its scene as text, so the same scene comes as another object each time. */
const same = (scene: Scene, other: Scene | undefined): boolean =>
  other !== undefined && JSON.stringify(scene) === JSON.stringify(other);

/** A drive in the order that the learner gave. */
interface Drive {
  readonly play: Playback;
  readonly mistake: Duty | undefined;
}

/** What a stage is made of. */
interface Parts {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly daylight: Daylight;
  readonly actors: Actors;
  readonly cockpit: Cockpit;
  readonly labels: Labels;
  readonly pace: Pace;
  readonly events: StageEvents;
}

export class Stage {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly daylight: Daylight;
  private readonly actors: Actors;
  private readonly cockpit: Cockpit;
  private readonly labels: Labels;
  private readonly pace: Pace;
  private readonly events: StageEvents;
  private readonly camera = new Camera();
  private readonly glass = windscreen();
  private readonly marks = new THREE.Group();
  private readonly size: [number, number] = [1, 1];
  private readonly byId = new Map<string, Actor>();
  private place: CrossingPlace | null = null;
  private task: RightOfWay | null = null;
  private props: StageProps | null = null;
  /** What the app said while a scene was being built. */
  private wanted: StageProps | null = null;
  private builds = false;
  /** What stands over the scene, until the app says something else. */
  private stands: readonly Label[] | null = null;
  /** How many still pictures have been drawn since something changed. */
  private quiet = 0;
  private drive: Drive | null = null;
  private now: readonly Moment[] = [];
  /** Seconds since the start, and into the drive. */
  private clock = 0;
  private time = 0;
  private ended = false;
  private last = 0;
  private moves = true;
  private mirrored = 0;
  /** How far the finger has turned the head, and until when it stays so. */
  private turn = 0;
  private turnUntil = 0;
  private drag: { id: number; from: number; turn: number; moved: boolean } | null = null;
  private frame = 0;
  private readonly pose = new Float32Array(32);

  private constructor(parts: Parts) {
    this.canvas = parts.canvas;
    this.renderer = parts.renderer;
    this.scene = parts.scene;
    this.daylight = parts.daylight;
    this.actors = parts.actors;
    this.cockpit = parts.cockpit;
    this.labels = parts.labels;
    this.pace = parts.pace;
    this.events = parts.events;
    this.scene.add(this.actors.object, this.marks);
    this.listen();
  }

  /** Reads the models and starts the drawing. Fails when the device cannot draw the scene. */
  static async create(
    canvas: HTMLCanvasElement,
    labels: HTMLElement,
    kept: Sharpness | undefined,
    events: StageEvents,
  ): Promise<Stage> {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const pace = new Pace(devicePixelRatio, kept);
    renderer.setPixelRatio(pace.ratio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    // The shadows are drawn again only when someone has moved.
    renderer.shadowMap.autoUpdate = false;
    const [{ models, seams }] = await Promise.all([loadModels(), loadTypeface()]);
    setSeams(seams);
    const cockpit = new Cockpit(models.cockpit);
    const actors = new Actors(models, doorMirror(cockpit.back.texture));
    const scene = new THREE.Scene();
    const daylight = new Daylight(renderer, scene, 2048);
    return new Stage({
      canvas,
      renderer,
      scene,
      daylight,
      actors,
      cockpit,
      labels: new Labels(labels),
      pace,
      events,
    });
  }

  /** Takes in what the app says. While a scene is built only the last thing said counts. */
  async update(props: StageProps): Promise<void> {
    this.wanted = props;
    if (this.builds) return;
    this.builds = true;
    while (this.wanted !== null) {
      const next: StageProps = this.wanted;
      this.wanted = null;
      if (same(next.scene, this.props?.scene)) this.change(next);
      else {
        await this.open(next);
        this.start();
        this.events.ready();
      }
    }
    this.builds = false;
  }

  /** What the scene shows changes, and the place and those in it stay. */
  private change(props: StageProps): void {
    const before = this.props!;
    this.props = props;
    this.stands = null;
    this.quiet = 0;
    if (props.light !== before.light || props.weather !== before.weather) {
      this.daylight.set(props.light, props.weather);
    }
    if (props.view !== before.view) this.camera.look(props.view, props.still);
    const ready = props.order.length === this.task!.waiting.length;
    if (props.order.join() !== before.order.join()) {
      this.drive = null;
      // The drive is worked out while the learner looks at the last number, and not when Kör is pressed.
      if (ready) setTimeout(() => this.driveOf(props.order), 60);
    }
    if (props.phase === before.phase && props.run === before.run) return;
    this.marks.clear();
    this.ended = false;
    this.time = 0;
    if (props.phase === 'drive') {
      const { play } = this.driveOf(props.order);
      if (props.still) this.time = play.seconds;
    } else if (props.phase === 'mistake') {
      const { play, mistake } = this.driveOf(props.order);
      this.time = play.seconds;
      if (mistake) this.mark(play, mistake);
    } else if (props.phase === 'solved' && props.still) {
      this.time = this.driveOf(props.order).play.seconds;
    }
  }

  /** Draws picture after picture. */
  private start(): void {
    this.canvas.style.visibility = 'visible';
    const loop = (now: number): void => {
      this.frame = requestAnimationFrame(loop);
      const gap = now - this.last;
      const { props, pace } = this;
      if (props === null || props.sleeps || pace.waits(gap, this.moves)) return;
      // Still pictures are drawn when something has changed, and then once more.
      if (props.still && this.quiet > 1) return;
      this.quiet += 1;
      if (pace.next(gap, this.moves)) {
        this.renderer.setPixelRatio(pace.ratio);
        this.resize();
        this.events.sharpness(pace.kept);
      }
      this.last = now;
      this.draw(props.still ? 0 : Math.min(0.1, gap / 1000));
    };
    cancelAnimationFrame(this.frame);
    this.last = performance.now();
    this.frame = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.renderer.dispose();
  }

  /** Builds a scene: the place with its signs, everyone at the line, the light and the weather. */
  private async open(props: StageProps): Promise<void> {
    cancelAnimationFrame(this.frame);
    this.canvas.style.visibility = 'hidden';
    const crossing = crossingOf(props.scene.place);
    const task = new RightOfWay(props.scene);
    if (this.place === null) {
      this.place = await CrossingPlace.build(crossing);
      this.scene.add(this.place.object);
      this.cockpit.place(crossing);
      await rest();
    }
    await this.place.become(crossing);
    this.props = props;
    this.task = task;
    this.drive = null;
    this.stands = null;
    this.quiet = 0;
    this.marks.clear();
    this.daylight.set(props.light, props.weather);
    await rest();
    this.actors.cast(task.waiting);
    this.byId.clear();
    for (const actor of this.actors.list) this.byId.set(actor.mover.id, actor);
    this.now = standing(task);
    this.time = 0;
    this.ended = false;
    this.turn = 0;
    this.sitIn();
    this.resize();
    this.camera.look(props.view, true);
    this.camera.covered = props.covered / this.size[1];
    await this.warm();
    this.moves = true;
  }

  /** Puts the cabin and the windscreen in the learner's car. */
  private sitIn(): void {
    this.byId.get(learner)?.figure.vehicle?.body.add(this.cockpit.object, this.glass.all);
  }

  /** Draws each view once before anyone sees it, so that no picture waits for the graphics chip. */
  private async warm(): Promise<void> {
    const { renderer, scene, camera, cockpit, glass, daylight } = this;
    const { view } = camera;
    const hidden = [cockpit.object, glass.all, daylight.falling.rain, daylight.falling.snow];
    const seen = hidden.map(({ visible }) => visible);
    for (const object of hidden) object.visible = true;
    await renderer.compileAsync(scene, camera.lens);
    // The mirror is a picture of another kind, with drawings of its own.
    renderer.setRenderTarget(cockpit.back);
    const mirror = renderer.compileAsync(scene, camera.lens);
    renderer.setRenderTarget(null);
    await mirror;
    hidden.forEach((object, index) => {
      object.visible = seen[index]!;
    });
    for (const each of ['seat', 'behind', 'above'] as const) {
      camera.look(each, true);
      this.draw(0);
      await rest(0);
    }
    camera.look(view, true);
    this.draw(0);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.size[0] = Math.max(clientWidth, 1);
    this.size[1] = Math.max(clientHeight, 1);
    this.renderer.setSize(clientWidth, clientHeight, false);
  }

  /** The drive of an order: to the end when the rules allow it, and otherwise until two almost touch. */
  private driveOf(order: readonly string[]): Drive {
    if (this.drive === null) {
      const task = this.task!;
      const mistake = task.mistakeIn(order);
      const play = (mistake && playMistake(task, mistake)) ?? playOrder(task, order);
      this.drive = { play, mistake };
    }
    return this.drive;
  }

  private mark({ movers }: Playback, { who, to }: Duty): void {
    const [waits, first] = [who, to].map((id) => movers.find((mover) => mover.id === id)!);
    this.marks.add(marksOf(this.task!.crossing, waits!, first!));
  }

  /** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
  private draw(seconds: number): void {
    const { props, task, camera, cockpit, glass, renderer, scene, daylight } = this;
    const you = this.byId.get(learner);
    if (props === null || task === null || you === undefined) return;
    this.clock += seconds;
    shared.clock.value = this.clock;
    const drives = this.play(props, task, seconds);
    const beams = this.actors.show(this.now, this.clock, daylight.dark);
    if (daylight.dark > 0) daylight.shine(this.place!.lamps, beams);

    const covered = props.covered / this.size[1];
    camera.covered += (covered - camera.covered) * (props.still ? 1 : 1 - Math.exp(-7 * seconds));
    if (this.drag === null && this.clock > this.turnUntil) this.turn *= Math.exp(-3.4 * seconds);
    const glance = clamp(this.facing(props, task, you) + this.turn, -headMost, headMost);
    const inside = camera.step(seconds, you.pose, glance, this.size);
    cockpit.object.visible = inside;
    // The ring lies on the road where the two meet, and from the seat it would go through the car.
    this.marks.visible = !inside;
    this.actors.detail(camera.lens.position, inside);
    const falls = props.weather === 'rain' || props.weather === 'snow';
    glass.all.visible = inside && falls;
    if (inside) this.showCabin(you, falls);
    if (drives) renderer.shadowMap.needsUpdate = true;
    this.moves = drives || this.drag !== null || this.camera.travels || this.cameraMoved();
    daylight.follow(camera.lens);
    // The mirror goes at half the pace of the picture, or 40 times a second.
    if (inside && (seconds === 0 || this.clock - this.mirrored > 0.024)) {
      this.mirrored = this.clock;
      cockpit.mirror(renderer, scene, you.figure.vehicle!);
    }
    renderer.render(scene, camera.lens);
    this.stands ??= this.labelsOf(props, task);
    this.labels.show(this.stands, {
      camera: camera.lens,
      view: camera.view,
      size: this.size,
      bar: props.bar,
      actors: this.byId,
      words: props.words,
      right:
        props.phase === 'solved' ||
        (props.phase === 'drive' && this.driveOf(props.order).mistake === undefined),
    });
  }

  /** Moves everyone on in the drive. Gives whether someone has moved since the last picture. */
  private play(props: StageProps, task: RightOfWay, seconds: number): boolean {
    const { phase } = props;
    if (phase === 'ask' || (phase === 'solved' && !props.still)) {
      const back = this.now.some(({ at }, index) => at !== task.waiting[index]!.at);
      if (back) this.now = standing(task);
      return back;
    }
    const { play } = this.driveOf(props.order);
    const before = this.time;
    if (phase === 'drive' && !props.holds) this.time = Math.min(play.seconds, before + seconds);
    this.now = momentsAt(play, this.time);
    if (phase === 'drive' && this.time >= play.seconds && !this.ended) {
      this.ended = true;
      this.events.played();
    }
    return this.time !== before || seconds === 0;
  }

  /** The screens, the drops and the wipers, seen from the seat. */
  private showCabin(you: Actor, falls: boolean): void {
    const { glass, daylight, props } = this;
    this.cockpit.show({
      pose: you.pose,
      speed: you.moment.speed * 3.6,
      signal: blinks(this.clock) ? you.moment.signal : 'straight',
      way: you.mover.way,
      at: you.moment.at,
    });
    if (!falls) return;
    glass.much.value = 1;
    glass.snowy.value = props?.weather === 'snow' ? 1 : 0;
    glass.glow.value = daylight.dark >= 1 ? 0.35 : 0.9;
    glass.move(this.clock);
  }

  /** How far to turn the head to look at someone. To the left is above zero. */
  private towards({ pose }: Actor, you: Actor): number {
    const angle = Math.atan2(pose.y - you.pose.y, pose.x - you.pose.x) - you.pose.angle;
    return clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -1.15, 1.15);
  }

  /** Where the learner's head turns by itself while everyone drives: to those who drive first, until they have passed (SWR-APP-356). */
  private facing(props: StageProps, task: RightOfWay, you: Actor): number {
    if (props.phase !== 'drive') return 0;
    const passed = wayStart + task.crossing.line;
    const next = props.order
      .filter((id) => task.duties.some(({ who, to }) => who === learner && to === id))
      .map((id) => this.byId.get(id)!)
      .find(({ mover, moment }) => !moment.gone && moment.at - mover.size.rear < passed);
    return next === undefined ? 0 : this.towards(next, you);
  }

  /** Whether the camera stands somewhere else than in the last picture. */
  private cameraMoved(): boolean {
    const { matrixWorld, projectionMatrix } = this.camera.lens;
    let moved = false;
    for (let index = 0; index < 32; index += 1) {
      const value =
        index < 16 ? matrixWorld.elements[index]! : projectionMatrix.elements[index - 16]!;
      if (Math.abs(value - this.pose[index]!) > 2e-4) moved = true;
      this.pose[index] = value;
    }
    return moved;
  }

  /** What stands over the scene now. */
  private labelsOf(props: StageProps, task: RightOfWay): Label[] {
    const { phase, order, words } = props;
    const { signs } = task.crossing;
    if (phase === 'mistake') {
      const { mistake } = this.driveOf(order);
      if (mistake === undefined) return [];
      const signOf = (id: string) => {
        // The signs say why only when they decide it.
        const decides = mistake.by === 'giveWay' || mistake.by === 'stop';
        return decides
          ? signs[task.waiting.find((mover) => mover.id === id)!.user.from]
          : undefined;
      };
      const waits = task.waiting.find(({ id }) => id === mistake.who)!;
      const line = waits.way.at(wayStart - task.crossing.line);
      return [
        {
          of: mistake.to,
          look: 'say',
          sign: signOf(mistake.to),
          text: mistake.to === learner ? words.you : words.first[mistake.by],
        },
        {
          of: new THREE.Vector3(line.x, line.y, 0),
          // The label lies outside the crossing, so that it covers nothing of what happens there.
          look: waits.user.from === 'north' ? 'waitsBeyond' : 'waits',
          before: { east: 0.2, west: 0.8, north: 0.5, south: 0.5 }[waits.user.from],
          sign: signOf(mistake.who),
          text: mistake.who === learner ? words.youWait : words.waits,
        },
      ];
    }
    // While they drive only the numbers go with them, because a sign belongs to the road.
    const drives = phase === 'drive';
    if (drives && this.driveOf(order).mistake !== undefined) return [];
    return task.waiting.flatMap(({ id, user }): Label[] => {
      const place = order.indexOf(id);
      const number = place < 0 ? undefined : place + 1;
      const sign = drives ? undefined : signs[user.from];
      const text = id === learner ? words.you : undefined;
      if (sign !== undefined) return [{ of: id, look: 'plate', sign, number, text, tapped: true }];
      if (number !== undefined) return [{ of: id, look: 'number', number, tapped: !drives }];
      return [{ of: id, look: text === undefined ? 'free' : 'say', text, tapped: true }];
    });
  }

  // ------------------------------------------------------------------ fingers

  private listen(): void {
    const { canvas } = this;
    canvas.addEventListener('pointerdown', (event) => {
      this.drag = { id: event.pointerId, from: event.clientX, turn: this.turn, moved: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      const { drag } = this;
      if (drag?.id !== event.pointerId) return;
      const by = event.clientX - drag.from;
      if (Math.abs(by) > 6) drag.moved = true;
      if (!drag.moved || this.camera.view !== 'seat') return;
      this.quiet = 0;
      this.turn = clamp(drag.turn + (by / this.size[0]) * 2.1, -headMost, headMost);
      this.events.turned();
    });
    const up = (event: PointerEvent): void => {
      const { drag } = this;
      if (drag?.id !== event.pointerId) return;
      this.drag = null;
      this.turnUntil = this.clock + 1.6;
      if (!drag.moved && event.type === 'pointerup') this.tap(event.offsetX, event.offsetY);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    addEventListener('resize', () => {
      this.quiet = 0;
      this.resize();
    });
  }

  /** Finds who was tapped: the one whose label it was, or else the one who stands nearest. */
  private tap(x: number, y: number): void {
    if (this.props?.phase !== 'ask') return;
    const id = this.labels.at(x, y) ?? this.nearest(x, y);
    if (id === undefined) return;
    const [actor, you] = [this.byId.get(id)!, this.byId.get(learner)!];
    // From the seat the head turns for a moment to who was chosen outside the picture.
    if (this.camera.view === 'seat' && this.labels.hides(id) && !this.props.order.includes(id)) {
      this.turn = this.towards(actor, you);
      this.turnUntil = this.clock + 1.4;
    }
    this.events.pick(id);
  }

  private nearest(x: number, y: number): string | undefined {
    const { lens, view } = this.camera;
    const point = new THREE.Vector3();
    let best: { id: string; far: number } | undefined;
    for (const actor of this.byId.values()) {
      const { mover, figure } = actor;
      // From the seat the wheel is the learner, because one does not see one's own car.
      const wheel = mover.id === learner && view === 'seat';
      const places = wheel ? [0] : [-0.7, 0, 0.7];
      const far = Math.min(
        ...places.map((part) => {
          if (wheel) anchorOf(actor, 'plate', view, point);
          else point.set(part * mover.size.front, 0, 0.8).applyMatrix4(figure.object.matrixWorld);
          point.project(lens);
          return point.z < 1
            ? Math.hypot(
                ((point.x + 1) / 2) * this.size[0] - x,
                ((1 - point.y) / 2) * this.size[1] - y,
              )
            : Infinity;
        }),
      );
      if (far < (wheel ? 80 : 52) && far < (best?.far ?? Infinity)) best = { id: mover.id, far };
    }
    return best?.id;
  }
}
