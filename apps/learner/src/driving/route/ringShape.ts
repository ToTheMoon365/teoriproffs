// A roundabout from above as its sheet shows it (EP-024): the island, the
// asphalt with its lanes, the roads that meet there, and the way that the car
// took, which comes from below. It has the same strips as the map from near by,
// so one sees the same roundabout in both. In a small picture the lanes of a
// large roundabout are too narrow to see, so there they are drawn wider.
import { pointOn, ringLaneWide, type Place, type Spot } from '@teoriproffs/simulator/route';

import { Track as Film } from '../../simulator/world/round/track';
import { ringedOn } from '../film/rings';
import { wayIn } from '../film/way';

import { lineThrough, placed, type View } from './drawing';
import { stripsOfRing } from './map/strips';
import { wideBends } from './map/tour';
import type { RingRoad } from './map/track';
import { ringRoadOf } from './map/trackOf';
import type { Round } from './round';
import { leftOf, partOf, type StripShape } from './stripShape';

/** How much of the height the roundabout takes, and how far down its middle lies. The most that a metre is, and the least that a lane is wide, in dp. */
const sizes = { share: 0.64, middle: 0.45, most: 3.2, lane: 10 };
/** How far before the roundabout the car stands, in metres, and how much of its lane it takes. */
const car = { before: 9, share: 0.94 };
/** How often the way has a corner, in metres. */
const each = 1.5;

/** The picture of a roundabout, or nothing where the map does not have its form. */
export function ringShape(
  round: Pick<Round, 'roads' | 'ways'>,
  place: Extract<Place, { kind: 'ring' }>,
  room: readonly [width: number, height: number],
): StripShape | undefined {
  const { roads, ways } = round;
  const way = ways[place.way];
  const [ringed] = ringedOn(roads, ways, [place]);
  if (way === undefined || ringed === undefined) return undefined;
  // Only the way near it, for a drive can be long.
  const near = {
    ...way,
    moments: way.moments.filter(({ along }) => along >= ringed.from && along <= ringed.to),
  };
  if (near.moments.length < 2) return undefined;
  const film = new Film([wayIn(roads, near, [ringed], wideBends)], wideBends);
  const road = ringRoadOf(roads, way, ringed);

  const height = sizes.share * room[1];
  const scaleOf = (wide: number) =>
    Math.min(height / (2 * road.radius + road.wide * wide), sizes.most);
  const wide = Math.max(sizes.lane / (ringLaneWide * scaleOf(1)), 1);
  const scale = scaleOf(wide);
  const strips = stripsOfRing(widened(road, wide), film);
  const around = strips.at(-1);

  const [one, other] = [
    pointOn(roads, way, Math.max(place.from - 24, 0)),
    pointOn(roads, way, place.from),
  ];
  const turn = Math.PI / 2 - Math.atan2(other.y - one.y, other.x - one.x);
  const view: View = { scale, turn, middle: lifted(ringed.round.middle, scale, turn, room[1]) };

  /** Where the car drives, in the lane as wide as the picture has it. */
  const spotAt = (at: number) => film.beside(at, wide * film.aside(at));
  const stands = film.on(0, place.from) - car.before * wide;
  const [behind, ahead] = [spotAt(stands - 2), spotAt(stands + 2)];
  return {
    view,
    island: around && `${lineThrough(around.corners.map(leftOf))}Z`,
    parts: strips.map((strip) => partOf(strip, strip === around)),
    drives: lineThrough(
      Array.from({ length: Math.floor(film.long / each) + 1 }, (_, i) => spotAt(i * each)),
    ),
    at: placed(view, room, spotAt(stands)),
    heading: Math.atan2(ahead.y - behind.y, ahead.x - behind.x) + turn,
    broad: Math.min(car.share * ringLaneWide * wide * scale, 13),
  };
}

/** The same roundabout with lanes that are so many times as wide. */
const widened = (road: RingRoad, by: number): RingRoad => ({
  ...{ ...road, way: 0, wide: road.wide * by },
  own: road.own.map((piece) => ({ ...piece, edge: piece.edge * by, wide: piece.wide * by })),
  arms: road.arms.map((arm) => ({ ...arm, edge: arm.edge * by, wide: arm.wide * by })),
});

/** The place in the middle of a picture in which another one lies some way up or down from there. */
function lifted({ x, y }: Spot, scale: number, turn: number, height: number): Spot {
  const down = ((0.5 - sizes.middle) * height) / scale;
  return { x: x - Math.sin(turn) * down, y: y - Math.cos(turn) * down };
}
