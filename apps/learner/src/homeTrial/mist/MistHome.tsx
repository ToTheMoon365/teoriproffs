// Home where the mist lifts (WP-257): the more the learner knows, the further
// along the road they see. One question, one button, and a signpost beside the
// road for the learner who chooses. The road itself leads to Din plan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { pressHaptic } from '../../design/haptics';
import { Pressable } from '../../design/Pressable';
import { BigButton, buttonText, footSizes, QuietButton } from '../BigButton';
import { Greeting } from '../Greeting';
import { inks, type NewHomeProps } from '../newHome';
import { Question } from '../Question';
import { smooth, useStage } from '../stage';
import { useCovered } from '../useCovered';
import { useFoot } from '../useFoot';
import { usePhoneBack } from '../usePhoneBack';

import { MistWorld } from './MistWorld';
import { Signpost } from './Signpost';

/** How long the mist drifts before it comes to rest, in seconds of its own time and in ms. */
const drift = { far: 11, long: 14_000 } as const;
/** How long the car drives before the lesson opens, in ms. */
const driving = 720;
/** A press on the road that moves further than this strokes the mist away instead, in dp. */
const strokeFrom = 14;

/** How far the mist had lifted when Home last showed it, so that it goes on from there. */
let lifted = 0;

export function MistHome({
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

  const level = useSharedValue(lifted);
  const look = useSharedValue(0);
  const soft = useSharedValue(0);
  const gone = useSharedValue(0);
  const time = useSharedValue(0);
  const finger = useSharedValue({ x: 0, y: 0 });
  const clears = useSharedValue(0);
  const [motion] = useState({ level, look, soft, gone, time, finger, clears });
  /** The words and the button: 1 as Home rests, 0 as the eye turns or the car drives off. */
  const words = useSharedValue(1);
  const sinks = useSharedValue(0);

  /** The mist drifts for a while, and then it rests, so that the phone rests too. */
  const stir = useCallback(() => {
    if (calm) return;
    time.set(
      withTiming(time.get() + drift.far, {
        duration: drift.long,
        easing: Easing.out(Easing.quad),
      }),
    );
  }, [calm, time]);

  // The mist lifts as far as the learner has come, each time Home comes into view.
  useEffect(() => {
    if (!inView || !ready) return;
    const first = lifted === 0 && view.level > 0;
    level.set(
      withTiming(view.level, {
        duration: first ? 2600 : 1500,
        easing: Easing.inOut(Easing.quad),
      }),
    );
    lifted = view.level;
    stir();
  }, [inView, ready, view.level, level, stir]);

  // Home stands as before when the learner comes back from a page.
  useCovered(() => {
    leaving.current = false;
    setChoosing(false);
    gone.set(0);
    look.set(0);
    soft.set(0);
    sinks.set(0);
    words.set(1);
  });

  function choose(on: boolean) {
    setChoosing(on);
    if (!calm) {
      look.set(withTiming(on ? 1 : 0, { duration: 620, easing: Easing.bezier(0.45, 0, 0.1, 1) }));
    }
    soft.set(
      on ? withTiming(1, { duration: 240 }) : withDelay(300, withTiming(0, { duration: 240 })),
    );
    words.set(
      on ? withTiming(0, { duration: 130 }) : withDelay(150, withTiming(1, { duration: 280 })),
    );
  }
  usePhoneBack(choosing, () => {
    choose(false);
  });

  function open(part: Parameters<typeof onOpen>[0]) {
    if (leaving.current) return;
    // A locked part only says why, and Home stays as it is.
    leaving.current = locks[part] === 'open' || part === 'drive';
    onOpen(part);
  }

  function start() {
    if (leaving.current) return;
    if (!view.leaves || calm) {
      leaving.current = view.leaves;
      onStart();
      return;
    }
    leaving.current = true;
    gone.set(
      withTiming(1, { duration: driving + 80, easing: Easing.bezier(0.45, 0.02, 0.8, 0.7) }),
    );
    words.set(withTiming(0, { duration: 360 }));
    sinks.set(withTiming(1, { duration: 560, easing: Easing.bezier(0.5, 0, 0.8, 0.4) }));
    setTimeout(onStart, driving);
  }

  // The finger strokes the mist away where it touches it.
  const pressedAt = useRef({ x: 0, y: 0 });
  function touch(event: GestureResponderEvent) {
    finger.set({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
  }

  const wordsStyle = useAnimatedStyle(() => ({ opacity: words.get() }));
  const goalStyle = useAnimatedStyle(() => ({
    opacity: words.get() * smooth(0.02, 0.1, level.get()),
  }));
  const footStyle = useAnimatedStyle(() => ({
    opacity: words.get(),
    transform: [{ translateY: 200 * sinks.get() }],
  }));
  return (
    <View
      style={StyleSheet.absoluteFill}
      onTouchStart={(event) => {
        touch(event);
        clears.set(withTiming(1, { duration: 260 }));
        stir();
      }}
      onTouchMove={touch}
      onTouchEnd={() => {
        clears.set(withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) }));
      }}
      onTouchCancel={() => {
        clears.set(withTiming(0, { duration: 1400 }));
      }}
      testID="mist-home"
    >
      <MistWorld
        motion={motion}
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Din plan, ${view.plan}`}
          feel="none"
          onPressIn={({ nativeEvent }) => {
            pressedAt.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
          }}
          onPress={({ nativeEvent }) => {
            const { x, y } = pressedAt.current;
            if (Math.hypot(nativeEvent.pageX - x, nativeEvent.pageY - y) > strokeFrom) return;
            pressHaptic();
            open('plan');
          }}
          style={[styles.across, { top: stage.top + 290 * stage.scale, height: 400 * stage.scale }]}
          testID="mist-road"
        />
        <Animated.View style={[StyleSheet.absoluteFill, wordsStyle]} pointerEvents="box-none">
          <Question title={view.question} line={view.line} testID="new-home-question" />
          <Greeting
            view={view}
            onOpen={open}
            onProgress={onProgress}
            onSettings={onSettings}
            tag={tag}
          />
        </Animated.View>
        {view.goal === undefined ? null : (
          <Animated.View
            style={[
              styles.goal,
              {
                left: stage.left + (256 - 90) * stage.scale,
                width: 180 * stage.scale,
                top: stage.top + 296 * stage.scale - 9 * fit,
              },
              goalStyle,
            ]}
            pointerEvents="none"
          >
            <AppText style={styles.goalText}>{view.goal}</AppText>
          </Animated.View>
        )}
        <Animated.View
          style={[
            styles.across,
            {
              bottom: foot.bottom,
              paddingHorizontal: footSizes.sides * fit,
              gap: footSizes.apart * fit,
            },
            footStyle,
          ]}
        >
          <BigButton
            label={view.start}
            ground={<View style={[StyleSheet.absoluteFill, styles.blue]} />}
            onPress={start}
            testID="start"
          >
            <AppText style={buttonText}>{view.start}</AppText>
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
      <Signpost
        shown={choosing}
        locks={locks}
        onOpen={open}
        onBack={() => {
          choose(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  across: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  blue: {
    backgroundColor: '#29588e',
  },
  goal: {
    position: 'absolute',
    alignItems: 'center',
  },
  goalText: {
    color: inks.line,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
