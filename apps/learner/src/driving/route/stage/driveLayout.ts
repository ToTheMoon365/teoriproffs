// How the door of Övningskörning lies (S35, WP-258): the round map of a drive
// large in the middle, with the next one on each side, small and faint, and
// under it when the drive was, what there is to practise, and the button.
import { pageMargin } from '../../../design/tokens';
import { rooms } from '../../../part/rooms';

/** In dp at a fit of 1: the words under a map, those of the example before the first drive, the air over the row that opens the drive, the row, the air under it, and who made the map. */
const high = { words: 58, first: 74, over: 16, row: 64, under: 8, credit: 22 } as const;
/** How wide a map is against the phone, and the least and the most in dp at a fit of 1. */
const sizes = { wide: 0.7, least: 168, most: 340 } as const;
/** How far the pictures of the places go over a map and under it, against its width. */
const around = { over: 0.19, under: 0.1 } as const;
const needed = around.over + 1 + around.under;
/** How much of the air on a tall phone lies over the map, and between its pictures and the words. */
const air = { over: 0.4, under: 0.36 } as const;

/**
 * The button that starts a drive, in dp at a fit of 1: how high its arch goes
 * over it, how high it is without it, and how wide the steering wheel in the
 * arch is, whose middle lies so far over the edge of the button.
 */
export const startButton = { arch: 38, high: 58, wheel: 58, over: 1 } as const;
/** How high that button is with its arch. A larger text gets its room. */
export const startHigh = (fontScale: number): number =>
  startButton.arch + startButton.high + 24 * (Math.max(1, fontScale) - 1);

export interface DriveLayout {
  /** How wide the map in front is. */
  map: number;
  /** How high the stage is, and how far down on it the middle of the map is. */
  stage: number;
  middle: number;
  /** How far down on the page that middle is. */
  down: number;
  words: number;
  /** The room of the row that opens the drive, and how far down in it the row begins. */
  row: number;
  rowFrom: number;
  credit: number;
  /** How high the whole page is. On a phone that is too low, or with a large text, it scrolls. */
  height: number;
}

/** The height of the row, in dp at a fit of 1. */
export const rowHigh = high.row;

export function driveLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
  /** Whether the example stands there, before the first drive, which has more words. */
  first: boolean,
): DriveLayout {
  const words = (first ? high.first : high.words) * fit * fontScale;
  const least = (high.over + high.row + high.under + 20 * (fontScale - 1)) * fit;
  const credit = high.credit * fit * fontScale;
  const rest =
    bars.top +
    (rooms.bar + rooms.dots + startHigh(fontScale) + rooms.under) * fit +
    words +
    least +
    credit +
    bars.bottom;
  const room = screen.height - rest;
  const map = Math.max(
    sizes.least * fit,
    Math.min(sizes.most * fit, sizes.wide * (screen.width - pageMargin * fit), room / needed),
  );
  const spare = Math.max(0, room - map * needed);
  const stage = map * needed + spare * (air.over + air.under);
  const middle = spare * air.over + map * (around.over + 0.5);
  const more = spare * (1 - air.over - air.under);
  return {
    map,
    stage,
    middle,
    down: bars.top + rooms.bar * fit + middle,
    words,
    row: least + more,
    rowFrom: high.over * fit + more / 2,
    credit,
    height: rest + more + stage,
  };
}
