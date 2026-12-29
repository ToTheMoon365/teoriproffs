// The scene on the screen: the place, everyone in it, the camera and the loop
// that draws them. The app says what the scene shows, and the stage answers
// with who was tapped and when everyone has driven (ADR-013).
import {
  clamp,
  crossingOf,
  isLongRoad,
  isRoundabout,
  learner,
  mix,
  roadAt,
  roundaboutOf,
  type AnyPlace,
  type Light,
  type Scene,
  type Weather,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { ReplayOrders, ReplayState } from '../../driving/chapters';
import type { FilmRun, RideOrders, RideState } from '../ride';
import { views, type View } from '../view';

import type { Act } from './act';
import { Actors, type Actor } from './actors';
import { blinks } from './blinks';
import { Camera } from './camera';
import { Cockpit } from './cockpit';
import { CrossingFilmAct } from './crossing-film';
import { RingAct } from './drive';
import { loadTypeface } from './files';
import { Gaze } from './gaze';
import { horizon } from './green';
import { haveJumped } from './jumps';
import { Labels, anchorOf, type Bar, type LabelWords } from './labels';
import type { Lamp } from './lamps';
import { LeafPainting } from './leaves';
import { Daylight } from './light';
import { countrySurroundings } from './country/surroundings';
import { LongRoadPlace, type Beside } from './long-road';
import { LowerEdge } from './lower-edge';
import { Melt, screenLayer } from './melt';
import { loadModels } from './models';
import { OrderAct } from './order';
import { drivePace, Pace, type DrivePace, type Sharpness } from './pace';
import { CrossingPlace } from './place';
import { RearMirror } from './rear-mirror';
import { ReplayAct, type Director } from './replay';
import { Chapters } from './replay-chapters';
import { Try } from './replay-try';
import { rest } from './rest';
import { RingPlace } from './ring';
import { RoadAct } from './road-drive';
import { RoadFilmAct } from './road-film';
import { samples } from './samples';
import { shared } from './shared';
import { setSeams } from './solid';
import { Sound } from './sound';
import { pictures } from './surfaces';
import { UpperEdge } from './upper-edge';
import { Walkers } from './walkers';
import { Windscreen } from './windscreen';

/**
 * What the scene shows: everyone at the line while the learner gives the order,
 * the drive, the moment before two would touch, or everyone at the line again
 * with the right numbers.
 */
export type Phase = 'ask' | 'drive' | 'mistake' | 'solved';

/** What the learner does in a drive, and whether it has sound (SWR-APP-434). */
export type DriveOrders = (RideOrders | FilmRun) & { readonly sounds: boolean };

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
  /** When the scene shows the replay of a drive (EP-024): what the app says of it, or who directs it. */
  readonly replay?: ReplayOrders | Director | undefined;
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
  /** The replay of a drive has come to something new. */
  readonly replay: (state: ReplayState) => void;
  /** The phone keeps up with another sharpness than before. */
  readonly sharpness: (kept: Sharpness) => void;
  /** The learner turned the head with a finger. */
  readonly turned: () => void;
}

/** The most that a finger turns the head to each side: 90 degrees (SWR-APP-355). Where no mirror reaches one looks farther back. */
const headMost = Math.PI / 2;

/** How long the last picture takes to melt away, in seconds: at the car, there in a film, where everyone jumps to another place, and with another light. */
const melts = { car: 0.32, film: 0.8, jump: 0.5, light: 0.9 };

/** The app sends its scene as text, so the same scene comes as another object each time. */
const same = (scene: StageProps['scene'], other: StageProps['scene'] | undefined): boolean =>
  other !== undefined && JSON.stringify(scene) === JSON.stringify(other);

/** Which replay the scene shows, if any. */
const runOf = ({ replay }: StageProps): number | undefined =>
  replay !== undefined && 'run' in replay ? replay.run : undefined;

