// Home as a signpost (WP-258), which the PO tries in the development build:
// six direction signs on one post, one for each part of the app, on soft
// colours that go down into the milk white. Over them stands only the
// greeting of the hour with the learner's name, and the settings. Under them
// stand the plan, as a calendar, and one green button with the next step.
//
// As the app opens, the signpost comes from afar and its signs swing out, and
// a finger turns them round the post (turning.ts).
//
// There is no door between Home and a page: the sign comes off the post, takes
// the colour of its page and grows until it is the page (growth.ts).
import { useFocusEffect, useNavigation } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Lock from 'lucide-react-native/icons/lock';
import Settings from 'lucide-react-native/icons/settings';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  AppState,
  Easing,
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Lock as LockOf } from '../access/locks';
import { AppText } from '../design/AppText';
import { Unfitted } from '../design/fit';
import { goGreen } from '../design/GoButton';
import { choiceHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { useSink } from '../design/useSink';
import { partColours, type Part } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { settingsColours } from '../settings/settingsLook';
import { UpdatePrompt } from '../updates/UpdatePrompt';

import { greetingAt } from './greeting';
import {
  cardShown,
  cardStyles,
  colourShown,
  directionLeft,
  restShown,
  shadeShown,
  shadeStyles,
  spreadStyle,
  stands,
  wordStyle,
  type Opening,
  type Tile,
} from './growth';
import {
  drawnTile,
  layoutOf,
  signs,
  signSlop,
  type Place,
  type Sign,
  type SignPlace,
} from './layout';
import {
  covered,
  homeInView,
  homeStaysUnder,
  isReady,
  isWaiting,
  letGo,
  makeAhead,
  onWayBack,
  openFrom,
} from './opening';
import {
  flyingThings,
  groundPicture,
  planPicture,
  postPicture,
  shadePictures,
  signPictures,
  spreadPicture,
} from './pictures';
import { comingStyle, comingTime, postShown, signStyle, turnedBy } from './turning';

/** The blue of the signs as the light of the sketch shows it, which the card has as it comes out from under its sign. */
const signBlue = '#205589';
/** The sky behind the gear. */
const skyBlue = '#98b8ed';
/** The corner of a sign, in dp of the sketch. */
const signRound = 5;
/** In dp: how far a finger goes to the side before it turns the signs, and up or down before it does not. */
const finger = { along: 10, aside: 18 } as const;
/** How the signs go back when the finger lets go. */
const back = { stiffness: 62, damping: 13, mass: 1 } as const;
/** How far a sign gives way under the finger, in dp of the sketch. */
const gives = 8;

/** What has a page that is made ahead. */
type Ahead = Sign | 'plan' | 'settings';

/**
 * The pages that are made ahead, each behind its sign, the button of the plan
 * or the gear, with the names of their routes. A page that is made while its card
 * grows makes the card halt, for a tenth of a second at a time on a new phone.
 *
 * The navigator lays each new one before the others, and a page that opens
 * takes away those before it (`useWayFor`). So the pages that the learner opens
 * most are made last.
 */
const pagesAhead: readonly (readonly [thing: Ahead, route: string])[] = [
  ['settings', 'settings'],
  ['plan', 'plan'],
  ['drive', 'driving/index'],
  ['sim', 'simulator/index'],
  ['exam', 'exam/index'],
  ['practice', 'practice/index'],
  ['signs', 'signs/index'],
  ['book', 'book/index'],
];
/**
 * In ms: how long Home has been at rest before a page is made ahead, and how
 * long the next one waits for that. A page that has just closed is made again
 * almost at once.
 */
const quiet = { first: 600, next: 300, again: 60 } as const;

/** What the phone moves of every sign: whether its words go with its card, whether its thing flies, and how far it gives way under the finger. */
const words = perSign();
const flies = perSign();
const held = perSign();

/** What a page can grow out of on Home. */
type Thing = Ahead | 'start';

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
  /** What makes the page of a part or the settings, which nobody sees yet, or undefined for a part that is still to come. */
  prepare: (thing: Ahead) => (() => void) | undefined;
  openSettings: () => void;
  tag?: ReactNode;
  popups: ReactNode;
}

