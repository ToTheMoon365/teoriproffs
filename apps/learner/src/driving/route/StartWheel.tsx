// The button that starts a drive, at the foot of the door of Övningskörning
// (EP-024, WP-258). It is green as every way on, and has an arch in its middle
// for the steering wheel. The wheel flies here from its sign on Home, turns a
// little under the finger, and rises from here into the ring of the page while
// they drive (now/Wheel.tsx).
import { useState } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import wheel from '../../../assets/driving/wheel-small.webp';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { goGreen, goGrounds } from '../../design/GoButton';
import { Pressable } from '../../design/Pressable';
import { colours, pageMargin } from '../../design/tokens';
import type { Arrival, Landing } from '../../part/arrival';
import { native } from '../../part/motion';
import { rooms } from '../../part/rooms';

import { startButton, startHigh } from './stage/driveLayout';

/** The wheel in its picture, which is a square of 384: how wide it is there, and how far its middle is from that of the picture. */
const drawn = { square: 384, wide: 353, x: -0.5, y: -14.5 } as const;
/** The picture of the wheel on its sign, which is a square of 192: how wide the wheel is there. */
const onSign = { square: 192, wide: 167 } as const;
/** The green at the top of the arch, where the light falls on it. */
const archGreen = '#0a9876';
/** How high the words are on the button, and the air under them, in dp at a fit of 1. */
const words = { high: 24, under: 4 } as const;

const { arch, wheel: wide, over } = startButton;

/** The wheel with its middle so far from the corner of what it lies in, in dp. */
function wheelStyle(fit: number, x: number, y: number) {
  const scale = (wide * fit) / drawn.wide;
  const side = drawn.square * scale;
  return {
    left: x - side / 2 - drawn.x * scale,
    top: y - side / 2 - drawn.y * scale,
    width: side,
    height: side,
  };
}

/** How far under the middle of the wheel the middle of its rim is, which is flat at its foot, against how wide it is. */
const rimDown = 9.5 / drawn.wide;

/** Where the middle of the rim is on the screen while the wheel lies on the button, and how wide it is, in dp. */
export function wheelAt(
  screen: { width: number; height: number },
  bottom: number,
  fit: number,
  fontScale: number,
): { x: number; y: number; wide: number } {
  return {
    x: screen.width / 2,
    y:
      screen.height -
      bottom -
      (rooms.under + startHigh(fontScale) - arch + over - rimDown * wide) * fit,
    wide: wide * fit,
  };
}

/** How the wheel of the sign lands on the button, in dp of the screen. */
export function wheelLands(
  screen: { width: number; height: number },
  bottom: number,
  fit: number,
  fontScale: number,
): Landing {
  return {
    foot: {
      x: screen.width / 2,
      y: screen.height - bottom - (rooms.under + startHigh(fontScale) - arch + over) * fit,
    },
    square: { x: 0, y: 0, side: (wide * fit * onSign.square) / onSign.wide },
    // What flies is drawn round the middle of a view of 2 by 2 dp.
    thing: <Image source={wheel} style={[styles.wheel, wheelStyle(fit, 1, 1)]} fadeDuration={0} />,
  };
}

interface StartFootProps {
  label: string;
  /** How much shows of the wheel, which is not on the button while it still flies. */
  stands: Arrival['stands'] | undefined;
  onPress: () => void;
}

