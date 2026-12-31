// How the signs of Vägmärken stand along the road (S18, WP-258). The learner
// stands at the kerb and learns one sign at a time, the one straight in front.
// Only the next one on each side shows with it, far away, small and faint, so
// that the eye stays with the one in front. A finger draws the row past, and
// every sign comes forward, faces the learner and goes away again.
//
// Everything here is a number that follows how far a sign is from the one in
// front, in signs, so that the phone moves the row by itself (the native
// driver), and nothing in 3D runs behind it.
import type { StoredRoadSign } from '@teoriproffs/local-store';

/** A metre at the sign in front, in dp on a stage of size 1. The stage is drawn for a phone of 393 dp. */
export const metre = 238;
/** In metres: how far the eyes are from the sign in front, how high they are over the ground, and how high the middle of a sign is. */
const eyes = { away: 5, high: 1.38 } as const;
const middle = 1;

/** How far the eyes are from the plate of a sign, in dp, which gives it its perspective as it turns. */
export const eyesAway = eyes.away * metre;
/** The room of the stage over the foot of the sign in front and under it, in dp. */
export const stage = { over: 366, under: 18, width: 393 } as const;

/** From 0 to 1 while `at` goes from `from` to `to`, without a corner at either end. */
export function eased(from: number, to: number, at: number): number {
  const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

/** How a sign stands. */
interface Standing {
  /** How far to the side its foot is, and how far down from that of the sign in front, in dp. */
  x: number;
  y: number;
  /** How large it is against the sign in front. */
  size: number;
  /** How far it has turned, in radians. */
  turn: number;
  /** How much shows of it. */
  shown: number;
  /** How much it is the sign in front, from 1 there to 0 one sign away. */
  front: number;
}

/** The next sign on each side: how large it is against the one in front, how far to the side in dp, how much shows of it, and how far it has turned, in radians. */
const next = { size: 0.42, x: 206, shown: 0.4, turn: 0.5 } as const;

/** How far to the side the next sign is, in dp on a stage of size 1. A finger draws it as far to the front. */
export const apart = next.x;

/** How a sign stands that is `far` signs after the one in front, or before it when that is under 0. */
export function standing(far: number): Standing {
  const off = Math.abs(far);
  const side = Math.sign(far);
  // Soft at the front, where a sign goes from coming forward to going away.
  const back = (Math.sqrt(off * off + 0.05) - 0.2236) / 0.8011;
  const size = 1 / (1 + (1 / next.size - 1) * back);
  const front = 1 - eased(0, 1, off);
  return {
    x: side * next.x * off ** 0.94,
    y: -eyes.high * (1 - size) * metre,
    size,
    turn: side * next.turn * Math.min(1, off) ** 0.9,
    // The one after the next is out of sight.
    shown: (next.shown + (1 - next.shown) * front) * (1 - eased(1.1, 1.7, off)),
    front,
  };
}

/** The places where the phone knows how a sign stands, from the second one before the front to the second one after it. */
const reach = 2;
const steps = 12;
const places = Array.from({ length: 2 * reach * steps + 1 }, (_, place) => place / steps - reach);

/** What the phone needs to follow a number that goes with how far a sign is from the front. */
export interface Way<Value> {
  inputRange: number[];
  outputRange: Value[];
  extrapolate: 'clamp';
}

function way<Value>(of: (stands: Standing, far: number) => Value): Way<Value> {
  return {
    inputRange: [...places],
    outputRange: places.map((far) => of(standing(far), far)),
    extrapolate: 'clamp',
  };
}

/** Every number of a sign on a stage of a size. They are the same for all signs. */
export function waysOf(size: number) {
  return {
    x: way(({ x }) => x * size),
    y: way(({ y }) => y * size),
    size: way((stands) => stands.size),
    turn: way(({ turn }) => turn),
    shown: way(({ shown }) => shown),
    front: way(({ front }) => front),
    /** The others wait this far out to the sides before they come in. */
    out: way(({ front }, far) => Math.sign(far) * (1 - front) * 0.6 * metre * size),
    /** The words of the sign in front, which go before the next ones come. */
    words: way((_, far) => 1 - eased(0.12, 0.46, Math.abs(far))),
    /** The nearer a sign, the more it lies over the others. */
    over: way((_, far) => Math.max(0, 3 - Math.abs(far))),
  };
}

/** What stands on the ground by itself: a piece of the road, which leans back, or a police officer. Every other sign is on a post. */
type Kind = 'post' | 'leans' | 'stands';

/** A sign on its post, or on the ground, in dp on a stage of size 1. */
export interface Plate {
  kind: Kind;
  width: number;
  height: number;
  /** How high over the ground its middle is, and how high its post goes: just under the edge of the plate, through which it would show on a faint sign. */
  middle: number;
  post: number;
}

/** How far a piece of the road leans back, in radians. */
export const lean = 0.72;

/** How large a sign is for its shape, so that a wide plate and a high one are both easy to see. */
export function plateOf(
  { category, code }: Pick<StoredRoadSign, 'category' | 'code'>,
  aspect: number,
): Plate {
  const kind: Kind =
    category === 'road-markings'
      ? 'leans'
      : category === 'signals' && /^[PV]/u.test(code)
        ? 'stands'
        : 'post';
  const wide =
    kind === 'stands'
      ? Math.min(1.05, 1.42 * aspect)
      : kind === 'leans'
        ? aspect > 1.3
          ? 1.42
          : 1.12 * Math.min(1, aspect)
        : aspect > 1.3
          ? Math.min(1.12, 0.62 * aspect)
          : aspect < 0.75
            ? 1.02 * aspect
            : 0.92 * Math.sqrt(Math.min(1, aspect));
  const high = wide / aspect;
  const at =
    kind === 'post'
      ? middle + (high > 1 ? 0.03 : 0)
      : kind === 'stands'
        ? high / 2
        : (high / 2) * Math.cos(lean) + 0.03;
  return {
    kind,
    width: wide * metre,
    height: high * metre,
    middle: at * metre,
    post: kind === 'post' ? (at - high / 2) * metre + 8 : 0,
  };
}

/** The post of a sign and the shadow at its foot, in dp: the picture of the shadow, and where in it the foot is. */
export const post = 13.8;
export const shade = { width: 220, height: 92, x: 46, y: 72 } as const;

/**
 * The ground under the signs is one picture of contour lines that lies on it.
 * The phone tilts it round the foot of the sign in front, and draws it along
 * as the row goes past. After five signs the lines begin again.
 */
const tilt = Math.acos(eyes.high / eyes.away);
export const ground = {
  tilt,
  eyes: eyesAway * Math.sin(tilt),
  /** How far it goes from one sign to the next, as the signs do, and how far until it begins again. */
  stride: 219,
  period: 5 * 219,
  /** The picture, and where in it the foot of the sign in front is as the row begins. */
  picture: { width: 1955, height: 1150, x: 430, y: 1000 },
} as const;

/**
 * The sign on Home as it lands on the page: turned a little away, and with a
 * post that ends this far over the ground, in dp, until it grows down to it.
 * Its small picture on Home fills a square there, whose side is this long, and
 * whose middle is this far to the right of that of the plate and under it.
 */
export const landing = {
  turn: -0.3,
  short: 0.27 * metre,
  square: { side: 305, x: 3.5, y: 47.6 },
} as const;

/** How a sign turns round on its post, from 0 to 1: away with its face, and then the other sign that is on its back towards the learner. */
export const turning = {
  steps: 24,
  /** How far the one in front has turned at `share`, in radians, until it is seen from its edge. */
  leaving: (share: number) => (Math.PI / 2) * Math.min(1, 2 * share) ** 1.6,
  /** How far the one behind has left to turn. */
  coming: (share: number) => (-Math.PI / 2) * Math.min(1, 2 - 2 * share) ** 1.6,
} as const;
