// Home as a signpost (WP-258), which the PO tries in the development build:
// six direction signs on one post, one for each part of the app, on soft
// colours that go down into the milk white. Over them stands only the
// greeting of the hour with the learner's name, and the settings. Under them
// stand the plan, as a calendar, and one green button with the next step.
//
// There is no door between Home and a page: the sign comes off the post, takes
// the colour of its page and grows until it is the page (growth.ts).
import { useFocusEffect } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import CalendarIcon from 'lucide-react-native/icons/calendar';
import Lock from 'lucide-react-native/icons/lock';
import Settings from 'lucide-react-native/icons/settings';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, AppState, Easing, Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Lock as LockOf } from '../access/locks';
import { AppText } from '../design/AppText';
import { Unfitted } from '../design/fit';
import { choiceHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { useSink } from '../design/useSink';
import { partColours, type Part } from '../home/parts';
import { UpdateNotice } from '../updates/UpdateNotice';
import { useUpdates } from '../updates/UpdatesProvider';

import { greetingAt } from './greeting';
import { cardShown, cardStyles, colourShown, restShown, wordStyle, type Opening } from './growth';
import { layoutOf, signs, type Place, type Sign, type SignPlace } from './layout';
import { covered, homeInView, onWayBack, openFrom } from './opening';
import { groundPicture, postPicture, signPictures } from './pictures';

/** The blue of the signs as the light of the sketch shows it, which the card has as it comes out from under its sign. */
const signBlue = '#205589';
/** The green of the button, from its upper edge to its lower. White reads on it at 4.5 to 1. */
const green = { upper: '#06886c', lower: '#00775d', middle: '#038065' } as const;
/** The corner of a sign and of its coloured square, in dp of the sketch. */
const signRound = 6.3;
/** How far the eye is from the post, in dp of the sketch, for the signs as they turn round it. */
const eye = 868;
/** In ms: the signs turn into their places one after another as the app opens. */
const arrival = { each: 1000, apart: 90 } as const;

/** What a page can grow out of on Home. */
type Thing = Sign | 'plan' | 'start';

/** The next step of the plan, on the green button. */
interface NextOnHome {
  /** What the button does: begins here, goes on with the exam, or says why the step is locked. */
  label: string;
  title: string;
  minutes: number | undefined;
  start: () => void;
  /** Whether a page of its own comes, which grows out of the button. */
  grows: boolean;
}

interface SignpostHomeProps {
  name: string;
  locks: Readonly<Record<Part, LockOf>>;
  /** What TalkBack reads for a sign with the word `name`. */
  labelOf: (part: Part, name: string) => string;
  next: NextOnHome;
  /** The colour of Din plan, which deepens with how far the learner has come. */
  planColour: string;
  /** Whether Home is in view, with the launch screen gone. */
  inView: boolean;
  open: (part: Part) => void;
  openSettings: () => void;
  tag?: ReactNode;
  popups: ReactNode;
}

/** The signs turn into their places once, as the app opens. */
let arrived = false;

export function SignpostHome({ popups, ...home }: SignpostHomeProps) {
  return (
    <View style={styles.home} testID="home">
      <Unfitted>
        <Signpost {...home} />
      </Unfitted>
      {popups}
    </View>
  );
}

function Signpost({
  name,
  locks,
  labelOf,
  next,
  planColour,
  inView,
  open,
  openSettings,
  tag,
}: Omit<SignpostHomeProps, 'popups'>) {
  const { t } = useTranslation();
  const { width, height } = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const still = useReducedMotion();
  const updates = useUpdates();
  const layout = layoutOf({ width, height }, bars);
  const { scale, signScale } = layout;
  const greeting = t(`home.signpost.${greetingAt(useHour())}`);
  const turns = useArrival(inView, still);

  // Whether the words of each sign go with the card.
  const [words] = useState(standing);

  // The thing under the finger, whose card stands ready under it.
  const [aimed, setAimed] = useState<Thing>();
  const leaving = useRef(false);
  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      homeInView();
    }, []),
  );

  function openingOf(thing: Thing): Opening {
    const screen = { width, height };
    if (thing === 'plan') {
      const from = layout.plan;
      return { from, round: from.height / 2, screen, colour: colours.surface, page: planColour };
    }
    if (thing === 'start') {
      const from = layout.start;
      return {
        from,
        round: from.height / 2,
        screen,
        colour: green.middle,
        page: colours.background,
        waits: true,
      };
    }
    return {
      from: layout.signs[thing].face,
      round: signRound * signScale,
      screen,
      colour: signBlue,
      page: partColours[thing].pill,
      words: words[thing],
    };
  }
  const opening = aimed === undefined || still ? undefined : openingOf(aimed);

  /** Makes a thing ready under the finger. While a page is on its way, Home takes no touch. */
  function aim(thing: Thing): boolean {
    if (leaving.current || onWayBack()) return false;
    setAimed(thing);
    return true;
  }

  /** Opens the page of a thing out of it, or in the usual way with reduced motion. */
  function go(thing: Thing, openPage: () => void) {
    if (still) {
      openPage();
      return;
    }
    if (leaving.current || onWayBack()) return;
    setAimed(thing);
    const from = openingOf(thing);
    // A second tap while Home gives way opens nothing more.
    leaving.current = from.waits !== true;
    openFrom(from, openPage, () => {
      leaving.current = false;
    });
  }

  return (
    <Animated.View style={[styles.fill, { opacity: shownWhile(covered) }]}>
      <Image
        source={groundPicture}
        resizeMode="stretch"
        fadeDuration={0}
        style={[styles.fill, { width, height }]}
      />
      <Image
        source={postPicture}
        resizeMode="stretch"
        fadeDuration={0}
        style={[styles.at, box(layout.post)]}
      />
      {signs.map((sign, index) => {
        const word = t(`home.signpost.signs.${sign}`);
        return (
          <SignOnPost
            key={sign}
            sign={sign}
            place={layout.signs[sign]}
            scale={signScale}
            turn={turns[index]}
            gone={wordStyle(layout.signs[sign].face, { width, height }, words[sign])}
            lifted={aimed === sign}
            locked={locks[sign] === 'locked'}
            label={labelOf(sign, word)}
            onPressIn={() => {
              // The sign clicks as it gives way under the finger, and has the thud of every button as it opens.
              if (aim(sign)) choiceHaptic();
            }}
            onPress={() => {
              // A locked part says in a popup why it is locked.
              if (locks[sign] !== 'open') open(sign);
              else {
                go(sign, () => {
                  open(sign);
                });
              }
            }}
          />
        );
      })}
      {opening === undefined ? null : (
        <Card key={`${String(aimed)} ${String(width)} ${String(height)}`} opening={opening} />
      )}
      <Animated.View
        pointerEvents="box-none"
        style={[styles.fill, styles.front, { opacity: restShown }]}
      >
        <View pointerEvents="box-none" style={[styles.at, styles.head, box(layout.head)]}>
          <AppText
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            maxFontSizeMultiplier={1.15}
            style={[styles.greeting, { marginStart: 24 * scale, fontSize: 24 * scale }]}
          >
            {name === '' ? greeting : t('home.signpost.named', { greeting, name })}
          </AppText>
          {tag}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('start.settings')}
            onPress={openSettings}
            style={[styles.middle, styles.gear, { marginEnd: 14 * scale, width: 48 * scale }]}
            testID="settings"
          >
            {({ pressed }) => (
              <View style={pressed && styles.pressed}>
                <Icon icon={Settings} size={25 * scale} strokeWidth={1.9} />
              </View>
            )}
          </Pressable>
        </View>
        <PlanButton
          at={layout.plan}
          size={26 * scale}
          label={labelOf('plan', t('home.parts.plan'))}
          onPressIn={() => {
            aim('plan');
          }}
          onPress={() => {
            go('plan', () => {
              open('plan');
            });
          }}
        />
        <StartButton
          at={layout.start}
          scale={scale}
          next={next}
          onPressIn={() => {
            if (next.grows) aim('start');
          }}
          onPress={() => {
            if (next.grows) go('start', next.start);
            else next.start();
          }}
        />
        {updates.state === 'none' ? null : (
          <View
            style={[
              styles.at,
              styles.notice,
              { left: layout.plan.x, right: layout.plan.x, bottom: height - layout.plan.y + 10 },
            ]}
          >
            <UpdateNotice />
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

/** The words of every sign, as they stand on the post. */
function standing(): Readonly<Record<Sign, Animated.Value>> {
  const word = () => new Animated.Value(0, { useNativeDriver: true });
  return {
    book: word(),
    signs: word(),
    practice: word(),
    exam: word(),
    sim: word(),
    drive: word(),
  };
}

/** Shows a thing until a value is 1. */
function shownWhile(value: Animated.Value) {
  return value.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
}

const box = ({ x, y, width, height }: Place) => ({ left: x, top: y, width, height });

/** The hour of the day, again each time Home or the app comes into view. */
function useHour(): number {
  const [hour, setHour] = useState(() => new Date().getHours());
  useFocusEffect(
    useCallback(() => {
      const read = () => {
        setHour(new Date().getHours());
      };
      read();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') read();
      });
      return () => {
        subscription.remove();
      };
    }, []),
  );
  return hour;
}

