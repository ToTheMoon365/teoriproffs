// How large each road sign is on its post, or on the ground (S18, WP-258), so
// that a wide plate and a high one are both easy to see. The tool that draws
// the pictures of the signs reads it too.
import type { StoredRoadSign } from '@teoriproffs/local-store';

/** A metre at the sign in front, in dp on a stage of size 1. The stage is drawn for a phone of 393 dp. */
export const metre = 238;
/** In metres: how high the middle of a sign is. */
const middle = 1;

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

/** How large a sign is for its shape. */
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
