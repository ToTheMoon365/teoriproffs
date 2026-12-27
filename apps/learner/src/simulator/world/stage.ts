// The scene on the screen: the place, everyone in it, the camera and the loop
// that draws them. The app says what the scene shows, and the stage answers
// with who was tapped and when everyone has driven (ADR-013).
import {
  clamp,
  crossingOf,
  isLongRoad,
  isRoundabout,
  learner,
  motorway,
  roundaboutOf,
  type AnyPlace,
  type Light,
  type Scene,
  type Weather,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { RideOrders, RideState } from '../ride';
import type { View } from '../view';

import type { Act } from './act';
import { Actors, blinks, type Actor } from './actors';
import { Camera } from './camera';
import { Cockpit, doorMirror } from './cockpit';
import { RingAct } from './drive';
import { loadTypeface } from './files';
import { Labels, anchorOf, type Bar, type LabelWords } from './labels';
import type { Lamp } from './lamps';
import { Daylight } from './light';
import { LongRoadPlace } from './long-road';
import { LowerEdge } from './lower-edge';
import { loadModels } from './models';
import { OrderAct } from './order';
import { drivePace, Pace, type DrivePace, type Sharpness } from './pace';
import { CrossingPlace } from './place';
import { RearMirror } from './rear-mirror';
import { rest } from './rest';
import { RingPlace } from './ring';
import { RoadAct } from './road-drive';
import { RoadFilmAct } from './road-film';
import { shared } from './shared';
import { setSeams } from './solid';
import { Sound } from './sound';
import { windscreen } from './weather';

/**
 * What the scene shows: everyone at the line while the learner gives the order,
 * the drive, the moment before two would touch, or everyone at the line again
 * with the right numbers.
 */
export type Phase = 'ask' | 'drive' | 'mistake' | 'solved';

/** What the learner does in a drive, and whether it has sound (SWR-APP-434). */
export type DriveOrders = RideOrders & { readonly sounds: boolean };

/** All that the app tells the scene. */
export interface StageProps {
  /** A crossing, a roundabout or a long road, with those who wait there. */
  readonly scene: Scene<AnyPlace>;
  readonly light: Light;
  readonly weather: Weather;
  readonly view: View;
  readonly phase: Phase;
  /** Those who have a number, from the first. */
  readonly order: readonly string[];
  /** Goes up by one each time that everyone shall drive. */
  readonly run: number;
  /** When the learner drives, and gives no order. */
  readonly drive?: DriveOrders | undefined;
  /** How much of the picture a sheet covers from below, in dp. */
  readonly covered: number;
  /** How far up a sheet or the controls of a drive reach, in dp, also at its round corners. What stands at the lower edge stands over them. */
  readonly floor: number;
  readonly bar: Bar;
  readonly words: LabelWords;
  /** True while everyone waits, as they do under the sheet of the light and the weather. */
  readonly holds: boolean;
  /** True when the scene shows still pictures only (SWR-APP-371). */
  readonly still: boolean;
  /** True while something else covers the scene, which is then not drawn. */
  readonly sleeps: boolean;
  /** Goes up by one each time that the app waits for another situation, and is said back when it stands there. */
  readonly asked?: number | undefined;
}

export interface StageEvents {
  /** The scene is built, and its first picture is drawn. `asked` is what the app said last when it asked for it. */
  readonly ready: (asked: number | undefined) => void;
  /** The learner tapped a road user. */
  readonly pick: (id: string) => void;
  /** Everyone has driven, or two almost touch, and this is how the phone kept up. */
  readonly played: (pace: DrivePace | null) => void;
  /** The learner's drive has come to something new. */
  readonly drive: (state: RideState) => void;
  /** The phone keeps up with another sharpness than before. */
  readonly sharpness: (kept: Sharpness) => void;
  /** The learner turned the head with a finger. */
  readonly turned: () => void;
}

/** The most that the head turns to each side: 90 degrees (SWR-APP-355). */
const headMost = Math.PI / 2;

/** The app sends its scene as text, so the same scene comes as another object each time. */
const same = (scene: StageProps['scene'], other: StageProps['scene'] | undefined): boolean =>
  other !== undefined && JSON.stringify(scene) === JSON.stringify(other);

/** A place with all that stands still in it. */
interface Built {
  readonly object: THREE.Group;
  /** Where the lights of its street lamps hang. */
  readonly lamps: readonly Lamp[];
  /** Lets the pictures from here have what one sees when the haze hides everything that is so far away, in metres. */
  readonly look?: (eye: THREE.Vector3, haze: number) => void;
  /** Draws what is out of sight too, so that the graphics chip has all of it, or only what is in sight. */
  readonly showAll?: (all: boolean) => void;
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
  readonly lowerEdge: LowerEdge;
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
  private readonly lowerEdge: LowerEdge;
  private readonly pace: Pace;
  private readonly events: StageEvents;
  private readonly camera = new Camera();
  private readonly glass = windscreen();
  private readonly rearMirror: RearMirror;
  private readonly sound = new Sound();
  /** What lies on the road. */
  private readonly marks = new THREE.Group();
  private readonly size: [number, number] = [1, 1];
  private readonly byId = new Map<string, Actor>();
  /** The place of the scene, and those that were built before, one of each kind. */
  private place: Built | null = null;
  private readonly places: {
    crossing?: CrossingPlace;
    roundabout?: RingPlace;
    motorway?: LongRoadPlace;
  } = {};
  /** What happens in the place. */
  private act: Act | null = null;
  private props: StageProps | null = null;
  /** What the app said while a scene was being built. */
  private wanted: StageProps | null = null;
  private builds = false;
  /** How many still pictures have been drawn since something changed. */
  private quiet = 0;
  /** Seconds since the start. */
  private clock = 0;
  private last = 0;
  /** The time between the pictures of the drive, in milliseconds. */
  private gaps: number[] = [];
  private moves = true;
  /** True in the picture that has all of the place. */
  private warms = false;
  private mirrored = 0;
  /** How far the finger has turned the head, and until when it stays so. */
  private turn = 0;
  private turnUntil = 0;
  private drag: { id: number; from: number; turn: number; moved: boolean } | null = null;
  /** How far up the app reaches from below, in dp, which the lower edge of what one sees comes after softly. */
  private floor = 0;
  private frame = 0;
  private readonly pose = new Float32Array(32);

  private constructor(parts: Parts) {
    this.canvas = parts.canvas;
    this.renderer = parts.renderer;
    this.scene = parts.scene;
    this.daylight = parts.daylight;
    this.actors = parts.actors;
    this.cockpit = parts.cockpit;
    this.rearMirror = new RearMirror(parts.cockpit.back.texture);
    this.cockpit.object.add(this.rearMirror.object);
    this.labels = parts.labels;
    this.lowerEdge = parts.lowerEdge;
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
    // Without an alpha channel, or the page behind shines through the soft edges of the leaves.
    const wishes = { alpha: false, antialias: true, powerPreference: 'high-performance' } as const;
    const context = canvas.getContext('webgl2', wishes) as WebGL2RenderingContext | null;
    const renderer = new THREE.WebGLRenderer({ canvas, ...wishes, ...(context && { context }) });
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
      lowerEdge: new LowerEdge(labels),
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
      const before = this.props;
      if (same(next.scene, before?.scene)) {
        this.change(next);
        if (next.asked === before?.asked) continue;
        // Another situation begins in the place that stands there.
        while (this.act?.works() === true) await rest(0);
        this.draw(0);
      } else {
        await this.open(next);
        this.start();
      }
      this.events.ready(next.asked);
    }
    this.builds = false;
  }

  /** What the scene shows changes, and the place and those in it stay. */
  private change(props: StageProps): void {
    const before = this.props!;
    this.props = props;
    this.quiet = 0;
    if (props.light !== before.light || props.weather !== before.weather) {
      this.daylight.set(props.light, props.weather);
    }
    if (props.phase !== before.phase || props.run !== before.run) this.gaps = [];
    if (props.drive?.run !== before.drive?.run) {
      // Another drive begins in the same place, where the camera is at once.
      this.begin(props);
      this.camera.look(props.view, true);
      return;
    }
    if (props.view !== before.view) this.camera.look(props.view, props.still);
    this.act!.follow(props);
  }

  /** Puts everyone in the place, for the order of the scene or for a drive. */
  private begin(props: StageProps): void {
    const { place } = props.scene;
    const onEnd = (): void => {
      this.events.played(drivePace(this.gaps, this.pace.ratio));
    };
    const parts = { sound: this.sound, tell: this.events.drive, onEnd };
    const act =
      props.drive === undefined
        ? new OrderAct(props, onEnd)
        : isLongRoad(place)
          ? new (props.drive.film === undefined ? RoadAct : RoadFilmAct)(props, props.drive, parts)
          : new RingAct(props, props.drive, parts);
    this.act = act;
    this.gaps = [];
    this.marks.clear();
    this.marks.add(act.marks);
    this.actors.cast(act.cast);
    this.byId.clear();
    for (const actor of this.actors.list) this.byId.set(actor.mover.id, actor);
    this.turn = 0;
    this.sitIn();
  }

  /** Draws picture after picture. */
  private start(): void {
    this.canvas.style.visibility = 'visible';
    const loop = (now: number): void => {
      this.frame = requestAnimationFrame(loop);
      const gap = now - this.last;
      const { props, pace } = this;
      if (props === null || props.sleeps || pace.waits(gap, this.moves)) return;
      // A still picture waits until what it shows has been worked out.
      if (this.act?.works() === true) {
        this.quiet = 0;
        return;
      }
      // Still pictures are drawn when something has changed, and then once more.
      if (props.still && this.quiet > 1) return;
      this.quiet += 1;
      if (pace.next(gap, this.moves)) {
        this.renderer.setPixelRatio(pace.ratio);
        this.resize();
        this.events.sharpness(pace.kept);
      }
      this.last = now;
      if (this.act?.drives === true) this.gaps.push(gap);
      this.draw(props.still ? 0 : Math.min(0.1, gap / 1000));
    };
    cancelAnimationFrame(this.frame);
    this.last = performance.now();
    this.frame = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.sound.close();
    this.renderer.dispose();
  }

  /** Builds a scene: the place with its signs, everyone in it, the light and the weather. */
  private async open(props: StageProps): Promise<void> {
    cancelAnimationFrame(this.frame);
    this.canvas.style.visibility = 'hidden';
    const place = await this.placeOf(props.scene.place);
    if (this.place !== null) this.place.object.visible = false;
    this.place = place;
    place.object.visible = true;
    this.props = props;
    this.quiet = 0;
    this.daylight.set(props.light, props.weather);
    await rest();
    this.begin(props);
    while (this.act?.works() === true) await rest(0);
    this.resize();
    this.camera.look(props.view, true);
    this.camera.covered = this.coveredIn(props);
    this.floor = props.floor;
    await this.warm();
    this.moves = true;
  }

  /** The place of a scene. All that places of its kind have in common is built when the first of them comes. */
  private async placeOf(place: AnyPlace): Promise<Built> {
    const { places, scene, cockpit, daylight } = this;
    daylight.sees(isLongRoad(place) ? 'road' : 'place');
    if (isLongRoad(place)) {
      const road = motorway();
      const built = (places.motorway ??= await LongRoadPlace.build(road));
      cockpit.drivesAlong(road);
      scene.add(built.object);
      return built;
    }
    if (isRoundabout(place)) {
      const ring = roundaboutOf(place);
      const built = (places.roundabout ??= await RingPlace.build(ring));
      cockpit.place('roundabout', ring);
      await rest();
      built.become(ring);
      scene.add(built.object);
      return built;
    }
    const crossing = crossingOf(place);
    const built = (places.crossing ??= await CrossingPlace.build(crossing));
    cockpit.place('crossing', crossing);
    await rest();
    await built.become(crossing);
    scene.add(built.object);
    return built;
  }

  /** How much of the picture the app covers from below: a sheet, or the controls of a drive, which one looks past from the seat. */
  private coveredIn({ covered, view }: StageProps): number {
    return Math.max(covered / this.size[1], view === 'seat' ? 0 : (this.act?.under ?? 0));
  }

  /** Puts the cabin and the windscreen in the learner's car. */
  private sitIn(): void {
    this.byId.get(learner)?.figure.vehicle?.body.add(this.cockpit.object, this.glass.all);
  }

  /** Draws each view once before anyone sees it, so that no picture waits for the graphics chip. */
  private async warm(): Promise<void> {
    const { renderer, scene, camera, cockpit, glass, daylight, rearMirror } = this;
    const { view } = camera;
    const { rain, snow } = daylight.falling;
    const hidden = [cockpit.object, rearMirror.object, glass.all, rain, snow];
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
    this.place?.showAll?.(true);
    this.warms = true;
    for (const each of ['seat', 'behind', 'above'] as const) {
      camera.look(each, true);
      this.draw(0);
      await rest(0);
      this.warms = false;
      this.place?.showAll?.(false);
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

  /** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
  private draw(seconds: number): void {
    const { props, act, camera, cockpit, glass, renderer, scene, daylight } = this;
    const you = this.byId.get(learner);
    if (props === null || act === null || you === undefined) return;
    this.clock += seconds;
    shared.clock.value = this.clock;
    const drives = act.play(seconds);
    const beams = this.actors.show(act, this.clock, daylight.dark);

    const softly = props.still ? 1 : 1 - Math.exp(-7 * seconds);
    camera.covered += (this.coveredIn(props) - camera.covered) * softly;
    camera.shows = act.part;
    if (this.drag === null && this.clock > this.turnUntil) this.turn *= Math.exp(-3.4 * seconds);
    const facing = this.byId.get(act.facing() ?? '');
    const looks = act.glance?.() ?? 0;
    const glance = facing === undefined ? looks : this.towards(facing, you);
    // A still picture has no time in which the head could turn.
    if (props.still) camera.head = looks;
    const inside = camera.step(
      seconds,
      you.pose,
      clamp(glance + this.turn, -headMost, headMost),
      this.size,
    );
    cockpit.object.visible = inside;
    // The ring lies on the road where the two meet, and from the seat it would go through the car.
    this.marks.visible = !inside || props.drive !== undefined;
    this.actors.detail(camera.lens.position, inside);
    const falls = props.weather === 'rain' || props.weather === 'snow';
    glass.all.visible = inside && falls;
    if (inside) this.showCabin(you, falls);
    if (drives) renderer.shadowMap.needsUpdate = true;
    this.moves = drives || this.drag !== null || this.camera.travels || this.cameraMoved();
    daylight.follow(camera.lens, camera.middle);
    if (!this.warms) this.place!.look?.(camera.lens.position, daylight.haze);
    if (daylight.dark > 0) daylight.shine(this.place!.lamps, beams);
    // The mirror goes at half the pace of the picture, or 40 times a second.
    if (inside && (seconds === 0 || this.clock - this.mirrored > 0.024)) {
      this.mirrored = this.clock;
      cockpit.mirror(renderer, scene, you.figure.vehicle!);
    }
    const hangs = inside && act.looksBack === true;
    this.rearMirror.show(hangs, camera.head, { size: this.size, bar: props.bar, softly });
    renderer.render(scene, camera.lens);
    this.labels.show(act.labels(), {
      camera: camera.lens,
      view: camera.view,
      size: this.size,
      bar: props.bar,
      actors: this.byId,
      words: props.words,
      right: act.right,
    });
    this.floor += (props.floor - this.floor) * softly;
    this.lowerEdge.show(act.speed, act.comes ?? [], {
      camera: camera.lens,
      size: this.size,
      up: this.floor,
    });
  }

  /** The screens, the drops and the wipers, seen from the seat. */
  private showCabin(you: Actor, falls: boolean): void {
    const { glass, daylight, props } = this;
    this.cockpit.show({
      pose: you.pose,
      speed: you.moment.speed * 3.6,
      signal: (this.act?.lit?.() ?? blinks(this.clock)) ? you.moment.signal : 'straight',
      way: this.act?.course ?? you.mover.way,
      at: you.moment.at,
      limit: this.act?.most,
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
    // In a drive there is nobody to choose.
    if (this.props?.phase !== 'ask' || this.props.drive !== undefined) return;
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
