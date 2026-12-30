// What the two in the car have said of their drives (EP-024). A map can lack a
// sign and have an old limit, and they were there. So their word counts: that a
// thing to practise was not right, and which lane they took in a roundabout, on
// its drive, and whether a sign stands at a crossroads, on every drive through
// it. It stays on the phone, as the drives do.
import type { Took } from '@teoriproffs/simulator/route';

import { drives, metresBetween } from './drives';

/** A crossroads, and whether a sign stands there. */
export interface SeenSign {
  readonly north: number;
  readonly east: number;
  readonly stands: boolean;
}

/** The lane that they took in a roundabout, and when they were there, in seconds from the start of the drive. */
export interface TookLane {
  readonly at: number;
  readonly lane: Took['lane'];
}

export interface Answers {
  readonly signs: readonly SeenSign[];
  /** The things to practise that were not right, by their names (nameOf in round.ts). */
  readonly denied: readonly string[];
  readonly lanes: readonly TookLane[];
}

export const noAnswers: Answers = { signs: [], denied: [], lanes: [] };

/** How near each other two places of the same crossroads are, in metres. */
export const sameCrossroads = 20;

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

/** Their last word of a crossroads is the one that counts. */
export function keepSign(sign: SeenSign): void {
  const { north, east, stands } = sign;
  for (const { id, ...before } of drives().getAllSync<{ id: number; north: number; east: number }>(
    'SELECT rowid AS id, north, east FROM signs',
    [],
  )) {
    if (metresBetween(before, sign) < sameCrossroads) {
      drives().runSync('DELETE FROM signs WHERE rowid = ?', [id]);
    }
  }
  drives().runSync('INSERT INTO signs (north, east, stands) VALUES (?, ?, ?)', [
    north,
    east,
    stands ? 1 : 0,
  ]);
  // Other drives went through the same crossroads, so the app looks at each of them again.
  drives().runSync('DELETE FROM results', []);
}
