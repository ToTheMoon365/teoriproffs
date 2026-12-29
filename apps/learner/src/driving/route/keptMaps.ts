// The finished map of a drive as a picture (EP-024). A web part takes a second or
// more to draw it, so the phone keeps what it drew, and the next time the map
// stands there at once. The picture never leaves the phone, and it goes with its
// drive.
import { drives } from '../record/drives';

import type { Result } from './results';

/** One more each time that the map looks different (map/mapStyle.ts and map/trail.ts), so that the phone draws it again. */
const looks = 1;
/** So many drives have pictures, the newest of them. */
const most = 20;

/** Round on the page of all drives, or on the page of its drive. */
export type MapPlace = 'round' | 'page';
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
    'DELETE FROM pictures WHERE drive NOT IN (SELECT DISTINCT drive FROM pictures ORDER BY drive DESC LIMIT ?)',
    [most],
  );
}
