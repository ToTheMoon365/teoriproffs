// The signs along the way that stand by themselves (EP-024), for the map of the
// drive: a limit, a warning, the end of a main road. The sign of a place stands
// where the drive met that place (stops.ts), so it does not stand there twice.
import { pointOn, type RoadSign } from '@teoriproffs/simulator/route';

import type { TrackStop } from './map/track';
import { degreesIn } from './map/trackOf';
import type { Round } from './round';
import { pictureOfSign } from './signs';
import { tellsOfEnd, type Stop } from './stops';

/** A sign on its post, which the film drives past, and which opens in Vägmärken. */
export interface SignPost extends TrackStop {
  readonly sign: RoadSign;
}

/** Its number comes after those of all the places, and so does its rank where two have no room. */
const after = 1000;
/** The place that has the same sign is no farther from it than this along the way, in metres. */
const same = 160;

export function signPostsOf(round: Round, stops: readonly Stop[]): readonly SignPost[] {
  const { roads, ways, signs } = round;
  const at = degreesIn(roads);
  return signs.flatMap((sign, i): readonly SignPost[] => {
    const { code, way, along, ahead } = sign;
    const [picture, driven] = [pictureOfSign(code, ahead), ways[way]];
    const isThere = stops.some(
      (stop) =>
        (stop.picture === picture && stop.way === way && Math.abs(stop.along - along) < same) ||
        stop.places.some(({ place }) => tellsOfEnd(place, sign)),
    );
    if (driven === undefined || isThere) return [];
    return [
      {
        ...{ sign, id: after + i, picture, rank: after, way, along },
        ...{ practise: false, tells: false, calm: false },
        at: at(pointOn(roads, driven, along)),
      },
    ];
  });
}