/** How far each sign has turned into its place, from 0 to 1: from the top down as the app opens, and at once after that. */
function useArrival(inView: boolean, still: boolean): readonly Animated.Value[] {
  const [turns] = useState(() => signs.map(() => new Animated.Value(arrived || still ? 1 : 0)));
  useEffect(() => {
    if (!inView || arrived || still) return;
    arrived = true;
    Animated.stagger(
      arrival.apart,
      turns.map((turn) =>
        Animated.timing(turn, {
          toValue: 1,
          duration: arrival.each,
          easing: Easing.bezier(0.3, 0.4, 0.3, 1),
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [inView, still, turns]);
  return turns;
}

/** One sign. It gives way a little under the finger, to the side that it points at. */
function SignOnPost({
  sign,
  place,
  scale,
  turn,
  gone,
  lifted,
  locked,
  label,
  onPressIn,
  onPress,
}: {
  sign: Sign;
  place: SignPlace;
  scale: number;
  turn: Animated.Value | undefined;
  /** How it goes with its card. */
  gone: ReturnType<typeof wordStyle>;
  /** Whether it lies over its card, while the finger is on it and after. */
  lifted: boolean;
  locked: boolean;
  label: string;
  onPressIn: () => void;
  onPress: () => void;
}) {
  const [held] = useState(() => new Animated.Value(0));
  const { face, picture, square, post, side } = place;
  // The picture turns round the post, so its frame reaches as far on both sides of it.
  const reach = Math.max(post - picture.x, picture.x + picture.width - post);
  const hold = (toValue: 0 | 1) => {
    Animated.timing(held, {
      toValue,
      duration: toValue === 1 ? 130 : 420,
      easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
      useNativeDriver: true,
    }).start();
  };
  const turning =
    turn === undefined
      ? undefined
      : {
          opacity: turn.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }),
          transform: [
            { perspective: eye * scale },
            {
              translateX: held.interpolate({
                inputRange: [0, 1],
                outputRange: [0, side * 8 * scale],
              }),
            },
            {
              rotateY: turn.interpolate({
                inputRange: [0, 1],
                outputRange: [`${String(side * 82)}deg`, '0deg'],
              }),
            },
          ],
        };
  return (
    <Animated.View style={[styles.at, box(face), lifted && styles.lifted, gone]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.at,
          { left: post - reach, top: picture.y, width: 2 * reach, height: picture.height },
          turning,
        ]}
      >
        <Image
          source={signPictures[sign]}
          fadeDuration={0}
          style={[
            styles.at,
            {
              left: reach - post + picture.x,
              top: 0,
              width: picture.width,
              height: picture.height,
            },
          ]}
        />
        {locked ? (
          <View
            style={[
              styles.at,
              styles.middle,
              styles.lock,
              {
                left: reach - post + square.x + 8 * scale,
                top: square.y - picture.y + 8 * scale,
                width: 22 * scale,
                height: 22 * scale,
                borderRadius: 11 * scale,
              },
            ]}
            testID={`sign-${sign}-lock`}
          >
            <Icon icon={Lock} size={12.5 * scale} strokeWidth={2.4} />
          </View>
        ) : null}
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={{ top: 10 * scale, bottom: 10 * scale }}
        onPressIn={() => {
          hold(1);
          onPressIn();
        }}
        onPressOut={() => {
          hold(0);
        }}
        onPress={onPress}
        style={styles.fill}
        testID={`sign-${sign}`}
      />
    </Animated.View>
  );
}

/** The card that comes out from under a sign or a button, takes the colour of the page and grows with it. */
function Card({ opening }: { opening: Opening }) {
  const [style] = useState(() => cardStyles(opening));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.at, styles.card, style.frame, { opacity: cardShown }]}
    >
      <Animated.View style={[styles.fill, styles.clip, style.edge]}>
        <View style={[styles.fill, { backgroundColor: opening.colour }]} />
        <Animated.View
          style={[styles.fill, { backgroundColor: opening.page, opacity: colourShown }]}
        />
      </Animated.View>
    </Animated.View>
  );
}

