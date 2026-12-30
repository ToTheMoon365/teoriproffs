// S40 A lesson as a chapter of a book (D-242): one page to scroll down. The picture stays
// at the top while one reads what it shows, and follows the words. Where the lamps of the
// instrument come it gets dark, and light again after them. The way to the check stands at
// the end, where one has read it all.
import type { Provision } from '@teoriproffs/content-schema';
import { StatusBar } from 'expo-status-bar';
import ArrowDown from 'lucide-react-native/icons/arrow-down';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { Button } from '../../design/Button';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { minTouchSize, pageMargin, spacing } from '../../design/tokens';
import { useLanguage } from '../../i18n/LanguageProvider';
import { BookBar } from '../BookBar';
import { bookColours } from '../bookColours';
import { BookStage } from '../take/BookStage';
import { Melt } from '../take/StagePicture';
import type { Take } from '../take/take';
import { useTurns } from '../take/turns';

import { BookText } from './BookText';
import type { Chapter } from './chapter';
import { day, dusk, night } from './looks';
import { PageContext, placeOf, usePlaces } from './page';
import { PartPages } from './PartPages';
import { ReadLine } from './ReadLine';
import { Sky } from './Sky';
import { isDark, lineOf, spotOf, stageOf, type Spot } from './spots';

/** How high the dusk and the dawn are, as a share of the phone's height, and how much of each has no words. */
const sky = { share: 0.26, dusk: 0.66, dawn: 0.8 } as const;
/** The longest line of words, in dp. */
const longest = 600;

