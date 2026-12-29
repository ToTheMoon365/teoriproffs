// One change of lanes from above (EP-024): the road with its lanes, the way that
// they took from one to another, and the car just before it, which signals to
// that side already. A change is long, and a lane is narrow, so the road is drawn
// wider than it is.
import { laneWide, pointOn, type Place } from '@teoriproffs/simulator/route';
import { G, Path } from 'react-native-svg';

import { rightOn } from '../film/way';

import { lineThrough, placed, streetsOf, transformOf, viewOfPart } from './drawing';
import { mapColours } from './mapColours';
import { Car, Cut, Streets } from './PlaceMap';
import type { Round } from './round';

/** In dp: how much of the height a lane is wide, and the least and the most of it, the asphalt beside the outer lanes, its rim, a line on it, and the way. */
const sizes = {
  lane: 0.115,
  least: 17,
  most: 26,
  shoulder: 3.5,
  rim: 1.2,
  line: 1.3,
  way: 5.4,
};
/** The broken line between two lanes: how much paint and how much road, in dp. */
const dashes = [7, 9];
/** How much of the road one sees before the change and after it, in metres, how often it has a corner, and the air around it all, in dp. */
const shows = { around: 36, each: 6, air: 20 };
/** The car stands so far before the change, in dp. */
const before = 22;

export function LaneMap({
  round,
  change,
  picture,
  room,
}: {
  round: Round;
  change: Extract<Place, { kind: 'changesLane' }>;
  /** The sign of the place, in the corner. */
  picture: string;
  room: readonly [width: number, height: number];
}) {
  const { roads, changes = [] } = round;
  const way = round.ways[change.way];
  if (way === undefined) return null;
  const [, height] = room;
  const { lanes } = change;
  const part = [change.from - shows.around, change.to + shows.around] as const;
  const view = viewOfPart(roads, way, part, room, shows.air, 1);
  const { scale } = view;
  const lane = Math.min(Math.max(height * sizes.lane, sizes.least), sizes.most);
  const [from, to] = [change.from - height / scale, change.to + height / scale];

  /** The way of the car in metres to the right of the line of the map, with the other changes near this one. */
  const piece = {
    ...{ way: change.way, from: -Infinity, to: Infinity, lanes },
    changes: changes.filter((one) => one.way === change.way && one.to > from && one.from < to),
  };
  const middle = ((lanes.halves - lanes.count) / 2) * laneWide;
  const car = change.from - before / scale;
  /** So many lanes to the right of the middle of the road, as wide as the picture draws them. */
  const beside = (along: number, right: number) => {
    const reach = lane / scale;
    const [one, other] = [pointOn(roads, way, along - reach), pointOn(roads, way, along + reach)];
    const long = Math.max(Math.hypot(other.x - one.x, other.y - one.y), 1e-6);
    const here = pointOn(roads, way, along);
    const wide = (right * lane) / scale / long;
    return { x: here.x + (other.y - one.y) * wide, y: here.y - (other.x - one.x) * wide };
  };
  const drives = (along: number) => (rightOn(piece, along, 0) - middle) / laneWide;
  const line = (rightAt: (along: number) => number) => {
    const corners = Array.from({ length: Math.ceil((to - from) / shows.each) + 1 }, (_, i) =>
      Math.min(from + i * shows.each, to),
    );
    return lineThrough(corners.map((along) => beside(along, rightAt(along))));
  };
  const road = line(() => 0);
  const asphalt = lanes.count * lane + 2 * sizes.shoulder;
  const edges = [-lanes.count / 2, lanes.count / 2];
  const between = Array.from({ length: lanes.count - 1 }, (_, i) => i + 1 - lanes.count / 2);
  return (
    <Cut
      room={room}
      picture={picture}
      car={
        <Car
          at={placed(view, room, beside(car, drives(car)))}
          heading={headingOn(beside(car - 4, 0), beside(car + 4, 0)) + view.turn}
          signals={change.side}
        />
      }
    >
      <G transform={transformOf(view, room)} fill="none" strokeLinejoin="round">
        <Streets streets={streetsOf(roads, view.middle, height / scale + 130)} scale={scale} />
        <Path
          d={road}
          stroke={mapColours.rim}
          strokeWidth={(asphalt + 2 * sizes.rim) / scale}
          strokeLinecap="butt"
        />
        <Path d={road} stroke={mapColours.asphalt} strokeWidth={asphalt / scale} />
        {edges.map((right) => (
          <Path
            key={right}
            d={line(() => right)}
            stroke={mapColours.paint}
            strokeWidth={sizes.line / scale}
          />
        ))}
        {between.map((right) => (
          <Path
            key={right}
            d={line(() => right)}
            stroke={mapColours.paint}
            strokeWidth={sizes.line / scale}
            strokeDasharray={dashes.map((dp) => dp / scale)}
          />
        ))}
        <Path d={line(drives)} stroke={mapColours.driven} strokeWidth={sizes.way / scale} />
      </G>
    </Cut>
  );
}

const headingOn = (
  one: { readonly x: number; readonly y: number },
  other: { readonly x: number; readonly y: number },
): number => Math.atan2(other.y - one.y, other.x - one.x);
