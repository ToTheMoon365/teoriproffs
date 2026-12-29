// Where the pictures of a chapter stand on its page (D-242), and where along the scroll
// each turns to its next shot: as the words that it shows come to where one reads.
import type { Stand } from '../take/BookStage';
import type { Turn } from '../take/camera';
import type { SceneShots, Shot, Take } from '../take/take';

import type { Part } from './chapter';
import { placeOf, type Places } from './page';

export interface Spot {
  readonly stand: Stand;
  readonly first: Shot;
  readonly turns: readonly Turn[];
}

/** The room of the picture and of the words under it, in dp. */
export interface Room {
  /** The height of the page on the phone, and of the picture at its top. */
  readonly window: number;
  readonly stage: number;
}

/** How much of the phone the picture has, and at most so much of its width. */
export const stageOf = (width: number, window: number): number =>
  Math.round(Math.min(window * 0.47, width * 1.2));

/** Where one reads under the picture, as a share of the phone's height. */
export const lineOf = ({ window, stage }: Room): number =>
  (stage + (window - stage) * 0.46) / window;

/** How long the way of a turn is, to each side of where it turns, in dp. */
const reach = 74;

/** Whether it is dark in a part of the chapter, as its picture or its lamps are. */
export function isDark({ scenes, sets, lamps }: Take, { scene }: Part): boolean {
  if (scene === undefined) return false;
  const first = scenes[scene.name]?.opens[0];
  return first === undefined ? lamps[scene.name] !== undefined : sets[first.set]?.night === true;
}

/**
 * The spot of the picture of a part. The one of the cover is there before the page has
 * been laid out, and the others come when their words have places.
 */
export function spotOf({
  id,
  part,
  shots,
  isCover,
  places,
  room,
  still,
}: {
  id: string;
  part: Part;
  shots: SceneShots;
  isCover: boolean;
  places: Places;
  room: Room;
  still: boolean;
}): Spot | undefined {
  const [first, ...more] = shots.opens;
  const rests = isCover ? 0 : placeOf(places, `${id}.slot`);
  const last = placeOf(places, `${id}.s${String(part.steps.length - 1)}`);
  if (rests === undefined || last === undefined)
    return isCover
      ? { stand: { rests: 0, leaves: Number.MAX_SAFE_INTEGER }, first, turns: [] }
      : undefined;

  const marks: (readonly [shot: Shot, id: string])[] = [
    ...more.map((shot, i) => [shot, `${id}.${i === 0 ? 'head' : 'lead'}`] as const),
    ...part.steps.flatMap((_, i) => {
      const shot = shots.steps[i];
      const step = `${id}.s${String(i)}`;
      if (shot === undefined) return [];
      return [
        [shot, step] as const,
        ...(shot.rows ?? []).map((row, j) => [row, `${step}.rows.${String(j)}`] as const),
      ];
    }),
  ];
  const reads = lineOf(room) * room.window;
  const stops = marks.flatMap(([shot, mark]) => {
    const place = placeOf(places, mark);
    return place === undefined ? [] : [{ shot, at: place - reads }];
  });
  const turns = stops.map(({ shot, at }, i) => {
    const before = stops[i - 1]?.at ?? at - 2 * reach;
    const after = stops[i + 1]?.at ?? at + 2 * reach;
    const half = still
      ? 0.5
      : Math.max(Math.min(reach, (at - before) / 2, (after - at) / 2) - 1, 0.5);
    return { shot, from: at - half, to: at + half };
  });
  // The picture goes with the last of its words, once their title has come up to it.
  return { stand: { rests, leaves: Math.max(last - room.stage - 14, rests + 1) }, first, turns };
}