interface ButtonProps {
  at: Place;
  onPressIn: () => void;
  onPress: () => void;
}

/** Din plan, a calendar in a white round. */
function PlanButton({
  at,
  size,
  label,
  onPressIn,
  onPress,
}: ButtonProps & { size: number; label: string }) {
  const sink = useSink();
  return (
    <Animated.View style={[styles.at, box(at), sink.style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={() => {
          sink.onPressIn();
          onPressIn();
        }}
        onPressOut={sink.onPressOut}
        onPress={onPress}
        style={[styles.fill, styles.middle, styles.plan, { borderRadius: at.height / 2 }]}
        testID="plan-button"
      >
        <Icon icon={CalendarIcon} size={size} strokeWidth={1.9} />
      </Pressable>
    </Animated.View>
  );
}

/** The one thing to do now: the next step of the plan, with its minutes. */
function StartButton({
  at,
  scale,
  next,
  onPressIn,
  onPress,
}: ButtonProps & { scale: number; next: NextOnHome }) {
  const { t } = useTranslation();
  const sink = useSink();
  const line = { fontSize: 14 * scale, lineHeight: 18 * scale };
  return (
    <Animated.View style={[styles.at, box(at), sink.style]}>
      <Pressable
        accessibilityRole="button"
        onPressIn={() => {
          sink.onPressIn();
          onPressIn();
        }}
        onPressOut={sink.onPressOut}
        onPress={onPress}
        style={[
          styles.fill,
          styles.start,
          { borderRadius: at.height / 2, paddingStart: 27 * scale, paddingEnd: 20 * scale },
        ]}
        testID="start"
      >
        <View style={styles.words}>
          <View style={[styles.line, { gap: 10 * scale }]}>
            <AppText
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              style={[
                styles.onGreen,
                styles.label,
                { fontSize: 18 * scale, lineHeight: 22 * scale },
              ]}
            >
              {next.label}
            </AppText>
            {next.minutes === undefined ? null : (
              <AppText maxFontSizeMultiplier={1.15} style={[styles.onGreen, line]}>
                {t('plan.session.minutes', { minutes: next.minutes })}
              </AppText>
            )}
          </View>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
            maxFontSizeMultiplier={1.15}
            style={[styles.onGreen, line]}
          >
            {next.title}
          </AppText>
        </View>
        <Icon
          icon={ArrowRight}
          directional
          colour={colours.onAccent}
          size={24 * scale}
          strokeWidth={2.2}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  home: {
    flex: 1,
    overflow: 'hidden',
    direction: 'ltr',
    backgroundColor: colours.background,
  },
  fill: StyleSheet.absoluteFill,
  at: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.55 },
  // The card lies over every other sign, and under the words of its own and under the buttons.
  card: { left: 0, top: 0, overflow: 'hidden', zIndex: 1 },
  lifted: { zIndex: 2 },
  front: { zIndex: 3 },
  head: { flexDirection: 'row', alignItems: 'center' },
  greeting: { flex: 1, fontWeight: '600', letterSpacing: -0.3 },
  gear: { height: '100%' },
  lock: { backgroundColor: colours.surface },
  plan: {
    backgroundColor: colours.surface,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.45)',
  },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: green.middle,
    experimental_backgroundImage: `linear-gradient(180deg, ${green.upper}, ${green.lower})`,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.55)',
  },
  words: { flex: 1, minWidth: 0, marginEnd: 8 },
  line: { flexDirection: 'row', alignItems: 'baseline' },
  label: { flexShrink: 1, fontWeight: '600' },
  onGreen: { color: colours.onAccent },
  notice: { borderRadius: 16, backgroundColor: colours.surface },
});
