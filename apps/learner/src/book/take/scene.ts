// What one sees in each step of a take (D-242), and how one step becomes the next: the
// camera, the pictures that lie on each other, the places that change, and the night.
import { Animated } from 'react-native';

import type { Take, TakePicture, TakeSet } from './take';
import {
  flightOf,
  goes,
  poseAt,
  rests,
  stands,
  valueAt,
  type Flight,
  type Pose,
  type Track,
} from './timeline';

export interface SetScene {
  readonly flight: Flight;
  /** How much of the place one sees. */
  readonly on: Track;
  readonly pictures: Readonly<Record<string, Track>>;
  /** The picture that the step shows, and the one before it. */
  readonly top: string;
}

export interface Scene {
  readonly step: number;
  /** Which of its turning pictures a step shows. */
  readonly turn: number;
  /** One for each step, so that the first drawing of a step is at its beginning. */
  readonly clock: Animated.Value;
  /** When the clock began. */
  readonly began: number;
  readonly night: Track;
  readonly sets: Readonly<Record<string, SetScene>>;
}

const middle: Pose = { x: 0.5, y: 0.5, zoom: 1 };
/** How close a new place is when it comes, and the last one when it goes, against where they rest. */
const push = { comes: 0.9, goes: 1.12 } as const;

const wide = ({ frame }: TakePicture): number => (frame === undefined ? 1 : frame[2] - frame[0]);

export function shownAt({ shots }: Take, step: number, turn: number) {
  const shot = shots[step] ?? {};
  return { ...shot, picture: shot.turns?.[turn] ?? shot.picture };
}

/** Whether a step is dark: as its place is, or as it says itself when it has none. */
export function isNight(take: Take, step: number): boolean {
  const shot = take.shots[step];
  return shot?.set === undefined ? shot?.night === true : take.sets[shot.set]?.night === true;
}

export function firstScene(take: Take, step = 0): Scene {
  const { set, picture, pose = middle } = shownAt(take, step, 0);
  const flight = flightOf({ ...pose, zoom: pose.zoom * push.goes }, pose);
  return {
    step,
    turn: 0,
    clock: new Animated.Value(0),
    began: Date.now(),
    night: rests(isNight(take, step) ? 1 : 0),
    sets:
      set === undefined || picture === undefined
        ? {}
        : { [set]: { flight, on: rests(1), pictures: { [picture]: rests(1) }, top: picture } },
  };
}

/** How each picture of a place comes and goes when the step shows another one. */
function picturesTo(
  { pictures: all, base }: TakeSet,
  old: SetScene | undefined,
  next: string,
  moment: number,
): Readonly<Record<string, Track>> {
  const [last, now] = [all[old?.top ?? next], all[next]];
  if (old === undefined || last === undefined || now === undefined) return { [next]: rests(1) };
  const pictures: Record<string, Track> = {};
  for (const [name, track] of Object.entries(old.pictures)) {
    const from = valueAt(track, moment);
    if (from === 0 || name === next) continue;
    // A larger picture under it takes over, or the next one covers it, or both leave the whole place for a while.
    // Another picture of the whole place gives way to the one at the bottom, so that no edge of the next one shows.
    pictures[name] =
      wide(now) > wide(last)
        ? goes(from, 0, 0, 0.5)
        : wide(now) === wide(last) || name === base
          ? { at: [0, 900, 901], value: [from, from, 0] }
          : goes(from, 0, 0.04, 0.42);
  }
  const from = old.pictures[next] === undefined ? 0 : valueAt(old.pictures[next], moment);
  pictures[next] =
    old.top === next
      ? goes(from, 1, 0, 0.4)
      : wide(now) > wide(last)
        ? rests(1)
        : wide(now) === wide(last)
          ? goes(from, 1, 0, 0.45)
          : wide(last) === 1
            ? goes(from, 1, 0.16, 0.55)
            : goes(from, 1, 0.34, 0.72);
  return pictures;
}

/** The scene that goes on from what one sees now to a step, or to a turning picture of one. */
export function sceneTo(take: Take, old: Scene, step: number, turn = 0): Scene {
  const began = Date.now();
  const moment = began - old.began;
  const { set, picture, pose = middle } = shownAt(take, step, turn);
  const sets: Record<string, SetScene> = {};
  for (const [name, scene] of Object.entries(old.sets)) {
    const on = valueAt(scene.on, moment);
    if (name === set || on === 0) continue;
    const from = poseAt(scene.flight, moment);
    sets[name] = {
      ...scene,
      flight: flightOf(from, { ...from, zoom: from.zoom * push.goes }),
      // It lies under the place that comes, and is gone when that one covers it.
      on: set === undefined ? goes(on, 0, 0, 0.5) : { at: [0, 700, 701], value: [on, on, 0] },
      pictures: { [scene.top]: rests(1) },
    };
  }
  const place = set === undefined ? undefined : take.sets[set];
  if (set !== undefined && place !== undefined && picture !== undefined) {
    const last = old.sets[set];
    const on = last === undefined ? 0 : valueAt(last.on, moment);
    const seen = on === 0 ? undefined : last;
    const from =
      seen === undefined ? { ...pose, zoom: pose.zoom * push.comes } : poseAt(seen.flight, moment);
    sets[set] = {
      flight:
        step === old.step && seen !== undefined
          ? rebased(seen.flight, moment)
          : flightOf(from, pose),
      on: goes(on, 1, 0, 0.5),
      pictures: picturesTo(place, seen, picture, moment),
      top: picture,
    };
  }
  return {
    step,
    turn,
    clock: new Animated.Value(0),
    began,
    night: goes(valueAt(old.night, moment), isNight(take, step) ? 1 : 0, 0, 0.5),
    sets,
  };
}

/** The same way of the camera, from a moment on. */
function rebased(flight: Flight, moment: number): Flight {
  const rest = flight.at.findIndex((time) => time > moment);
  if (rest === -1) return stands(poseAt(flight, moment));
  return {
    at: [0, ...flight.at.slice(rest).map((time) => time - moment)],
    poses: [poseAt(flight, moment), ...flight.poses.slice(rest)],
  };
}
