// How the hand of the stopwatch sweeps up to the score of an exam that the
// learner has just handed in, with the ring filling behind it (S14, WP-258).
// The phone turns it all by itself: each half of the ring comes out from
// behind a straight edge down the middle of the dial.
import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import hand from '../../../assets/exam/hand.webp';
import { PassRing } from '../../part/PassRing';
import { examLook as look } from '../examLook';

import { InRing } from './Watch';
import { dial } from './watchLayout';

/** The picture of the hand, upright with the middle of the dial in its own, in shares of the side of the watch. */
const drawn = { wide: 0.1, high: 0.57 } as const;
/** The colour of the ring until the learner knows how it went. */
const colour = look.line;

interface SweepInDialProps {
  /** How wide the picture of the watch is, in dp. */
  side: number;
  /** The share of right answers, and that of the pass mark, from 0 to 1. */
  share: number;
  pass: number;
  /** How far the hand has gone, from 0 to 1. */
  run: Animated.Value;
}

export function SweepInDial({ side, share, pass, run }: SweepInDialProps) {
  const size = dial.ring * side;
  const thick = dial.thick * side;
  const whole = 360 * share;
  /** When the hand is half way round, in shares of its way. */
  const half = Math.min(1, 180 / Math.max(1, whole));
  const turn = (from: number, to: number, first: number, last: number) => [
    {
      rotate: run.interpolate({
        inputRange: [from, to],
        outputRange: [`${String(first)}deg`, `${String(last)}deg`],
        extrapolate: 'clamp',
      }),
    },
  ];
  const end = (
    <View
      style={[
        styles.at,
        {
          left: (size - thick) / 2,
          top: 0,
          width: thick,
          height: thick,
          borderRadius: thick / 2,
          backgroundColor: colour,
        },
      ]}
    />
  );
  return (
    <InRing side={side}>
      <PassRing size={size} thick={thick} share={0} pass={pass} look={look} />
      {share === 0 ? null : (
        <>
          <Behind size={size} right>
            <Animated.View
              renderToHardwareTextureAndroid
              style={[
                styles.at,
                { width: size, height: size, transform: turn(0, half, 0, Math.min(180, whole)) },
              ]}
            >
              <HalfRing size={size} thick={thick} right={false} />
            </Animated.View>
          </Behind>
          {whole > 180 ? (
            <Behind size={size} right={false}>
              <Animated.View
                renderToHardwareTextureAndroid
                style={[
                  styles.at,
                  {
                    width: size,
                    height: size,
                    opacity: run.interpolate({
                      inputRange: [half - 0.001, half],
                      outputRange: [0, 1],
                      extrapolate: 'clamp',
                    }),
                    transform: turn(half, 1, 0, whole - 180),
                  },
                ]}
              >
                <HalfRing size={size} thick={thick} right />
              </Animated.View>
            </Behind>
          ) : null}
          {end}
        </>
      )}
      <Animated.View
        renderToHardwareTextureAndroid
        style={[styles.at, { width: size, height: size, transform: turn(0, 1, 0, whole) }]}
      >
        {share === 0 ? null : end}
        <Animated.Image
          source={hand}
          fadeDuration={0}
          style={[
            styles.at,
            {
              left: (size - drawn.wide * side) / 2,
              top: (size - drawn.high * side) / 2,
              width: drawn.wide * side,
              height: drawn.high * side,
            },
          ]}
          testID="sweeping-hand"
        />
      </Animated.View>
    </InRing>
  );
}

/** Shows only one half of what it holds, whose square is as large as the ring. */
function Behind({ size, right, children }: { size: number; right: boolean; children: ReactNode }) {
  return (
    <View
      style={[
        styles.at,
        styles.behind,
        { left: right ? size / 2 : 0, width: size / 2, height: size },
      ]}
    >
      <View style={[styles.at, { left: right ? -size / 2 : 0, width: size, height: size }]}>
        {children}
      </View>
    </View>
  );
}

/** Half of the ring, on its right or on its left side. */
function HalfRing({ size, thick, right }: { size: number; thick: number; right: boolean }) {
  const radius = (size - thick) / 2;
  const [middle, top, bottom] = [size / 2, thick / 2, size - thick / 2].map(String);
  return (
    <Svg width={size} height={size}>
      <Path
        d={`M${middle ?? ''} ${top ?? ''}A${String(radius)} ${String(radius)} 0 0 ${right ? '1' : '0'} ${middle ?? ''} ${bottom ?? ''}`}
        fill="none"
        stroke={colour}
        strokeWidth={thick}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  behind: { top: 0, overflow: 'hidden' },
});
