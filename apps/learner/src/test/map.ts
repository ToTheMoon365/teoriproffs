// The map of a drive in the tests (setup.ts): what the app last told it, and
// what a finger on it or its car makes it say.
import { act } from '@testing-library/react-native';
import { jest } from '@jest/globals';

import type { AreaMapProps, Order } from '../driving/route/map/AreaMap';

const { mockMap: map } = jest.requireMock<{
  mockMap: { told?: AreaMapProps; orders: Order[]; draws: boolean | 'later' };
}>('../driving/route/map/AreaMap');

/** Lets the phone draw the map, or not, or lets it say nothing yet. A test begins without it. */
export function letMapDraw(draws: boolean | 'later'): void {
  map.draws = draws;
  map.orders = [];
}

/** What the app last told the map that is on the page. */
export function mapTold(): AreaMapProps {
  if (map.told === undefined) throw new Error('No map is on the page.');
  return map.told;
}

/** What the app has asked of the map since the last look. */
export function takeOrders(): readonly Order[] {
  return map.orders.splice(0);
}

/** The map says something to the app. */
export async function mapSays(says: (told: AreaMapProps) => Promise<void>): Promise<void> {
  await act(async () => {
    await says(mapTold());
  });
}
