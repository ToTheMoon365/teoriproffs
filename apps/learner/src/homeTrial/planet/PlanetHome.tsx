// Home on a planet of the learner's own (WP-257): each part of the app is a
// place on its road, and the learner's car drives there with a swipe. Everything
// learned makes the planet greener. The first place is the next step.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { textStyle } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { choiceHaptic } from '../../design/haptics';
import { fontFamily } from '../../design/tokens';
import type { Part } from '../../home/parts';
import { BigButton, buttonText, footSizes, QuietButton } from '../BigButton';
import { placeNames, places } from '../facts';
import { Greeting } from '../Greeting';
import type { NewHomeProps } from '../newHome';
import { Question } from '../Question';
import { mod, smooth, useStage } from '../stage';
import { useCovered } from '../useCovered';
import { useFoot } from '../useFoot';
import { usePhoneBack } from '../usePhoneBack';

import { ChoosePlace } from './ChoosePlace';
import { placeCount, stagesAt } from './planet';
import type { Growth } from './planetPictures';
import { PlanetWorld } from './PlanetWorld';

/** How far a finger goes from one place to the next, in dp of the stage. */
const placeWide = 233;
/** The car goes on to the next place when the finger has gone this far, in places, with what it would go on in this time, in s. */
const turnsPage = 0.26;
const throwsFor = 0.16;
const spring = { mass: 1, stiffness: 150, damping: 25 } as const;
/** How fast the car turns round: half turns in a second. */
const turnsIn = 4.6;
/** How far the car goes the other way before it turns round, in places. */
const turnsAfter = 0.012;
/** How far it is from where the car stands to the crossing of the next step, in places. */
const toCrossing = 0.1;
/** How long the way in takes before the page opens, in ms. */
const wayIn = 300;

/** The colours of the button at each place: the next step in the app's blue, and each part in its own. */
const grounds = ['#29588e', '#567a26', '#ffcb3a', '#157f8c', '#6a52b3', '#c3502f', '#24609f'];
const words = ['#ffffff', '#ffffff', '#33270a', '#ffffff', '#ffffff', '#ffffff', '#ffffff'];
const stops = [0, 1, 2, 3, 4, 5, 6, 7];
const groundsRound = [...grounds, '#29588e'];
const wordsRound = [...words, '#ffffff'];

/** Where the car was when Home last showed it, and whether it has driven up to its first place. */
const kept = { at: 0, arrived: false };

/** A place between two whole ones that changes only in the middle, for the colours. */
function sharpened(at: number): number {
  'worklet';
  const round = mod(at, placeCount);
  const here = Math.floor(round);
  return here + smooth(0.35, 0.65, round - here);
}

