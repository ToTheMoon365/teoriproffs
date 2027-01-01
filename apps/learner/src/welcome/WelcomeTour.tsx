// The welcome tour (SWR-APP-151): what the app does, in four things on the sky
// of Home (WP-258). One stands large in the middle, with the next one at its
// side, small and faint, and a finger or Nästa draws that one into its place.
// Under it stand a title and a line. Hoppa över and Kom igång lead to the
// sign-in, which comes in on the same sky, with its button in the place of the
// tour's (D-135).
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { useLanguage } from '../i18n/LanguageProvider';
import { Dots } from '../part/Dots';
import { Foot } from '../part/Foot';
import { InFrontWords } from '../part/InFrontWords';
import { reachOf, waysOf, type InFrontWays } from '../part/inFrontWays';
import { rooms } from '../part/rooms';
import { RowList } from '../part/RowList';
import { useInFront, type InFrontValues } from '../part/useInFront';
import { stepLayout } from '../steps/stepLayout';
import { stepLook } from '../steps/stepLook';
import { aside, wordsShown } from '../steps/stepMotion';

import { TourThing, tourThings } from './TourThings';

const last = tourThings.length - 1;
const all = { from: 0, to: last };

/** In dp at a fit of 1: the words of a thing, with two lines under the title, and the air under them. */
const high = { title: 31, line: 23, under: 14 } as const;
/** How wide a thing is at most against the phone, and in dp at a fit of 1. */
const wide = { share: 0.84, most: 360 } as const;
/** How wide a thing is against its height. */
const shape = 1.06;
/** How much of the air on a tall phone lies over the thing. */
const over = 0.52;
/** The room round a thing for its shadow, in dp at a fit of 1. */
const edge = 30;

/** A title of the tour on one line, which its text breaks in two. */
const oneLine = (title: string): string => title.replace(/\s*\n\s*/g, ' ');

interface WelcomeTourProps {
  /** Leads to the sign-in, from the last page with Kom igång or from another with Hoppa över. It gets what the button said. */
  onStart: (button: string) => void;
  /** The label of the last page's button, when the tour leads somewhere else than to the sign-in. */
  done?: string;
  /** How far the sign-in has come in over the tour, from 0 to 1. */
  handOver?: SharedValue<number>;
  /** Whether the sign-in stands over the tour, or is on its way in or out. */
  away?: boolean;
}

