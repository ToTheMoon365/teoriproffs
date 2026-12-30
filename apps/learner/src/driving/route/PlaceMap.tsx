// One place of the drive from above (EP-024): the streets that meet, the way
// that they took through it from below, and in orange what there is to look at,
// such as how far the car would have rolled before it stood still.
import { pointOn, type Signal, type Spot, type Way } from '@teoriproffs/simulator/route';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect, SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';

import { lineOf, placed, streetsOf, transformOf, viewOfPart, type Street } from './drawing';
import { mapColours } from './mapColours';
import type { Round } from './round';

/** How far one sees on it at a place, in metres across, and how long a step of a street may be. */
const metres = { across: 86, step: 130 };
/** The least that a street, its edge and the way are wide, in dp, where a long part of the drive is on the map. */
const least = { street: 3.4, edge: 1.2, way: 4.2 };
/** The air around what the picture has to show, in dp. */
const air = 34;

/** A part of the drive that the map marks in orange, with what it says there. */
export interface Marked {
  readonly from: number;
  readonly to: number;
  readonly words: string;
}

export function PlaceMap({
  round,
  way: index,
  from,
  to,
  marked,
  picture,
  room,
}: {
  round: Round;
  /** Which of the ways the place is on, and where it begins and ends there, in metres. */
  way: number;
  from: number;
  to: number;
  marked?: Marked | undefined;
  /** The sign of the place, in the corner. */
  picture?: string | undefined;
  room: readonly [width: number, height: number];
}) {
  const fit = useFit();
  const { roads } = round;
  const way = round.ways[index];
  if (way === undefined) return null;
  const [width, height] = room;
  const isLong = to - from > 60;
  const car = marked?.from ?? (isLong ? from : from - 14);
  const ends = Math.max(marked?.to ?? to, isLong ? to : to + 14);
  const view = viewOfPart(roads, way, [car, ends], room, air, width / metres.across);
  const { scale } = view;
  const streets = streetsOf(roads, view.middle, height / scale + metres.step);
  const at = placed(view, room, pointOn(roads, way, car));
  // The words stand beside the end of what it marks, and beside the middle of a long part.
  const spoken = marked === undefined ? to : isLong ? (from + to) / 2 : marked.to;
  const beside = placed(view, room, pointOn(roads, way, spoken));
  const wide = (metresWide: number, dp: number) => Math.max(metresWide, dp / scale);
  return (
    <Cut
      room={room}
      picture={picture}
      car={<Car at={at} heading={headingAt(roads, way, car) + view.turn} />}
      words={
        marked === undefined ? null : (
          <View
            style={[
              styles.label,
              {
                left: Math.min(beside.x + 14, width - 120) * fit,
                top: Math.max(beside.y - 15, 12) * fit,
                borderRadius: 10 * fit,
                paddingHorizontal: 9 * fit,
              },
            ]}
          >
            <AppText style={styles.labelText}>{marked.words}</AppText>
          </View>
        )
      }
    >
      <G
        transform={transformOf(view, room)}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Streets streets={streets} scale={scale} lined={!isLong} />
        <Path
          d={lineOf(roads, way, from - height / scale, to + height / scale)}
          stroke={mapColours.way}
          strokeWidth={wide(1.7, least.way)}
        />
        {marked === undefined ? null : (
          <Path
            d={lineOf(roads, way, marked.from, marked.to)}
            stroke={meaningColours.gap.mark}
            strokeWidth={wide(2.2, least.way + 1.4)}
          />
        )}
      </G>
    </Cut>
  );
}