export function PlanetHome({
  view,
  locks,
  inView,
  onStart,
  onOpen,
  onProgress,
  onSettings,
  tag,
}: NewHomeProps) {
  const stage = useStage();
  const fit = useFit();
  const foot = useFoot();
  const calm = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const leaving = useRef(false);

  const at = useSharedValue(kept.at);
  const ahead = useSharedValue(0);
  const heading = useSharedValue(0);
  const zoom = useSharedValue(1);
  const grown = useSharedValue(view.level);
  const [motion] = useState({ at, ahead, heading, zoom, grown });
  /** The words and the button: 1 as Home rests, 0 on the way into a place. */
  const seen = useSharedValue(1);
  const sinks = useSharedValue(0);

  // The place that the car stands at, or is nearest to. It counts on past the last one.
  const [nearest, setNearest] = useState(kept.at);
  const slot = mod(nearest, placeCount);
  const arriving = useSharedValue(false);

  // The first time the car drives up to its place.
  useEffect(() => {
    if (!inView || !ready || kept.arrived) return;
    kept.arrived = true;
    if (calm) return;
    arriving.set(true);
    at.set(kept.at - 0.62);
    at.set(
      withTiming(kept.at, { duration: 1500, easing: Easing.out(Easing.cubic) }, () => {
        arriving.set(false);
      }),
    );
  }, [inView, ready, calm, at, arriving]);

  // The planet grows as far as the learner has come, each time Home comes into view.
  useEffect(() => {
    if (!inView) return;
    grown.set(withTiming(view.level, { duration: 1300, easing: Easing.inOut(Easing.quad) }));
  }, [inView, view.level, grown]);

  // Home stands as before when the learner comes back from a page.
  useCovered(() => {
    leaving.current = false;
    setChoosing(false);
    ahead.set(0);
    zoom.set(1);
    sinks.set(0);
    seen.set(1);
  });

  // The car turns round when it drives the other way, and stands facing on when it rests.
  const farthest = useSharedValue(kept.at);
  const back = useSharedValue(false);
  const turnRound = (toBack: boolean) => {
    'worklet';
    back.set(toBack);
    const from = heading.get();
    const to = toBack ? 1 : from >= 1 ? 2 : 0;
    heading.set(
      withTiming(
        to,
        { duration: (1000 * Math.abs(to - from)) / turnsIn, easing: Easing.linear },
        (done) => {
          if (done === true && to === 2) heading.set(0);
        },
      ),
    );
  };
  useAnimatedReaction(
    () => at.get(),
    (now, before) => {
      if (before === null || arriving.get()) {
        farthest.set(now);
        return;
      }
      const far = farthest.get();
      if (back.get()) {
        if (now < far) farthest.set(now);
        else if (now > far + turnsAfter) turnRound(false);
      } else if (now > far) farthest.set(now);
      else if (now < far - turnsAfter) turnRound(true);
    },
  );
  function arrive(to: number) {
    setNearest(to);
    kept.at = mod(to, placeCount);
    choiceHaptic();
  }
  useAnimatedReaction(
    () => Math.round(at.get()),
    (now, before) => {
      if (before !== null && now !== before && !arriving.get()) scheduleOnRN(arrive, now);
    },
  );
  /** Drives to a place, at the speed that the finger left. */
  const driveTo = (to: number, speed = 0) => {
    'worklet';
    at.set(
      withSpring(to, { ...spring, velocity: speed }, (done) => {
        if (done !== true) return;
        if (back.get()) turnRound(false);
        scheduleOnRN(setNearest, to);
      }),
    );
  };

  // ---- the finger
  const from = useSharedValue(0);
  const fromPlace = useSharedValue(0);
  const wide = placeWide * stage.scale;
  const pan = usePanGesture({
    enabled: !choosing,
    testID: 'planet-turn',
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onActivate: () => {
      'worklet';
      arriving.set(false);
      from.set(at.get());
      fromPlace.set(Math.round(at.get()));
    },
    onUpdate: (event) => {
      'worklet';
      // One swipe goes to the next place, not past it.
      const to = from.get() - event.translationX / wide;
      at.set(Math.min(fromPlace.get() + 1.12, Math.max(fromPlace.get() - 1.12, to)));
    },
    onDeactivate: (event) => {
      'worklet';
      // The finger may have gone further than the last picture shows.
      const speed = -event.velocityX / wide;
      const gone = from.get() - event.translationX / wide - fromPlace.get();
      const goes = Math.abs(gone + speed * throwsFor) > turnsPage ? Math.sign(gone) : 0;
      driveTo(fromPlace.get() + goes, speed);
    },
  });
  function press(x: number) {
    if (leaving.current) return;
    if (x > 0.76) driveTo(Math.round(at.get()) + 1);
    else if (x < 0.18) driveTo(Math.round(at.get()) - 1);
    else if (slot === 0) open('plan');
    else goIn();
  }
  const tap = useTapGesture({
    enabled: !choosing,
    testID: 'planet-tap',
    maxDistance: 12,
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(press, event.x / stage.width);
    },
  });
  const gestures = useExclusiveGestures(pan, tap);

  // ---- the ways on
  function open(part: Part) {
    if (leaving.current) return;
    // A locked part only says why, and Home stays as it is.
    leaving.current = locks[part] === 'open' || part === 'drive';
    onOpen(part);
  }
  /** Goes into the place where the car stands: closer and closer, and then its page opens. */
  function goIn() {
    if (leaving.current) return;
    const place = places[slot - 1];
    const part: Part | undefined = place;
    const opens = part === undefined ? view.leaves : locks[part] === 'open' || part === 'drive';
    const then = () => {
      if (part === undefined) onStart();
      else onOpen(part);
    };
    leaving.current = opens;
    if (!opens || calm) {
      then();
      return;
    }
    zoom.set(
      withTiming(part === undefined ? 1.45 : 1.9, {
        duration: 620,
        easing: Easing.bezier(0.5, 0, 0.3, 1),
      }),
    );
    // Towards the next step the car drives up to the crossing, and stops before it.
    if (part === undefined) {
      ahead.set(withTiming(toCrossing, { duration: 700, easing: Easing.bezier(0.4, 0, 0.2, 1) }));
    }
    seen.set(withTiming(0, { duration: 260 }));
    sinks.set(withTiming(1, { duration: 480, easing: Easing.bezier(0.5, 0, 0.8, 0.4) }));
    setTimeout(then, part === undefined ? 2 * wayIn : wayIn);
  }
  function choose(on: boolean) {
    setChoosing(on);
    if (!calm) {
      zoom.set(withTiming(on ? 0.86 : 1, { duration: 420, easing: Easing.bezier(0.5, 0, 0.2, 1) }));
    }
  }
  usePhoneBack(choosing, () => {
    choose(false);
  });

  const wordsStyle = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const footStyle = useAnimatedStyle(() => ({
    opacity: seen.get(),
    transform: [{ translateY: 180 * sinks.get() }],
  }));
  const groundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(sharpened(at.get()), stops, groundsRound),
  }));
  const place = places[slot - 1];
  const { low, high } = stagesAt(view.level);
  const growth: Growth = view.level < 0.28 ? 'white' : view.level < 0.78 ? 'half' : 'green';
  return (
    <View style={StyleSheet.absoluteFill} testID="planet-home">
      <PlanetWorld
        key={`${low ?? ''}-${high ?? ''}`}
        motion={motion}
        level={view.level}
        place={nearest}
        onReady={() => {
          setReady(true);
        }}
      />
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents={choosing ? 'none' : 'box-none'}
        accessibilityElementsHidden={choosing}
        importantForAccessibility={choosing ? 'no-hide-descendants' : 'auto'}
      >
        <Animated.View style={[StyleSheet.absoluteFill, wordsStyle]} pointerEvents="none">
          <Ask at={at} index={0} current={slot === 0}>
            <Question title={view.question} line={view.line} testID="new-home-question" />
          </Ask>
          {places.map((name, i) => (
            <Ask key={name} at={at} index={i + 1} current={slot === i + 1}>
              <Question
                title={placeNames[name]}
                line={locks[name] === 'locked' ? 'Ingår i Hela vägen' : view.lines[name]}
                testID={`planet-place-${name}`}
              />
            </Ask>
          ))}
        </Animated.View>
        <GestureDetector gesture={gestures}>
          <View
            style={[styles.turn, { bottom: foot.top + 8 * fit, minHeight: 200 * fit }]}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Kör till en annan plats"
            accessibilityValue={{ text: place === undefined ? view.question : placeNames[place] }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              driveTo(nearest + (nativeEvent.actionName === 'increment' ? 1 : -1));
            }}
            testID="planet-turn"
          />
        </GestureDetector>
        <Animated.View style={[StyleSheet.absoluteFill, wordsStyle]} pointerEvents="box-none">
          <Greeting
            view={view}
            onOpen={open}
            onProgress={onProgress}
            onSettings={onSettings}
            tag={tag}
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.foot,
            {
              bottom: foot.bottom,
              paddingHorizontal: footSizes.sides * fit,
              gap: footSizes.apart * fit,
            },
            footStyle,
          ]}
        >
          <BigButton
            label={place === undefined ? view.start : `Öppna ${placeNames[place]}`}
            ground={<Animated.View style={[StyleSheet.absoluteFill, groundStyle]} />}
            onPress={goIn}
            testID="start"
          >
            <ButtonWord at={at} word={view.start} atStep />
            <ButtonWord at={at} word="Öppna" />
          </BigButton>
          <QuietButton
            label="Välj själv"
            onPress={() => {
              if (!leaving.current) choose(true);
            }}
            testID="new-home-choose"
          />
        </Animated.View>
      </View>
      <ChoosePlace
        shown={choosing}
        growth={growth}
        locks={locks}
        onOpen={open}
        onBack={() => {
          choose(false);
        }}
      />
    </View>
  );
}

