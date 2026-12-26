// The scene on the screen: the place, everyone in it, the camera and the loop
// that draws them. The app says what the scene shows, and the stage answers
// with who was tapped and when everyone has driven (ADR-013).
import {
  RightOfWay,
  clamp,
  crossingOf,
  learner,
  mix,
  momentsAt,
  momentsAtTheLine,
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

import { views, type View } from '../view';
import { Actors, blinks, type Actor } from './actors';
import { Camera } from './camera';
import { Cockpit } from './cockpit';
import { Labels, anchorOf, type Bar, type Label, type LabelWords } from './labels';
import { hang } from './lamps';
import { loadTypeface } from './files';
import { LeafPainting } from './leaves';
import { Daylight } from './light';
import { marksOf } from './marks';
import { Melt, screenLayer } from './melt';
import { labelsOver } from './over';
import { loadModels } from './models';
import { drivePace, Pace, type DrivePace, type Sharpness } from './pace';
import { CrossingPlace } from './place';
import { rest } from './rest';
import { samples } from './samples';
import { shared } from './shared';
import { setSeams } from './solid';
import { Windscreen } from './windscreen';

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
  /** Everyone has driven, or two almost touch, and this is how the phone kept up. */
  readonly played: (pace: DrivePace | null) => void;
  /** The phone keeps up with another sharpness than before. */
  readonly sharpness: (kept: Sharpness) => void;
  /** The learner turned the head with a finger. */
  readonly turned: () => void;
}

/** The most that the head turns to each side: 90 degrees (SWR-APP-355). */
const headMost = Math.PI / 2;

/** How long the last picture takes to melt away, in seconds: at the car, at the line, and with another light. */
const melts = { car: 0.32, line: 0.5, light: 0.9 };

/** How long before two would touch the time goes slower, in seconds. */
const slows = 0.7;

/**
 * Where a drive is after some seconds more. Where two almost touch the time
 * goes slower and slower until it stands, so that the learner sees it coming.
 */
function later(time: number, seconds: number, end: number, softly: boolean): number {
  if (!softly) return Math.min(end, time + seconds);
  const free = Math.max(0, end - slows - time);
  if (seconds <= free) return time + seconds;
  const left = Math.sqrt(Math.min(slows, end - time));
  return end - Math.max(0, left - (seconds - free) / (2 * Math.sqrt(slows))) ** 2;
}

/** Whether everyone stands at the line. A still picture of the right order shows where they have come instead. */
const atTheLine = ({ phase, still }: StageProps): boolean =>
  phase === 'ask' || (phase === 'solved' && !still);

/** The app sends its scene as text, so the same scene comes as another object each time. */
const same = (scene: Scene, other: Scene | undefined): boolean =>
  other !== undefined && JSON.stringify(scene) === JSON.stringify(other);

/** A drive in the order that the learner gave. */
interface Drive {
  readonly play: Playback;
  readonly mistake: Duty | undefined;
}

