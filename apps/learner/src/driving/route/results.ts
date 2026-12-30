// What the app found on each drive in short (EP-024): how often they met each
// moment and how it went, and the way for the map of all drives. The phone keeps
// it, because to read a drive over the map takes it a second or two. It reads a
// drive again when the rules of the judging or the map of the area have changed.
import { answersOf, noAnswers } from '../record/answers';
import { drives, measured } from '../record/drives';

import { dayOf, packOf, signsOf } from './areas';
import { momentsOf, toPractise, pictureOfNotice, type Tally } from './lessons';
import type { Degrees, Track } from './map/track';
import { trackOf } from './map/trackOf';
import { exampleDay, follow, judged, type Round } from './round';
import type { Picture } from './signs';

/** One more each time that the rules of the judging change what it can say. */
const judging = 13;
/** How far a line may lie from the way on the map of all drives, in metres. */
const thin = 7;

export interface Result {
  readonly moments: readonly Tally[];
  /** The signs of what there is to practise, the most dangerous first. */
  readonly practise: readonly Picture[];
  readonly lines: Track['lines'];
  /** The files with the map of the area, or the example's, with the day of the map and who made it. */
  readonly area: string;
  readonly day: string;
  readonly credit: string;
}

/** The name of the example's map, and the number by which the phone keeps what it found on the example. */
export const exampleArea = 'example';
export const exampleDrive = 0;

/** What a drive came to, or nothing outside the maps that the app has. */
function resultOf(round: Round): Result | undefined {
  if (round.map === undefined) return undefined;
  return {
    moments: momentsOf(round).map(({ kind, times, judged: went, metres }) => ({
      kind,
      times,
      ...(went === undefined ? {} : { judged: went }),
      ...(metres === undefined ? {} : { metres: Math.round(metres) }),
    })),
    practise: toPractise(round.notices).map(({ notice }) => pictureOfNotice(notice)),
    lines: trackOf(round, '').lines.flatMap(({ ground, points }) =>
      ground === 'over' ? [] : [{ ground, points: thinned(points) }],
    ),
    area: round.map === 'example' ? exampleArea : round.map.area,
    day: round.day,
    credit: round.roads.credit,
  };
}

/** What the phone has kept of a drive, or nothing when it has to read the drive again. */
export function keptResult(drive: number): Result | undefined {
  const [row] = drives().getAllSync<{ found: string }>(
    'SELECT found FROM results WHERE drive = ? AND by = ?',
    [drive, judging],
  );
  if (row === undefined) return undefined;
  const result = JSON.parse(row.found) as Result;
  const { area } = result;
  const day = area === exampleArea ? exampleDay : dayOf(packOf(area), signsOf(area));
  return day === result.day ? result : undefined;
}

export function keepResult(drive: number, round: Round): Result | undefined {
  const result = resultOf(round);
  if (result !== undefined) {
    drives().runSync('INSERT OR REPLACE INTO results (drive, by, found) VALUES (?, ?, ?)', [
      drive,
      judging,
      JSON.stringify(result),
    ]);
  }
  return result;
}

/** Reads a drive over the map, or the example. That takes a phone a second or two. Then it knows how long the way was, too. */
export function readResult(drive: number): Result | undefined {
  if (drive === exampleDrive) return keepResult(drive, judged(follow(undefined), noAnswers));
  const way = follow(drive);
  measured(drive, way.length);
  return keepResult(drive, judged(way, answersOf(drive)));
}

/** A line with only the corners that one sees from far above (Douglas and Peucker). */
function thinned(points: readonly Degrees[]): readonly Degrees[] {
  const [first, last] = [points[0], points.at(-1)];
  if (first === undefined || last === undefined || points.length < 3) return points;
  let [far, at] = [0, 0];
  points.forEach((point, i) => {
    const away = awayFrom(point, first, last);
    if (away > far) [far, at] = [away, i];
  });
  if (far < thin) return [first, last];
  return [...thinned(points.slice(0, at + 1)).slice(0, -1), ...thinned(points.slice(at))];
}

/** How far a point is from a line between two others, in metres. */
function awayFrom([east, north]: Degrees, from: Degrees, to: Degrees): number {
  const degree = 111_320;
  const wide = degree * Math.cos((north * Math.PI) / 180);
  const [x, y] = [(east - from[0]) * wide, (north - from[1]) * degree];
  const [across, up] = [(to[0] - from[0]) * wide, (to[1] - from[1]) * degree];
  const part = Math.min(Math.max((x * across + y * up) / Math.max(across ** 2 + up ** 2, 1), 0), 1);
  return Math.hypot(x - part * across, y - part * up);
}
