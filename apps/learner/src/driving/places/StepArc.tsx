// The time of a take as a way along the foot of its lens (EP-024): a stop where
// each step begins, and the small car, which drives it as the take goes on. A
// finger draws the car to another moment, and a press on a stop goes there. The
// phone's own drawing moves the car by the clock of the take.
import { memo, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { FlatCar } from '../route/FlatCar';

import type { Film } from './film';

const look = partColours.drive;
/** In dp: how far outside the lens the middle of the way lies, and how wide it is with its edge. */
export const arcSizes = { outside: 25, wide: 21 };
const sizes = { ground: 14, stop: 20, edge: 4.5, finger: 62 };
/** How far to each side of the foot of the lens the way goes, in degrees. */
const spread = 53;

type Times = Pick<Film, 'time' | 'starts'>;

/** The moment of a place on the way, which goes from 0 to 1. Every step has as much of it as the others. */
function momentAt({ time, starts }: Times, share: number): number {
  const steps = Math.min(Math.max(share, 0), 1) * starts.length;
  const step = Math.min(Math.floor(steps), starts.length - 1);
  const [from = 0, until = time] = [starts[step], starts[step + 1]];
  return from + (steps - step) * (until - from);
}

export function StepArc({
  times,
  now,
  names,
  lens,
  clock,
  onStep,
  onHold,
  onFree,
}: {
  times: Times;
  now: number;
  /** What screen readers call each step. */
  names: readonly string[];
  /** Half of how wide the lens is with its edge, in dp of the phone. */
  lens: number;
  clock: Animated.Value;
  onStep: (step: number) => void;
  /** A finger holds the take at a moment, and lets it go. */
  onHold: (moment: number) => void;
  onFree: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const isMirrored = useLanguage().direction === 'rtl';
  const arc = lens + arcSizes.outside * fit;
  const side = 2 * (arc + 16 * fit);
  const frame = useRef<ViewInstance>(null);
  /** The middle of the lens in the window, once a finger has come. */
  const middle = useRef<readonly [number, number]>(undefined);
  const begins = () => {
    frame.current?.measureInWindow((x, y, width, height) => {
      middle.current = [x + width / 2, y + height / 2];
    });
  };
  const draws = (x: number, y: number) => {
    if (middle.current === undefined) return;
    const [across, down] = [x - middle.current[0], y - middle.current[1]];
    const angle = (Math.atan2(isMirrored ? -across : across, down) * 180) / Math.PI;
    onHold(momentAt(times, (angle + spread) / (2 * spread)));
  };
  const finger = usePanGesture({
    testID: 'step-car',
    hitSlop: 8,
    onBegin: () => {
      'worklet';
      scheduleOnRN(begins);
    },
    onUpdate: (event) => {
      'worklet';
      scheduleOnRN(draws, event.absoluteX, event.absoluteY);
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(onFree);
    },
  });
  const places = times.starts.map((_, i) => {
    const angle = turnAt(i / times.starts.length);
    return {
      x: side / 2 - Math.sin(angle) * arc,
      y: side / 2 + Math.cos(angle) * arc,
    };
  });
  return (
    <View
      ref={frame}
      style={[
        styles.frame,
        { width: side, height: side, left: lens - side / 2, top: lens - side / 2 },
        isMirrored && styles.mirrored,
      ]}
      pointerEvents="box-none"
    >
      <Way side={side} arc={arc} times={times} clock={clock} fit={fit} />
      {places.map(({ x, y }, i) => (
        <Pressable
          key={names[i]}
          accessibilityRole="button"
          accessibilityLabel={t('driving.steps.step', {
            step: i + 1,
            of: names.length,
            name: names[i],
          })}
          accessibilityState={{ selected: i === now }}
          onPress={() => {
            onStep(i);
          }}
          style={[
            styles.press,
            {
              left: x - (minTouchSize / 2) * fit,
              top: y - (minTouchSize / 2) * fit,
              minWidth: minTouchSize * fit,
              minHeight: minTouchSize * fit,
            },
          ]}
          testID={`step-${String(i + 1)}`}
        >
          <View
            style={{
              width: sizes.stop * fit,
              height: sizes.stop * fit,
              borderRadius: (sizes.stop / 2) * fit,
              borderWidth: sizes.edge * fit,
              borderColor: i <= now ? look.ink : look.line,
              backgroundColor: colours.surface,
            }}
          />
        </Pressable>
      ))}
      <Turning times={times} clock={clock} style={[styles.frame, { width: side, height: side }]}>
        <GestureDetector gesture={finger}>
          <View
            style={[
              styles.car,
              {
                left: side / 2 - (sizes.finger / 2) * fit,
                top: side / 2 + arc - (minTouchSize / 2) * fit,
                width: sizes.finger * fit,
                height: minTouchSize * fit,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <FlatCar fit={fit} edge={2.4} />
          </View>
        </GestureDetector>
      </Turning>
    </View>
  );
}

/** How far a place on the way is turned from the foot of the lens, with the clock, in radians. */
const turnAt = (share: number): number => ((spread - 2 * spread * share) * Math.PI) / 180;

/** Something that turns round the middle of the lens as the take goes on, or against it. */
function Turning({
  times: { time, starts },
  clock,
  back = false,
  style,
  children,
}: {
  times: Times;
  clock: Animated.Value;
  back?: boolean;
  style: object;
  children: React.ReactNode;
}) {
  const turn = useMemo(() => {
    const at = [...starts, time];
    return clock.interpolate({
      inputRange: at,
      outputRange: at.map((_, i) => {
        const degrees = spread - (2 * spread * i) / starts.length;
        return `${String(back ? -degrees : degrees)}deg`;
      }),
      extrapolate: 'clamp',
    });
  }, [clock, starts, time, back]);
  return (
    <Animated.View style={[style, { transform: [{ rotate: turn }] }]} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

/** The way as a road, and over it what the car has driven, which one sees through a window that turns with the car. */
const Way = memo(function Way({
  side,
  arc,
  times,
  clock,
  fit,
}: {
  side: number;
  arc: number;
  times: Times;
  clock: Animated.Value;
  fit: number;
}) {
  const half = side / 2;
  const across = Math.sin((spread * Math.PI) / 180) * arc;
  const down = Math.cos((spread * Math.PI) / 180) * arc;
  const path = `M${String(half - across)} ${String(half + down)}A${String(arc)} ${String(arc)} 0 0 0 ${String(half + across)} ${String(half + down)}`;
  // Its picture is only the foot of the frame.
  const from = Math.floor(half + down - 16 * fit);
  const line = (colour: string, wide: number, more?: object) => (
    <Path
      d={path}
      fill="none"
      stroke={colour}
      strokeWidth={wide * fit}
      strokeLinecap="round"
      {...more}
    />
  );
  const picture = {
    width: side,
    height: side - from,
    viewBox: `0 ${String(from)} ${String(side)} ${String(side - from)}`,
  };
  return (
    <View style={styles.way} pointerEvents="none">
      <Svg {...picture} style={{ position: 'absolute', top: from }}>
        {line('#1e2a3b', arcSizes.wide + 1, {
          strokeOpacity: 0.08,
          transform: `translate(0 ${String(4 * fit)})`,
        })}
        {line(colours.surface, arcSizes.wide)}
        {line(look.pill, sizes.ground)}
      </Svg>
      <Turning times={times} clock={clock} style={{ width: side, height: side }}>
        <View style={[styles.window, { width: half }]}>
          <Turning times={times} clock={clock} back style={{ width: side, height: side }}>
            <Svg {...picture} style={{ position: 'absolute', top: from }}>
              {line(look.line, sizes.ground)}
            </Svg>
          </Turning>
        </View>
      </Turning>
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: 0,
    top: 0,
    // It lies round the lens, and in Arabic all of it is turned round at once.
    direction: 'ltr',
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  way: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  window: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  press: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  car: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
