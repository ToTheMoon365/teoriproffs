// The drive on a map that the app draws itself (EP-024): the streets in white,
// the way that they took in the blue of Övningskörning, and a number at each
// thing to practise. The signs of one kind of place take the place of the
// numbers when the learner asks for them, so that the map says one thing.
import type { Place, Spot } from '@teoriproffs/simulator/route';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { meaningColours, minTouchSize } from '../../design/tokens';

import {
  lineThrough,
  placed,
  spotsOf,
  streetsOf,
  transformOf,
  viewOf,
  type Street,
} from './drawing';
import { mapColours } from './mapColours';
import type { Round } from './round';
import { metPictures, type Met } from './signs';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The sizes on the map in dp: a sign, a number, and the least between two signs. */
const sizes = { sign: 27, number: 28, apart: 21 };
/** The air around the way in dp. Above it the page has its tags. */
const air = { top: 60, around: 34 };
/** When the way begins to draw itself after a drive, and for how long, in milliseconds. */
const draws = { after: 350, for: 1_900 };
/** How wide the streets are in dp: the small ones, those between, and the great ones. */
const wide = { small: 1.6, middle: 2.8, great: 4.2, way: 4.6 };

export function RouteMap({
  round,
  room,
  lit,
  comes = false,
  onPlace,
  onNotice,
}: {
  round: Round;
  /** How large the map is, in dp at a fit of 1. */
  room: readonly [width: number, height: number];
  /** The places whose signs stand on the map. */
  lit: { readonly met: Met; readonly places: readonly Place[] } | undefined;
  /** Whether the way draws itself, right after a drive. */
  comes?: boolean;
  onPlace: (place: Place) => void;
  onNotice: (index: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { roads, notices } = round;
  // Outside the maps of the app the phone's own places are all that there is.
  const lines =
    round.ways.length === 0 ? [round.trace] : round.ways.map((way) => spotsOf(roads, way));
  const view = viewOf(lines.flat(), room, air);
  const streets = joined(streetsOf(roads));
  const begins = lines[0]?.[0];
  const start = begins === undefined ? undefined : placed(view, room, begins);
  const signs =
    lit === undefined
      ? []
      : apart(lit.places.map((place) => ({ met: lit.met, place, at: placed(view, room, place) })));
  const [width, height] = room;
  return (
    <View style={{ width: width * fit, height: height * fit }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${String(width)} ${String(height)}`}>
        <G
          transform={transformOf(view, room)}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {streets.map(([size, path]) => (
            <Path
              key={size}
              d={path}
              stroke={mapColours.street}
              strokeWidth={wide[size] / view.scale}
            />
          ))}
          {lines.map((spots, i) => (
            <G key={i}>
              <Path
                d={lineThrough(spots)}
                stroke={mapColours.ground}
                strokeWidth={(wide.way + 3.4) / view.scale}
              />
              <DrawnWay
                path={lineThrough(spots)}
                length={lengthOf(spots)}
                width={wide.way / view.scale}
                comes={comes}
              />
            </G>
          ))}
        </G>
        {start === undefined ? null : (
          <Circle
            cx={start.x}
            cy={start.y}
            r={6}
            fill="#ffffff"
            stroke={mapColours.way}
            strokeWidth={3.4}
          />
        )}
      </Svg>
      {signs.map(({ met, place, at }) => (
        <Animated.View
          key={`${met}-${String(place.at)}`}
          entering={FadeIn.duration(180)}
          style={[
            styles.marker,
            {
              left: (at.x - sizes.sign / 2) * fit,
              top: (at.y - sizes.sign / 2) * fit,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[t(`driving.met.${met}`), place.name].filter(Boolean).join(', ')}
            hitSlop={((minTouchSize - sizes.sign) / 2) * fit}
            onPress={() => {
              onPlace(place);
            }}
            style={{ width: sizes.sign * fit, height: sizes.sign * fit }}
            testID={`sign-${String(Math.round(place.from))}`}
          >
            <SvgXml xml={metPictures[met]} width={sizes.sign * fit} height={sizes.sign * fit} />
          </Pressable>
        </Animated.View>
      ))}
      {(lit === undefined ? notices.slice(0, 3) : []).map((notice, index) => {
        const at = placed(view, room, notice);
        return (
          <Animated.View
            key={index}
            entering={FadeIn.duration(180).delay(comes ? draws.after + draws.for : 0)}
            style={[
              styles.marker,
              { left: (at.x - sizes.number / 2) * fit, top: (at.y - sizes.number / 2) * fit },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('driving.look.number', { number: index + 1 })}
              hitSlop={((minTouchSize - sizes.number) / 2) * fit}
              onPress={() => {
                onNotice(index);
              }}
              style={[
                styles.number,
                {
                  width: sizes.number * fit,
                  height: sizes.number * fit,
                  borderRadius: (sizes.number / 2) * fit,
                },
              ]}
              testID={`number-${String(index + 1)}`}
            >
              <AppText style={styles.figure}>{index + 1}</AppText>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** The way, which draws itself from the start to the end when it is new. */
function DrawnWay({
  path,
  length,
  width,
  comes,
}: {
  path: string;
  length: number;
  width: number;
  comes: boolean;
}) {
  const still = useReducedMotion();
  const left = useSharedValue(comes && !still ? 1 : 0);
  useEffect(() => {
    if (!comes) return;
    const line = withTiming(0, { duration: draws.for, easing: Easing.inOut(Easing.cubic) });
    left.set(withDelay(draws.after, line));
  }, [comes, left]);
  const drawn = useAnimatedProps(() => ({ strokeDashoffset: left.get() * length }));
  return (
    <AnimatedPath
      d={path}
      stroke={mapColours.way}
      strokeWidth={width}
      strokeDasharray={[length, length]}
      animatedProps={drawn}
    />
  );
}

/** The signs that have room, the first ones first. The number beside the map still counts every one. */
function apart<Sign extends { readonly at: Spot }>(signs: readonly Sign[]): readonly Sign[] {
  const kept: Sign[] = [];
  for (const sign of signs) {
    if (kept.every(({ at }) => Math.hypot(at.x - sign.at.x, at.y - sign.at.y) >= sizes.apart))
      kept.push(sign);
  }
  return kept;
}

/** How long a line is, in metres. */
function lengthOf(spots: readonly Spot[]): number {
  return spots.reduce((sum, { x, y }, i) => {
    const last = spots[i - 1];
    return last === undefined ? 0 : sum + Math.hypot(x - last.x, y - last.y);
  }, 0);
}

/** The streets as one line of each size, the small ones first, because a phone draws few long lines faster than many short ones. */
function joined(streets: readonly Street[]): readonly (readonly [Size, string])[] {
  return sizesOfStreets.map(
    (size) =>
      [
        size,
        streets
          .filter(({ kind }) => sizeOf(kind) === size)
          .map(({ path }) => path)
          .join(''),
      ] as const,
  );
}

const sizesOfStreets = ['small', 'middle', 'great'] as const;
type Size = (typeof sizesOfStreets)[number];

/** How a kind of road stands on the map, or nothing for a yard or a car park. */
function sizeOf(kind: string): Size | undefined {
  if (kind === 'service' || kind === 'aisle') return undefined;
  if (/^(motorway|trunk|primary)/.test(kind)) return 'great';
  return ['residential', 'street', 'walkingSpeed'].includes(kind) ? 'small' : 'middle';
}

const styles = StyleSheet.create({
  marker: {
    position: 'absolute',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    backgroundColor: meaningColours.gap.mark,
    boxShadow: '0 2px 8px rgba(120, 60, 8, 0.35)',
  },
  figure: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
});
