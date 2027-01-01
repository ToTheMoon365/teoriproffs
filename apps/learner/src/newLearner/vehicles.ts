import type { Licence } from './answers';

/** The six packages of D-129, in the order of the welcome tour's last page. */
export const vehicles = ['car', 'moped', 'motorcycle', 'taxi', 'truck', 'bus'] as const;
export type Vehicle = (typeof vehicles)[number];

/** The packages that the app has, with their licence: car B now, and the others later. */
export const licencesHere: Partial<Record<Vehicle, Licence>> = { car: 'B' };

/** In dp at a fit of 1: the air between two tiles, of which three stand in a row. */
export const tileGap = 10;
export const tileWidth = (width: number, fit: number): number =>
  Math.floor((width - 2 * tileGap * fit) / 3);
