// The finished map of a drive as a picture (EP-024). A web part takes a second or
// more to draw it, so the phone keeps what it drew, and the next time the map
// stands there at once. The picture never leaves the phone, and it goes with its
// drive.
import { drives } from '../record/drives';

import type { Result } from './results';

/** One more each time that the map looks different (map/mapStyle.ts and map/trail.ts), so that the phone draws it again. */
const looks = 3;
/** Round on top of the page of all drives, small in the list there, or on the page of its drive. */
export type MapPlace = 'round' | 'small' | 'page';
/** So many drives have pictures, the newest of them. The small ones take little room, and a long list has them all. */
const most: Readonly<Record<MapPlace, number>> = { round: 20, small: 300, page: 20 };
export interface MapSize {
  readonly width: number;
  readonly height: number;
}

const madeBy = ({ day }: Result, { width, height }: MapSize): string =>
  [looks, day, Math.round(width), Math.round(height)].join(' ');

/** The picture of a map, or nothing when the web part has to draw it. */
export function keptMap(
  drive: number,
  place: MapPlace,
  result: Result | undefined,
  size: MapSize,
): string | undefined {
  if (result === undefined) return undefined;
  const [row] = drives().getAllSync<{ picture: string }>(
    'SELECT picture FROM pictures WHERE drive = ? AND place = ? AND by = ?',
    [drive, place, madeBy(result, size)],
  );
  return row?.picture;
}

/** Whether the phone has the picture, without reading it. */
export function hasMap(drive: number, place: MapPlace, result: Result, size: MapSize): boolean {
  const rows = drives().getAllSync(
    'SELECT drive FROM pictures WHERE drive = ? AND place = ? AND by = ?',
    [drive, place, madeBy(result, size)],
  );
  return rows.length > 0;
}

export function keepMap(
  drive: number,
  place: MapPlace,
  result: Result,
  size: MapSize,
  picture: string,
): void {
  drives().runSync(
    'INSERT OR REPLACE INTO pictures (drive, place, by, picture) VALUES (?, ?, ?, ?)',
    [drive, place, madeBy(result, size), picture],
  );
  drives().runSync(
    'DELETE FROM pictures WHERE place = ? AND drive NOT IN (SELECT drive FROM pictures WHERE place = ? ORDER BY drive DESC LIMIT ?)',
    [place, place, most[place]],
  );
}
