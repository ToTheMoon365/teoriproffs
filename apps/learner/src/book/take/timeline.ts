// How the picture of a lesson moves (D-242): as one take with a camera that has a
// weight. Everything that moves in a step follows one clock, which the phone's own
// drawing runs, along tracks that are reckoned when the step begins. A step can begin
// in the middle of the one before, and goes on from what one sees then.

/** Where the camera looks: a point of the picture, from 0 to 1 from its top left corner, and how close. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** What something is at some moments of the clock, in milliseconds, and between them. */
export interface Track {
  readonly at: readonly number[];
  readonly value: readonly number[];
}

/** The way of the camera, as its pose at some moments. */
export interface Flight {
  readonly at: readonly number[];
  readonly poses: readonly Pose[];
}

/** For how long the camera goes to its next place, and how long it drifts on there, in milliseconds. */
export const times = { goes: 1100, drifts: 14_000 } as const;
/** How much closer it comes while it drifts, so that the picture never stands dead still. */
const drift = 1.045;
/** How much it draws back on its way past something to something else as close, at the most. */
const drawsBack = 0.3;
const samples = 36;

const between = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Off at once and a long way to rest, as something heavy that one gives a push: from 0 to 1. */
export function glide(share: number): number {
  const s = Math.min(Math.max(share, 0), 1);
  // A quick start that is still round, and an end that one never sees.
  const start = s * s * (3 - 2 * s);
  const end = 1 - (1 - s) ** 4;
  return between(start, end, 0.62);
}

const soft = (share: number): number => {
  const s = Math.min(Math.max(share, 0), 1);
  return s * s * (3 - 2 * s);
};

function placeOf(at: readonly number[], moment: number): readonly [number, number] {
  const after = at.findIndex((time) => time >= moment);
  if (after <= 0) return [after === 0 ? 0 : at.length - 1, 0];
  const [from = 0, to = 0] = [at[after - 1], at[after]];
  return [after - 1, (moment - from) / (to - from)];
}

export function valueAt({ at, value }: Track, moment: number): number {
  const [place, share] = placeOf(at, moment);
  const from = value[place] ?? 0;
  return between(from, value[place + 1] ?? from, share);
}

export function poseAt({ at, poses }: Flight, moment: number): Pose {
  const [place, share] = placeOf(at, moment);
  const from = poses[place] ?? { x: 0.5, y: 0.5, zoom: 1 };
  const to = poses[place + 1] ?? from;
  return {
    x: between(from.x, to.x, share),
    y: between(from.y, to.y, share),
    zoom: between(from.zoom, to.zoom, share),
  };
}

/** Something that stays as it is. */
export const rests = (value: number): Track => ({ at: [0, 1], value: [value, value] });

/** Something that goes softly from one value to another between two shares of the camera's way. */
export function goes(from: number, to: number, begins: number, ends: number): Track {
  if (from === to) return rests(to);
  const steps = 10;
  const at = Array.from({ length: steps + 1 }, (_, i) =>
    Math.round(between(begins, ends, i / steps) * times.goes),
  );
  const value = at.map((_, i) => between(from, to, soft(i / steps)));
  return begins > 0 ? { at: [0, ...at], value: [from, ...value] } : { at, value };
}

/**
 * The camera's way from one pose to another. A way closer goes towards one point of
 * the screen, as a real one does, and a way past things as close draws back a little.
 */
export function flightOf(from: Pose, to: Pose): Flight {
  const closer = Math.log(to.zoom / from.zoom);
  const far = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.zoom, to.zoom);
  const back = Math.min(drawsBack, far * 0.2) * Math.exp(-Math.abs(closer) * 2);
  const at: number[] = [];
  const poses: Pose[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const share = glide(i / samples);
    const zoom = from.zoom * Math.exp(closer * share);
    const way =
      Math.abs(closer) < 0.05 ? share : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / to.zoom);
    at.push(Math.round((i / samples) * times.goes));
    poses.push({
      x: between(from.x, to.x, way),
      y: between(from.y, to.y, way),
      zoom: zoom * (1 - back * Math.sin(Math.PI * share)),
    });
  }
  // The drift begins as slowly as the way ends.
  for (let i = 1; i <= 6; i += 1) {
    const share = i / 6;
    at.push(times.goes + Math.round(times.drifts * share));
    poses.push({ ...to, zoom: to.zoom * between(1, drift, soft(share)) });
  }
  return { at, poses };
}

/** A camera that stands still. */
export const stands = (pose: Pose): Flight => ({ at: [0, 1], poses: [pose, pose] });
