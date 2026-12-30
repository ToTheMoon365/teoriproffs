// A strip of the map from near by as a picture from above has it (EP-024): its
// asphalt, the lines at its edges and those between its lanes. The sheets of a
// roundabout and of a slip road draw them.
import type { Spot } from '@teoriproffs/simulator/route';

import { lineThrough, type View } from './drawing';
import type { Corner, Strip } from './map/strips';

/** A road in the picture: its asphalt, the lines at its edges, those that one may drive over, and where it goes over into the street of the map. */
export interface StripPart {
  readonly asphalt: string;
  readonly edges: string;
  readonly between: string;
  readonly fades: Fade | undefined;
}
/** From one spot to another in metres, and how much one sees at each of them, from 0 to 1. */
export interface Fade {
  readonly from: Spot;
  readonly to: Spot;
  readonly much: readonly [from: number, to: number];
}

/** A place from above with its strips. */
export interface StripShape {
  readonly view: View;
  /** Lines in metres, as a picture has them: what is green, the roads, and the way of the car. */
  readonly island?: string | undefined;
  readonly parts: readonly StripPart[];
  readonly drives: string;
  /** Where the car stands in the picture, in dp, which way it looks, in radians, and how broad it is. */
  readonly at: Spot;
  readonly heading: number;
  readonly broad: number;
}

const beside = ({ x, y, right }: Corner, by: number): Spot => ({
  x: x + right.x * by,
  y: y + right.y * by,
});
const rightOf = (corner: Corner): Spot => beside(corner, corner.edge);
export const leftOf = (corner: Corner): Spot => beside(corner, corner.edge - corner.wide);
const closed = (spots: readonly Spot[]): string => `${lineThrough(spots)}Z`;

/** A strip, or one that goes all the way around and so has nothing at its middle. */
export function partOf({ corners, lines, from }: Strip, isAround = false): StripPart {
  const [right, left] = [corners.map(rightOf), corners.map(leftOf)];
  /** The line so many lanes from the edge that goes straight on, where there are that many. */
  const lineAt = (lane: number): string =>
    seen(
      corners.map((corner) => {
        const by = (lane * corner.wide) / corner.lanes;
        return beside(corner, from === 'right' ? corner.edge - by : corner.edge - corner.wide + by);
      }),
      corners.map(({ lanes }) => lanes >= lane + 1 / 2),
    );
  const most = Math.max(...corners.map(({ lanes }) => Math.round(lanes)), 1);
  const edge = (spots: readonly Spot[], side: 0 | 1, shows: (line: number) => boolean) =>
    seen(
      spots,
      lines.map((both) => shows(both[side])),
    );
  const isWhole = (line: number) => line >= 1 / 2;
  const isBroken = (line: number) => line <= -1 / 2;
  return {
    asphalt: isAround
      ? `${closed(right)}${closed(left)}`
      : closed([...right, ...left.slice().reverse()]),
    edges: [edge(right, 0, isWhole), edge(left, 1, isWhole)].join(''),
    between: [
      ...Array.from({ length: most - 1 }, (_, i) => lineAt(i + 1)),
      edge(right, 0, isBroken),
      edge(left, 1, isBroken),
    ].join(''),
    fades: fadeOf(corners),
  };
}

/** Where a road goes over into the street of the map: at the end that one sees less of. */
function fadeOf(corners: readonly Corner[]): Fade | undefined {
  const [first, last] = [corners[0], corners.at(-1)];
  if (first === undefined || last === undefined) return undefined;
  const isWhole = ({ much }: Corner) => much > 0.99;
  if (isWhole(first) && isWhole(last)) return undefined;
  const [from, to] =
    first.much < last.much
      ? [first, corners.find(isWhole) ?? last]
      : [corners.filter(isWhole).at(-1) ?? first, last];
  return { from, to, much: [from.much, to.much] };
}

/** The parts of a line that one sees. */
function seen(spots: readonly Spot[], isSeen: readonly boolean[]): string {
  const parts: Spot[][] = [];
  spots.forEach((spot, i) => {
    if (isSeen[i] !== true) return;
    if (isSeen[i - 1] !== true) parts.push([]);
    parts.at(-1)?.push(spot);
  });
  return parts
    .filter(({ length }) => length > 1)
    .map(lineThrough)
    .join('');
}
