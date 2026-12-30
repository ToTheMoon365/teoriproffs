// Where the sign of a place stands on the map (EP-024): beside the way of the
// car, as along a real road, and that of a roundabout in the middle of its
// island. Where the map shows the lanes no sign stands on the asphalt.
import { laneWide } from '@teoriproffs/simulator/route';

import type { Track as Way } from '../../../simulator/world/round/track';

import type { Asphalt, RingRoad, SlipRoad, TrackStop } from './track';

export interface Stand {
  /** Where the car passes it, in metres along the drive. That of a roundabout it passes where it drives in. */
  readonly along: number;
  /** A place on the way, or the middle of an island: the metres east and north. */
  readonly from: readonly [x: number, y: number];
  /** Which way it stands from there, and how far away at least, in metres. */
  readonly aside: readonly [x: number, y: number];
  readonly least: number;
  /** How far it is from the middle of an island to its edge, in metres, for the sign that stands on it. */
  readonly island: number | undefined;
}

/** A place just before a roundabout or after it, such as a zebra crossing, has one sign with it, so many metres away at most. */
const beforeIt = 40;
/** How far outside the asphalt a sign stands, in metres. */
const outside = 1.4;

/** Whether the sign of a place is that of a roundabout, with one lane or with two. */
export const isRing = ({ picture }: Pick<TrackStop, 'picture'>): boolean =>
  picture === 'ring' || picture === 'ringTwo';
/** Whether it is about the car itself: it drove too fast there, or braked hard. */
export const isOfCar = ({ picture, practise }: Pick<TrackStop, 'picture' | 'practise'>): boolean =>
  practise && (picture === 'braking' || picture.startsWith('limit'));
/** Whether it is that of a slip road. */
export const isSlip = ({ picture }: Pick<TrackStop, 'picture'>): boolean =>
  picture === 'joins' || picture === 'leaves';

export function standOf(
  stop: Pick<TrackStop, 'picture' | 'way' | 'along' | 'practise'>,
  way: Way,
  { lanes, rings, slips }: Asphalt,
): Stand {
  const along = way.on(stop.way, stop.along);
  const isOn = (piece: { readonly from: number; readonly to: number }) =>
    stop.along >= piece.from && stop.along <= piece.to;
  const own = rings.filter((ring) => ring.way === stop.way);
  const away = ({ begins, ends }: RingRoad) => Math.max(begins - stop.along, stop.along - ends);
  const [ring] = own
    .filter((one) => isRing(stop) && away(one) < beforeIt)
    .sort((one, other) => away(one) - away(other));
  if (ring !== undefined) {
    const { middle, radius, wide, begins } = ring;
    const on = { along: way.on(ring.way, begins), from: middle, island: radius - wide / 2 };
    return { ...on, aside: [0, 0], least: 0 };
  }
  // Signs stand on the right (2 kap. 3 § vägmärkesförordningen). What is about the car itself, and no sign, stands on the other side of the way.
  const isLeft = isOfCar(stop);
  const { x, y } = way.spot(along);
  const angle = way.angle(along, 6);
  const side = isLeft ? -1 : 1;
  const road = lanes.find((one) => one.way === stop.way && isOn(one));
  const piece = own.flatMap((one) => one.own).find(isOn);
  const slip = slips.find((one) => one.way === stop.way && isOn(one));
  const asphalt =
    road === undefined
      ? (piece ?? (slip && asphaltAt(slip, stop.along)))
      : { edge: (road.halves / 2) * laneWide, wide: road.count * laneWide };
  const right = way.aside(along);
  return {
    along,
    from: [x, y],
    aside: [Math.sin(angle) * side, -Math.cos(angle) * side],
    least:
      asphalt === undefined
        ? 0
        : outside + (isLeft ? right - asphalt.edge + asphalt.wide : asphalt.edge - right),
    island: undefined,
  };
}

/** The asphalt at a slip road, beside the line of the way: the lane, and the great road with it where the car is on that. */
function asphaltAt({ own, lane, along: meets, joins }: SlipRoad, along: number) {
  const [, edge, wide] = lane.find(([at]) => at >= along) ?? lane.at(-1) ?? [0, 0, 0];
  const great = own.find(({ from, to }) => along >= from && along <= to);
  if (great === undefined || (joins ? along < meets : along > meets)) return { edge, wide };
  const right = Math.max(great.edge, edge);
  return { edge: right, wide: right - great.edge + great.wide };
}

/** Where it stands: so many metres beside the way if it may, or in the middle of its island. */
export function spotOf(
  { from: [x, y], aside, least, island }: Stand,
  beside: number,
): readonly [x: number, y: number] {
  if (island !== undefined) return [x, y];
  const away = Math.max(beside, least);
  return [x + aside[0] * away, y + aside[1] * away];
}
