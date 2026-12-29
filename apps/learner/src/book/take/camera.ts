// How the picture of a lesson follows the text (D-242): where one is on the page says what
// one sees, so the finger moves the camera. Between two steps it goes to the next thing,
// and while one reads a step it comes a little closer. Everything is reckoned beforehand,
// as tracks along the scroll that the phone's own drawing follows.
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

/** The height of every picture of a place by its width. */
export const tall = 1.25;
/** How much of the width is left beside what must be in sight, together. */
const beside = 0.06;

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

/** What something is at some places of the scroll, in dp, and between them. */
export interface Track {
  readonly at: readonly number[];
  readonly value: readonly number[];
}

/** The way of the camera, as its pose at some places of the scroll. */
export interface Way {
  readonly at: readonly number[];
  readonly poses: readonly Pose[];
}

/** The picture turns to a shot between two places of the scroll. */
export interface Turn {
  readonly shot: Shot;
  readonly from: number;
  readonly to: number;
}

/** A place with its pictures along the scroll. The higher its level, the nearer it lies to the reader. */
export interface Layer {
  readonly set: string;
  readonly level: number;
  readonly on: Track;
  readonly camera: Way;
  readonly pictures: readonly {
    readonly name: string;
    readonly level: number;
    readonly on: Track;
  }[];
}

/** How much closer the camera comes while one reads a step, over so many dp of it. */
const drift = { closer: 1.045, over: 320 } as const;
/** How much it draws back on its way past something to something else as close, at the most. */
const drawsBack = 0.24;
/** How close a new place is when it comes, and the last one when it goes, against where they rest. */
const push = { comes: 0.93, goes: 1.09 } as const;
const samples = 12;

const between = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Off and to rest softly, from 0 to 1. */
export const soft = (share: number): number => {
  const s = Math.min(Math.max(share, 0), 1);
  return s * s * (3 - 2 * s);
};

/**
 * Where the camera is on its way from one pose to another. A way closer goes towards one
 * point of the screen, as a real one does, and a way past things as close draws back a little.
 */
export function poseBetween(from: Pose, to: Pose, share: number): Pose {
  const closer = Math.log(to.zoom / from.zoom);
  const far = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.zoom, to.zoom);
  const back = Math.min(drawsBack, far * 0.16) * Math.exp(-Math.abs(closer) * 2);
  const zoom = from.zoom * Math.exp(closer * share);
  const way =
    Math.abs(closer) < 0.05 ? share : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / to.zoom);
  return {
    x: between(from.x, to.x, way),
    y: between(from.y, to.y, way),
    zoom: zoom * (1 - back * Math.sin(Math.PI * share)),
  };
}

/** How much of something one sees along a turn, from its beginning, 0, to its end, 1. */
type Fade = readonly (readonly [share: number, much: number])[];

const fades = (from: number, to: number, begins: number, ends: number): Fade => [
  [0, from],
  ...Array.from({ length: 9 }, (_, i): [number, number] => [
    between(begins, ends, i / 8),
    between(from, to, soft(i / 8)),
  ]),
  [1, to],
];
const stays = (much: number): Fade => [
  [0, much],
  [1, much],
];
/** It is there at once, under what goes, or gone at last, under what has come. */
const atOnce: Fade = [
  [0, 0],
  [0, 1],
  [1, 1],
];
const atLast: Fade = [
  [0, 1],
  [1, 1],
  [1, 0],
];

/** What comes lies over what goes, and covers it, or else it lies under it and shows as that one goes. */
function covers(isNext: boolean, over: boolean, begins: number, ends: number): Fade {
  if (isNext) return over ? fades(0, 1, begins, ends) : atOnce;
  return over ? atLast : fades(1, 0, begins, ends);
}

/** Collects the places of a track, which only grow, as the phone needs them. */
class Places<Value> {
  readonly at: number[] = [];
  readonly values: Value[] = [];

  put(at: number, value: Value): void {
    const last = this.at.at(-1);
    this.at.push(last !== undefined && at <= last ? last + 0.25 : at);
    this.values.push(value);
  }
}

function trackOf(first: number, turns: readonly Turn[], fadeOf: (turn: number) => Fade): Track {
  const places = new Places<number>();
  places.put((turns[0]?.from ?? 0) - 1, first);
  turns.forEach(({ from, to }, i) => {
    for (const [share, much] of fadeOf(i)) places.put(between(from, to, share), much);
  });
  // A track needs two places, also when nothing changes on the page.
  places.put((places.at.at(-1) ?? 0) + 1, places.values.at(-1) ?? first);
  return { at: places.at, value: places.values };
}

interface PosedShot extends Shot {
  readonly pose: Pose;
}