/** The frame of a picture of the map, with the car and the words over it, and the sign of the place in its corner. */
export function Cut({
  room: [width, height],
  picture,
  car,
  words,
  children,
}: {
  room: readonly [width: number, height: number];
  picture: string | undefined;
  car: ReactNode;
  words?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[styles.map, { width: width * fit, height: height * fit, borderRadius: 20 * fit }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('driving.place.picture')}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${String(width)} ${String(height)}`}>
        {children}
        {car}
      </Svg>
      {words}
      {picture === undefined ? null : (
        <View style={[styles.sign, { top: 12 * fit, left: 12 * fit }]}>
          <SvgXml xml={picture} width={46 * fit} height={46 * fit} />
        </View>
      )}
    </View>
  );
}

/** The streets of a picture, whose metres are so many dp, and the broken lines in their middle. */
export function Streets({
  streets,
  scale,
  lined = false,
}: {
  streets: readonly Street[];
  scale: number;
  lined?: boolean;
}) {
  const wide = (metresWide: number, dp: number) => Math.max(metresWide, dp / scale);
  return (
    <>
      {streets.map((street, i) => (
        <Path
          key={i}
          d={street.path}
          stroke={mapColours.edge}
          strokeWidth={wide(street.wide, least.street) + wide(1.5, least.edge)}
        />
      ))}
      {streets.map((street, i) => (
        <Path
          key={i}
          d={street.path}
          stroke={mapColours.street}
          strokeWidth={wide(street.wide, least.street)}
        />
      ))}
      {streets.map(({ path, twoWays, kind }, i) =>
        twoWays && lined && kind !== 'service' && kind !== 'aisle' ? (
          <Path
            key={i}
            d={path}
            stroke={mapColours.middle}
            strokeWidth={0.35}
            strokeDasharray={[2.4, 2.8]}
            strokeLinecap="butt"
          />
        ) : null,
      )}
    </>
  );
}

const AnimatedG = Animated.createAnimatedComponent(G);
/** How long and broad the car is, in dp. */
const long = 27;
export const carBroad = 13;

/** The car, larger than it is on the ground, so that one sees which way it goes, with its turn signal where it shows one. */
export function Car({
  at,
  heading,
  signals,
}: {
  at: Spot;
  heading: number;
  signals?: Signal['side'];
}) {
  return (
    <G
      transform={`translate(${String(at.x)} ${String(at.y)}) rotate(${String((-heading * 180) / Math.PI)}) translate(${String(-long / 2)} ${String(-carBroad / 2)})`}
    >
      <Rect
        width={long}
        height={carBroad}
        rx={4.5}
        fill="#ffffff"
        stroke={mapColours.way}
        strokeWidth={2.2}
      />
      <Path
        d={`M${String(long * 0.62)} 2.6L${String(long * 0.76)} 3.2V${String(carBroad - 3.2)}L${String(long * 0.62)} ${String(carBroad - 2.6)}Z`}
        fill={mapColours.way}
      />
      {signals === undefined ? null : <TurnSignal side={signals} />}
    </G>
  );
}

/** How long the lamps of a turn signal are dark and lit, and how many times they blink before they stay lit, so that nothing blinks for ever beside the words. */
const rhythm = { dark: 330, lit: 360, turns: 60, times: 6 };

/** The lamps on one side of the car, in front and at the back. */
function TurnSignal({ side }: { side: Signal['side'] }) {
  const still = useReducedMotion();
  const shines = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    const { dark, lit, turns, times } = rhythm;
    const to = (value: number, after: number) =>
      withDelay(after - turns, withTiming(value, { duration: turns }));
    shines.set(withRepeat(withSequence(to(0, lit), to(1, dark)), times));
  }, [still, shines]);
  const blinks = useAnimatedProps(() => ({ opacity: shines.get() }));
  const y = side === 'left' ? 0.8 : carBroad - 0.8;
  return (
    <AnimatedG animatedProps={blinks}>
      {[2.6, long - 2.8].map((x) => (
        <G key={x} fill={mapColours.signal}>
          <Circle cx={x} cy={y} r={6} fillOpacity={0.3} />
          <Circle cx={x} cy={y} r={3} />
        </G>
      ))}
    </AnimatedG>
  );
}

function headingAt(roads: Round['roads'], way: Way, along: number): number {
  const [one, other] = [pointOn(roads, way, along - 3), pointOn(roads, way, along + 3)];
  return Math.atan2(other.y - one.y, other.x - one.x);
}

const styles = StyleSheet.create({
  map: {
    overflow: 'hidden',
    backgroundColor: mapColours.ground,
  },
  sign: {
    position: 'absolute',
  },
  label: {
    position: 'absolute',
    backgroundColor: meaningColours.gap.mark,
    paddingVertical: 4,
  },
  labelText: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
});