/** The signpost comes once, as the app opens. */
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
  prepare,
  openSettings,
  tag,
}: Omit<SignpostHomeProps, 'popups'>) {
  const { t } = useTranslation();
  const { width, height } = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const still = useReducedMotion();
  const { language, direction } = useLanguage();
  const layout = layoutOf({ width, height }, bars, language);
  const { scale, signScale } = layout;
  const greeting = t(`home.signpost.${greetingAt(useHour())}`);
  const { come, here } = useComing(inView, still);
  const { turning, turned } = useTurning(still, width);

  // The thing under the finger, whose card stands ready under it.
  const [aimed, setAimed] = useState<Thing>();
  const leaving = useRef(false);
  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      homeInView();
    }, []),
  );

  const clearWayFor = useWayFor();

  function openingOf(thing: Thing): Opening {
    const screen = { width, height };
    if (thing === 'plan') {
      const from = layout.plan;
      return {
        thing,
        from,
        round: from.height / 2,
        screen,
        colour: planColour,
        page: planColour,
      };
    }
    if (thing === 'settings') {
      const from = layout.gear;
      return {
        thing,
        from,
        round: from.height / 2,
        screen,
        colour: skyBlue,
        page: settingsColours.pill,
      };
    }
    if (thing === 'start') {
      const from = layout.start;
      return {
        thing,
        from,
        round: from.height / 2,
        screen,
        colour: goGreen.middle,
        page: colours.background,
        waits: true,
      };
    }
    return {
      thing,
      from: layout.signs[thing].under,
      round: signRound * signScale,
      screen,
      colour: signBlue,
      page: partColours[thing].pill,
      words: words[thing],
      held: held[thing],
      tile: tileOf(thing),
    };
  }

  function tileOf(sign: Sign): Tile {
    const { tile, side } = layout.signs[sign];
    return {
      x: tile.x,
      y: tile.y,
      half: drawnTile.half * signScale * tile.large,
      thing: flyingThings[sign],
      side: drawnTile.thing * signScale * tile.large,
      wide: tile.wide,
      flies: flies[sign],
      held: held[sign],
      gives: side * gives * signScale,
    };
  }
  const opening = aimed === undefined || still ? undefined : openingOf(aimed);
  const onTouch = usePagesAhead(here && inView && !still && homeStaysUnder, (thing, route) => {
    const from = openingOf(thing);
    const make = prepare(thing);
    const isLocked = thing !== 'settings' && locks[thing] !== 'open';
    if (isLocked || make === undefined || isReady(from)) return false;
    makeAhead(from, route, make);
    return true;
  });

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
    openFrom(
      from,
      () => {
        clearWayFor(thing);
        openPage();
      },
      () => {
        leaving.current = false;
      },
    );
  }

  return (
    <GestureDetector gesture={turning}>
      <Animated.View
        onTouchStart={() => {
          onTouch(true);
        }}
        onTouchEnd={() => {
          onTouch(false);
        }}
        onTouchCancel={() => {
          onTouch(false);
        }}
        style={[styles.fill, { opacity: shownWhile(covered) }]}
      >
        <Image
          source={groundPicture}
          resizeMode="stretch"
          fadeDuration={0}
          style={[styles.fill, { width, height }]}
        />
        <Animated.View
          style={[styles.fill, comingStyle(come, signScale, layout.eyes - height / 2)]}
        >
          <Animated.Image
            source={postPicture}
            resizeMode="stretch"
            fadeDuration={0}
            style={[styles.at, box(layout.post), { opacity: postShown(come) }]}
          />
          {signs.map((sign, index) => {
            return (
              <SignOnPost
                key={sign}
                sign={sign}
                picture={signPictures[language][sign]}
                place={layout.signs[sign]}
                scale={signScale}
                index={index}
                come={come}
                turned={turned}
                screen={{ width, height }}
                lifted={aimed === sign}
                locked={locks[sign] === 'locked'}
                label={labelOf(sign, t(`home.parts.${sign}`))}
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
        </Animated.View>
        <Animated.View
          pointerEvents="box-none"
          style={[styles.fill, styles.front, { opacity: restShown }]}
        >
          <View
            pointerEvents="box-none"
            style={[styles.at, styles.head, box(layout.head), { direction }]}
          >
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              maxFontSizeMultiplier={1.15}
              style={[
                styles.greeting,
                { marginStart: 24 * scale, marginEnd: 8 * scale, fontSize: 24 * scale },
              ]}
            >
              {name === '' ? greeting : t('home.signpost.named', { greeting, name })}
            </AppText>
            {tag}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('start.settings')}
              onPressIn={() => {
                aim('settings');
              }}
              onPress={() => {
                go('settings', openSettings);
              }}
              style={[
                styles.middle,
                styles.gear,
                { marginEnd: layout.gearSide, width: layout.gear.width },
              ]}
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
            side={planSide * scale}
            ground={planColour}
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
          <UpdatePrompt />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

/** A value for every sign, which is 0 as the sign stands on the post. */
function perSign(): Readonly<Record<Sign, Animated.Value>> {
  const value = () => new Animated.Value(0, { useNativeDriver: true });
  return {
    book: value(),
    signs: value(),
    practice: value(),
    exam: value(),
    sim: value(),
    drive: value(),
  };
}

/**
 * Makes the pages behind the signs ahead, one by one while Home rests, so that
 * each is there as soon as a finger opens it. A finger on Home comes first.
 *
 * @param make Makes a page, or says that there is nothing to make.
 * @returns Tells that a finger touches Home, or has let go of it.
 */
function usePagesAhead(
  may: boolean,
  make: (thing: Ahead, route: string) => boolean,
): (isDown: boolean) => void {
  const touched = useRef({ isDown: false, at: 0 });
  const hasBegun = useRef(false);
  const makes = useRef(make);
  useEffect(() => {
    makes.current = make;
  });
  useEffect(() => {
    if (!may) return undefined;
    const left = [...pagesAhead];
    let timer: ReturnType<typeof setTimeout>;
    const wait = (long: number) => {
      timer = setTimeout(() => {
        const { isDown, at } = touched.current;
        const more = quiet.first - (isDown || isWaiting() ? 0 : Date.now() - at);
        if (more > 0) {
          wait(more);
          return;
        }
        // The pages that stand ready already take no time.
        for (;;) {
          const [next] = left.splice(0, 1);
          if (next === undefined) return;
          if (makes.current(...next)) break;
        }
        wait(quiet.next);
      }, long);
    };
    wait(hasBegun.current ? quiet.again : quiet.first);
    hasBegun.current = true;
    return () => {
      clearTimeout(timer);
    };
  }, [may]);
  return (isDown) => {
    touched.current = { isDown, at: Date.now() };
  };
}

/**
 * Takes away the pages made ahead that lie before the page of a thing, so that
 * this one keeps its place among the screens as it opens. Android goes on
 * drawing what React takes out of a screen that has been moved, so an old title
 * would show under the new one. Home makes the others again when it is back.
 */
function useWayFor(): (thing: Thing) => void {
  const navigation = useNavigation();
  return (thing) => {
    const state = navigation.getState();
    const page = pagesAhead.find(([behind]) => behind === thing)?.[1];
    if (state === undefined || page === undefined) return;
    const ahead = state.routes.slice(state.index + 1).map(({ name }) => name);
    const routeNames = ahead.slice(0, Math.max(0, ahead.indexOf(page)));
    if (routeNames.length > 0) {
      navigation.dispatch({ type: 'REMOVE_ROUTES', payload: { routeNames } });
    }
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

/** How far the signpost has come, from 0 to 1, and whether it is here: once as the app opens, and at once after that. */
function useComing(inView: boolean, still: boolean): { come: Animated.Value; here: boolean } {
  const [here, setHere] = useState(arrived || still);
  const [come] = useState(
    () => new Animated.Value(arrived || still ? 1 : 0, { useNativeDriver: true }),
  );
  useEffect(() => {
    if (!inView || arrived || still) return;
    arrived = true;
    Animated.timing(come, {
      toValue: 1,
      duration: comingTime,
      // Each thing that comes is soft by itself.
      easing: (share) => share,
      useNativeDriver: true,
    }).start(() => {
      setHere(true);
    });
  }, [inView, still, come]);
  return { come, here };
}

/** Lets a finger turn the signs round the post. It holds them where they are, and they go back when it lets go. */
function useTurning(still: boolean, width: number) {
  // How far the finger has gone, in dp, which the phone follows without JavaScript.
  const [pulled] = useState(() => new Animated.Value(0, { useNativeDriver: true }));
  const [follow] = useState(() =>
    Animated.event([{ nativeEvent: { handlerData: { translationX: pulled } } }], {
      useNativeDriver: true,
    }),
  );
  const away = useRef(false);
  const turning = usePanGesture({
    enabled: !still,
    useAnimated: true,
    activeOffsetX: [-finger.along, finger.along],
    failOffsetY: [-finger.aside, finger.aside],
    onBegin: () => {
      if (!away.current) return;
      pulled.stopAnimation();
      pulled.extractOffset();
    },
    onActivate: () => {
      away.current = true;
    },
    onUpdate: follow,
    onFinalize: () => {
      if (!away.current) return;
      pulled.flattenOffset();
      Animated.spring(pulled, {
        ...back,
        toValue: 0,
        restDisplacementThreshold: 0.3,
        restSpeedThreshold: 0.3,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) away.current = false;
      });
    },
  });
  return { turning, turned: turnedBy(pulled, width) };
}

/** One sign. It gives way a little under the finger, to the side that it points at. */
function SignOnPost({
  sign,
  picture: drawn,
  place,
  scale,
  index,
  come,
  turned,
  screen: { width, height },
  lifted,
  locked,
  label,
  onPressIn,
  onPress,
}: {
  sign: Sign;
  /** The sign with its word. */
  picture: ImageSourcePropType;
  place: SignPlace;
  scale: number;
  /** Which one it is from the top of the post. */
  index: number;
  /** How far the signpost has come, and how far a finger has turned its signs. */
  come: Animated.Value;
  turned: ReturnType<typeof turnedBy>;
  screen: Opening['screen'];
  /** Whether it lies over its card, while the finger is on it and after. */
  lifted: boolean;
  locked: boolean;
  label: string;
  onPressIn: () => void;
  onPress: () => void;
}) {
  const { face, pivot, picture, square } = place;
  const thing = flyingThings[sign];
  const side = drawnTile.thing * scale;
  // The view of the picture has its middle on the pivot, and turns round it.
  const reach = Math.max(-picture.x, picture.x + picture.width);
  const rise = Math.max(-picture.y, picture.y + picture.height);
  const gone = wordStyle(face, { width, height }, words[sign]);
  const turning = signStyle({
    place,
    index,
    size: scale,
    come,
    turned,
    direction: directionLeft(words[sign]),
    held: held[sign],
    gives: gives * scale,
  });
  const hold = () => {
    Animated.timing(held[sign], {
      toValue: 1,
      duration: 130,
      easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
      useNativeDriver: true,
    }).start();
  };
  return (
    <Animated.View style={[styles.at, box(face), lifted && styles.lifted, gone]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.at,
          { left: pivot.x - reach, top: pivot.y - rise, width: 2 * reach, height: 2 * rise },
          turning,
        ]}
      >
        <Image
          source={drawn}
          fadeDuration={0}
          style={[
            styles.at,
            {
              left: reach + picture.x,
              top: rise + picture.y,
              width: picture.width,
              height: picture.height,
            },
          ]}
        />
        <Animated.Image
          source={thing}
          resizeMode="contain"
          fadeDuration={0}
          style={[
            styles.at,
            {
              left: reach + square.x - side / 2,
              top: rise + square.y - side / 2,
              width: side,
              height: side,
              opacity: stands(flies[sign]),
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
                left: reach + square.x + 6 * scale,
                top: rise + square.y + 6 * scale,
                width: 19 * scale,
                height: 19 * scale,
                borderRadius: 9.5 * scale,
              },
            ]}
            testID={`sign-${sign}-lock`}
          >
            <Icon icon={Lock} size={11 * scale} strokeWidth={2.4} />
          </View>
        ) : null}
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={{ top: signSlop * scale, bottom: signSlop * scale }}
        onPressIn={() => {
          hold();
          onPressIn();
        }}
        onPressOut={() => {
          if (!isWaiting()) letGo(held[sign]);
        }}
        onPress={() => {
          onPress();
          // It stays pressed until its page is there.
          if (isWaiting()) hold();
        }}
        style={styles.fill}
        testID={`sign-${sign}`}
      />
    </Animated.View>
  );
}

/** What the soft shadow of a card is drawn of. */
const shadowOf = [
  ['sides', shadePictures.sides],
  ['upper', shadePictures.edge],
  ['lower', shadePictures.edge],
] as const;

/** The card that comes out from under a sign or a button, takes the colour of the page and grows with it. */
function Card({ opening }: { opening: Opening }) {
  const { tile } = opening;
  const [style] = useState(() => cardStyles(opening));
  const [spreads] = useState(() => (tile === undefined ? undefined : spreadStyle(opening, tile)));
  const [shade] = useState(() => shadeStyles(opening));
  const { width, height, transform } = style.frame;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.at, styles.card, { width, height, transform, opacity: shadeShown }]}
      >
        {shadowOf.map(([part, source]) => (
          <Animated.Image
            key={part}
            source={source}
            resizeMode="stretch"
            fadeDuration={0}
            style={[styles.at, shade[part]]}
          />
        ))}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.at, styles.card, styles.clip, style.frame, { opacity: cardShown }]}
      >
        <Animated.View style={[styles.fill, styles.clip, style.edge]}>
          <View style={[styles.fill, { backgroundColor: opening.colour }]} />
          {spreads === undefined ? null : (
            <Animated.View style={[styles.fill, style.inside]}>
              <Animated.Image
                source={spreadPicture}
                fadeDuration={0}
                tintColor={opening.page}
                style={[styles.at, spreads]}
              />
            </Animated.View>
          )}
          <Animated.View
            style={[
              styles.fill,
              { backgroundColor: opening.page, opacity: colourShown(tile !== undefined) },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </>
  );
}

