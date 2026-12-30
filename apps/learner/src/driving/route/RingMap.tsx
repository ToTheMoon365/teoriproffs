// One roundabout from above (EP-024): its lanes, the way that they took through
// it from below, and the car just before it, in its lane. Where the app only
// guesses which lane that was, or that there are two, the way is a broken line.
import { useMemo } from 'react';
import { type Place } from '@teoriproffs/simulator/route';

import { PlaceMap } from './PlaceMap';
import { ringShape } from './ringShape';
import type { Round } from './round';
import { StripMap } from './StripMap';

export type Ring = Extract<Place, { kind: 'ring' }>;

export function RingMap({
  round,
  ring,
  picture,
  room,
}: {
  round: Round;
  ring: Ring;
  /** The sign of the place, in the corner. */
  picture: string | undefined;
  room: readonly [width: number, height: number];
}) {
  const [width, height] = room;
  const shape = useMemo(
    () => ringShape(round, ring, [width, height]),
    [round, ring, width, height],
  );
  // A very small roundabout is only a point on the map.
  if (shape === undefined) {
    const { way, from, to } = ring;
    return <PlaceMap round={round} {...{ way, from, to, picture, room }} />;
  }
  return <StripMap {...{ round, shape, picture, room }} guessed={isGuess(ring)} />;
}

const isGuess = ({ took, knownBy }: Ring): boolean =>
  took !== undefined && (took.by === 'habit' || knownBy === undefined);
