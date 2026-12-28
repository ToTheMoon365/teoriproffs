// What the two in the car have said of their drives (EP-024). A map can lack a
// sign and have an old limit, and they were there. So their word counts: that a
// thing to practise was not right, on its drive, and whether a sign stands at a
// crossroads, on every drive through it. It stays on the phone, as the drives do.
import { drives, metresBetween } from './drives';

/** A crossroads, and whether a sign stands there. */
export interface SeenSign {
  readonly north: number;
  readonly east: number;
  readonly stands: boolean;
}

export interface Answers {
  readonly signs: readonly SeenSign[];
  /** The things to practise that were not right, by their names (nameOf in round.ts). */
  readonly denied: readonly string[];
}

export const noAnswers: Answers = { signs: [], denied: [] };

/** How near each other two places of the same crossroads are, in metres. */
export const sameCrossroads = 20;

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
  };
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
