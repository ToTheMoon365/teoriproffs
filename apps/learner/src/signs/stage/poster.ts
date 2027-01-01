// How all signs of a group stand at once, as on a poster (S18, WP-258): in
// rows from the middle, each sign with its own shape and about as large to the
// eye as the others, and as large as the room lets them all be. Only on a
// phone that is too low for them does the poster scroll.

/** Where a sign stands on the poster, in dp from its upper left corner, and in which row. */
export interface PosterPlace {
  x: number;
  y: number;
  width: number;
  height: number;
  row: number;
}

/** The side of a square sign in dp at a fit of 1, at most and at least, and the most that a sign is higher than that. */
const most = 92;
const least = 46;
const highest = 1.3;
/** The air between the signs, as a share of that side, and at least. */
const air = { share: 0.24, least: 11 } as const;
/** The share of the room that is left which lies over the signs. */
const over = 0.36;

/**
 * @param aspects How much wider than high each sign is, in the order of the group.
 * @param room The room for them, in dp.
 */
export function posterOf(
  aspects: readonly number[],
  room: { width: number; height: number },
  fit: number,
): { places: PosterPlace[]; height: number } {
  let side = most * fit;
  let rows = inRows(aspects, side, room.width, fit);
  while (rows.height > room.height && side > least * fit) {
    side -= 1;
    rows = inRows(aspects, side, room.width, fit);
  }
  const down = Math.max(0, room.height - rows.height) * over;
  return {
    places: rows.places.map((place) => ({ ...place, y: place.y + down })),
    height: Math.max(room.height, rows.height),
  };
}

function inRows(aspects: readonly number[], side: number, width: number, fit: number) {
  const gap = Math.max(air.least * fit, air.share * side);
  const sizes = aspects.map((aspect) => {
    const high = Math.min(side / Math.sqrt(aspect), highest * side, width / aspect);
    return { width: high * aspect, height: high };
  });
  const places: PosterPlace[] = [];
  let y = 0;
  let row = 0;
  for (let from = 0; from < sizes.length; row += 1) {
    let to = from;
    let wide = 0;
    let high = 0;
    for (; to < sizes.length; to += 1) {
      const size = sizes[to];
      if (size === undefined) break;
      const next = wide + (to === from ? 0 : gap) + size.width;
      if (to > from && next > width) break;
      wide = next;
      high = Math.max(high, size.height);
    }
    let x = (width - wide) / 2;
    for (const size of sizes.slice(from, to)) {
      places.push({ ...size, x, y: y + (high - size.height) / 2, row });
      x += size.width + gap;
    }
    y += high + gap;
    from = to;
  }
  return { places, height: Math.max(0, y - gap) };
}