export function LessonBook({
  take,
  chapter,
  over,
  minutes,
  quiet,
  provisions,
  onOpenProvision,
  onCheck,
}: {
  take: Take;
  chapter: Chapter;
  /** The chapter of the book that the lesson stands in, over its title. */
  over: string | undefined;
  /** How long it takes to read, and how long the check is. */
  minutes: string;
  quiet: string;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
  onCheck: () => void;
}) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const phone = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const still = useReducedMotion();
  const [scroll] = useState(() => new Animated.Value(0));
  const [follows] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], { useNativeDriver: true }),
  );
  const { places, put } = usePlaces();
  const [window, setWindow] = useState(phone.height);
  const { width } = phone;
  const room = { window, stage: stageOf(width, window, insets.top) };
  const line = lineOf(room);
  // A line of words is never longer than one reads with ease, also on a tablet.
  const margin = Math.max((pageMargin + 4) * fit, (width - longest * fit) / 2);
  const head = insets.top + (minTouchSize + spacing.m) * fit;
  const high = Math.round(window * sky.share);

  const dark = chapter.parts.map((part) => isDark(take, part));
  /** The parts that follow each other in the same light. */
  const lights = dark.flatMap((isNight, i) => {
    if (i > 0 && dark[i - 1] === isNight) return [];
    const after = dark.findIndex((each, j) => j > i && each !== isNight);
    return [{ id: `light${String(i)}`, isNight, from: i, to: after === -1 ? dark.length : after }];
  });
  const ids = lights.flatMap(({ id, from, to }) =>
    Array.from({ length: to - from }, (_, i) => `${id}.part${String(from + i)}`),
  );
  const spots = chapter.parts.map((part, i): Spot | undefined => {
    const shots = part.scene === undefined ? undefined : take.scenes[part.scene.name];
    const id = ids[i];
    if (shots === undefined || id === undefined) return undefined;
    return spotOf({ id, part, shots, isCover: i === 0, places, room });
  });
  const stageSight = {
    width,
    height: room.stage,
    top: insets.top + 34 * fit,
    foot: room.stage * 0.88,
  };
  const points = useTurns(spots, { scroll, sight: stageSight, still });
  /** What the picture of the cover shows, for screen readers. */
  const cover = spots[0] === undefined ? undefined : chapter.parts[0]?.scene?.alt.text;

  /** Where the dark lies on the page. */
  const nights = lights.flatMap(({ id, isNight }, i) => {
    const from = placeOf(places, id);
    const next = lights[i + 1];
    const to = placeOf(places, next === undefined ? 'end' : next.id);
    return isNight && from !== undefined && to !== undefined ? [{ from, to }] : [];
  });
  const sight = useSight(scroll, spots, nights, { ...room, head, sky: high });
  const look = sight.isDark ? night : day;

  const stretches = ids.map((id, i) => {
    const from = i === 0 ? 0 : placeOf(places, id);
    const to = placeOf(places, ids[i + 1] ?? 'end');
    const reads = line * window;
    return from === undefined || to === undefined
      ? undefined
      : { from: i === 0 ? 0 : from - reads, to: to - reads };
  });

  return (
    <PageContext value={{ scroll, window, line, places, put, still }}>
      <View
        style={[styles.screen, { direction }]}
        onLayout={({ nativeEvent }) => {
          const { height } = nativeEvent.layout;
          if (height > 0) setWindow(height);
        }}
        testID="lesson"
      >
        <StatusBar style={sight.isDark ? 'light' : 'dark'} />
        <Animated.ScrollView
          onScroll={follows}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          testID="lesson-scroll"
        >
          <View>
            <View
              style={{ height: cover === undefined ? head : room.stage }}
              accessible={cover !== undefined}
              accessibilityRole="image"
              accessibilityLabel={cover}
            />
            <View style={{ paddingHorizontal: margin, paddingTop: 22 * fit }}>
              {over === undefined ? null : (
                <AppText style={[styles.over, { color: day.ink }]}>{over}</AppText>
              )}
              <BookText
                as="title"
                text={chapter.title}
                colour={day.title}
                accessibilityRole="header"
                style={{ marginTop: 6 * fit }}
              />
              {chapter.intro === undefined ? null : (
                <BookText
                  as="intro"
                  text={chapter.intro}
                  colour={day.text}
                  style={{ marginTop: 14 * fit }}
                />
              )}
              <View style={[styles.minutes, { gap: 7 * fit, marginTop: 20 * fit }]}>
                <Icon icon={ArrowDown} colour={day.ink} size={18} />
                <AppText style={[styles.quiet, { color: day.quiet }]}>{minutes}</AppText>
              </View>
            </View>
          </View>
          {lights.map(({ id, isNight, from, to }) => (
            <View key={id} onLayout={put(id)}>
              {isNight ? (
                <>
                  <View style={[styles.dark, { top: high - 1, bottom: high - 1 }]} />
                  <Sky kind="dusk" width={width} height={high} />
                  <Sky kind="dawn" width={width} height={high} />
                  <View style={{ height: high * sky.dusk }} />
                </>
              ) : null}
              {chapter.parts.slice(from, to).map((part, i) => (
                <PartPages
                  key={ids[from + i]}
                  id={ids[from + i] ?? id}
                  part={part}
                  number={from + i + 1}
                  underSky={i === 0 && (isNight || from > 0)}
                  look={isNight ? night : day}
                  margin={margin}
                  room={room}
                  hasSlot={from + i > 0 && take.scenes[part.scene?.name ?? ''] !== undefined}
                  point={points[from + i]}
                  shots={spots[from + i]?.steps}
                  lamps={take.lamps[part.scene?.name ?? '']}
                  provisions={provisions}
                  onOpenProvision={onOpenProvision}
                />
              ))}
              {isNight ? <View style={{ height: high * sky.dawn }} /> : null}
            </View>
          ))}
          <View onLayout={put('end')} style={{ height: 0 }} />
          <View style={styles.end}>
            <Melt colour={day.ground} width={width} top={0} deep={220 * fit} stops={intoEnd} />
            <View
              style={{
                paddingHorizontal: margin,
                paddingTop: 104 * fit,
                paddingBottom: insets.bottom + 28 * fit,
              }}
            >
              <BookText
                as="part"
                text={{ text: t('book.remember'), language }}
                colour={day.title}
                accessibilityRole="header"
              />
              {chapter.remember.map((point, i) => (
                <View
                  key={point.text}
                  style={[styles.point, { gap: 16 * fit, marginTop: 24 * fit }]}
                >
                  <BookText
                    as="remember"
                    text={{ text: String(i + 1), language }}
                    colour={day.fill}
                    style={{ width: 20 * fit }}
                  />
                  <BookText
                    as="remember"
                    text={point}
                    colour={day.title}
                    style={styles.pointWords}
                  />
                </View>
              ))}
              <AppText
                style={[
                  styles.quiet,
                  styles.checkLength,
                  { color: bookColours.ink, marginTop: 52 * fit, marginBottom: 12 * fit },
                ]}
              >
                {quiet}
              </AppText>
              <Button label={t('book.takeCheck')} onPress={onCheck} testID="lesson-check" />
            </View>
          </View>
        </Animated.ScrollView>
        <Strips scroll={scroll} nights={nights} width={width} deep={head + 18 * fit} sky={high} />
        {spots.map((spot, i) => {
          const point = points[i];
          return spot === undefined || point === undefined || !sight.near.includes(i) ? null : (
            <BookStage
              // The parts of a chapter never change places.
              key={i}
              take={take}
              picture={spot}
              point={point}
              scroll={scroll}
              stand={spot.stand}
              sight={stageSight}
              window={window}
            />
          );
        })}
        <View style={styles.bar} pointerEvents="box-none">
          <BookBar kind="back" scrolled={false} clear tone={sight.isDark ? 'dark' : 'light'}>
            <ReadLine parts={stretches} scroll={scroll} look={look} />
          </BookBar>
        </View>
      </View>
    </PageContext>
  );
}

