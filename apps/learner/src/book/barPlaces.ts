import { minTouchSize, spacing } from '../design/tokens';

/** The round button of a bar: 40 dp, in a target of 48, and how far under the phone's own bar that stands. */
export const roundSize = 40;
export const roundTop = 6;

/** The room of the bar at the top of a page (BookBar), in dp at a fit of 1: over its round button, before it, and after it. */
export const barRoom = {
  top: roundTop - (minTouchSize - roundSize) / 2,
  start: spacing.m - spacing.xs,
  gap: spacing.s,
} as const;

/**
 * Where things lie in the bar, in dp: how far down on the screen the middle of
 * its round button is, and where what stands beside that begins, from the edge
 * at which one begins to read.
 *
 * @param top The room of the phone's status bar.
 */
export function barPlaces(top: number, fit: number) {
  return {
    middle: top + (barRoom.top + minTouchSize / 2) * fit,
    beside: (barRoom.start + minTouchSize + barRoom.gap) * fit,
  };
}
