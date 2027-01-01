// How the page of Simulator lies (S34, WP-258): the world of one exercise large
// in the middle, with the next one on each side, small and faint, and under it
// the words, what belongs to the exercise, and the button.
import { minTouchSize } from '../../design/tokens';
import { eased } from '../../part/eased';
import { rooms } from '../../part/rooms';
import type { Way } from '../../part/turning';
import { relatedSizes } from '../../related/RelatedRow';
import { pictureShape, worldIn } from '../SituationPicture';

/** In dp at a fit of 1: the words under a world, and the least air over and under the cards of what belongs to it. */
const high = { words: 58, over: 16, under: 12 } as const;
/** How wide a world is against the phone, and the least and the most in dp at a fit of 1. */
const sizes = { wide: 0.87, least: 210, most: 420 } as const;
/** How much of the height of its picture a world needs, whose lower edge is only its shadow. */
const needed = worldIn.bottom + 0.04;
/** The shares of the air on a tall phone that the cards, the air over them and the air under them take. The world has the rest, this much of it over itself. */
const air = { cards: 0.14, over: 0.1, under: 0.12, world: 0.5 } as const;

export interface WorldLayout {
  /** How wide the picture of the world in front is. */
  world: number;
  /** How high the stage is, and how far down on it the middle of the picture in front is. */
  stage: number;
  middle: number;
  /** How far down on the page that middle is. */
  down: number;
  words: number;
  /** The room of the cards with the air round them, how far down in it they begin, and how high a card is, in dp at a fit of 1. */
  related: number;
  relatedFrom: number;
  card: number;
  /** How high the whole page is. On a phone that is too low, or with a large text, it scrolls. */
  height: number;
}

export function worldLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): WorldLayout {
  const words = high.words * fit * fontScale;
  const least = (high.over + relatedSizes.least + high.under + 20 * (fontScale - 1)) * fit;
  const rest =
    bars.top +
    (rooms.bar + rooms.dots + rooms.over + rooms.foot + minTouchSize + 2) * fit +
    words +
    least +
    bars.bottom;
  const room = screen.height - rest;
  const world = Math.max(
    sizes.least * fit,
    Math.min(sizes.most * fit, sizes.wide * screen.width, (room / needed) * pictureShape),
  );
  const picture = world / pictureShape;
  const spare = Math.max(0, room - picture * needed);
  const card = Math.min(relatedSizes.most, relatedSizes.least + (air.cards * spare) / fit);
  const more = (card - relatedSizes.least) * fit + (air.over + air.under) * spare;
  const stage = picture * needed + spare - more;
  const middle = (spare - more) * air.world + picture / 2;
  return {
    world,
    stage,
    middle,
    down: bars.top + rooms.bar * fit + middle,
    words,
    related: least + more,
    relatedFrom: high.over * fit + air.over * spare,
    card,
    height: rest + more + stage,
  };
}

/** The world on each side of the one in front: how far to the side against the width of the page, how large, how far down against the width of a world, and how much shows of it. */
const next = { x: 0.57, size: 0.5, y: 0.05, shown: 0.42 } as const;

/** How far a finger goes from one world to the next, in dp. */
export const reachOf = (width: number): number => next.x * width;

const reach = 2;
const steps = 12;
const places = Array.from({ length: 2 * reach * steps + 1 }, (_, place) => place / steps - reach);

/** How a world goes with how far it is from the front, in worlds, on a page of a width. They are the same for all of them. */
export function waysOf(width: number, world: number) {
  const way = (of: (far: number) => number): Way<number> => ({
    inputRange: [...places],
    outputRange: places.map(of),
    extrapolate: 'clamp',
  });
  /** How much it is the one in front, from 1 there to 0 one world away. */
  const front = (far: number) => 1 - eased(0, 1, Math.abs(far));
  return {
    x: way((far) => far * next.x * width),
    y: way((far) => next.y * world * (1 - front(far))),
    size: way((far) => next.size + (1 - next.size) * front(far)),
    shown: way(
      (far) => (next.shown + (1 - next.shown) * front(far)) * (1 - eased(1.1, 1.7, Math.abs(far))),
    ),
    front: way(front),
    /** The others wait this far out to the sides before they come in. */
    out: way((far) => Math.sign(far) * (1 - front(far)) * 0.16 * width),
    /** What stands under it goes before that of the next one comes. */
    words: way((far) => 1 - eased(0.1, 0.46, Math.abs(far))),
  };
}
export type WorldWays = ReturnType<typeof waysOf>;
