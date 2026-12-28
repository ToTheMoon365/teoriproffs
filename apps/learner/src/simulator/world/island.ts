// A situation as a small world of its own (D-224): a round piece of its place
// with everyone at the line, on a bowl of stone, with a house and some trees,
// all of it as small as toys. `pnpm world:pictures` takes one of each situation
// for the pages of Simulator (S34, S53 and S44). It also takes the learner's
// car from every side, and a cloud, for the road that goes from world to world.
// Only a development build has this file.
/* eslint-disable @typescript-eslint/dot-notation -- the stage has no words for what only a picture needs */
import {
  crossingOf,
  isLongRoad,
  isRoundabout,
  laneAt,
  learner,
  learnersRoad,
  offRoad,
  roadAt,
  roads,
  roundaboutOf,
  smooth,
  type AnyPlace,
  type LaneId,
  type Pose,
  type Track,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import carSheet from '../carSheet.json';

import type { Actor } from './actors';
import { Band } from './band';
import { asideOf, bring, signsNear, type Nearer } from './island-country';
import { gardenOf } from './island-garden';
import { random } from './random';
import { rest } from './rest';
import { signPosts } from './signs';
import type { Stage } from './stage';

/** What a picture shows besides its situation. */
export interface IslandLook {
  /** Which house and trees it has. */
  readonly look: number;
  /** The lane of a motorway that the learner goes over to, when it is not the same. */
  readonly to?: LaneId | undefined;
  /** How far ahead of the learner's car a piece of a road has its middle, in metres. */
  readonly ahead?: number | undefined;
  /** Who is on the piece although they are farther away in the drive. */
  readonly nearer?: Nearer | undefined;
  /** Where in a roundabout the piece has its middle, and how large it is, when it is about a crossing for those who walk there. */
  readonly round?: Round | undefined;
}
interface Round {
  readonly middle: readonly [number, number];
  readonly radius: number;
}

/** From where one looks at a small world: a little from the side, and rather low, in radians. */
const [aside, tilt] = [-Math.PI / 6, (38 * Math.PI) / 180];
/** The picture, in points, and how much wider it is than its world. */
const picture = { wide: 720, high: 640, room: 1.06 } as const;
/** A picture with more letters than so in its data, which is about 56 kB, is drawn once more with less detail. */
const mostLetters = 75_000;
/** How far the world stands over the middle of its picture, in shares of the width. */
const raised = 0.03;
/** How large each piece is, from its middle, and how much larger its road users are than they really are, in metres. */
const pieces = {
  crossing: { radius: 16, cars: 1.3 },
  roundabout: { radius: 22.5, cars: 1.45 },
  motorway: { radius: 17, cars: 1.25 },
  countryRoad: { radius: 17, cars: 1.25 },
} as const;
/** The learner's sign is what a crossing is about, so it is larger still. */
const signs = { B1: 2.3, B2: 2.2, B4: 1.9 } as const;
/** A lorry and a bus fill their lane already. */
const large = 1.15;
/** The learner's way, in the colour that it has in a drive, and how far one sees it. */
const way = { colour: '#3f97ff', strong: 0.92, metres: 19, over: 9 } as const;

/** How much of the ground a picture of the car shows, in metres. */
const carRoom = 5.7;

/** Numbers that spread evenly between 0 and 1, for the soft edges of a picture. */
function spread(number: number, base: number): number {
  let [share, sum] = [1, 0];
  for (let left = number; left > 0; left = Math.floor(left / base)) {
    share /= base;
    sum += share * (left % base);
  }
  return sum;
}

function paper(wide: number, high: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = high;
  const fine = {
    colorType: 'float16',
    willReadFrequently: true,
  } as CanvasRenderingContext2DSettings;
  return canvas.getContext('2d', fine)!;
}

/** The land under a small world: a soft bowl of stone with grass over its edge. */
function bowl(radius: number, deep: number): THREE.Mesh {
  const steps = 26;
  const side = Array.from({ length: steps + 1 }, (_, step) => {
    const angle = ((step / steps) * Math.PI) / 2;
    const out = Math.max(0, Math.cos(angle)) ** 0.72;
    return new THREE.Vector2(radius * out, -deep * Math.sin(angle) ** 1.15);
  });
  const shape = new THREE.LatheGeometry(side, 160).rotateX(Math.PI / 2);
  const at = shape.getAttribute('position');
  const [grass, stone, low] = ['#6f9a45', '#c9a87c', '#a8845c'].map((it) => new THREE.Color(it));
  const colours: number[] = [];
  for (let point = 0; point < at.count; point += 1) {
    const [x, y, z] = [at.getX(point), at.getY(point), at.getZ(point)];
    const angle = Math.atan2(y, x);
    const lumps = 0.018 * Math.sin(angle * 13 + z * 1.7) + 0.012 * Math.sin(angle * 29 - z * 2.3);
    const grown = 1 + (lumps - 0.02) * Math.min(1, -z / 0.8);
    at.setXY(point, x * grown, y * grown);
    const colour = stone!.clone().lerp(low!, Math.min(1, Math.max(0, (-z - 0.6) / deep)));
    // The grass hangs over the edge, more here and less there.
    const edge = -0.6 - 0.25 * Math.sin(angle * 9 + Math.sin(angle * 4) * 1.6);
    if (z > edge) colour.lerp(grass!, Math.min(1, (z - edge) / 0.12));
    colours.push(colour.r, colour.g, colour.b);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(shape, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** How far a point beside the middle of a piece is from its road, in metres. */
function freeOf(place: AnyPlace, [x0, y0]: readonly [number, number], at: number) {
  if (!isLongRoad(place)) {
    const { road } = isRoundabout(place) ? roundaboutOf(place) : crossingOf(place);
    // The pavement belongs to it.
    return (x: number, y: number): number => road(x + x0, y + y0) - 3.4;
  }
  const long = roadAt(place);
  return (x: number, y: number): number => {
    let [s, d] = [at, 0];
    // The road bends a little, so the nearest place on it is found in some steps.
    for (let step = 0; step < 3; step += 1) {
      const here = long.line.at(s, 0);
      const [east, north] = [x + x0 - here.x, y + y0 - here.y];
      s += east * Math.cos(here.angle) + north * Math.sin(here.angle);
      d = north * Math.cos(here.angle) - east * Math.sin(here.angle);
    }
    return offRoad(long, s, d) - 1.6;
  };
}

export class Islands {
  private readonly stage: Stage;

  constructor(stage: Stage) {
    this.stage = stage;
  }

  private get you(): Actor {
    return this.stage['byId'].get(learner)!;
  }

  /** The situation that the stage shows, as a small world. Gives a picture as WebP, in the text of its address. */
  async island({ look, to, ahead = 0, nearer, round }: IslandLook): Promise<string> {
    const { stage } = this;
    // A drive works out what it shows, and then the scene has to be drawn once.
    while (stage['act']?.works() === true) await rest(0);
    stage['draw'](0);
    const { you } = this;
    if (nearer !== undefined) bring(stage, nearer, you.moment.at);
    const { place } = stage['props']!.scene;
    const long = isLongRoad(place);
    const { cars, ...piece } = pieces[place.kind ?? 'crossing'];
    const { radius } = round ?? piece;
    const { x, y, angle } = you.pose;
    // A crossing lies round its middle, and a road round the learner's car.
    const facing = long ? angle : Math.PI / 2;
    const middle: readonly [number, number] = long
      ? [x + ahead * Math.cos(angle), y + ahead * Math.sin(angle)]
      : (round?.middle ?? [0, 0]);
    const turn = aside + facing - Math.PI / 2;

    const all = new THREE.Group();
    const garden = await gardenOf({
      kind: place.kind ?? 'crossing',
      radius,
      look,
      free: freeOf(place, middle, you.moment.at),
      // What stands before the road, as one looks at it, is low.
      before: (east, north) => north * Math.cos(turn) - east * Math.sin(turn) < -radius * 0.12,
      ring: [-middle[0], -middle[1]],
    });
    const earth = bowl(radius * 0.998, radius * 0.55);
    for (const part of [garden, earth]) part.position.set(...middle, part === earth ? 0.02 : 0);
    all.add(garden, earth, this.wayOf(to, cars));
    if (place.kind === undefined || place.kind === 'crossing') {
      const { signs: codes, post } = crossingOf(place);
      const posts = roads.flatMap((road) => {
        const code = codes[road];
        return code === undefined
          ? []
          : [
              {
                signs: [{ code, wide: road === learnersRoad ? signs[code] : 0.9 }],
                low: 2.1,
                ...post(road),
              },
            ];
      });
      all.add((await signPosts(posts)).object);
    } else if (place.kind === 'countryRoad') all.add(await signsNear(middle, radius));

    return this.alone(all, () => {
      this.leaveOut(middle, radius, cars);
      const { wide, high, room } = picture;
      const half = radius * room;
      const lens = this.lens(half, (half * high) / wide, turn, middle);
      const sides = 40;
      stage['renderer'].clippingPlanes = Array.from({ length: sides }, (_, side) => {
        const way = (side / sides) * 2 * Math.PI;
        const inwards = new THREE.Vector3(-Math.cos(way), -Math.sin(way), 0);
        return new THREE.Plane(
          inwards,
          radius + middle[0] * Math.cos(way) + middle[1] * Math.sin(way),
        );
      });
      const cut = this.cutOut(lens, wide, high, raised * wide);
      stage['renderer'].clippingPlanes = [];
      return this.withShadow(cut, wide / (2 * half), radius);
    });
  }

  /**
   * The learner's car from every side that a road down a page has, in rows:
   * straight to the right first, then by straight down to straight to the left.
   */
  car(): string {
    const { across, count, size } = carSheet;
    const { object } = this.you.figure;
    const home = object.parent!;
    const before = { place: object.position.clone(), turn: object.rotation.clone() };
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.34 }),
    );
    floor.receiveShadow = true;
    const stand = new THREE.Group();
    stand.add(floor, object);
    object.position.set(0, 0, 0);
    const sheet = paper(size * across, size * Math.ceil(count / across));
    this.studio(stand, () => {
      const lens = this.lens(carRoom / 2, carRoom / 2, 0, [0, 0], 0.45);
      for (let one = 0; one < count; one += 1) {
        object.rotation.set(0, 0, (-Math.PI * one) / (count - 1));
        this.stage['renderer'].shadowMap.needsUpdate = true;
        const cut = this.cutOut(lens, size, size);
        sheet.drawImage(cut.canvas, (one % across) * size, Math.floor(one / across) * size);
      }
    });
    home.add(object);
    object.position.copy(before.place);
    object.rotation.copy(before.turn);
    return sheet.canvas.toDataURL('image/webp', 0.8);
  }

  /** A cloud of soft round puffs, white above and in its own shadow below. */
  cloud(): string {
    const [wide, high] = [600, 300];
    const page = paper(wide, high);
    const chance = random(5);
    const puffs = Array.from({ length: 90 }, () => {
      const across = chance() * 2 - 1;
      // It is highest in its middle, and flat below.
      const top = (1 - across * across) ** 0.7;
      const size = 26 + 46 * top * (0.4 + 0.6 * chance());
      return {
        x: wide / 2 + across * (wide / 2 - 70),
        y: high - 84 - chance() * top * 112,
        size,
      };
    }).sort((one, other) => one.y - other.y);
    for (const [colour, strong, lower] of [
      ['148, 172, 204', 0.3, 13],
      ['255, 255, 255', 0.62, 0],
    ] as const) {
      for (const { x, y, size } of puffs) {
        const soft = page.createRadialGradient(x, y + lower, size * 0.1, x, y + lower, size);
        soft.addColorStop(0, `rgba(${colour}, ${String(strong)})`);
        soft.addColorStop(0.55, `rgba(${colour}, ${String(strong * 0.7)})`);
        soft.addColorStop(1, `rgba(${colour}, 0)`);
        page.fillStyle = soft;
        page.fillRect(x - size, y + lower - size, 2 * size, 2 * size);
      }
    }
    return page.canvas.toDataURL('image/webp', 0.86);
  }

  /** The way that the learner takes from here. */
  private wayOf(to: LaneId | undefined, cars: number): THREE.Mesh {
    const { mover, moment, pose } = this.you;
    const nose = moment.at + mover.size.front * cars + 0.7;
    const { colour, strong, metres, over } = way;
    const band = new Band(colour, strong);
    const { place } = this.stage['props']!.scene;
    // Round a corner, too, the way is that of the car itself.
    const turns = 'turnsOff' in mover && mover.turnsOff !== undefined;
    if (!isLongRoad(place) || turns) {
      const { course = mover.way } = this.stage['act']!;
      return band.lay(course, nose, Math.min(metres, course.length - nose)).object;
    }
    const road = roadAt(place);
    const own = asideOf(road.line, moment.at, pose);
    const lane = to === undefined ? undefined : laneAt(road, to, nose);
    const beside = lane === undefined ? 0 : own - lane.middle(nose);
    const at = (s: number): Pose => {
      const middle = lane?.middle(s) ?? own;
      return {
        ...road.line.at(s, middle + beside * (1 - smooth(nose, nose + over, s))),
        steer: 0,
      };
    };
    const goes: Track = {
      at: (s) => ({ ...at(s), bend: 0 }),
      length: road.line.length,
    };
    return band.lay(goes, nose, metres + 3).object;
  }

  /** Hides what does not belong to a piece of the place, and makes the road users larger. */
  private leaveOut([x, y]: readonly [number, number], radius: number, cars: number): void {
    const { stage } = this;
    const place = stage['place']!.object;
    const { kind = 'crossing' } = stage['props']!.scene.place;
    const leaves = (part: THREE.Object3D): boolean => {
      // The trunks of a forest. What stands beside a long road belongs to it, and has one place.
      const isAlone = kind === 'countryRoad' || kind === 'motorway';
      let some = part instanceof THREE.InstancedMesh && !(isAlone && part.count === 1);
      part.traverse((each) => {
        const { material, geometry } = each as Partial<THREE.Mesh>;
        some ||= material instanceof THREE.MeshLambertMaterial;
        some ||= geometry instanceof THREE.CylinderGeometry;
      });
      return some;
    };
    // Last in a crossing are its gardens and its signs, and first on a country road its signs, which the piece has of its own.
    const own =
      kind === 'crossing'
        ? place.children.slice(-2)
        : place.children.slice(0, kind === 'countryRoad' ? 1 : 0);
    for (const part of place.children) part.visible = !own.includes(part) && !leaves(part);
    stage['actors']['glow'].points.visible = false;
    for (const { figure, mover, pose } of stage['byId'].values()) {
      const size = mover.size.front > 3 ? large : cars;
      figure.object.scale.setScalar(size);
      const out = Math.hypot(pose.x - x, pose.y - y) + (mover.size.front * size) / 2;
      figure.object.visible &&= out < radius + 1;
    }
    for (const one of stage['walkers'].object.children) {
      one.scale.setScalar(cars);
      one.visible &&= Math.hypot(one.position.x - x, one.position.y - y) < radius - 0.6;
    }
  }

  /** Does something with only `more` and the light in the scene. */
  private studio<Made>(more: THREE.Object3D, does: () => Made): Made {
    const scene = this.stage['scene'];
    return this.alone(more, () => {
      for (const part of scene.children) {
        part.visible = part === more || part instanceof THREE.Light;
      }
      return does();
    });
  }

  /** Does something with `more` in the scene and nothing far away, and then everything is as it was. */
  private alone<Made>(more: THREE.Object3D, does: () => Made): Made {
    const scene = this.stage['scene'];
    const renderer = this.stage['renderer'];
    const { fog, background } = scene;
    const [size, ratio] = [renderer.getSize(new THREE.Vector2()), renderer.getPixelRatio()];
    const were = new Map<THREE.Object3D, readonly [visible: boolean, scale: number]>();
    scene.traverse((part) => were.set(part, [part.visible, part.scale.x]));
    // The sky and the forest at the edge of the world.
    for (const part of scene.children) {
      const { material } = part as Partial<THREE.Mesh>;
      if (material instanceof THREE.ShaderMaterial) part.visible = false;
    }
    scene.fog = null;
    scene.add(more);
    renderer.shadowMap.needsUpdate = true;
    const made = does();
    scene.remove(more);
    for (const [part, [visible, scale]] of were) {
      part.visible = visible;
      if (part.scale.x !== scale) part.scale.setScalar(scale);
    }
    Object.assign(scene, { fog, background });
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.x, size.y, false);
    renderer.shadowMap.needsUpdate = true;
    return made;
  }

  /** A lens without perspective, so that every world is seen in the same way. */
  private lens(
    half: number,
    up: number,
    turn: number,
    [x, y]: readonly [number, number],
    z = 0,
  ): THREE.OrthographicCamera {
    const lens = new THREE.OrthographicCamera(-half, half, up, -up, 1, 400);
    lens.up.set(0, 0, 1);
    const [flat, high] = [150 * Math.cos(tilt), 150 * Math.sin(tilt)];
    lens.position.set(x + Math.sin(turn) * flat, y - Math.cos(turn) * flat, z + high);
    lens.lookAt(x, y, z);
    return lens;
  }

  /**
   * What the lens sees with nothing behind it, so that the page shines through.
   * It is drawn on black and on white, because that says how thick a leaf's edge
   * is, and some times with the points a little beside, which makes it soft.
   */
  private cutOut(
    lens: THREE.OrthographicCamera,
    wide: number,
    high: number,
    raise = 0,
  ): CanvasRenderingContext2D {
    const [renderer, scene] = [this.stage['renderer'], this.stage['scene']];
    renderer.setPixelRatio(1);
    renderer.setSize(wide, high, false);
    const grounds = ['#000000', '#ffffff'].map((colour) => ({
      colour: new THREE.Color(colour),
      pen: paper(wide, high),
    }));
    for (let time = 0; time < 16; time += 1) {
      const [right, down] = [spread(time + 1, 2) - 0.5, spread(time + 1, 3) - 0.5];
      lens.setViewOffset(wide, high, right, down + raise, wide, high);
      for (const { colour, pen } of grounds) {
        scene.background = colour;
        renderer.render(scene, lens);
        pen.globalAlpha = 1 / (time + 1);
        pen.drawImage(renderer.domElement, 0, 0);
      }
    }
    const [dark, light] = grounds.map(({ pen }) => pen.getImageData(0, 0, wide, high).data);
    const made = paper(wide, high);
    const cut = made.createImageData(wide, high);
    for (let point = 0; point < cut.data.length; point += 4) {
      const of = (colour: number): number => light![point + colour]! - dark![point + colour]!;
      const thick = Math.min(255, 255 - (of(0) + of(1) + of(2)) / 3);
      if (thick < 2) continue;
      for (const colour of [0, 1, 2]) {
        cut.data[point + colour] = Math.min(255, (dark![point + colour]! * 255) / thick);
      }
      cut.data[point + 3] = thick;
    }
    made.putImageData(cut, 0, 0);
    return made;
  }

  /** The world over its own soft shadow on the page, as it floats there. */
  private withShadow(cut: CanvasRenderingContext2D, scale: number, radius: number): string {
    const { wide, high } = picture;
    const page = paper(wide, high);
    const lowest = (raised * -wide) / scale + radius * 0.55 * Math.cos(tilt) + 0.4;
    page.filter = `blur(${String(scale * 1.6)}px)`;
    page.fillStyle = 'rgba(30, 42, 59, 0.2)';
    page.beginPath();
    const across = radius * 0.74 * scale;
    page.ellipse(wide / 2, high / 2 + lowest * scale, across, across * 0.38, 0, 0, 2 * Math.PI);
    page.fill();
    page.filter = 'none';
    page.drawImage(cut.canvas, 0, 0);
    // The leaves of many trees take much more room than a street, and look the same with less.
    const drawn = page.canvas.toDataURL('image/webp', 0.84);
    return drawn.length < mostLetters ? drawn : page.canvas.toDataURL('image/webp', 0.72);
  }
}