/** A finger on the scene: where it began, how far the head was turned then, and how fast it turns it now, in a second. */
interface Drag {
  readonly id: number;
  readonly from: number;
  readonly turn: number;
  moved: boolean;
  speed: number;
  last: number;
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
  /** Comes when the phone has translated the shaders of a picture from above. */
  readonly translated: Promise<unknown>;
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
  private readonly translated: Promise<unknown>;
  /** Comes when every view of the scene is ready, and not only the first one. */
  private whole: Promise<void> = Promise.resolve();
  private readonly camera = new Camera();
  private readonly melt = new Melt();
  private readonly glass = new Windscreen();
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
  /** The time between the pictures of the drive, in milliseconds. */
  private gaps: number[] = [];
  private moves = true;
  private mirrored = 0;
  /** How far the finger has turned the head, and until when it stays so. */
  private turn = 0;
  private turnUntil = 0;
  private drag: Drag | null = null;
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
    this.translated = parts.translated;
    this.scene.add(this.actors.object, this.marks, this.melt.object);
    this.camera.lens.layers.enable(screenLayer);
    this.listen();
  }

  /** Reads the models and starts the drawing. Fails when the device cannot draw the scene. */
  static async create(
    canvas: HTMLCanvasElement,
    labels: HTMLElement,
    kept: Sharpness | undefined,
    events: StageEvents,
  ): Promise<Stage> {
    // The files are asked for first, because they come while everything else is made.
    const files = Promise.all([loadModels(), loadTypeface()]);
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
    // To look for faults the page would have to wait for the graphics chip.
    renderer.debug.checkShaderErrors = __DEV__;
    const leaves = new LeafPainting(renderer);
    const scene = new THREE.Scene();
    const daylight = new Daylight(renderer, scene, 2048);
    const translated = renderer.compileAsync(samples(), new THREE.Camera(), scene);
    const [{ models, seams }] = await files;
    setSeams(seams);
    const cockpit = new Cockpit(models.cockpit);
    const actors = new Actors(models, cockpit.mirrors);
    leaves.paint();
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
      translated,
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
      if (same(next.scene, this.props?.scene)) {
        // From above everyone can drive at once. The other views may need a moment more.
        if (next.view !== 'above') await this.whole;
        this.change(next);
      } else {
        await this.whole;
        await this.open(next);
        this.start();
        this.events.ready();
        this.whole = this.finish();
      }
    }
    this.builds = false;
  }

  /** What the scene shows changes, and the place and those in it stay. */
  private change(props: StageProps): void {
    const before = this.props!;
    const relit = props.light !== before.light || props.weather !== before.weather;
    if (!props.still && (relit || (atTheLine(props) && this.away))) {
      // The scene jumps, so the last picture melts into the next one.
      this.draw(0);
      this.melt.take(this.renderer, relit ? melts.light : melts.line);
    }
    this.props = props;
    this.stands = null;
    this.quiet = 0;
    if (relit) this.daylight.set(props.light, props.weather);
    if (props.view !== before.view) this.camera.look(props.view, props.still);
    const ready = props.order.length === this.task!.waiting.length;
    if (props.order.join() !== before.order.join()) {
      this.drive = null;
      // The drive is worked out while the learner looks at the last number, and not when Kör is pressed.
      if (ready) setTimeout(() => this.driveOf(props.order), 60);
    }
    if (props.phase !== before.phase || props.run !== before.run) this.enter(props);
  }

  /** Begins a phase: how far everyone has driven, and the ring where two almost touch. */
  private enter(props: StageProps): void {
    this.marks.clear();
    this.ended = false;
    this.time = 0;
    this.gaps = [];
    // In still pictures the head stays where it was turned, until the next phase.
    if (props.still) this.turn = 0;
    if (atTheLine(props)) return;
    const { play, mistake } = this.driveOf(props.order);
    const almost = props.phase === 'mistake';
    if (almost || props.still) this.time = play.seconds;
    if (almost && mistake) this.mark(play, mistake);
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
      if (props.phase === 'drive' && !props.holds) this.gaps.push(gap);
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
    }
    await this.place.become(crossing);
    hang(this.place.lamps);
    this.props = props;
    this.task = task;
    this.drive = null;
    this.stands = null;
    this.quiet = 0;
    this.daylight.set(props.light, props.weather);
    await rest();
    this.actors.cast(task.waiting);
    this.byId.clear();
    for (const actor of this.actors.list) this.byId.set(actor.mover.id, actor);
    this.now = momentsAtTheLine(task);
    // The app may be in the middle of an answer, when the phone had lost the scene.
    this.enter(props);
    this.turn = 0;
    this.sitIn();
    this.melt.end();
    this.resize();
    this.camera.look(props.view, true);
    this.camera.covered = props.covered / this.size[1];
    // What one does not see from above waits until the first picture is there.
    if (props.view === 'above') await this.translated;
    else await this.finish();
    this.draw(0);
    this.moves = false;
  }

  /** Puts the cabin and the windscreen in the learner's car. */
  private sitIn(): void {
    this.byId.get(learner)?.figure.vehicle?.body.add(this.cockpit.object, this.glass.object);
  }

  /**
   * Makes the rest of a scene in short turns: what one sees only from behind the
   * car or from its seat. Each view is drawn once before anyone sees it, so that
   * no picture waits for the graphics chip.
   */
  private async finish(): Promise<void> {
    const { renderer, scene, camera, cockpit, place, actors } = this;
    await rest(0);
    cockpit.place(this.task!.crossing);
    await rest();
    place!.surround();
    for (const { figure } of actors.list) {
      await rest();
      figure.vehicle?.finish();
    }
    // One thing of each material at a time.
    const things = new Map<unknown, THREE.Object3D>();
    scene.traverse((thing) => {
      if ('material' in thing) things.set(thing.material, thing);
    });
    const translated: Promise<unknown>[] = [];
    for (const thing of things.values()) {
      await rest();
      translated.push(renderer.compileAsync(thing, camera.lens, scene));
    }
    await Promise.all(translated);
    for (const view of views) {
      await rest(0);
      // Who drives already has all that the picture needs, and the camera must not jump.
      if (view === camera.view || !atTheLine(this.props!)) continue;
      const { view: now } = camera;
      camera.look(view, true);
      this.draw(0);
      // Only the last picture of a turn comes on the screen.
      camera.look(now, true);
      this.draw(0);
      this.moves = false;
    }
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

  /** Whether someone has left the line. */
  private get away(): boolean {
    return this.now.some(({ at }, index) => at !== this.task!.waiting[index]!.at);
  }

  /** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
  private draw(seconds: number): void {
    const { props, task, camera, cockpit, glass, renderer, scene, daylight } = this;
    const you = this.byId.get(learner);
    if (props === null || task === null || you === undefined) return;
    this.clock += seconds;
    shared.clock.value = this.clock;
    this.melt.step(seconds);
    const drives = this.play(props, task, seconds);
    const { clock } = this;
    const beams = this.actors.show(this.now, { seconds, clock, dark: daylight.dark });
    if (daylight.dark > 0) daylight.shine(beams);

    const covered = props.covered / this.size[1];
    camera.covered += (covered - camera.covered) * (props.still ? 1 : 1 - Math.exp(-7 * seconds));
    if (this.drag === null && this.clock > this.turnUntil) this.turn *= Math.exp(-3.4 * seconds);
    const glance = clamp(this.facing(props, task, you) + this.turn, -headMost, headMost);
    camera.lean = you.lean;
    camera.held = this.drag?.moved === true;
    if (props.still) camera.jump();
    const inside = camera.step(seconds, you.pose, glance, this.size);
    cockpit.object.visible = inside;
    // The ring lies on the road where the two meet, and from the seat it would go through the car.
    this.marks.visible = !inside;
    this.actors.detail(camera.lens.position, inside);
    const falls = props.weather === 'rain' || props.weather === 'snow';
    glass.object.visible = inside && falls;
    if (glass.object.visible) glass.move(this.clock);
    if (inside) this.showCabin(you);
    if (drives) renderer.shadowMap.needsUpdate = true;
    this.moves = drives || this.drag !== null || this.camera.travels || this.cameraMoved();
    daylight.follow(camera.lens);
    // The mirror goes at half the pace of the picture, or 40 times a second.
    if (inside && (seconds === 0 || this.clock - this.mirrored > 0.024)) {
      this.mirrored = this.clock;
      cockpit.mirror(renderer, scene, you.figure.vehicle!);
    }
    renderer.render(scene, camera.lens);
    // The camera goes through the body of the car with a picture that melts, and into it with one that grows.
    if (camera.crosses) this.melt.take(renderer, melts.car, camera.view === 'seat' ? 0.1 : 0);
    this.stands ??= labelsOver(
      props,
      task,
      props.phase === 'drive' || props.phase === 'mistake'
        ? this.driveOf(props.order).mistake
        : undefined,
    );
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
    if (atTheLine(props)) {
      const back = this.away;
      if (back) {
        this.now = momentsAtTheLine(task);
        this.camera.jump();
      }
      return back;
    }
    const { play, mistake } = this.driveOf(props.order);
    const before = this.time;
    if (phase === 'drive' && !props.holds) {
      this.time = later(before, seconds, play.seconds, mistake !== undefined);
    }
    this.now = momentsAt(play, this.time);
    if (phase === 'drive' && this.time >= play.seconds && !this.ended) {
      this.ended = true;
      this.events.played(drivePace(this.gaps, this.pace.ratio));
    }
    return this.time !== before || seconds === 0;
  }

  /** The screens and the wheel, seen from the seat. */
  private showCabin(you: Actor): void {
    this.cockpit.show({
      pose: you.pose,
      speed: you.moment.speed * 3.6,
      signal: blinks(this.clock) ? you.moment.signal : 'straight',
      way: you.mover.way,
      at: you.moment.at,
    });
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

  /** Whether one sees that the camera stands somewhere else than in the last picture. */
  private cameraMoved(): boolean {
    const { matrixWorld, projectionMatrix } = this.camera.lens;
    let moved = false;
    for (let index = 0; index < 32; index += 1) {
      const value =
        index < 16 ? matrixWorld.elements[index]! : projectionMatrix.elements[index - 16]!;
      if (Math.abs(value - this.pose[index]!) > 1e-3) moved = true;
      this.pose[index] = value;
    }
    return moved;
  }

  // ------------------------------------------------------------------ fingers

  private listen(): void {
    const { canvas } = this;
    canvas.addEventListener('pointerdown', (event) => {
      this.drag = {
        id: event.pointerId,
        from: event.clientX,
        turn: this.turn,
        moved: false,
        speed: 0,
        last: event.timeStamp,
      };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      const { drag } = this;
      if (drag?.id !== event.pointerId) return;
      const by = event.clientX - drag.from;
      if (Math.abs(by) > 6) drag.moved = true;
      if (!drag.moved || this.camera.view !== 'seat') return;
      this.quiet = 0;
      const before = this.turn;
      this.turn = clamp(drag.turn + (by / this.size[0]) * 2.1, -headMost, headMost);
      const time = Math.max(event.timeStamp - drag.last, 1) / 1000;
      drag.last = event.timeStamp;
      drag.speed = mix(drag.speed, (this.turn - before) / time, Math.min(1, time * 25));
      this.events.turned();
    });
    const up = (event: PointerEvent): void => {
      const { drag } = this;
      if (drag?.id !== event.pointerId) return;
      this.drag = null;
      this.turnUntil = this.clock + 1.6;
      // The head goes on for a bit after a quick finger, unless that had stopped.
      const flung = event.timeStamp - drag.last < 80 ? drag.speed * 0.16 : 0;
      this.turn = clamp(this.turn + flung, -headMost, headMost);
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