export function StartFoot({ label, stands = always, onPress }: StartFootProps) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const { width } = useSafeAreaFrame();
  const { bottom } = useSafeAreaInsets();
  const [turn] = useState(() => native(0));
  const across = width - 2 * pageMargin * fit;
  const high = startHigh(fontScale);
  const turns = (held: boolean) => {
    Animated.spring(turn, {
      toValue: held ? 1 : 0,
      ...(held ? { damping: 14, stiffness: 160 } : { damping: 9, stiffness: 90 }),
      useNativeDriver: true,
    }).start();
  };
  return (
    <View
      pointerEvents="box-none"
      style={{ paddingHorizontal: pageMargin * fit, paddingBottom: bottom + rooms.under * fit }}
      testID="action-bar"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={() => {
          turns(true);
        }}
        onPressOut={() => {
          turns(false);
        }}
        style={({ pressed }) => [{ height: high * fit }, pressed && goGrounds.pressed]}
        testID="drive"
      >
        <View
          style={[
            styles.pill,
            { height: (high - arch) * fit, borderRadius: ((high - arch) / 2) * fit },
          ]}
        />
        <Ground across={across / fit} high={high} fit={fit} />
        <Animated.Image
          source={wheel}
          fadeDuration={0}
          style={[
            styles.wheel,
            wheelStyle(fit, across / 2, (arch - over) * fit),
            {
              opacity: stands,
              transform: [
                {
                  rotate: turn.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '-26deg'],
                  }),
                },
              ],
            },
          ]}
        />
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.label, { bottom: words.under * fit, paddingHorizontal: 28 * fit }]}
        >
          {label}
        </AppText>
      </Pressable>
    </View>
  );
}

/** The green of the button in one piece with its arch, and a little light behind the wheel. */
function Ground({ across, high, fit }: { across: number; high: number; fit: number }) {
  const middle = across / 2;
  const down = arch - over;
  return (
    <Svg
      width={across * fit}
      height={high * fit}
      viewBox={`0 0 ${String(across)} ${String(high)}`}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="go" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={archGreen} />
          <Stop offset="0.42" stopColor={goGreen.upper} />
          <Stop offset="1" stopColor={goGreen.lower} />
        </LinearGradient>
        <RadialGradient id="light" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.3} />
          <Stop offset="0.62" stopColor="#ffffff" stopOpacity={0.13} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={edgeOf(across, high - arch)} fill="url(#go)" />
      <Circle cx={middle} cy={down} r={0.66 * wide} fill="url(#light)" />
      {shades.map(([strokeWidth, strokeOpacity]) => (
        <Circle
          key={strokeWidth}
          cx={middle}
          cy={down + 3}
          r={0.47 * wide}
          fill="none"
          stroke="#032a22"
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
        />
      ))}
    </Svg>
  );
}

/** The soft shadow of the wheel: how wide each line of it is, and how dark. */
const shades = [
  [10, 0.07],
  [5, 0.12],
] as const;

/** The edge of the button: round ends, and a soft hill in its middle. In dp at a fit of 1. */
function edgeOf(across: number, high: number): string {
  const middle = across / 2;
  const round = high / 2;
  const at = (x: number, y: number) => `${String(middle + x)} ${String(y * arch)}`;
  const end = `A${String(round)} ${String(round)} 0 0 1`;
  return [
    `M${String(round)} ${String(arch)}L${at(-101, 1)}`,
    `C${at(-72, 1)} ${at(-59, 0.93)} ${at(-45, 0.56)}`,
    `C${at(-33, 0.24)} ${at(-20, 0)} ${at(0, 0)}`,
    `C${at(20, 0)} ${at(33, 0.24)} ${at(45, 0.56)}`,
    `C${at(59, 0.93)} ${at(72, 1)} ${at(101, 1)}`,
    `H${String(across - round)}${end} ${String(across - round)} ${String(arch + high)}`,
    `H${String(round)}${end} ${String(round)} ${String(arch)}Z`,
  ].join('');
}

const always = native(1).interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

const styles = StyleSheet.create({
  // The mark in its hub lies a little over the middle of the picture.
  wheel: { position: 'absolute', transformOrigin: ['50%', '48.7%', 0] },
  // The button without its arch, which casts the shadow.
  pill: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: goGreen.lower,
    boxShadow: '0 14px 26px -10px rgba(16, 52, 78, 0.5)',
  },
  label: {
    position: 'absolute',
    start: 0,
    end: 0,
    fontSize: 18,
    lineHeight: words.high,
    fontWeight: '600',
    textAlign: 'center',
    color: colours.onAccent,
  },
});