/** What stands over a place. It goes with the planet, and gives way before the next comes. */
function Ask({
  at,
  index,
  current,
  children,
}: {
  at: SharedValue<number>;
  index: number;
  current: boolean;
  children: ReactNode;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => {
    const away = mod(at.get() - index + placeCount / 2, placeCount) - placeCount / 2;
    return {
      opacity: 1 - smooth(0.02, 0.42, Math.abs(away)),
      transform: [{ translateX: Math.max(-1, Math.min(1, away)) * -56 * fit }],
    };
  });
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  );
}

/** The word on the button: Börja at the next step, and Öppna at the parts. */
function ButtonWord({
  at,
  word,
  atStep = false,
}: {
  at: SharedValue<number>;
  word: string;
  atStep?: boolean;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => {
    const round = mod(at.get() + placeCount / 2, placeCount) - placeCount / 2;
    // One word has gone before the other comes.
    const away = Math.abs(round);
    return {
      opacity: atStep ? 1 - smooth(0.26, 0.46, away) : smooth(0.54, 0.74, away),
      color: interpolateColor(sharpened(at.get()), stops, wordsRound),
    };
  });
  return (
    <Animated.Text
      style={[textStyle([{ fontFamily }, buttonText], 'ltr', fit), styles.word, style]}
    >
      {word}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  turn: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  word: {
    position: 'absolute',
  },
});
