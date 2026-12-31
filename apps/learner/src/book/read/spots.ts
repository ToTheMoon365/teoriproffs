// Where the pictures of a chapter stand on its page (D-242), and where along the scroll
// each turns to its next shot: as the words that it shows come to where one reads.
import type { Stand } from '../take/BookStage';
import type { SceneShots, Shot, Take } from '../take/take';
import type { Turning } from '../take/turns';

import type { Part } from './chapter';
import { placeOf, type Places } from './page';

export interface Spot extends Turning {
  readonly stand: Stand;
  /** The first and the last shot of each step, 0 for none, so that its words and its picture come as one. */
  readonly steps: readonly (readonly [first: number, last: number])[];
}

/** The room of the picture and of the words under it, in dp. */
export interface Room {
  /** The height of the page on the phone, and of the picture at its top. */
  readonly window: number;
  readonly stage: number;
}

/** The picture has a third of what is under the phone's own bar, and the words have the rest. */
export const stageOf = (width: number, window: number, bar: number): number =>
  Math.round(Math.min(bar + (window - bar) * 0.33, width * 1.1));

/**
 * Where the picture turns to the words that come up to it, as a share of the phone's height:
 * close under it, as the last of the words before them goes in under it. So one sees the
 * picture change to what one begins to read.
 */
export const lineOf = ({ window, stage }: Room): number =>
  (stage + (window - stage) * 0.15) / window;

/** How much of its last words still stands under the picture as it goes with them, in dp. */
const lastWords = 36;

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
}: {
  id: string;
  part: Part;
  shots: SceneShots;
  isCover: boolean;
  places: Places;
  room: Room;
}): Spot | undefined {
  const [first, ...more] = shots.opens;
  const rests = isCover ? 0 : placeOf(places, `${id}.slot`);
  const foot = placeOf(places, `${id}.foot`);
  if (rests === undefined || foot === undefined)
    return isCover
      ? { stand: { rests: 0, leaves: Number.MAX_SAFE_INTEGER }, first, turns: [], steps: [] }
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
  const found = marks.flatMap(([shot, mark]) => {
    const place = placeOf(places, mark);
    return place === undefined ? [] : [{ mark, turn: { shot, at: place - reads } }];
  });
  const steps = part.steps.map((_, i) => {
    const mine = found.flatMap(({ mark }, j) =>
      `${mark}.`.startsWith(`${id}.s${String(i)}.`) ? [j + 1] : [],
    );
    return [mine[0] ?? 0, mine.at(-1) ?? 0] as const;
  });
  return {
    stand: { rests, leaves: Math.max(foot - room.stage - lastWords, rests + 1) },
    first,
    turns: found.map(({ turn }) => turn),
    steps,
  };
}
