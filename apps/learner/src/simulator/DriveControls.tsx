// The controls of a drive (S36, C75): the turn signals under the left thumb and
// the pedal under the right one, as the stalk and the foot in a car
// (SWR-APP-409, SWR-APP-410). They answer at the touch, and both at once: one
// can show the way without letting go of the pedal. In a roundabout one pedal
// is enough. On a motorway there are two, the gas and the brake (SWR-APP-441).
import type { Turn } from '@teoriproffs/simulator';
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

import type { SaidLine } from './ride';

export type Side = Exclude<Turn, 'straight'>;

/** How high the controls are, in dp. */
export const controlsHeight = 72;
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
  braking,
  signal,
  line,
  onPedal,
  onBrake,
  onArrow,
}: {
  /** Whether the pedal is held. */
  pressed: boolean;
  /** Whether the brake is held, or undefined when letting go of the pedal brakes the car. */
  braking?: boolean | undefined;
  signal: Turn;
  /** What the teacher says now, which may be about a control (SWR-APP-422). */
  line: SaidLine;
  onPedal: (down: boolean) => void;
  onBrake?: (down: boolean) => void;
  onArrow: (side: Side) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const about = arrowOf(line, signal);
  const two = braking !== undefined;
  return (
    <GestureHandlerRootView
      style={[styles.controls, { height: controlsHeight * fit, gap: 12 * fit }]}
    >
      <View style={[styles.arrows, { width: 136 * fit, borderRadius: corner * fit }]}>
        <Arrow
          side="left"
          on={signal === 'left'}
          about={about === 'left'}
          onTap={onArrow}
          label={t('simulator.driving.signalLeft')}
        />
        <View style={[styles.line, { marginVertical: 18 * fit }]} />
        <Arrow
          side="right"
          on={signal === 'right'}
          about={about === 'right'}
          onTap={onArrow}
          label={t('simulator.driving.signalRight')}
        />
      </View>
      {two ? (
        <Pedal
          name="brake"
          title={t('simulator.driving.brake')}
          below={t('simulator.driving.hold')}
          down={braking}
          about={line.about === 'brake'}
          onHold={(down) => {
            onBrake?.(down);
          }}
        />
      ) : null}
      <Pedal
        name="pedal"
        title={t(two ? 'simulator.driving.gas' : 'simulator.driving.pedal')}
        below={t(two ? 'simulator.driving.hold' : 'simulator.driving.release')}
        down={pressed}
        about={line.about === 'pedal'}
        onHold={onPedal}
      />
    </GestureHandlerRootView>
  );
}

/** The words that ask for the left arrow. */
const asksLeft: readonly SaidLine['says'][] = ['signalLeft', 'freeLeft', 'freeToPass', 'laneEnds'];
/** Words about the arrow that ask for none: the car waits with it on, or may not come over there. */
const asksForNone: readonly SaidLine['says'][] = [
  'waitBeside',
  'heldBack',
  'waitForMeeting',
  'heldForMeeting',
  'waitForLine',
  'waitOnLine',
  'wholeLine',
  'heldForLine',
  'waitForPasser',
  'heldForPasser',
  'waitForTurn',
  'heldForTurn',
  'tooFastToTurn',
];
/** Whoever drives on before a queue takes the left arrow off again. */
const takesOff: readonly SaidLine['says'][] = ['driveOnWithQueue', 'stopsQueue'];

/**
 * The arrow that the teacher speaks of. One that is on already needs no ring,
 * but when it has to go off again.
 */
function arrowOf({ about, says }: SaidLine, signal: Turn): Side | undefined {
  if (about !== 'signal') return undefined;
  if (says === 'notThisExit') return 'right';
  if (asksForNone.includes(says)) return undefined;
  if (takesOff.includes(says)) return signal === 'left' ? 'left' : undefined;
  const side: Side = asksLeft.includes(says) ? 'left' : 'right';
  return signal === side ? undefined : side;
}

/** The brake on its own, for a car that rolls by itself (EP-024). */
export function BrakePedal({ down, onHold }: { down: boolean; onHold: (down: boolean) => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <GestureHandlerRootView style={[styles.controls, { height: controlsHeight * fit }]}>
      <Pedal
        name="brake"
        title={t('simulator.driving.brake')}
        below={t('simulator.driving.hold')}
        down={down}
        about={false}
        alone
        onHold={onHold}
      />
    </GestureHandlerRootView>
  );
}

/** A pedal, which holds as long as a finger is on it. */
function Pedal({
  name,
  title,
  below,
  down,
  about,
  alone = false,
  onHold,
}: {
  name: 'pedal' | 'brake';
  title: string;
  below: string;
  down: boolean;
  /** Whether the teacher speaks of it. */
  about: boolean;
  /** Whether it has the whole row. */
  alone?: boolean;
  onHold: (down: boolean) => void;
}) {
  const fit = useFit();
  const brake = name === 'brake';
  const hold = useHold(
    `${name}-gesture`,
    () => {
      pressHaptic();
      onHold(true);
    },
    () => {
      onHold(false);
    },
  );
  const ink = brake && !down ? styles.brakeInk : styles.pedalInk;
  return (
    <GestureDetector gesture={hold}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={below}
        accessibilityState={{ selected: down }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => {
          onHold(!down);
        }}
        style={[
          styles.pedal,
          { minHeight: controlsHeight * fit, borderRadius: corner * fit },
          brake && [styles.brake, !alone && { width: 88 * fit }],
          (!brake || alone) && styles.wide,
          down && (brake ? styles.brakeDown : styles.down),
          {
            transitionProperty: ['transform', 'backgroundColor'],
            transitionDuration: 120,
          },
        ]}
        testID={name}
      >
        <AppText numberOfLines={1} adjustsFontSizeToFit style={[styles.hold, ink]}>
          {title}
        </AppText>
        <AppText numberOfLines={1} style={[styles.release, ink, { marginTop: 2 * fit }]}>
          {below}
        </AppText>
        {about ? <Ring testID={`ring-${name}`} /> : null}
      </Animated.View>
    </GestureDetector>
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
  wide: {
    flex: 1,
  },
  pedal: {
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
  brake: {
    paddingHorizontal: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    boxShadow: '0 8px 24px rgba(16, 22, 32, 0.3)',
  },
  brakeDown: {
    backgroundColor: colours.incorrect,
    transform: [{ scale: 0.965 }],
  },
  pedalInk: {
    color: colours.onAccent,
  },
  brakeInk: {
    color: '#9f2a1d',
  },
  hold: {
    fontSize: 17.5,
    lineHeight: 22,
    fontWeight: '600',
  },
  release: {
    fontSize: 13,
    lineHeight: 17,
    opacity: 0.9,
  },
  ring: {
    borderColor: amber,
  },
});
