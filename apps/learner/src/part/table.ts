/** Where a card lies on the table, in dp. */
export interface TablePlace {
  x: number;
  y: number;
  width: number;
  height: number;
  /** How far it leans, in degrees, as a card that a hand has laid there. */
  lean: number;
}

/** In dp at a fit of 1: the air over the first row and between the cards, the row of mixed questions, the least and the most height of a card, and a row after them. */
export const sizes = { over: 6, air: 11, mixed: 84, least: 140, most: 164, row: 64 } as const;
const leans = [-0.9, 0.7, 0.8, -0.6, -0.7, 0.9, 0.6, -0.8] as const;

/**
 * How the cards of Övning lie on the table (S43, WP-258): the wide one of mixed
 * questions first, then the others two in a row, which share the room of the
 * phone, and a row after them.
 *
 * @param room The width between the margins and the height of the page, in dp.
 */
export function tableOf(
  count: number,
  room: { width: number; height: number },
  { mixed, after }: { mixed: boolean; after: boolean },
  fit: number,
  fontScale: number,
) {
  const air = sizes.air * fit;
  const top = (sizes.over + (mixed ? sizes.mixed * fontScale + sizes.air : 0)) * fit;
  const foot = after ? sizes.row * fit * fontScale + air : 0;
  const rows = Math.ceil(count / 2);
  const share = (room.height - top - foot) / Math.max(1, rows) - air;
  const height = Math.min(
    sizes.most * fit * fontScale,
    Math.max(sizes.least * fit * fontScale, share),
  );
  const width = (room.width - air) / 2;
  const cards = Array.from({ length: count }, (_, index): TablePlace => {
    const row = Math.floor(index / 2);
    return {
      x: (index % 2) * (width + air),
      y: top + row * (height + air),
      width,
      height,
      lean: leans[index % leans.length] ?? 0,
    };
  });
  const end = top + rows * (height + air);
  return { cards, after: end, height: end + foot };
}