export function WelcomeTour({ onStart, done, handOver, away = false }: WelcomeTourProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const { width } = screen;
  const { top, foot } = stepLayout(screen, bars, fit, fontScale);
  const row = useInFront(() => all, 0, reachOf(width), undefined);
  const { finger, values, front, there, rests, goTo } = row;

  const words = (high.title + 2 * high.line) * fit * fontScale;
  const room = screen.height - top - foot - words - (rooms.dots + high.under) * fit;
  const thingWide = Math.min(wide.share * width, wide.most * fit, Math.max(0, room) * shape);
  const thingHigh = thingWide / shape;
  const middle = Math.max(0, room - thingHigh) * over + thingHigh / 2;
  const [ways] = useState(() => waysOf(width, thingWide));
  const near = tourThings.slice(there.from, there.to + 1);

  // Screen readers hear where they are as another thing comes forward.
  const told = useRef(0);
  const titleOf = (place: number) =>
    oneLine(t(`welcome.${tourThings[place] ?? 'crossroads'}.title`));
  const thing = tourThings[front] ?? 'crossroads';
  const heard = `${t('welcome.page', { page: front + 1, count: tourThings.length })}. ${titleOf(front)}`;
  useEffect(() => {
    if (told.current === front) return;
    told.current = front;
    AccessibilityInfo.announceForAccessibility(heard);
  }, [front, heard]);

  const side = (still ? 0 : aside * fit) * (direction === 'rtl' ? 1 : -1);
  const leaves = useAnimatedStyle(() => {
    const gone = handOver?.get() ?? 0;
    return { opacity: wordsShown(gone), transform: [{ translateX: gone * side }] };
  });
  const button = front === last ? (done ?? t('welcome.start')) : t('welcome.next');

  return (
    <View
      style={[styles.tour, { direction }]}
      pointerEvents={away ? 'none' : 'auto'}
      accessibilityElementsHidden={away}
      importantForAccessibility={away ? 'no-hide-descendants' : 'auto'}
      testID="welcome-tour"
    >
      <Reanimated.View style={[styles.tour, leaves]}>
        <ScrollView
          scrollEnabled={room < thingHigh - 1}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: top, paddingBottom: foot }}
        >
          <View style={{ height: Math.max(room, thingHigh) }}>
            <Animated.View
              pointerEvents="none"
              accessible
              accessibilityRole="image"
              accessibilityLabel={
                thing === 'crossroads' ? t('welcome.island') : t(`welcome.${thing}.image`)
              }
              style={[styles.at, { left: width / 2, top: middle, opacity: values.all }]}
            >
              {near.map((one, place) => (
                <InRow
                  key={one}
                  index={there.from + place}
                  inFront={there.from + place === front}
                  values={values}
                  ways={ways}
                  wide={thingWide}
                  high={thingHigh}
                >
                  <TourThing thing={one} width={thingWide} />
                </InRow>
              ))}
            </Animated.View>
            <RowList row={row} front={0} />
          </View>
          <View style={[styles.dots, { height: rooms.dots * fit }]}>
            <Dots count={tourThings.length} at={values.at} shown={values.words} look={stepLook} />
          </View>
          <View style={{ height: words + high.under * fit }}>
            {near.map((one, place) => (
              <InFrontWords
                key={one}
                name={titleOf(there.from + place)}
                line={t(`welcome.says.${one}`)}
                lines={2}
                ink={undefined}
                index={there.from + place}
                inFront={there.from + place === front}
                values={values}
                ways={ways}
                height={words}
                testID={`welcome-page-${String(there.from + place + 1)}`}
              />
            ))}
          </View>
        </ScrollView>
        {/* The finger takes the row everywhere over the button. */}
        <GestureDetector gesture={finger}>
          <View
            style={[styles.at, styles.row, { top, bottom: foot }]}
            pointerEvents={room < thingHigh - 1 ? 'none' : 'auto'}
            testID="welcome-pager"
          />
        </GestureDetector>
      </Reanimated.View>
      {/* The button of the sign-in stands in its place while that is over the tour. */}
      {away ? null : (
        <Foot
          over
          look={stepLook}
          label={button}
          onPress={() => {
            if (front === last) onStart(button);
            else if (rests) goTo(front + 1);
          }}
          testID={front === last ? 'welcome-start' : 'welcome-next'}
          quiet={{
            label: t('welcome.skip'),
            onPress: () => {
              onStart(button);
            },
            waits: front === last,
            testID: 'welcome-skip',
          }}
        />
      )}
    </View>
  );
}

/** One thing of the tour, as large and as far away as the row says. Android keeps it as one picture, which is all that moves. */
const InRow = memo(function InRow({
  index,
  inFront,
  values: { at },
  ways,
  wide: across,
  high: down,
  children,
}: {
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  wide: number;
  high: number;
  children: ReactNode;
}) {
  const shade = edge * useFit();
  const far = Animated.subtract(index, at);
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[
        styles.at,
        styles.middle,
        {
          left: -across / 2 - shade,
          top: -down / 2 - shade,
          width: across + 2 * shade,
          height: down + 2 * shade,
          opacity: far.interpolate(ways.shown),
          zIndex: inFront ? 1 : 0,
          transform: [
            { translateX: far.interpolate(ways.x) },
            { translateY: far.interpolate(ways.y) },
            { scale: far.interpolate(ways.size) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  tour: { flex: 1 },
  at: { position: 'absolute' },
  // The next one lies to the right in every language, as the row goes.
  row: { left: 0, right: 0, direction: 'ltr' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  dots: { justifyContent: 'center' },
});
