// A place from above with its lanes (EP-024): the asphalt that the map shows from
// near by, the way that they took on it from below, and the car, in its lane.
// Where the app only guesses which lane that was, the way is a broken line.
import { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { streetsOf, transformOf } from './drawing';
import { mapColours } from './mapColours';
import { Car, carBroad, Cut, Streets } from './PlaceMap';
import type { Round } from './round';
import type { Fade, StripPart, StripShape } from './stripShape';

/** In dp: the rim of the asphalt, a line on it and the way, and how much paint and how much road the broken lines have. */
const sizes = { rim: 1.2, line: 1.1, way: 4.6 };
const dashes = { lanes: [5, 6], guess: [7, 5] };
/** How far around the picture its streets still begin, in metres. */
const streets = 130;
/** What a road has, from below. */
const inks = ['rim', 'asphalt', 'paint'] as const;
type Ink = (typeof inks)[number];

export function StripMap({
  round: { roads },
  shape: { view, island, parts, drives, at, heading, broad },
  guessed,
  picture,
  room,
}: {
  round: Round;
  shape: StripShape;
  /** Whether the app only guesses in which lane they drove. */
  guessed: boolean;
  /** The sign of the place, in the corner. */
  picture: string | undefined;
  room: readonly [width: number, height: number];
}) {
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
            streets={streetsOf(roads, view.middle, room[1] / scale + streets)}
            scale={scale}
          />
        </G>
        {island !== undefined && <Path d={island} fill={mapColours.island} />}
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
          {...(guessed ? { strokeDasharray: dashed(dashes.guess) } : {})}
        />
      </G>
    </Cut>
  );
}

const nameOf = (part: number, ink: Ink): string => `${ink}-${String(part)}`;
const inkOf = ({ fades }: StripPart, i: number, ink: Ink): string =>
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