/** A place with all that stands still in it. */
interface Built {
  readonly object: THREE.Group;
  /** Where the lights of its street lamps hang. */
  readonly lamps: readonly Lamp[];
  /** The picture that its signs are in. */
  readonly picture: THREE.Texture | null;
  /** Lets the pictures from here have what one sees when the haze hides everything that is so far away, in metres. */
  readonly look?: (eye: THREE.Vector3, haze: number) => void;
  /** Gives the graphics chip all of it, also what is out of sight, some of it for each time that `draw` is called. */
  readonly upload?: (draw: () => void) => Promise<void>;
  /** Shows what moves beside a road at a time, to somebody who looks from so high above it, in metres, and gives whether its shadows are others than before. */
  readonly show?: (beside: Beside, clock: number, high?: number) => boolean;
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
  readonly walkers: Walkers;
  readonly cockpit: Cockpit;
  readonly labels: Labels;
  readonly lowerEdge: LowerEdge;
  readonly upperEdge: UpperEdge;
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
  private readonly walkers: Walkers;
  private readonly cockpit: Cockpit;
  private readonly labels: Labels;
  private readonly lowerEdge: LowerEdge;
  private readonly upperEdge: UpperEdge;
  private readonly pace: Pace;
  private readonly events: StageEvents;
  private readonly translated: Promise<unknown>;
  /** Comes when every view of the scene is ready, and not only the first one. */
  private whole: Promise<void> = Promise.resolve();
  private readonly camera = new Camera();
  private readonly melt = new Melt();
  private readonly glass = new Windscreen();
  private readonly gaze = new Gaze();
  private readonly rearMirror: RearMirror;
  private readonly sound = new Sound();
  /** What lies on the road. */
  private readonly marks = new THREE.Group();
  /** The edge of the forest far away, which one does not see from above. */
  private edge: THREE.Mesh | null = null;
  private readonly size: [number, number] = [1, 1];
  private readonly byId = new Map<string, Actor>();
  /** The place of the scene, and those that were built before, one of each kind. */
  private place: Built | null = null;
  private readonly places: {
    crossing?: CrossingPlace;
    roundabout?: RingPlace;
    motorway?: LongRoadPlace;
    countryRoad?: LongRoadPlace;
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
  private mirrored = 0;
  /** How far the finger has turned the head, and until when it stays so. */
  private turn = 0;
  private turnUntil = 0;
  private drag: Drag | null = null;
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
    this.walkers = parts.walkers;
    this.cockpit = parts.cockpit;
    this.rearMirror = new RearMirror(parts.cockpit);
    this.cockpit.object.add(this.rearMirror.object);
    this.labels = parts.labels;
    this.lowerEdge = parts.lowerEdge;
    this.upperEdge = parts.upperEdge;
    this.pace = parts.pace;
    this.events = parts.events;
    this.translated = parts.translated;
    this.scene.add(
      this.actors.object,
      this.walkers.object,
      this.marks,
      this.melt.object,
      this.gaze.object,
    );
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
      walkers: new Walkers(models),
      cockpit,
      labels: new Labels(labels),
      lowerEdge: new LowerEdge(labels),
      upperEdge: new UpperEdge(labels),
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
      const before = this.props;
      if (same(next.scene, before?.scene)) {
        // From above everyone can drive at once. The other views may need a moment more.
        if (next.view !== 'above') await this.whole;
        this.change(next);
        if (next.asked === before?.asked) continue;
        // Another situation begins in the place that stands there.
        while (this.act?.works() === true) await rest(0);
        this.draw(0);
        this.events.ready(next.asked);
      } else {
        await this.whole;
        await this.open(next);
        this.start();
        this.events.ready(next.asked);
        this.whole = this.finish();
      }
    }
    this.builds = false;
  }

  /** What the scene shows changes, and the place and those in it stay. */
  private change(props: StageProps): void {
    const before = this.props!;
    const relit = props.light !== before.light || props.weather !== before.weather;
    // Another drive begins in the same place, where the camera is at once.
    const another = props.drive?.run !== before.drive?.run || runOf(props) !== runOf(before);
    if (!props.still && (relit || another)) {
      // The scene jumps, so the last picture melts into the next one.
      this.draw(0);
      this.melt.take(this.renderer, relit ? melts.light : melts.jump);
    }
    this.props = props;
    this.quiet = 0;
    if (relit) this.daylight.set(props.light, props.weather);
    if (props.phase !== before.phase || props.run !== before.run) this.gaps = [];
    if (another) {
      this.begin(props);
      this.camera.look(props.view, true);
      return;
    }
    if (props.view !== before.view) this.camera.look(props.view, props.still);
    // In still pictures the head stays where it was turned, until the next phase.
    if (props.still && props.phase !== before.phase) this.turn = 0;
    this.act!.follow(props);
  }

  /** Puts everyone in the place, for the order of the scene or for a drive. */
  private begin(props: StageProps): void {
    const { place } = props.scene;
    const onEnd = (): void => {
      this.events.played(drivePace(this.gaps, this.pace.ratio));
    };
    const parts = { sound: this.sound, tell: this.events.drive, onEnd };
    const act: Act =
      props.replay !== undefined
        ? new ReplayAct(this.directorOf(props.replay))
        : props.drive === undefined
          ? new OrderAct(props, onEnd)
          : isLongRoad(place)
            ? new (props.drive.film === undefined ? RoadAct : RoadFilmAct)(
                props,
                props.drive,
                parts,
              )
            : new (isRoundabout(place) ? RingAct : CrossingFilmAct)(props, props.drive, parts);
    this.act = act;
    this.camera.calm = props.drive?.film !== undefined;
    this.gaps = [];
    this.marks.clear();
    this.marks.add(act.marks);
    this.actors.cast(act.cast);
    this.walkers.cast(act.walkers ?? []);
    this.byId.clear();
    for (const actor of this.actors.list) this.byId.set(actor.mover.id, actor);
    this.turn = 0;
    this.sitIn();
  }

  private directorOf(replay: ReplayOrders | Director): Director {
    if ('next' in replay) return replay;
    const { replay: tell } = this.events;
    return replay.kind === 'story' ? new Chapters(replay, tell) : new Try(replay, tell);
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
    pictures.signs.value = place.picture ?? pictures.signs.value;
    this.props = props;
    this.quiet = 0;
    this.daylight.set(props.light, props.weather);
    await rest();
    this.begin(props);
    while (this.act?.works() === true) await rest(0);
    this.melt.end();
    this.resize();
    this.camera.look(props.view, true);
    this.camera.covered = this.coveredIn(props);
    this.floor = props.floor;
    // What one does not see from above waits until the first picture is there.
    if (props.view === 'above') await this.translated;
    else await this.finish();
    this.draw(0);
    this.moves = false;
  }

  /** The place of a scene. All that places of its kind have in common is built when the first of them comes. */
  private async placeOf(place: AnyPlace): Promise<Built> {
    const { places, scene, daylight } = this;
    daylight.sees(isLongRoad(place) ? 'road' : 'place');
    if (isLongRoad(place)) {
      const road = roadAt(place);
      const built =
        place.kind === 'motorway'
          ? (places.motorway ??= await LongRoadPlace.build(road))
          : (places.countryRoad ??= await LongRoadPlace.build(road, countrySurroundings));
      scene.add(built.object);
      return built;
    }
    if (isRoundabout(place)) {
      const ring = roundaboutOf(place);
      const built = (places.roundabout ??= await RingPlace.build(ring));
      built.become(ring);
      scene.add(built.object);
      return built;
    }
    const crossing = crossingOf(place);
    const built = (places.crossing ??= await CrossingPlace.build(crossing));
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
    this.byId.get(learner)?.figure.vehicle?.body.add(this.cockpit.object, this.glass.object);
  }

  /**
   * Makes the rest of a scene in short turns: what one sees only from behind the
   * car or from its seat. Each view is drawn once before anyone sees it, so that
   * no picture waits for the graphics chip.
   */
  private async finish(): Promise<void> {
    const { renderer, scene, camera, cockpit, actors } = this;
    const { place } = this.props!.scene;
    await rest(0);
    if (isLongRoad(place)) cockpit.drivesAlong(roadAt(place));
    else if (isRoundabout(place)) cockpit.place('roundabout', roundaboutOf(place));
    else cockpit.place('crossing', crossingOf(place));
    await rest();
    // A long road has a forest of its own.
    if (!isLongRoad(place)) this.place!.object.add((this.edge ??= horizon()));
    for (const { figure } of actors.list) {
      await rest();
      figure.vehicle?.finish();
    }
    // One thing of each material at a time. What stands at many places is drawn by a program of its own.
    const things = new Map<string, THREE.Object3D>();
    scene.traverse((thing) => {
      if (!('material' in thing)) return;
      const { uuid } = thing.material as THREE.Material;
      things.set(`${uuid} ${String(thing instanceof THREE.InstancedMesh)}`, thing);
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
      if (view === camera.view || this.act!.drives || camera.travels) continue;
      const { view: now } = camera;
      camera.look(view, true);
      this.draw(0);
      // Only the last picture of a turn comes on the screen.
      camera.look(now, true);
      this.draw(0);
      this.moves = false;
    }
    const you = this.byId.get(learner)?.figure.vehicle;
    if (!you) return;
    await this.place!.upload?.(() => {
      cockpit.mirror(renderer, scene, you, true);
    });
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.size[0] = Math.max(clientWidth, 1);
    this.size[1] = Math.max(clientHeight, 1);
    this.renderer.setSize(clientWidth, clientHeight, false);
  }

  /** Lets time pass for everyone. Gives whether someone has moved since the last picture. */
  private play(act: Act, seconds: number): boolean {
    const { now, way } = act;
    const drives = act.play(seconds);
    const first = act.cast.findIndex(({ id }) => id === learner);
    if (act.leaps ?? haveJumped(act, { now, way }, first, seconds)) {
      // The scene still stands as it was, so that picture melts into the next one.
      if (seconds > 0) {
        this.renderer.render(this.scene, this.camera.lens);
        this.melt.take(this.renderer, melts.jump);
      }
      this.camera.jump();
    }
    return drives;
  }

  /** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
  private draw(seconds: number): void {
    const { props, act, camera, cockpit, glass, renderer, scene, daylight } = this;
    const you = this.byId.get(learner);
    if (props === null || act === null || you === undefined) return;
    this.clock += seconds;
    shared.clock.value = this.clock;
    this.melt.step(seconds);
    const drives = this.play(act, seconds);
    const { clock } = this;
    const beams = this.actors.show(act, { seconds, clock, dark: daylight.dark });
    this.walkers.show(act.walked ?? []);

    const softly = props.still ? 1 : 1 - Math.exp(-7 * seconds);
    camera.covered += (this.coveredIn(props) - camera.covered) * softly;
    camera.shows = act.part;
    camera.swing = act.swing ?? 0;
    if (this.drag === null && this.clock > this.turnUntil) this.turn *= Math.exp(-3.4 * seconds);
    const facing = this.byId.get(act.facing() ?? '');
    const looks = facing === undefined ? (act.glance?.() ?? 0) : this.towards(facing, you);
    camera.lean = you.lean;
    camera.held = this.drag?.moved === true;
    // A still picture has no time in which the head could turn.
    if (props.still) camera.jump();
    const inside = camera.step(
      seconds,
      you.pose,
      clamp(looks + this.turn, Math.min(looks, -headMost), Math.max(looks, headMost)),
      this.size,
    );
    cockpit.object.visible = inside;
    // The ring lies on the road where the two meet, and from the seat it would go through the car.
    this.marks.visible = !inside || props.drive !== undefined;
    this.actors.detail(camera.lens.position, inside);
    const falls = props.weather === 'rain' || props.weather === 'snow';
    glass.object.visible = inside && falls;
    if (glass.object.visible) glass.move(this.clock);
    if (inside) this.showCabin(you);
    const high = camera.lens.position.z;
    const passes = this.place!.show?.(act.beside ?? {}, this.clock, high) === true;
    if (drives || passes) renderer.shadowMap.needsUpdate = true;
    this.moves = drives || this.drag !== null || this.camera.travels || this.cameraMoved();
    daylight.follow(camera.lens, camera.middle);
    this.place!.look?.(camera.lens.position, daylight.haze);
    if (daylight.dark > 0) daylight.shine(this.place!.lamps, beams);
    // The mirror goes at half the pace of the picture, or 40 times a second.
    if (inside && (seconds === 0 || this.clock - this.mirrored > 0.024)) {
      this.mirrored = this.clock;
      cockpit.mirror(renderer, scene, you.figure.vehicle!);
    }
    this.gaze.show(inside ? undefined : act.gaze, { seconds, car: you.pose, camera: camera.lens });
    const hangs = inside && act.looksBack === true;
    this.rearMirror.show(hangs, camera.head, { size: this.size, bar: props.bar, softly });
    renderer.render(scene, camera.lens);
    // The camera goes through the body of the car with a picture that melts, and into it with one that grows.
    if (camera.crosses) {
      const grows = camera.view === 'seat' ? 0.1 : 0;
      this.melt.take(renderer, camera.calm ? melts.film : melts.car, grows);
    }
    this.labels.show(act.labels(), {
      camera: camera.lens,
      view: camera.view,
      size: this.size,
      bar: props.bar,
      actors: this.byId,
      words: props.words,
      right: act.right,
      floor: this.floor,
    });
    // A sheet that rises never catches up with what stands over it.
    const lift = props.floor > this.floor && !props.still ? 1 - Math.exp(-13 * seconds) : softly;
    this.floor += (props.floor - this.floor) * lift;
    const place = { camera: camera.lens, size: this.size, up: this.floor };
    this.lowerEdge.show(act.speed, act.comes ?? [], place);
    this.upperEdge.show(act.farAhead ?? [], { ...place, bar: props.bar });
  }

  /** The screens and the wheel, seen from the seat. */
  private showCabin(you: Actor): void {
    this.cockpit.show({
      pose: you.pose,
      speed: you.moment.speed * 3.6,
      signal: (this.act?.lit?.() ?? blinks(this.clock)) ? you.moment.signal : 'straight',
      way: this.act?.course ?? you.mover.way,
      at: you.moment.at,
      limit: this.act?.most,
    });
  }

  /** How far to turn the head to look at someone. To the left is above zero. */
  private towards({ pose }: Actor, you: Actor): number {
    const angle = Math.atan2(pose.y - you.pose.y, pose.x - you.pose.x) - you.pose.angle;
    return clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -1.15, 1.15);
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
          if (wheel) anchorOf(actor, { look: 'plate' }, view, point);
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