interface Night {
  readonly from: number;
  readonly to: number;
}

/**
 * What the page has to know of the scroll: whether the bar lies on the dark, and which
 * pictures are near, so that the phone holds only those. It draws anew only when one of
 * them changes.
 */
function useSight(
  scroll: Animated.Value,
  spots: readonly (Spot | undefined)[],
  nights: readonly Night[],
  { window, stage, head, sky: high }: { window: number; stage: number; head: number; sky: number },
) {
  const [place, setPlace] = useState(0);
  /** The places of the scroll where something changes. */
  const edges = [
    ...nights.flatMap(({ from, to }) => [
      from + high * 0.6 - head / 2,
      to - high * 0.55 - head / 2,
    ]),
    ...spots.flatMap((spot) =>
      spot === undefined
        ? []
        : [spot.stand.rests - window * 1.8, spot.stand.leaves + stage + window * 0.8],
    ),
  ];
  const key = edges.map(Math.round).join(' ');
  useEffect(() => {
    const passed = (at: number) => key.split(' ').filter((edge) => at >= Number(edge)).length;
    let last = -1;
    const listener = scroll.addListener(({ value }) => {
      const now = passed(value);
      if (now === last) return;
      last = now;
      setPlace(value);
    });
    return () => {
      scroll.removeListener(listener);
    };
  }, [scroll, key]);
  return {
    isDark: nights.some(
      ({ from, to }) =>
        place >= from + high * 0.6 - head / 2 && place < to - high * 0.55 - head / 2,
    ),
    near: spots.flatMap((spot, i) =>
      spot !== undefined &&
      place >= spot.stand.rests - window * 1.8 &&
      place < spot.stand.leaves + stage + window * 0.8
        ? [i]
        : [],
    ),
  };
}

/** Under the bar the words fade away, in the colour of the ground that they stand on. */
function Strips({
  scroll,
  nights,
  width,
  deep,
  sky: high,
}: {
  scroll: Animated.Value;
  nights: readonly Night[];
  width: number;
  deep: number;
  sky: number;
}) {
  const at = nights.flatMap(({ from, to }) => [
    from,
    from + high * 0.25,
    from + high * 0.7,
    from + high * 0.95,
    to - high * 0.95,
    to - high * 0.7,
    to - high * 0.25,
    to,
  ]);
  const much = (each: readonly number[]) =>
    at.length === 0
      ? (each[0] ?? 0)
      : scroll.interpolate({
          inputRange: at,
          outputRange: nights.flatMap(() => [...each]),
          extrapolate: 'clamp',
        });
  return (
    <View
      style={styles.bar}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={{ opacity: much([1, 0, 0, 0, 0, 0, 0, 1]) }}>
        <Melt colour={day.ground} width={width} top={0} deep={deep} stops={strip} />
      </Animated.View>
      <Animated.View style={{ opacity: much([0, 0, 0, 1, 1, 0, 0, 0]) }}>
        <Melt colour={night.ground} width={width} top={0} deep={deep} stops={strip} />
      </Animated.View>
    </View>
  );
}

const strip = [
  [0, 1],
  [0.6, 0.94],
  [1, 0],
] as const;
/** From the milk white of the page into the pistachio of its end. */
const intoEnd = [
  [0, 1],
  [0.3, 0.8],
  [1, 0],
] as const;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: day.ground,
  },
  over: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  minutes: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quiet: {
    fontSize: 15,
    lineHeight: 21,
  },
  dark: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: dusk.at(-1)?.[1],
  },
  end: {
    backgroundColor: bookColours.pill,
  },
  point: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pointWords: {
    flex: 1,
  },
  checkLength: {
    textAlign: 'center',
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
