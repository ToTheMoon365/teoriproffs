// A place to look into and drive through (EP-024): a large lens with a take of it
// that plays by itself, the way along its foot that shows how far the take has
// come, the words of the step that one sees, and round its rim the other types of
// the same place. A press on the lens lets the take rest, and another one lets it
// go on.
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { stepsAt } from '../route/knowHow';
import { Lens } from '../route/Lens';
import { largePictures } from '../route/placePictures';
import type { Met } from '../route/signs';

import { filmsAt, grounds, timesOf } from './film';
import { Stage } from './Stage';
import { arcSizes, StepArc } from './StepArc';
import { StepWords } from './StepWords';
import { useTake } from './useTake';

const look = partColours.drive;
/** In dp: the air at the sides of the lens and its white edge. */
const sizes = { side: 28, edge: 7 };
/** The most of the height of the screen that the lens takes. */
const share = 0.46;
/** Where the types stand on the rim, in degrees from its top, and how large they are, in dp. A place with many has smaller ones. */
const rim = { few: { first: 39, next: 0, size: 70 }, many: { first: 27, next: 25, size: 54 } };
/** The white edge of a type, in dp. */
const edge = 3;
/** The take waits until the page has come to rest, in milliseconds. */
const rests = 420;

export function PlaceLens({
  kind,
  types,
  isFirst,
  isSeen,
  onKind,
}: {
  kind: Met;
  /** The types of the same place that the drive had, with this one. */
  types: readonly Met[];
  /** Whether the page opened with this type. The others round the rim come into place then. */
  isFirst: boolean;
  /** Whether the lens is on the screen, however far the page has scrolled. */
  isSeen: boolean;
  onKind: (kind: Met) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width, height } = useWindowDimensions();
  const isFocused = useIsFocused();
  const [hasCome, setCome] = useState(!isFirst);
  useEffect(() => {
    const later = setTimeout(setCome, rests, true);
    return () => {
      clearTimeout(later);
    };
  }, []);
  const steps = stepsAt[kind];
  const [times] = useState(() => timesOf(kind, steps.length));
  const { clock, now, plays, toggle, goTo, hold, free } = useTake(
    times,
    isSeen && isFocused && hasCome,
  );
  const size = Math.min(width - 2 * sizes.side * fit, share * height);
  const half = size / 2 + sizes.edge * fit;
  const [film, ground] = [filmsAt[kind], grounds[kind]];
  const { first, next, size: small } = rim[types.length > 2 ? 'many' : 'few'];
  return (
    <>
      <View style={{ alignSelf: 'center', width: 2 * half, height: 2 * half }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(plays ? 'driving.steps.rest' : 'driving.steps.play')}
          onPress={toggle}
          style={[
            styles.edge,
            {
              padding: sizes.edge * fit,
              borderRadius: half,
              minHeight: 2 * half,
              minWidth: 2 * half,
            },
          ]}
          testID="lens"
        >
          <View style={[styles.lens, { width: size, height: size, borderRadius: size / 2 }]}>
            {film === undefined || ground === undefined ? (
              <Image source={largePictures[kind]} fadeDuration={0} style={styles.fills} />
            ) : (
              <Stage film={film} ground={ground} size={size} clock={clock} />
            )}
          </View>
        </Pressable>
        {plays ? null : <Resting fit={fit} />}
        {types.length < 2
          ? null
          : types.map((type, i) => {
              // One to the left, the next to the right, so that the way out at the top stays free.
              const angle =
                ((first + next * Math.floor(i / 2)) * (i % 2 === 0 ? -1 : 1) * Math.PI) / 180;
              const isChosen = type === kind;
              // The one that the page is about has a ring in the ink of the door round its white edge.
              const ring = isChosen ? 3 : 0;
              const wide = (small / 2 + edge + ring) * fit;
              return (
                <Animated.View
                  key={type}
                  entering={isFirst ? ZoomIn.duration(260).delay(160 + 60 * i) : undefined}
                  style={{
                    position: 'absolute',
                    left: half + Math.sin(angle) * (half - 6 * fit) - wide,
                    top: half - Math.cos(angle) * (half - 6 * fit) - wide,
                  }}
                >
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isChosen }}
                    accessibilityLabel={t(`driving.met.${type}`)}
                    onPress={() => {
                      if (!isChosen) onKind(type);
                    }}
                    style={({ pressed }) => [
                      { padding: ring * fit, borderRadius: wide },
                      { minWidth: 2 * wide, minHeight: 2 * wide },
                      isChosen && styles.chosen,
                      pressed && styles.pressed,
                    ]}
                    testID={`type-${type}`}
                  >
                    <Lens met={type} size={small} edge={edge} />
                  </Pressable>
                </Animated.View>
              );
            })}
        <StepArc
          times={times}
          now={now}
          names={steps.map(({ id }) => t(`driving.steps.${id}.title`))}
          lens={half}
          clock={clock}
          onStep={(step) => {
            goTo(times.starts[step] ?? 0);
          }}
          onHold={hold}
          onFree={free}
        />
      </View>
      <View style={{ marginTop: (arcSizes.outside + arcSizes.wide / 2 + 18) * fit }}>
        <StepWords
          steps={steps}
          now={now}
          onStep={(step) => {
            goTo(times.starts[step] ?? 0);
          }}
        />
      </View>
    </>
  );
}

/** What says that the take rests, and that a press lets it go on. */
function Resting({ fit }: { fit: number }) {
  return (
    <Animated.View
      entering={FadeIn.duration(140)}
      exiting={FadeOut.duration(140)}
      style={styles.resting}
      pointerEvents="none"
    >
      <View
        style={[
          styles.play,
          { width: 68 * fit, height: 68 * fit, borderRadius: 34 * fit, paddingStart: 5 * fit },
        ]}
      >
        <Svg width={26 * fit} height={28 * fit} viewBox="0 0 13 14">
          <Path
            d="M2 1.8v10.4L11.4 7z"
            fill={look.ink}
            stroke={look.ink}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  edge: {
    backgroundColor: colours.surface,
    boxShadow: '0 20px 40px rgba(30, 42, 59, 0.22)',
  },
  lens: {
    overflow: 'hidden',
    // The meadow of the drawings, while a take begins again.
    backgroundColor: '#d3e6bd',
  },
  fills: {
    width: '100%',
    height: '100%',
  },
  chosen: {
    backgroundColor: look.ink,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  resting: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    boxShadow: '0 6px 18px rgba(30, 42, 59, 0.28)',
  },
});
