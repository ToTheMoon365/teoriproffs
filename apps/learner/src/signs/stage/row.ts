// The signs along the road in Vägmärken (S18, WP-258), one after another: those
// that the learner practises next, those of a group, or those that a search
// found. From three signs on, the row goes round: after the last one comes the
// first again, so that a finger never comes to an end.
import type { RowSign } from '../signFacts';

export interface Row {
  /** Tells it from every other row. */
  id: string;
  signs: readonly RowSign[];
}

/** The places of the row from one to another. A row that goes round has places before its first sign and after its last. */
export interface Range {
  from: number;
  to: number;
}

const goesRound = ({ signs }: Row): boolean => signs.length > 2;

/** How far a row goes round, in signs, which is farther than anyone swipes. */
export const farthest = 900;

/** The places of the row that a finger can come to. */
export const placesOf = (row: Row): Range =>
  goesRound(row) ? { from: -farthest, to: farthest } : { from: 0, to: row.signs.length - 1 };

/** The sign at a place of the row. */
export function signAt({ signs }: Row, place: number): RowSign | undefined {
  const count = signs.length;
  return count > 2 ? signs[((place % count) + count) % count] : signs[place];
}

/** Tells a sign at its place from the same sign one time round later. */
export function keyAt(row: Row, place: number): string {
  const round = Math.floor(place / Math.max(1, row.signs.length));
  return `${row.id} ${signAt(row, place)?.sign.id ?? ''}${round === 0 ? '' : ` ${String(round)}`}`;
}

/** The places up to `by` on each side of `front`. */
export function around(row: Row, front: number, by: number): Range {
  const { from, to } = placesOf(row);
  return { from: Math.max(from, front - by), to: Math.min(to, front + by) };
}

/** One place more towards `goal`, first the one that is nearest to the front, or without those outside of it. */
export function oneMore(there: Range, goal: Range, front: number): Range {
  const before = there.from > goal.from;
  const after = there.to < goal.to;
  if (after && (!before || there.to - front <= front - there.from)) {
    return { from: there.from, to: there.to + 1 };
  }
  return before ? { from: there.from - 1, to: there.to } : goal;
}
