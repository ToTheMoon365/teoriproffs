// Where a town is (EP-024). The open map of Sweden has no borders of the
// built-up areas, which the municipalities decide, so the houses say it: a road
// with many houses around it goes through a town or a village.
import type { OpenMap } from './pack.ts';

/** The sides of a square of the count, in degrees: about 110 metres both ways in Sweden. */
const square = { north: 0.001, east: 0.0019 };
/** How many houses stand in the nine squares around a place in a town. */
const houses = 14;

const keyOf = (north: number, east: number, up = 0, right = 0) =>
  `${String(Math.floor(north / square.north) + up)} ${String(Math.floor(east / square.east) + right)}`;

/** Says of a place whether a town is around it, from the houses of the open map. */
export function townOf(map: OpenMap): (north: number, east: number) => boolean {
  const corners = new Map(
    map.elements.flatMap(({ type, id, lat, lon }) =>
      type === 'node' && lat !== undefined && lon !== undefined
        ? [[id, { lat, lon }] as const]
        : [],
    ),
  );
  const count = new Map<string, number>();
  for (const { type, nodes, tags } of map.elements) {
    const corner = corners.get(nodes?.[0] ?? -1);
    if (type !== 'way' || tags?.building === undefined || corner === undefined) continue;
    const key = keyOf(corner.lat, corner.lon);
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const around = [-1, 0, 1];
  return (north, east) =>
    around
      .flatMap((up) => around.map((right) => count.get(keyOf(north, east, up, right)) ?? 0))
      .reduce((sum, one) => sum + one, 0) >= houses;
}
