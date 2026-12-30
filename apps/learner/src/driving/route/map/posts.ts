// The signs of a drive on their posts beside the way (EP-024), as they stand
// along a real road. They grow as the car comes near, and the one that it passes
// stands out, with a ring on the way where it was.
import type { Map as MapView } from 'maplibre-gl';
import * as THREE from 'three';

import type { Track as Way } from '../../../simulator/world/round/track';

import { metresOfDp, radians, type Ground } from './ground';
import { plateOf } from './pictures';
import { spotOf, standOf, type Stand } from './stand';
import type { Degrees, LaneRoad, RingRoad, TrackStop } from './track';

/** In dp: how high a post is and how wide, how large a sign is on it, and how far from the middle of the way it stands. */
const sizes = { post: 34, wide: 2.6, sign: 46, aside: 20, ring: 40 };
/** How far ahead of the car the signs stand up, and how far behind it they are gone, in dp. */
const seen = { ahead: 1900, whole: 1300, behind: 900 };
/** How near the car the sign that it passes stands out, in dp before and after it, and by how much it grows. That of a roundabout does so when the car drives in, for it goes slowly there. */
const near = { before: 120, after: 46, grows: 1.5, atRing: { before: 14, after: 76 } };
/** The post of a sign on a small island is shorter, so that the sign hides no car behind it: how far it is to the edge of the island, in metres, where the post is as short as it gets and where it has all of its length. */
const low = { from: 4.8, to: 7.4, post: 0.25 };
/** One sees through a sign that the car is behind: from how many dp between it and the middle of the car, down to how many, and how much of the sign is left then. */
const clears = { from: 30, to: 8, left: 0.2 };
/** From how far up the signs have no room on the ground, as the zoom of the map. */
const room = { none: 13.7, all: 14.7 };
/** How the sign grows: as a spring that swings once. */
const spring = { pulls: 190, holds: 17 };
/** For how long the ring goes out over the way, in seconds. */
const rings = 0.9;

interface Post {
  readonly stop: TrackStop;
  /** Where it stands, in metres from the middle of the ground, and how much of its post it has. */
  readonly at: Stand;
  readonly tall: number;
  readonly stands: THREE.Group;
  readonly plate: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** How large its sign is beside the others, and how fast that changes. */
  size: number;
  grows: number;
  /** Where its sign is in the picture, in dp from the top left corner, and how large. */
  spot?: readonly [x: number, y: number, size: number];
}

export class Posts {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.Camera();
  /** Whether one sees the signs, from 0 to 1. */
  shows = 0;
  private all: readonly Post[] = [];
  private ground: Ground | undefined;
  private far = 0;
  /** Where the car is on the ground. */
  private carAt: (far: number) => readonly [x: number, y: number] = () => [0, 0];
  private passes: Post | undefined;
  private readonly ring = ringOf();
  private rung = rings;
  private readonly textures = new Map<string, Promise<THREE.Texture>>();
  private asked = 0;

  constructor() {
    this.scene.add(this.ring);
  }

  /** Sets up the signs of a drive, or of one kind on it. */
  async sets(
    stops: readonly TrackStop[],
    way: Way,
    asphalt: { readonly lanes: readonly LaneRoad[]; readonly rings: readonly RingRoad[] },
    ground: Ground,
    placeOf: (x: number, y: number) => Degrees,
  ): Promise<void> {
    const asked = (this.asked += 1);
    const textures = await Promise.all(stops.map((stop) => this.textureOf(stop)));
    if (asked !== this.asked) return;
    for (const { stands } of this.all) this.scene.remove(stands);
    this.passes = undefined;
    this.ground = ground;
    this.carAt = (far) => {
      const { x, y } = way.spot(far);
      return ground.spot(placeOf(x, y));
    };
    this.all = stops.map((stop, i) => {
      const at = standOf(stop, way, asphalt);
      const tall = low.post + (1 - low.post) * part(at.island ?? low.to, low.from, low.to);
      const sign = signOf(textures[i]!, tall);
      this.scene.add(sign.stands);
      return {
        ...{ stop, ...sign, tall, size: 1, grows: 0 },
        at: { ...at, from: ground.spot(placeOf(...at.from)) },
      };
    });
  }

  private async textureOf({ picture, practise }: TrackStop): Promise<THREE.Texture> {
    const name = `${picture}-${String(practise)}`;
    const before = this.textures.get(name);
    if (before !== undefined) return before;
    const made = plateOf(picture, practise).then((paper) => {
      const texture = new THREE.CanvasTexture(paper);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.premultiplyAlpha = true;
      texture.anisotropy = 4;
      return texture;
    });
    this.textures.set(name, made);
    return made;
  }

  /** The car has come so far, in metres. Says whether something still moves. */
  moves(far: number, passed: number, dp: number): boolean {
    this.far = far;
    const away = ({ at }: Post) => (at.along - far) / dp;
    const isNear = (post: Post) => {
      const { before, after } = post.at.island === undefined ? near : near.atRing;
      return away(post) < before && away(post) > -after;
    };
    const [next] = this.all
      .filter((post) => post.stop.tells && isNear(post))
      .sort((one, other) => Math.abs(away(one)) - Math.abs(away(other)));
    if (next !== this.passes) {
      this.passes = next;
      if (next !== undefined) this.rung = 0;
    }
    this.rung = Math.min(this.rung + passed, rings);
    let still = this.rung >= rings;
    for (const post of this.all) {
      const goal = post === this.passes ? near.grows : 1;
      // Small steps, so that the spring is the same on every phone.
      for (let left = passed; left > 0; left -= 0.008) {
        const time = Math.min(left, 0.008);
        post.grows += ((goal - post.size) * spring.pulls - post.grows * spring.holds) * time;
        post.size += post.grows * time;
      }
      if (Math.abs(goal - post.size) > 0.004 || Math.abs(post.grows) > 0.02) still = false;
    }
    return !still;
  }

