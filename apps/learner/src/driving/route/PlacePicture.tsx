// One place of the drive from above (EP-024), as its card and its sheet show it:
// a change of lanes and a roundabout with their lanes, and every other place with
// its streets.
import type { Place } from '@teoriproffs/simulator/route';

import { LaneMap } from './LaneMap';
import { pictureOfPlace } from './lessons';
import { PlaceMap } from './PlaceMap';
import { RingMap } from './RingMap';
import type { Round } from './round';
import { pictureOf, type Met } from './signs';

export function PlacePicture({
  round,
  met,
  place,
  part: { from, to } = place,
  room,
}: {
  round: Round;
  met: Met;
  place: Place;
  /** Which part of a long place one sees. */
  part?: { readonly from: number; readonly to: number };
  room: readonly [width: number, height: number];
}) {
  const all = { round, picture: pictureOf(pictureOfPlace(met, place)), room };
  if (place.kind === 'changesLane') return <LaneMap {...all} change={place} />;
  if (place.kind === 'ring') return <RingMap {...all} ring={place} />;
  return <PlaceMap {...all} way={place.way} from={from} to={to} />;
}
