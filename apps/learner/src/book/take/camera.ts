// How the picture of a lesson goes from one thing to the next (D-242): in one soft glide
// that the finger does not drive, so that it never jerks and never rests half way, and
// while one reads it stands still. Everything is reckoned before the glide begins, and the
// phone's own drawing runs it.
import type { Frame, Shot, Take, TakeSet } from './take';

/** Where the camera looks: the point of the place in the middle of the picture, from 0 to 1, and how close. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** The window that one sees a place through, in dp. */
export interface Sight {
  readonly width: number;
  readonly height: number;
  /** Between them nothing lies over the picture: the bar is above, and below it melts into the page. */
  readonly top: number;
  readonly foot: number;
}

/** How much of something one sees at some shares of a glide, from its beginning, 0, to its end, 1. */
export interface Track {
  readonly at: readonly number[];
  readonly value: readonly number[];
}

/** A place with its pictures through a glide. The higher its level, the nearer it lies to the reader. */
export interface Layer {
  readonly set: string;
  readonly level: number;
  readonly on: Track;
  /** The way of its camera, at even shares of the glide. */
  readonly poses: readonly Pose[];
  readonly pictures: readonly {
    readonly name: string;
    readonly level: number;
    readonly on: Track;
  }[];
}

/** The height of every picture of a place by its width. */
export const tall = 1.25;
/** How much of the width is left beside what must be in sight, together. */
const beside = 0.06;
/** How close a new place is when it comes, and the last one when it goes, against where they rest. */
/** When in a glide to another place one no longer sees the place before. */
export const gone = 0.5;
const push = { comes: 0.96, goes: 1.04 } as const;
const samples = 24;

/** Where the camera stands to have a part of a place in sight, as large as there is room for. */
export function poseOf([x0, y0, x1, y1]: Frame, { width, height, top, foot }: Sight): Pose {
  // The whole place always covers the window from side to side.
  const zoom = Math.max(
    1,
    Math.min((1 - beside) / (x1 - x0), (foot - top) / ((y1 - y0) * tall * width)),
  );
  const lower = (top + foot - height) / 2;
  // Nor does one ever see past the side of the place.
  const side = 0.5 / zoom;
  return {
    x: Math.min(Math.max((x0 + x1) / 2, side), 1 - side),
    y: (y0 + y1) / 2 - lower / (tall * width * zoom),
    zoom,
  };
}

const between = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Off and to rest as softly as a camera on rails, from 0 to 1. */
export const soft = (share: number): number => {
  const s = Math.min(Math.max(share, 0), 1);
  return s * s * s * (s * (6 * s - 15) + 10);
};

/** Where the camera is on its way: a way closer goes towards one point of the picture, as a real one does. */
export function poseBetween(from: Pose, to: Pose, share: number): Pose {
  const closer = Math.log(to.zoom / from.zoom);
  const zoom = from.zoom * Math.exp(closer * share);
  const way =
    Math.abs(closer) < 0.05 ? share : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / to.zoom);
  return { x: between(from.x, to.x, way), y: between(from.y, to.y, way), zoom };
}

/** How long a glide takes, in milliseconds: longer the farther the camera goes, and never in a hurry. */
export function lengthOf(from: Shot, to: Shot, sight: Sight): number {
  if (from.set !== to.set) return 900;
  const [a, b] = [poseOf(from.sees, sight), poseOf(to.sees, sight)];
  const far = Math.abs(Math.log(b.zoom / a.zoom)) + Math.hypot(b.x - a.x, b.y - a.y) * a.zoom;
  if (far === 0 && from.picture === to.picture) return 0;
  return Math.round(between(480, 1400, Math.min(far / 0.9, 1)));
}

const stays = (much: number): Track => ({ at: [0, 1], value: [much, much] });
const goes = (from: number, to: number, begins: number, ends: number): Track => {
  const at = Array.from({ length: 9 }, (_, i) => between(begins, ends, i / 8));
  const value = at.map((_, i) => between(from, to, i / 8));
  return {
    at: [...(begins > 0 ? [0] : []), ...at, ...(ends < 1 ? [1] : [])],
    value: [...(begins > 0 ? [from] : []), ...value, ...(ends < 1 ? [to] : [])],
  };
};

/** How each picture of a place comes and goes as the camera goes from one of them to another. */
function picturesOf(
  { pictures, base }: TakeSet,
  names: readonly string[],
  from: string,
  to: string,
): Layer['pictures'] {
  const isWhole = (name: string) => pictures[name]?.frame === undefined;
  return names.map((name) => {
    // The whole place lies under the others all the time.
    if (name === base) return { name, level: 0, on: stays(1) };
    if (name !== from && name !== to) return { name, level: 1, on: stays(0) };
    if (from === to) return { name, level: 2, on: stays(1) };
    if (name === to)
      return isWhole(name)
        ? { name, level: 3, on: goes(0, 1, 0, 0.9) }
        : { name, level: 3, on: goes(0, 1, from === base ? 0.15 : 0.35, 1) };
    // What comes covers it, or else it leaves the whole place in sight before that one is there.
    const isCovered = to !== base && isWhole(to);
    return { name, level: 2, on: isCovered ? stays(1) : goes(1, 0, 0, to === base ? 0.9 : 0.6) };
  });
}

/**
 * What one sees through a glide from one shot to another. At its beginning that is just the
 * first one, and at its end just the other, so that one glide can follow the other.
 *
 * @param names the pictures of each place that the phone holds, also those that wait for their turn.
 */
export function layersOf(
  take: Take,
  names: Readonly<Record<string, readonly string[]>>,
  from: Shot,
  to: Shot,
  sight: Sight,
): readonly Layer[] {
  const [first, last] = [poseOf(from.sees, sight), poseOf(to.sees, sight)];
  const way = (a: Pose, b: Pose) =>
    Array.from({ length: samples + 1 }, (_, i) => poseBetween(a, b, i / samples));
  const closer = (pose: Pose, by: number): Pose => ({ ...pose, zoom: pose.zoom * by });
  return Object.entries(names).flatMap(([set, wanted]): Layer[] => {
    const place = take.sets[set];
    if (place === undefined) return [];
    const [isFrom, isTo] = [set === from.set, set === to.set];
    const pictures = picturesOf(
      place,
      wanted,
      isFrom ? from.picture : to.picture,
      isTo ? to.picture : from.picture,
    );
    if (isFrom && isTo) return [{ set, level: 2, on: stays(1), poses: way(first, last), pictures }];
    if (isTo)
      return [
        {
          set,
          level: 2,
          on: goes(0, 1, 0.42, 1),
          poses: way(closer(last, push.comes), last),
          pictures,
        },
      ];
    if (isFrom)
      return [
        {
          set,
          level: 1,
          // Two places never lie over each other: the one goes before the other comes.
          on: goes(1, 0, 0, gone),
          poses: way(first, closer(first, push.goes)),
          pictures,
        },
      ];
    return [{ set, level: 0, on: stays(0), poses: [last, last], pictures }];
  });
}

/** What a track is at a share of a glide. */
export function valueAt({ at, value }: Track, share: number): number {
  const after = at.findIndex((each) => each >= share);
  if (after === -1) return value.at(-1) ?? 0;
  if (after === 0) return value[0] ?? 0;
  const [from = 0, to = 0] = [at[after - 1], at[after]];
  return between(value[after - 1] ?? 0, value[after] ?? 0, (share - from) / (to - from));
}