interface ButtonProps {
  at: Place;
  onPressIn: () => void;
  onPress: () => void;
}

/** How large the picture of the calendar is on its button, with its shadow, in dp of the sketch. */
const planSide = 51;

/** Din plan, a calendar with its check in a round of the green of the plan. */
function PlanButton({
  at,
  side,
  ground,
  label,
  onPressIn,
  onPress,
}: ButtonProps & { side: number; ground: string; label: string }) {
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
        style={[
          styles.fill,
          styles.middle,
          styles.plan,
          { borderRadius: at.height / 2, backgroundColor: ground },
        ]}
        testID="plan-button"
      >
        <Image source={planPicture} fadeDuration={0} style={{ width: side, height: side }} />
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
  const { direction } = useLanguage();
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
          {
            direction,
            borderRadius: at.height / 2,
            paddingStart: 27 * scale,
            paddingEnd: 20 * scale,
          },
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
  card: { left: 0, top: 0, zIndex: 1 },
  lifted: { zIndex: 2 },
  front: { zIndex: 3 },
  head: { flexDirection: 'row', alignItems: 'center' },
  greeting: { flex: 1, fontWeight: '600', letterSpacing: -0.3 },
  gear: { height: '100%' },
  lock: { backgroundColor: colours.surface },
  plan: { boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.45)' },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: goGreen.middle,
    experimental_backgroundImage: `linear-gradient(180deg, ${goGreen.upper}, ${goGreen.lower})`,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.55)',
  },
  words: { flex: 1, minWidth: 0, marginEnd: 8 },
  line: { flexDirection: 'row', alignItems: 'baseline' },
  label: { flexShrink: 1, fontWeight: '600' },
  onGreen: { color: colours.onAccent },
});
