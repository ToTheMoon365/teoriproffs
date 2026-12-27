// The asphalt of a road as strips that do not overlap, for the drawing: where a
// slip road runs beside the motorway the two are one, and where it leaves there
// is land between them.
import type { Along, Asphalt, Road } from './road.ts';

/** Asphalt from one edge to the other, with land on both sides of it. */
export interface Strip extends Asphalt {
  /** The pieces of asphalt that it is made of. */
  readonly pieces: readonly Asphalt[];
}

/** Two pieces that are nearer each other than this are one, in metres. */
const seam = 0.02;

/** The pieces that are at a place along the road, those beside each other together, from the right. */
function groupsAt(asphalt: readonly Asphalt[], s: number): Asphalt[][] {
  const here = asphalt
    .filter(({ from, to }) => s >= from && s <= to)
    .sort((one, other) => one.right(s) - other.right(s));
  const groups: Asphalt[][] = [];
  let left = -Infinity;
  for (const piece of here) {
    if (piece.right(s) > left + seam) groups.push([]);
    groups.at(-1)!.push(piece);
    left = Math.max(left, piece.left(s));
  }
  return groups;
}

/** Whether two places have the same strips, made of the same pieces. */
const isSame = (one: readonly Asphalt[][], other: readonly Asphalt[][]): boolean =>
  one.length === other.length &&
  one.every((group, index) => {
    const beside = other[index]!;
    return group.length === beside.length && group.every((piece) => beside.includes(piece));
  });

const edge =
  (pieces: readonly Asphalt[], side: 'left' | 'right'): Along =>
  (s) => {
    const all = pieces.map((piece) => piece[side](s));
    return side === 'left' ? Math.max(...all) : Math.min(...all);
  };

/**
 * The stretches of a road in order, each with the strips that it has from its
 * start to its end. Between two of them a slip road comes to the motorway or
 * leaves it.
 */
export function stretchesOf({
  asphalt,
  line,
}: Pick<Road, 'asphalt' | 'line'>): readonly (readonly Strip[])[] {
  const stretches: Strip[][] = [];
  let from = 0;
  let groups = groupsAt(asphalt, 0.001);
  const close = (to: number): void => {
    stretches.push(
      groups.map((pieces) => ({
        from,
        to,
        pieces,
        right: edge(pieces, 'right'),
        left: edge(pieces, 'left'),
      })),
    );
  };
  for (let s = 1; s <= line.length; s += 1) {
    if (isSame(groups, groupsAt(asphalt, s))) continue;
    // Somewhere in this last metre it changed.
    let [before, after] = [s - 1, s];
    while (after - before > 0.001) {
      const middle = (before + after) / 2;
      if (isSame(groups, groupsAt(asphalt, middle))) before = middle;
      else after = middle;
    }
    close(after);
    from = after;
    groups = groupsAt(asphalt, after);
    // Something else may change in what is left of the metre.
    s = Math.floor(after);
  }
  close(line.length);
  return stretches;
}
