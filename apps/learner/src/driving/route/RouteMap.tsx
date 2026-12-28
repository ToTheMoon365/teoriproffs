// The drive on a map that the app draws itself (EP-024): the streets in white,
// the way that they took in the colours of where it went, and the numbers of
// what to practise or the signs of what they met.
import { type Notice, type Place, type Spot } from '@teoriproffs/simulator/route';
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
  type SharedValue,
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
import { groundColours } from './grounds';
import { mapColours } from './mapColours';
import type { Round } from './round';
import { metPictures, type Met } from './signs';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The sizes on the map in dp: a sign, a number, the least between two signs, and the spot under the finger. */
const sizes = { sign: 27, number: 28, apart: 21 };
/** The air around the way in dp. Above it the page has its tags. */
const air = { top: 60, around: 34 };
/** When the way begins to draw itself after a drive, and for how long, in milliseconds. */
const draws = { after: 350, for: 1_900 };
/** How wide the way and the streets are in dp: the small ones, those between, and the great ones. */
const wide = { way: 4.6, small: 1.6, middle: 2.8, great: 4.2 };
/** Where the small streets of a long drive would lie on each other, the map leaves them out. A kilometre is so many dp there. */
const far = { scale: 40, small: 0, middle: 1.3, great: 2.6 };

/** A place of the drive with the sign that it has on the map. */
export interface Sign {
  readonly met: Met;
  readonly place: Place;
}

export function RouteMap({
  round,
  room,
  signs,
  numbered,
  comes = false,
  onPlace,
  onNotice,
}: {
  round: Round;
  /** How large the map is, in dp at a fit of 1. */
  room: readonly [width: number, height: number];
  /** The places whose signs stand on the map, and the things to practise that have a number there. */
  signs: readonly Sign[];
  numbered: readonly Notice[];
  /** Whether the way draws itself, right after a drive. */
  comes?: boolean;
  onPlace: (place: Place) => void;
  onNotice: (notice: Notice) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { roads } = round;
  // Outside the maps of the app the phone's own places are all that there is.
  const lines = linesOf(round);
  const drawn = useDrawing(comes);
  const view = viewOf(
    lines.flatMap(({ spots }) => spots),
    room,
    air,
  );
  const streets = joined(streetsOf(roads));
  const widths = view.scale * 1000 < far.scale ? far : wide;
  const begins = lines[0]?.spots[0];
  const start = begins === undefined ? undefined : placed(view, room, begins);
  const stand = apart(signs.map((sign) => ({ ...sign, at: placed(view, room, sign.place) })));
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
          {streets.map(([size, path]) =>
            widths[size] === 0 ? null : (
              <Path
                key={size}
                d={path}
                stroke={mapColours.street}
                strokeWidth={widths[size] / view.scale}
              />
            ),
          )}
          {lines.map(({ spots }, i) => (
            <Path
              key={i}
              d={lineThrough(spots)}
              stroke={mapColours.ground}
              strokeWidth={(wide.way + 3.4) / view.scale}
            />
          ))}
          {lines.map((line, i) => (
            <DrawnLine key={i} line={line} width={wide.way / view.scale} drawn={drawn} />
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
      {stand.map(({ met, place, at }) => (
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
      {numbered.map((notice, index) => {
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
                onNotice(notice);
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

/** A part of the way in its colour, and how much of the whole way lies before it and is in it, from 0 to 1. */
interface Line {
  readonly spots: readonly Spot[];
  readonly colour: string;
  readonly before: number;
  readonly share: number;
}

/** The parts of the way in the order they drove, or what the phone itself heard where the app has no map. */
function linesOf({ roads, ways, parts, trace }: Round): readonly Line[] {
  const all =
    ways.length === 0
      ? [{ spots: trace, colour: mapColours.way }]
      : parts.flatMap(({ ground, on }) => {
          const way = on === undefined ? undefined : ways[on.way];
          if (on === undefined || way === undefined) return [];
          return [{ spots: spotsOf(roads, way, on.from, on.to), colour: groundColours[ground] }];
        });
  const lengths = all.map(({ spots }) => lengthOf(spots));
  const whole = Math.max(
    lengths.reduce((sum, length) => sum + length, 0),
    1,
  );
  return all.map((line, i) => ({
    ...line,
    before: lengths.slice(0, i).reduce((sum, length) => sum + length, 0) / whole,
    share: (lengths[i] ?? 0) / whole,
  }));
}

/** How much of the way is on the map, from 0 to 1. A new drive draws itself from its start. */
function useDrawing(comes: boolean): SharedValue<number> {
  const still = useReducedMotion();
  const drawn = useSharedValue(comes && !still ? 0 : 1);
  useEffect(() => {
    if (!comes) return;
    const line = withTiming(1, { duration: draws.for, easing: Easing.inOut(Easing.cubic) });
    drawn.set(withDelay(draws.after, line));
  }, [comes, drawn]);
  return drawn;
}

function DrawnLine({
  line: { spots, colour, before, share },
  width,
  drawn,
}: {
  line: Line;
  width: number;
  drawn: SharedValue<number>;
}) {
  const length = lengthOf(spots);
  const shows = useAnimatedProps(() => {
    const part = share === 0 ? 1 : Math.min(Math.max((drawn.get() - before) / share, 0), 1);
    return { strokeDashoffset: (1 - part) * length, strokeOpacity: part === 0 ? 0 : 1 };
  });
  return (
    <AnimatedPath
      d={lineThrough(spots)}
      stroke={colour}
      strokeWidth={width}
      strokeDasharray={[length, length]}
      animatedProps={shows}
    />
  );
}

/** The signs that have room, the first ones first. The number beside the map still counts every one. */
function apart<Standing extends { readonly at: Spot }>(
  signs: readonly Standing[],
): readonly Standing[] {
  const kept: Standing[] = [];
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
