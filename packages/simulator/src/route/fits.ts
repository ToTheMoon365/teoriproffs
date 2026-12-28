// Whether the car really drove a piece of its way (EP-024). A phone is some
// metres wrong, but it is wrong in the same way for a while. So what it says of
// a bend is true although its place is not: when its line has another form than
// the road of the map, the car took another road, such as the lane beside a
// roundabout or the motorway over it. Then the app says nothing of the place.
import { pointOn, type Moment, type Way } from './match.ts';
import type { Roads } from './pack.ts';

/** How far before and after a piece its form counts, in metres, and from how many places of the phone. */
const around = { metres: 25, least: 4 };

/**
 * How much the line of the phone and the road differ in their form there, in
 * metres, or nothing where the phone said too little.
 */
export function formApart(roads: Roads, way: Way, from: number, to: number): number | undefined {
  const near = way.moments.filter(
    ({ along, speed, heard }) =>
      heard !== undefined &&
      speed > 0.7 &&
      along > from - around.metres &&
      along < to + around.metres,
  );
  if (near.length < around.least) return undefined;
  const apart = near.map(({ along, heard }) => {
    const { x, y } = pointOn(roads, way, along);
    return { x: heard!.x - x, y: heard!.y - y };
  });
  const middle = (of: 'x' | 'y') => apart.reduce((sum, one) => sum + one[of], 0) / apart.length;
  const [x, y] = [middle('x'), middle('y')];
  return Math.sqrt(
    apart.reduce((sum, one) => sum + (one.x - x) ** 2 + (one.y - y) ** 2, 0) / apart.length,
  );
}

/** The highest speed on a piece of the way, in km/h, with the moments just before and after it. */
export function fastestOn({ moments }: Way, from: number, to: number): number {
  let first = moments.findIndex(({ along }) => along >= from);
  if (first < 0) first = moments.length;
  let last = first;
  while (last < moments.length && moments[last]!.along <= to) last += 1;
  const there: readonly (Moment | undefined)[] =
    last > first ? moments.slice(first, last) : [moments[first - 1], moments[first]];
  return 3.6 * Math.max(0, ...there.flatMap((moment) => moment?.speed ?? []));
}
