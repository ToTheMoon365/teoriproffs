// The steering wheel at the foot of the page of the drives (EP-024), on a low wave
// of the light blue of the door, so that the drives have the screen. A press turns it a little and starts a drive. It is
// the same wheel as on the page while they drive (record/Wheel.tsx).
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import wheel from '../../../assets/driving/wheel-small.webp';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { partColours } from '../../home/parts';

const look = partColours.drive;
/** The wave and the wheel, in dp: how high the foot is over the phone's own edge, how far under its top the wave runs beside the wheel, and how wide the wheel is. */
const sizes = { high: 104, sides: 46, wheel: 68 };

/** How much of the page the foot covers, in dp of the phone. */
export function useStartRoom(): number {
  return sizes.high * useFit() + useSafeAreaInsets().bottom;
}

export function StartWheel({ label, onPress }: { label: string; onPress: () => void }) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const high = useStartRoom();
  const turn = useSharedValue(0);
  const turns = useAnimatedStyle(() => ({ transform: [{ rotate: `${String(turn.get())}deg` }] }));
  const wave = waveOf(width / fit, high / fit);
  const side = sizes.wheel * fit;
  return (
    <View style={[styles.foot, { height: high }]} pointerEvents="box-none" testID="start-wheel">
      <Svg
        width={width}
        height={high}
        viewBox={`0 0 ${String(width / fit)} ${String(high / fit)}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={look.tint} />
            <Stop offset="1" stopColor={look.pill} />
          </LinearGradient>
        </Defs>
        {shades.map(([strokeWidth, strokeOpacity]) => (
          <Path
            key={strokeWidth}
            d={wave}
            fill="none"
            stroke="#1e2a3b"
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacity}
          />
        ))}
        <Path d={wave} fill="url(#foot)" />
      </Svg>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={() => {
          turn.set(withSpring(-26, { damping: 14, stiffness: 160 }));
        }}
        onPressOut={() => {
          turn.set(withSpring(0, { damping: 9, stiffness: 90 }));
        }}
        onPress={onPress}
        style={[
          styles.button,
          {
            bottom: bottom + 5 * fit,
            minHeight: side,
            minWidth: 2 * side,
            paddingHorizontal: 20 * fit,
          },
        ]}
        testID="drive"
      >
        <Animated.View style={[styles.wheel, { width: side, height: side }, turns]}>
          <Image source={wheel} style={{ width: side, height: side }} fadeDuration={0} />
        </Animated.View>
        <AppText style={[styles.label, { marginTop: 1 * fit }]}>{label}</AppText>
      </Pressable>
    </View>
  );
}

/** The soft shadow over the edge of the wave: how wide each line of it is, and how dark. */
const shades = [
  [16, 0.018],
  [9, 0.026],
  [3, 0.04],
] as const;

/** The wave with its hill for the wheel in the middle, for a page as wide as this. */
function waveOf(width: number, high: number): string {
  const middle = width / 2;
  const at = (x: number, y: number) => `${String(middle + x)} ${String(y)}`;
  const { sides } = sizes;
  return [
    `M-20 ${String(sides)}L${at(-136, sides)}`,
    `C${at(-86, sides)} ${at(-66, 44)} ${at(-48, 28)}`,
    `C${at(-34, 15)} ${at(-20, 4)} ${at(0, 4)}`,
    `C${at(20, 4)} ${at(34, 15)} ${at(48, 28)}`,
    `C${at(66, 44)} ${at(86, sides)} ${at(136, sides)}`,
    `L${String(width + 20)} ${String(sides)}V${String(high + 20)}H-20Z`,
  ].join('');
}

const styles = StyleSheet.create({
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  button: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
  },
  /** The mark in its hub lies a little over the middle of the picture. */
  wheel: {
    transformOrigin: ['50%', '48.7%', 0],
    filter: 'drop-shadow(0 7px 9px rgba(15, 35, 64, 0.3))',
  },
  label: {
    color: look.ink,
    fontWeight: '600',
  },
});
