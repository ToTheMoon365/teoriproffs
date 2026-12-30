// One roundabout from above (EP-024): its lanes, the way that they took through
// it from below, and the car just before it, in its lane. Where the app only
// guesses which lane that was, or that there are two, the way is a broken line.
import { useMemo } from 'react';
import { type Place } from '@teoriproffs/simulator/route';
import { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { streetsOf, transformOf } from './drawing';
import { mapColours } from './mapColours';
import { Car, carBroad, Cut, PlaceMap, Streets } from './PlaceMap';
import { ringShape, type Fade, type RingPart } from './ringShape';
import type { Round } from './round';

export type Ring = Extract<Place, { kind: 'ring' }>;

/** In dp: the rim of the asphalt, a line on it and the way, and how much paint and how much road the broken lines have. */
const sizes = { rim: 1.2, line: 1.1, way: 4.6 };
const dashes = { lanes: [5, 6], guess: [7, 5] };
/** How far around the picture its streets still begin, in metres. */
const streets = 130;
/** What a road has, from below. */
const inks = ['rim', 'asphalt', 'paint'] as const;
type Ink = (typeof inks)[number];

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
  const { roads } = round;
  const shape = useMemo(
    () => ringShape(round, ring, [width, height]),
    [round, ring, width, height],
  );
  // A very small roundabout is only a point on the map.
  if (shape === undefined) {
    const { way, from, to } = ring;
    return <PlaceMap round={round} {...{ way, from, to, picture, room }} />;
  }
  const { view, island, parts, drives, at, heading, broad } = shape;
  const { scale } = view;
  const dashed = (dp: readonly number[]) => dp.map((one) => one / scale);
  return (
    <Cut
      room={room}
      picture={picture}
      car={
        <G
          transform={`translate(${String(at.x)} ${String(at.y)}) scale(${String(broad / carBroad)})`}
        >
          <Car at={{ x: 0, y: 0 }} heading={heading} />
        </G>
      }
    >
      <Defs>
        {parts.flatMap(({ fades }, i) =>
          fades === undefined
            ? []
            : inks.map((ink) => (
                <Fades key={nameOf(i, ink)} id={nameOf(i, ink)} {...{ ink, fades }} />
              )),
        )}
      </Defs>
      <G transform={transformOf(view, room)} fill="none" strokeLinejoin="round">
        <G strokeLinecap="round">
          <Streets
            streets={streetsOf(roads, view.middle, height / scale + streets)}
            scale={scale}
          />
        </G>
        <Path d={island} fill={mapColours.island} />
        {parts.map((part, i) => (
          <Path
            key={i}
            d={part.asphalt}
            stroke={inkOf(part, i, 'rim')}
            strokeWidth={(2 * sizes.rim) / scale}
          />
        ))}
        {parts.map((part, i) => (
          <Path key={i} d={part.asphalt} fill={inkOf(part, i, 'asphalt')} fillRule="evenodd" />
        ))}
        {parts.map((part, i) => (
          <G key={i} stroke={inkOf(part, i, 'paint')} strokeWidth={sizes.line / scale}>
            <Path d={part.edges} />
            <Path d={part.between} strokeDasharray={dashed(dashes.lanes)} />
          </G>
        ))}
        <Path
          d={drives}
          stroke={mapColours.driven}
          strokeWidth={sizes.way / scale}
          {...(isGuess(ring) ? { strokeDasharray: dashed(dashes.guess) } : {})}
        />
      </G>
    </Cut>
  );
}

const isGuess = ({ took, knownBy }: Ring): boolean =>
  took !== undefined && (took.by === 'habit' || knownBy === undefined);

const nameOf = (part: number, ink: Ink): string => `${ink}-${String(part)}`;
const inkOf = ({ fades }: RingPart, i: number, ink: Ink): string =>
  fades === undefined ? mapColours[ink] : `url(#${nameOf(i, ink)})`;

/** The ink of a road that goes over into the street of the map. */
function Fades({ id, ink, fades: { from, to, much } }: { id: string; ink: Ink; fades: Fade }) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={from.x}
      y1={-from.y}
      x2={to.x}
      y2={-to.y}
    >
      {much.map((opacity, i) => (
        <Stop key={i} offset={i} stopColor={mapColours[ink]} stopOpacity={opacity} />
      ))}
    </LinearGradient>
  );
}
