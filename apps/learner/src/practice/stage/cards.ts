// The cards of the deck on Övning (S43, WP-258), from what the page shows. The
// first one is what helps most now, which the page has always had on top
// (SWR-APP-213). Then come the other test areas in their order, the lowest
// share first (SWR-APP-214), the learner's mistakes when there are any
// (SWR-APP-008), and questions from every area (SWR-APP-001). One swipe takes
// one card away.
import type { PracticeArea, PracticePage } from '../practicePage';
import type { PracticeScope } from '../session';

/** What a card practises, and what its face shows. */
export type CardOf =
  | Exclude<PracticePage['card'], { kind: 'weakest' }>
  /** Questions from every test area, beside what helps most. */
  | { kind: 'all' }
  | { kind: 'area'; area: PracticeArea; weakest: boolean }
  | { kind: 'mistakes'; count: number };

export interface DeckCard {
  id: string;
  of: CardOf;
  start: PracticeScope | 'exam';
}

const areaCard = (area: PracticeArea, weakest = false): DeckCard => ({
  id: area.id,
  of: { kind: 'area', area, weakest },
  start: { kind: 'area', testArea: area.id },
});

/**
 * @param counts How many questions the learner may practise, and how many of them are in Dina fel.
 */
export function cardsOf(
  { card, start, areas }: PracticePage,
  counts: { offered: number; mistakes: number },
): DeckCard[] {
  const weakest =
    card.kind === 'weakest' ? areas.find(({ id }) => id === card.testArea) : undefined;
  const first: DeckCard =
    weakest !== undefined
      ? areaCard(weakest, true)
      : card.kind === 'weakest'
        ? { id: 'mixed', of: { kind: 'mixed' }, start: { kind: 'all' } }
        : { id: card.kind, of: card, start };
  const others = areas.filter((area) => area !== weakest && area.questions > 0);
  const mixed = weakest !== undefined || start === 'exam';
  return [
    first,
    ...others.map((area) => areaCard(area)),
    ...(counts.mistakes > 0
      ? [
          {
            id: 'mistakes',
            of: { kind: 'mistakes', count: counts.mistakes },
            start: { kind: 'mistakes' },
          } as const,
        ]
      : []),
    ...(mixed && counts.offered > 0
      ? [{ id: 'all', of: { kind: 'all' }, start: { kind: 'all' } } as const]
      : []),
  ];
}

/** The ring on the face of a card: how much of it is full, and where the pass mark is, when it says how much the learner can. */
export interface CardRing {
  share: number;
  pass?: number;
}

export function ringOf(of: CardOf, pass: number): CardRing | undefined {
  switch (of.kind) {
    case 'first':
      return { share: of.answers / of.of };
    case 'free':
      return { share: of.of === 0 ? 0 : of.answered / of.of };
    case 'area':
      return of.area.share === undefined ? undefined : { share: of.area.share, pass };
    case 'ready':
      return { share: 1, pass };
    default:
      return undefined;
  }
}