  /** The camera of the map, and every sign upright before it. */
  looks(map: MapView, earthToPicture: ArrayLike<number>): boolean {
    const { ground, camera, ring } = this;
    const zoom = map.getZoom();
    const has = this.shows * part(zoom, room.none, room.all);
    if (ground === undefined || has <= 0) return false;
    const dp = metresOfDp(map, ground.at[1]);
    const [turn, tilt] = [radians(map.getBearing()), radians(map.getPitch())];
    const whole = new THREE.Matrix4().fromArray(ground.whole(earthToPicture));
    camera.projectionMatrix.copy(whole);
    camera.projectionMatrixInverse.copy(whole).invert();
    const { clientWidth, clientHeight } = map.getCanvas();
    /** Where something is in the picture, in dp from its top left corner, and how far away. */
    const seenAt = (x: number, y: number, up: number) => {
      const { x: east, y: north, w } = new THREE.Vector4(x, y, up, 1).applyMatrix4(whole);
      return {
        x: ((east / w + 1) / 2) * clientWidth,
        y: ((1 - north / w) / 2) * clientHeight,
        away: w,
      };
    };
    const car = seenAt(...this.carAt(this.far), 0);
    for (const post of this.all) {
      const away = (post.at.along - this.far) / dp;
      const stands =
        has * part(-away, -seen.ahead, -seen.whole) * part(away, -seen.behind, -seen.behind + 200);
      post.stands.visible = stands > 0.01;
      delete post.spot;
      if (!post.stands.visible) continue;
      const [x, y] = spotOf(post.at, sizes.aside * dp);
      const size = stands * post.size * dp;
      post.stands.position.set(x, y, 0);
      post.stands.rotation.z = -turn;
      post.stands.scale.setScalar(size);
      post.plate.rotation.x = tilt;
      const top = seenAt(x, y, middleOf(post.tall) * size);
      const wide = (sizes.sign / 2) * post.size;
      const isBehind = car.away > seenAt(x, y, 0).away;
      const between = Math.hypot(car.x - top.x, car.y - top.y) - wide;
      post.plate.material.opacity = isBehind
        ? clears.left + (1 - clears.left) * part(between, clears.to, clears.from)
        : 1;
      if (top.away > 0) post.spot = [top.x, top.y, wide];
    }
    const { passes, rung } = this;
    ring.visible = passes !== undefined && rung < rings;
    if (passes !== undefined && ring.visible) {
      const share = rung / rings;
      ring.position.set(...passes.at.from, 0);
      ring.scale.setScalar(sizes.ring * dp * (0.25 + 0.75 * (1 - (1 - share) ** 3)));
      ring.material.opacity = (1 - share) ** 1.5 * 0.9 * has;
      ring.material.color.set(passes.stop.practise ? '#e0730f' : '#ffffff');
    }
    return true;
  }

  /** The sign that a finger met, by its number. */
  hit(x: number, y: number): number | undefined {
    const [first] = this.all
      .flatMap(({ stop, spot }) => {
        if (spot === undefined) return [];
        const away = Math.hypot(spot[0] - x, spot[1] - y);
        return away < Math.max(spot[2], 22) ? [{ id: stop.id, away }] : [];
      })
      .sort((one, other) => one.away - other.away);
    return first?.id;
  }
}

/** How far a value has come from one number to another, from 0 to 1, softly. */
function part(value: number, from: number, to: number): number {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
}

const post = new THREE.PlaneGeometry(sizes.wide, sizes.post)
  .rotateX(Math.PI / 2)
  .translate(0, 0, sizes.post / 2);
const sign = new THREE.PlaneGeometry(sizes.sign, sizes.sign);
const dark = new THREE.CircleGeometry(6, 20);
const flat = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false } as const;
const steel = new THREE.MeshBasicMaterial({ color: '#7d8896', side: THREE.DoubleSide, ...flat });
const shade = new THREE.MeshBasicMaterial({ color: '#0e1c34', opacity: 0.24, ...flat });

/** How high over the ground the middle of a sign is, on a post of which so much is left. */
const middleOf = (tall: number) => sizes.post * tall + sizes.sign / 2 - 2;

/** A sign on so much of its post, one dp a metre, with its foot at the origin. */
function signOf(texture: THREE.Texture, tall: number): Pick<Post, 'stands' | 'plate'> {
  const stands = new THREE.Group();
  const plate = new THREE.Mesh(
    sign,
    new THREE.MeshBasicMaterial({ map: texture, premultipliedAlpha: true, ...flat }),
  );
  const foot = new THREE.Mesh(dark, shade);
  const stem = new THREE.Mesh(post, steel);
  stem.scale.z = tall;
  plate.position.z = middleOf(tall);
  stands.add(foot, stem, plate);
  stands.traverse((one) => {
    one.frustumCulled = false;
  });
  // A sign lies over its own post, and what is nearer over what is farther away.
  [foot, stem, plate].forEach((one, i) => {
    one.renderOrder = i;
  });
  return { stands, plate };
}

/** The ring that goes out over the way, one metre wide. */
function ringOf(): THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 56),
    new THREE.MeshBasicMaterial({ color: '#ffffff', ...flat }),
  );
  ring.frustumCulled = false;
  ring.renderOrder = -1;
  ring.visible = false;
  return ring;
}
