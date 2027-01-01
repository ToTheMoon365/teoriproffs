// A page with one thing in a ring (WP-258), such as the step of now on Din plan
// (S32), the likely score on Framsteg (S16) and the way to the test on Hela
// vägen (S28). The thing stands large in the middle, with the next one of its
// row at each side, small and faint, and a finger draws that one into its place.
// Under it stand its name and one line, three small cards that lead on or what
// the learner chooses there, and one green button. The page does not scroll, but
// on a phone that is too low for it, or with a large text.
import { memo, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { useArrival } from './arrival';
import { Dots } from './Dots';
import { Foot } from './Foot';
import { groundOf } from './ground';
import { InFrontWords } from './InFrontWords';
import { reachOf, waysOf, type InFrontWays } from './inFrontWays';
import { PageBar } from './PageBar';
import type { Quiet } from './QuietWay';
import { ringLayout } from './ringLayout';
import { rooms } from './rooms';
import { RowList } from './RowList';
import { SoftSwap } from './SoftSwap';
import { useInFront, type InFrontValues } from './useInFront';
import { WaysOn, type WayOn } from './WaysOn';

/** The room round a thing for its shadow, in dp at a fit of 1. Android keeps a picture of both, which is all that moves. */
const shadow = 34;

/** What the page needs of a thing of its row. */
export interface RingThing {
  key: string;
  name: string;
  line: string;
  /** The colour of the line, where it has a meaning. */
  ink?: string | undefined;
}

/** How wide the ring is, and what stands in it, in dp. */
export interface RingSizes {
  ring: number;
  disc: number;
}

/** What a button does beside opening a page: it may take the row on. */
export interface RingRow {
  isLast: boolean;
  next: () => void;
}

/** A few words at the foot of a ring in their own colour, with a mark such as a check. */
export interface PillWords {
  says: string;
  ink: string;
  mark?: ReactNode;
}

interface RingPageProps<Thing extends RingThing> {
  look: PartColours;
  title: string;
  line: string;
  tools?: ReactNode;
  onBack: () => void;
  /** The row, and the one in front as the page opens. A row that changes needs another `key` of the page. */
  things: readonly Thing[];
  begins: number;
  /** Takes the row back to its first thing once it is true, such as the way that a purchase opens. */
  toFirst?: boolean;
  /** Draws a thing in the middle of its place. */
  draws: (thing: Thing, sizes: RingSizes) => ReactNode;
  /** The ring, when it stands still round whichever is in front. Its colour may follow the one in front. */
  still?: ((sizes: RingSizes, inFront: Thing | undefined) => ReactNode) | undefined;
  /** What stands at the foot of a ring that stands still, such as the minutes of today, or what it says of the one in front. */
  pill?: string | PillWords | ((inFront: Thing) => PillWords) | undefined;
  /** What a press on the thing in front opens, or undefined when there is nothing to open. */
  opensOf: (thing: Thing) => (() => void) | undefined;
  hintOf?: (thing: Thing) => string;
  /** The cards that lead on. */
  ways?: readonly WayOn[];
  /** What stands in their place, and how high it is, in dp at a fit of 1. */
  below?: { high: number; shows: ReactNode };
  buttonOf: (
    thing: Thing,
    row: RingRow,
  ) => { label: string; onPress: () => void; disabled?: boolean; testID?: string };
  /** One quiet way under the button. */
  quiet?: Quiet | undefined;
  /** What stands at the foot in place of the button. */
  foot?: ReactNode;
  /** Whether another page lies over this one, which the phone then does not draw. */
  covered: boolean;
  testID: string;
}

export function RingPage<Thing extends RingThing>({
  look,
  title,
  line,
  tools,
  onBack,
  things,
  begins,
  toFirst = false,
  draws,
  still,
  pill,
  opensOf,
  hintOf,
  ways: cards = [],
  below,
  buttonOf,
  quiet,
  foot,
  covered,
  testID,
}: RingPageProps<Thing>) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const { width } = screen;
  const last = things.length - 1;
  const arrival = useArrival();
  const all = { from: 0, to: last };
  const [start] = useState(begins);
  const moving = useInFront(() => all, start, reachOf(width), arrival);
  const { finger, values, front, there, rests, goTo } = moving;
  const goesBack = useEffectEvent(() => {
    goTo(0);
  });
  useEffect(() => {
    if (toFirst) goesBack();
  }, [toFirst]);
  const layout = ringLayout(screen, bars, fit, fontScale, quiet !== undefined, below?.high);
  const { ring, disc, middle } = layout;
  const sizes = { ring, disc };
  const [ways] = useState(() => waysOf(width, disc));
  const inFront = things[front];
  const opens = inFront === undefined || !rests ? undefined : opensOf(inFront);
  const near = things.slice(there.from, there.to + 1);
  const says = typeof pill === 'function' ? inFront && pill(inFront) : pill;
  const side = (width - ring) / 2;
  const button =
    inFront === undefined
      ? undefined
      : buttonOf(inFront, {
          isLast: front === last,
          next: () => {
            if (rests && front < last) goTo(front + 1);
          },
        });
  return (
    <View style={[styles.page, { direction }, covered && styles.covered]} testID={testID}>
      <View style={[StyleSheet.absoluteFill, groundOf(look)]} pointerEvents="none" />
      <ScrollView
        scrollEnabled={layout.height > screen.height + 1}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ height: layout.height, paddingTop: bars.top + rooms.bar * fit }}
      >
        <View style={{ height: layout.stage }}>
          <View style={StyleSheet.absoluteFill}>
            {still === undefined ? null : (
              <View
                pointerEvents="none"
                style={[styles.at, { left: side, top: middle - ring / 2 }]}
              >
                {still(sizes, inFront)}
              </View>
            )}
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.at, { left: width / 2, top: middle, opacity: values.all }]}
            >
              {near.map((thing, place) => (
                <InRow
                  key={thing.key}
                  thing={thing}
                  index={there.from + place}
                  inFront={there.from + place === front}
                  values={values}
                  ways={ways}
                  ring={ring}
                  disc={disc}
                  draws={draws}
                />
              ))}
            </Animated.View>
            <RowList row={moving} front={start} />
            <GestureDetector gesture={finger}>
              <View style={[StyleSheet.absoluteFill, styles.row]} testID={`${testID}-row`}>
                <Pressable
                  accessibilityRole={opens === undefined ? undefined : 'button'}
                  accessible={opens !== undefined}
                  accessibilityLabel={inFront?.name}
                  accessibilityHint={
                    inFront === undefined || hintOf === undefined ? undefined : hintOf(inFront)
                  }
                  disabled={opens === undefined}
                  onPress={opens}
                  style={[styles.at, { left: side, right: side, top: 0, bottom: 0 }]}
                  testID={`${testID}-in-front`}
                />
                {([-1, 1] as const).map((by) => {
                  const beside = things[front + by];
                  return beside === undefined ? null : (
                    <Pressable
                      key={by}
                      accessibilityRole="button"
                      accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${beside.name}`}
                      onPress={() => {
                        if (rests) goTo(front + by);
                      }}
                      style={[
                        styles.at,
                        { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width: side },
                      ]}
                      testID={`${testID}-${by < 0 ? 'previous' : 'next'}`}
                    />
                  );
                })}
              </View>
            </GestureDetector>
            {says === undefined ? null : (
              <View
                pointerEvents="none"
                accessibilityLiveRegion="polite"
                style={[styles.at, styles.foot, { top: middle + ring / 2 - 20 * fit }]}
              >
                <SoftSwap
                  value={typeof says === 'string' ? { says, ink: look.ink } : says}
                  keyOf={(words) => words.says}
                  style={styles.centred}
                >
                  {(words) => (
                    <RingPill ink={words.ink} mark={words.mark} testID={`${testID}-pill`}>
                      {words.says}
                    </RingPill>
                  )}
                </SoftSwap>
              </View>
            )}
          </View>
        </View>
        <View style={[styles.dots, { height: rooms.dots * fit }]}>
          {things.length > 1 ? (
            <Dots count={things.length} at={values.at} shown={values.words} look={look} />
          ) : null}
        </View>
        <View style={{ height: layout.words }}>
          {near.map(({ key, name, line: says, ink }, place) => (
            <InFrontWords
              key={key}
              name={name}
              line={says}
              ink={ink}
              index={there.from + place}
              inFront={there.from + place === front}
              values={values}
              ways={ways}
              height={layout.words}
              testID={`${testID}-in-front`}
            />
          ))}
        </View>
        <Animated.View
          style={{ height: layout.ways, paddingTop: layout.waysFrom, opacity: values.words }}
        >
          {below === undefined ? <WaysOn look={look} ways={cards} testID={testID} /> : below.shows}
        </Animated.View>
      </ScrollView>
      {foot ??
        (button === undefined ? null : (
          <Foot over look={look} testID={`${testID}-start`} {...button} {...(quiet && { quiet })} />
        ))}
      <View style={styles.top} pointerEvents="box-none">
        <PageBar
          look={look}
          title={{ text: title, language }}
          line={line}
          onPress={onBack}
          testID={testID}
          tools={tools}
        />
      </View>
    </View>
  );
}

interface InRowProps<Thing extends RingThing> extends RingSizes {
  thing: Thing;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  draws: (thing: Thing, sizes: RingSizes) => ReactNode;
}

/** One thing of the row, as large and as far away as the row says. */
const InRow = memo(function InRow({
  thing,
  index,
  inFront,
  values: { at, others },
  ways,
  ring,
  disc,
  draws,
}: InRowProps<RingThing>) {
  const edge = shadow * useFit();
  const far = Animated.subtract(index, at);
  const isFront = far.interpolate(ways.front);
  return (
    <Animated.View
      style={[
        styles.at,
        {
          left: -ring / 2,
          top: -ring / 2,
          width: ring,
          height: ring,
          opacity: Animated.multiply(
            far.interpolate(ways.shown),
            Animated.add(others, Animated.multiply(isFront, Animated.subtract(1, others))),
          ),
          zIndex: inFront ? 1 : 0,
          transform: [
            {
              translateX: Animated.add(
                far.interpolate(ways.x),
                Animated.multiply(far.interpolate(ways.out), Animated.subtract(1, others)),
              ),
            },
            { translateY: far.interpolate(ways.y) },
            { scale: far.interpolate(ways.size) },
          ],
        },
      ]}
    >
      <View
        renderToHardwareTextureAndroid
        style={[styles.at, styles.middle, { inset: -edge, padding: edge }]}
      >
        {draws(thing, { ring, disc })}
      </View>
    </Animated.View>
  );
}) as <Thing extends RingThing>(props: InRowProps<Thing>) => ReactNode;

/** A few words in white at the foot of a ring, such as how full it is. */
export function RingPill({
  ink,
  mark,
  children,
  testID,
}: {
  ink: string;
  /** What stands before the words, such as a check. */
  mark?: ReactNode;
  children: string;
  testID?: string;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.pill,
        {
          minHeight: 30 * fit,
          borderRadius: 15 * fit,
          gap: 7 * fit,
          paddingStart: (mark === undefined ? 14 : 9) * fit,
          paddingEnd: 14 * fit,
        },
      ]}
    >
      {mark}
      <AppText style={[styles.says, { color: ink }]} testID={testID}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
  covered: { opacity: 0 },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  // The next one lies to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  dots: { justifyContent: 'center' },
  foot: { start: 0, end: 0 },
  centred: { alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.14)',
  },
  says: { fontSize: 14.5, lineHeight: 19, fontWeight: '600' },
});
