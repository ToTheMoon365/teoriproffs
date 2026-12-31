// What one sees of the pictures of a lesson on the way from one shot to the next (D-242).
// One number says how far it has come: 0 at the first shot, 1 at the one after it, and so
// on. What each picture and the camera do follows from that number alone. So the way can
// turn back at any point, and nothing is drawn anew for it: the phone's own drawing runs it.
import type { Frame, Shot, Take } from './take';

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

/** What something is at some points of the way, and in a straight line between them. */
export interface Track {
  readonly at: readonly number[];
  readonly value: readonly number[];
}

/** One thing in a pile: the next one comes over it, and only then it goes. */
interface Piled {
  readonly key: string;
  /** How much of it one sees, from 0 to 1. */
  readonly on: Track;
}

/** A picture of a place. One that shows just a part of the place has the whole of it below. */
export interface Card extends Piled {
  readonly pictures: readonly string[];
}

/** The shots in one place that follow each other. One camera sees them all. */
export interface Stay extends Piled {
  readonly set: string;
  readonly cards: readonly Card[];
  /** The way of the camera, in dp from the middle of the window, and how close it is. */
  readonly camera: { readonly x: Track; readonly y: Track; readonly zoom: Track };
}

/** The height of every picture of a place by its width. */
export const tall = 1.25;
/** How much of the width is left beside what must be in sight, together. */
const beside = 0.06;
/**
 * How much there is of a picture whose turn is the next one. Nobody sees it, but the phone
 * has drawn it once before it comes, and does not stop for that in the middle of a scroll.
 */
const ready = 0.004;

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

/** How far the camera goes from one shot to the next, against the width of the window. In a new place it stands at once. */
export function farBetween(from: Shot, to: Shot, sight: Sight): number {
  if (from.set !== to.set) return 0;
  const [a, b] = [poseOf(from.sees, sight), poseOf(to.sees, sight)];
  return Math.abs(Math.log(b.zoom / a.zoom)) + Math.hypot(b.x - a.x, b.y - a.y) * a.zoom;
}

/** One sees it from the turn to its first shot until what comes after its last one lies over it. */
function pile(first: number, last: number, { comes, goes }: { comes: boolean; goes: boolean }) {
  const points: (readonly [at: number, value: number])[] = [
    ...(comes && first > 1 ? [[first - 1.01, 0] as const] : []),
    ...(comes ? [[first - 1, ready] as const] : []),
    [first, 1],
    ...(goes ? [[last + 0.99, 1] as const, [last + 1, 0] as const] : [[last + 1, 1] as const]),
  ];
  return { at: points.map(([at]) => at), value: points.map(([, value]) => value) };
}

/** The lists of what follows each other and is the same thing. */
function groupsOf<T>(all: readonly T[], same: (a: T, b: T) => boolean) {
  const starts = all.flatMap((each, i) => {
    const before = all[i - 1];
    return before !== undefined && same(before, each) ? [] : [i];
  });
  return starts.map((first, i) => ({ first, last: (starts[i + 1] ?? all.length) - 1 }));
}

/** The pile of what one sees through some shots, the lowest first. */
export function pileOf(take: Take, shots: readonly Shot[], sight: Sight): readonly Stay[] {
  const { width } = sight;
  /** Each key by how often it has come before, so that a picture that comes back has one of its own. */
  const times = new Map<string, number>();
  const keyOf = (name: string) => {
    const time = (times.get(name) ?? 0) + 1;
    times.set(name, time);
    return `${name} ${String(time)}`;
  };
  return groupsOf(shots, (a, b) => a.set === b.set).flatMap(({ first, last }): Stay[] => {
    const inside = shots.slice(first, last + 1);
    const { set = '' } = shots[first] ?? {};
    const place = take.sets[set];
    if (place === undefined) return [];
    const poses = inside.map(({ sees }) => poseOf(sees, sight));
    const camera = (of: (pose: Pose) => number): Track => ({
      at: poses.map((_pose, i) => first + i),
      value: poses.map(of),
    });
    const groups = groupsOf(inside, (a, b) => a.picture === b.picture);
    return [
      {
        key: keyOf(set),
        set,
        on: pile(first, last, { comes: first > 0, goes: last < shots.length - 1 }),
        camera: {
          x: camera(({ x, zoom }) => (0.5 - x) * width * zoom),
          y: camera(({ y, zoom }) => (0.5 - y) * width * tall * zoom),
          zoom: camera(({ zoom }) => zoom),
        },
        cards: groups.map((group, i) => {
          const { picture = '' } = inside[group.first] ?? {};
          const isPart = place.pictures[picture]?.frame !== undefined;
          return {
            key: keyOf(`${set}/${picture}`),
            pictures: isPart ? [place.base, picture] : [picture],
            on: pile(first + group.first, first + group.last, {
              comes: i > 0,
              goes: i < groups.length - 1,
            }),
          };
        }),
      },
    ];
  });
}

/** What a track is at a point of the way. */
export function valueAt({ at, value }: Track, point: number): number {
  const after = at.findIndex((each) => each >= point);
  if (after === -1) return value.at(-1) ?? 0;
  if (after === 0) return value[0] ?? 0;
  const [from = 0, to = 0] = [at[after - 1], at[after]];
  const [before = 0, then = 0] = [value[after - 1], value[after]];
  return before + ((then - before) * (point - from)) / (to - from);
}
