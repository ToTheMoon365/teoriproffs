// The controls of a drive (S36): the turn signals under the left thumb and the
// pedal under the right one, as the stalk and the foot in a car (SWR-APP-409,
// SWR-APP-410). They answer at the touch, and both at once: one can show the
// way without letting go of the pedal.
import type { Line, Turn } from '@teoriproffs/simulator';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useLongPressGesture,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { choiceHaptic, pressHaptic } from '../design/haptics';
import { colours } from '../design/tokens';

export type Side = Exclude<Turn, 'straight'>;

/** How high the controls are, and how far they stand from the sides and from each other, in dp. */
const controlsHeight = 72;
const corner = 24;
const amber = '#ffb21a';

/**
 * A finger on a control, which holds it until it lets go, wherever it slides
 * meanwhile. React Native's own touches do not give two controls to two
 * fingers on every phone.
 */
function useHold(testID: string, onDown: () => void, onUp?: () => void) {
  return useLongPressGesture({
    minDuration: 0,
    maxDistance: 10_000,
    shouldCancelWhenOutside: false,
    disableReanimated: true,
    testID,
    onBegin: onDown,
    onFinalize: onUp,
  });
}

export function DriveControls({
  pressed,
  signal,
  line,
  onPedal,
  onArrow,
}: {
  /** Whether the pedal is held. */
  pressed: boolean;
  signal: Turn;
  /** What the teacher says now, which may be about a control (SWR-APP-422). */
  line: Line;
  onPedal: (down: boolean) => void;
  onArrow: (side: Side) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const pedal = useHold(
    'pedal-gesture',
    () => {
      pressHaptic();
      onPedal(true);
    },
    () => {
      onPedal(false);
    },
  );
  // The arrow that is on already needs no ring, but when it has to go off again.
  const aboutArrow = line.about === 'signal' && (signal !== 'right' || line.says === 'notThisExit');
  return (
    <GestureHandlerRootView
      style={[styles.controls, { height: controlsHeight * fit, gap: 12 * fit }]}
    >
      <View style={[styles.arrows, { width: 136 * fit, borderRadius: corner * fit }]}>
        <Arrow
          side="left"
          on={signal === 'left'}
          onTap={onArrow}
          label={t('simulator.driving.signalLeft')}
        />
        <View style={[styles.line, { marginVertical: 18 * fit }]} />
        <Arrow
          side="right"
          on={signal === 'right'}
          about={aboutArrow}
          onTap={onArrow}
          label={t('simulator.driving.signalRight')}
        />
      </View>
      <GestureDetector gesture={pedal}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={t('simulator.driving.pedal')}
          accessibilityHint={t('simulator.driving.release')}
          accessibilityState={{ selected: pressed }}
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={() => {
            onPedal(!pressed);
          }}
          style={[
            styles.pedal,
            { minHeight: controlsHeight * fit, borderRadius: corner * fit },
            pressed && styles.down,
            {
              transitionProperty: ['transform', 'backgroundColor'],
              transitionDuration: 120,
            },
          ]}
          testID="pedal"
        >
          <AppText numberOfLines={1} adjustsFontSizeToFit style={styles.hold}>
            {t('simulator.driving.pedal')}
          </AppText>
          <AppText numberOfLines={1} style={[styles.release, { marginTop: 2 * fit }]}>
            {t('simulator.driving.release')}
          </AppText>
          {line.about === 'pedal' ? <Ring testID="ring-pedal" /> : null}
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function Arrow({
  side,
  on,
  about = false,
  label,
  onTap,
}: {
  side: Side;
  on: boolean;
  about?: boolean;
  label: string;
  onTap: (side: Side) => void;
}) {
  const fit = useFit();
  const tap = useHold(`${side}-gesture`, () => {
    choiceHaptic();
    onTap(side);
  });
  return (
    <GestureDetector gesture={tap}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: on }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => {
          onTap(side);
        }}
        style={[styles.arrow, { minHeight: controlsHeight * fit, borderRadius: corner * fit }]}
        testID={`signal-${side}`}
      >
        <ArrowPicture side={side} colour={colours.mutedText} />
        {on ? <Lamp side={side} /> : null}
        {about ? <Ring testID={`ring-${side}`} /> : null}
      </View>
    </GestureDetector>
  );
}

function ArrowPicture({ side, colour }: { side: Side; colour: string }) {
  const fit = useFit();
  return (
    <Svg
      width={34 * fit}
      height={34 * fit}
      viewBox="0 0 34 34"
      style={side === 'right' && styles.mirrored}
    >
      <Path
        d="M4.5 17L16 6.2a1.2 1.2 0 0 1 2 .9v5h9.3a1.8 1.8 0 0 1 1.8 1.8v6.2a1.8 1.8 0 0 1-1.8 1.8H18v5a1.2 1.2 0 0 1-2 .9z"
        fill={colour}
      />
    </Svg>
  );
}

/** How long a lamp takes from one blink to the next, in milliseconds, and for how much of it the lamp is lit, as in the scene. */
const blink = 1000 / 1.45;
const litFor = 0.52;

/** The arrow of the turn signal that is on: it blinks, as the lamps of the car do. */
function Lamp({ side }: { side: Side }) {
  const fit = useFit();
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: blink, easing: Easing.linear }), -1));
    return () => {
      cancelAnimation(clock);
    };
  }, [clock]);
  const lit = useAnimatedStyle(() => ({ opacity: clock.get() < litFor ? 1 : 0 }));
  const over: ViewStyle = { borderRadius: corner * fit };
  return (
    <View style={[StyleSheet.absoluteFill, styles.over, styles.on, over]} testID={`on-${side}`}>
      <ArrowPicture side={side} colour="#b45309" />
      <Animated.View style={[StyleSheet.absoluteFill, styles.over, styles.lit, over, lit]}>
        <ArrowPicture side={side} colour="#3d2600" />
      </Animated.View>
    </View>
  );
}

/** What the teacher speaks of has a ring that breathes round it (SWR-APP-422). */
function Ring({ testID }: { testID: string }): ReactNode {
  const fit = useFit();
  const breath = useSharedValue(0);
  useEffect(() => {
    breath.set(
      withRepeat(withTiming(1, { duration: 1_000, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
    return () => {
      cancelAnimation(breath);
    };
  }, [breath]);
  const breathing = useAnimatedStyle(() => ({
    opacity: 1 - 0.65 * breath.get(),
    transform: [{ scale: 1 + 0.09 * breath.get() }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.ring,
        { borderRadius: corner * fit, borderWidth: 3 * fit },
        breathing,
      ]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  controls: {
    flexGrow: 0,
    flexDirection: 'row',
    // Left is left in every language, as on the road.
    direction: 'ltr',
  },
  arrows: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    boxShadow: '0 8px 24px rgba(16, 22, 32, 0.3)',
  },
  arrow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  line: {
    width: 1,
    backgroundColor: '#e8e2d7',
  },
  over: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: {
    backgroundColor: '#ffe9b5',
  },
  lit: {
    backgroundColor: amber,
  },
  pedal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: colours.accent,
    boxShadow: '0 8px 24px rgba(16, 22, 32, 0.35)',
  },
  down: {
    backgroundColor: '#1f7a4d',
    transform: [{ scale: 0.965 }],
  },
  hold: {
    color: colours.onAccent,
    fontSize: 17.5,
    lineHeight: 22,
    fontWeight: '600',
  },
  release: {
    color: colours.onAccent,
    fontSize: 13,
    lineHeight: 17,
    opacity: 0.9,
  },
  ring: {
    borderColor: amber,
  },
});
