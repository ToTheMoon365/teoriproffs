// What the two in the car have said of their drives (EP-024). A map can lack a
// sign and have an old limit, and they were there. So their word counts: that a
// thing to practise was not right, and which lane they took in a roundabout, on
// its drive, and whether a sign stands at a crossroads and how many lanes a
// roundabout has, on every drive through it. It stays on the phone, as the
// drives do.
import type { Took } from '@teoriproffs/simulator/route';

import { drives, metresBetween } from './drives';

/** A crossroads, and whether a sign stands there. */
export interface SeenSign {
  readonly north: number;
  readonly east: number;
  readonly stands: boolean;
}

/** The middle of a roundabout, and how many lanes there are around it. */
export interface CountedRing {
  readonly north: number;
  readonly east: number;
  readonly lanes: 1 | 2;
}

/** The lane that they took in a roundabout, and when they were there, in seconds from the start of the drive. */
export interface TookLane {
  readonly at: number;
  readonly lane: Took['lane'];
}

export interface Answers {
  readonly signs: readonly SeenSign[];
  readonly rings: readonly CountedRing[];
  /** The things to practise that were not right, by their names (nameOf in round.ts). */
  readonly denied: readonly string[];
  readonly lanes: readonly TookLane[];
}

export const noAnswers: Answers = { signs: [], rings: [], denied: [], lanes: [] };

/** How near each other two places of the same crossroads or the same roundabout are, in metres. */
export const samePlace = 20;

/** No two roundabouts of a drive are so near each other, in seconds. A new map can move the time of one a little. */
const sameRing = 3;
export const isSameRing = (one: Pick<TookLane, 'at'>, other: Pick<TookLane, 'at'>): boolean =>
  Math.abs(one.at - other.at) < sameRing;

export function answersOf(drive: number): Answers {
  return {
    signs: drives()
      .getAllSync<{ north: number; east: number; stands: number }>(
        'SELECT north, east, stands FROM signs',
        [],
      )
      .map(({ north, east, stands }) => ({ north, east, stands: stands === 1 })),
    rings: drives().getAllSync<CountedRing>('SELECT north, east, lanes FROM rings', []),
    denied: drives()
      .getAllSync<{ notice: string }>('SELECT notice FROM denied WHERE drive = ?', [drive])
      .map(({ notice }) => notice),
    lanes: drives().getAllSync<TookLane>('SELECT at, lane FROM lanes WHERE drive = ?', [drive]),
  };
}

/** Their last word of a roundabout is the one that counts. */
export function keepLane(drive: number, { at, lane }: TookLane): void {
  drives().runSync('DELETE FROM lanes WHERE drive = ? AND ABS(at - ?) < ?', [drive, at, sameRing]);
  drives().runSync('INSERT INTO lanes (drive, at, lane) VALUES (?, ?, ?)', [drive, at, lane]);
}

export function keepDenied(drive: number, notice: string): void {
  drives().runSync('INSERT OR IGNORE INTO denied (drive, notice) VALUES (?, ?)', [drive, notice]);
}

export function keepSign({ stands, ...place }: SeenSign): void {
  keepAt('signs', 'stands', place, stands ? 1 : 0);
}

export function keepRing({ lanes, ...middle }: CountedRing): void {
  keepAt('rings', 'lanes', middle, lanes);
}

/** Their last word of a place is the one that counts. */
function keepAt(
  table: 'signs' | 'rings',
  what: 'stands' | 'lanes',
  place: Pick<SeenSign, 'north' | 'east'>,
  said: number,
): void {
  for (const { id, ...before } of drives().getAllSync<{ id: number; north: number; east: number }>(
    `SELECT rowid AS id, north, east FROM ${table}`,
    [],
  )) {
    if (metresBetween(before, place) < samePlace) {
      drives().runSync(`DELETE FROM ${table} WHERE rowid = ?`, [id]);
    }
  }
  drives().runSync(`INSERT INTO ${table} (north, east, ${what}) VALUES (?, ?, ?)`, [
    place.north,
    place.east,
    said,
  ]);
  // Other drives went through the same place, so the app looks at each of them again.
  drives().runSync('DELETE FROM results', []);
}
