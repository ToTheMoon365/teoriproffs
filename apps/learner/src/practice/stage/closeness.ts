// How close the answers of a question stand (the PO, 2027-01-01). No icon says
// that more of them follow under the foot of the page: the learner sees it,
// because the page fades out over one of them. So they stand a little closer
// when that shows them all, or when the foot falls just between two.

/** In dp at a fit of 1, as they usually stand and at the closest: the air under the card and between two answers. */
const air = { under: [24, 12], between: [10, 6] } as const;
/** In dp at a fit of 1: how much of an answer shows over the foot at least, and how much lies under it when others follow, so that it looks cut. */
const cut = { shows: 18, lies: 8 } as const;
const steps = Array.from({ length: 11 }, (_, step) => step / 10);

/** The air under the card and between two answers, in dp at a fit of 1, for a closeness from 0 to 1. */
export function airOf(closeness: number): { under: number; between: number } {
  const at = ([usual, closest]: readonly [number, number]) => usual + (closest - usual) * closeness;
  return { under: at(air.under), between: at(air.between) };
}

/**
 * How close the answers stand, from 0, as they usually do, to 1: the least that
 * shows them all, or otherwise the least with which the learner sees that more
 * follow.
 *
 * @param room From the end of the card to where the page fades out, in dp.
 * @param heights The heights of the answers in their order, in dp.
 */
export function closenessOf(room: number, heights: readonly number[], fit: number): number {
  const foots = steps.map((closeness) => ({
    closeness,
    foot: atFoot(room, heights, fit, closeness),
  }));
  const fits = foots.find(({ foot }) => foot === 'after them all');
  return (fits ?? foots.find(({ foot }) => foot === 'over one'))?.closeness ?? 1;
}

function atFoot(
  room: number,
  heights: readonly number[],
  fit: number,
  closeness: number,
): 'after them all' | 'over one' | 'between two' {
  const { under, between } = airOf(closeness);
  let top = under * fit;
  for (const [place, height] of heights.entries()) {
    const end = top + height;
    if (end > room) {
      const follow = place < heights.length - 1;
      const looksCut = room - top >= cut.shows * fit && (!follow || end - room >= cut.lies * fit);
      return looksCut ? 'over one' : 'between two';
    }
    top = end + between * fit;
  }
  return 'after them all';
}