/** The way of the camera in one place: from step to step, and a little closer in each. */
function cameraOf(
  set: string,
  shots: readonly PosedShot[],
  turns: readonly Turn[],
  ends: number,
  still: boolean,
): Way {
  const places = new Places<Pose>();
  shots.forEach((shot, i) => {
    const [comes, goes] = [turns[i - 1], turns[i]];
    const next = shots[i + 1];
    if (shot.set !== set) return;
    if (comes !== undefined && shots[i - 1]?.set !== set) {
      const from = { ...shot.pose, zoom: shot.pose.zoom * push.comes };
      for (let s = 0; s < samples; s += 1)
        places.put(
          between(comes.from, comes.to, s / samples),
          poseBetween(from, shot.pose, soft(s / samples)),
        );
    }
    const begins = comes?.to ?? Math.min(0, (goes?.from ?? 1) - 1);
    const rests = goes?.from ?? Math.max(ends, begins + 1);
    const closer = still ? 1 : between(1, drift.closer, Math.min((rests - begins) / drift.over, 1));
    const last = { ...shot.pose, zoom: shot.pose.zoom * closer };
    places.put(begins, shot.pose);
    places.put(rests, last);
    if (goes === undefined || next === undefined) return;
    const to = next.set === set ? next.pose : { ...last, zoom: last.zoom * push.goes };
    for (let s = 1; s < samples; s += 1)
      places.put(
        between(goes.from, goes.to, s / samples),
        poseBetween(last, to, soft(s / samples)),
      );
    if (next.set !== set) places.put(goes.to, to);
  });
  return { at: places.at, poses: places.values };
}

/** How each picture of a place comes and goes. The whole place lies under them all the time. */
function picturesOf(
  name: string,
  { pictures, base }: TakeSet,
  shots: readonly Shot[],
  turns: readonly Turn[],
): Layer['pictures'] {
  const seen = shots.flatMap(({ set, picture }) => (set === name ? [picture] : []));
  const names = [...new Set([base, ...seen])];
  const isWhole = (picture: string) => pictures[picture]?.frame === undefined;
  return names.map((picture, level) => {
    if (picture === base) return { name: picture, level, on: { at: [0, 1], value: [1, 1] } };
    let much = shots[0]?.set === name && shots[0].picture === picture ? 1 : 0;
    const first = much;
    const along = turns.map(({ shot }, i): Fade => {
      const before = shots[i];
      const was = much;
      if (shot.set !== name || before === undefined) return stays(was);
      const isNext = shot.picture === picture;
      much = isNext ? 1 : 0;
      if (before.set !== name) return isNext ? atOnce : stays(0);
      if (before.picture === shot.picture || (!isNext && before.picture !== picture))
        return stays(much);
      const other = isNext ? before.picture : shot.picture;
      if (isWhole(picture) && isWhole(other))
        return covers(isNext, isNext === level > names.indexOf(other), 0, 0.9);
      // A picture of a part goes before the next one comes, and the whole place shows between them.
      return isNext ? fades(0, 1, 0.4, 1) : fades(1, 0, 0, 0.6);
    });
    return { name: picture, level, on: trackOf(first, turns, (i) => along[i] ?? stays(first)) };
  });
}

/** Everything that one sees through a scene, along the scroll until the picture has left the page. */
export function layersOf(
  take: Take,
  first: Shot,
  turns: readonly Turn[],
  ends: number,
  sight: Sight,
  /** Whether the learner has asked for less motion: the camera then stands where it is. */
  still = false,
): readonly Layer[] {
  const shots = [first, ...turns.map(({ shot }) => shot)].map((shot) => ({
    ...shot,
    pose: poseOf(shot.sees, sight),
  }));
  const names = [...new Set(shots.map(({ set }) => set))];
  return names.flatMap((name, level) => {
    const set = take.sets[name];
    if (set === undefined) return [];
    const on = trackOf(first.set === name ? 1 : 0, turns, (i) => {
      const [from, to] = [shots[i]?.set ?? name, shots[i + 1]?.set ?? name];
      if (from === to || (from !== name && to !== name)) return stays(to === name ? 1 : 0);
      // Two places are never long in sight together.
      return covers(to === name, names.indexOf(to) > names.indexOf(from), 0.24, 0.76);
    });
    return [
      {
        set: name,
        level,
        on,
        camera: cameraOf(name, shots, turns, ends, still),
        pictures: picturesOf(name, set, shots, turns),
      },
    ];
  });
}

/** What a track is at a place of the scroll. */
export function valueAt({ at, value }: Track, place: number): number {
  const after = at.findIndex((each) => each >= place);
  if (after === -1) return value.at(-1) ?? 0;
  if (after === 0) return value[0] ?? 0;
  const [from = 0, to = 0] = [at[after - 1], at[after]];
  return between(value[after - 1] ?? 0, value[after] ?? 0, (place - from) / (to - from));
}
