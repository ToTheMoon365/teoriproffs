// The steering wheel at the foot of the page of the drives (EP-024), on a wave of
// the light blue of the door. A press turns it a little and starts a drive. It is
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
/** The wave and the wheel, in dp: how high the foot is over the phone's own edge, how high the wave is beside the wheel, and how wide the wheel is. */
const sizes = { high: 152, sides: 62, wheel: 106 };
/** Under this height of the screen, in dp, the foot becomes lower. */
const tall = 720;

/** How much of the page the foot covers, in dp of the phone. */
export function useStartRoom(): number {
  const { scale } = useScale();
  return sizes.high * scale + useSafeAreaInsets().bottom;
}

function useScale() {
  const fit = useFit();
  const { height } = useWindowDimensions();
  return { fit, scale: fit * Math.min(1, Math.max(0.76, height / fit / tall)) };
}

export function StartWheel({ label, onPress }: { label: string; onPress: () => void }) {
  const { fit, scale } = useScale();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const high = sizes.high * scale + bottom;
  const turn = useSharedValue(0);
  const turns = useAnimatedStyle(() => ({ transform: [{ rotate: `${String(turn.get())}deg` }] }));
  const wave = waveOf(width / scale, high / scale);
  const side = sizes.wheel * scale;
  return (
    <View style={[styles.foot, { height: high }]} pointerEvents="box-none" testID="start-wheel">
      <Svg
        width={width}
        height={high}
        viewBox={`0 0 ${String(width / scale)} ${String(high / scale)}`}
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
            bottom: bottom + 8 * scale,
            minHeight: side,
            minWidth: 1.6 * side,
            paddingHorizontal: 20 * fit,
          },
        ]}
        testID="drive"
      >
        <Animated.View style={[styles.wheel, { width: side, height: side }, turns]}>
          <Image source={wheel} style={{ width: side, height: side }} fadeDuration={0} />
        </Animated.View>
        <AppText style={[styles.label, { marginTop: 4 * scale }]}>{label}</AppText>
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
    `M-20 ${String(sides)}L${at(-196, sides)}`,
    `C${at(-126, sides)} ${at(-97, 60)} ${at(-71, 38)}`,
    `C${at(-51, 20)} ${at(-29, 6)} ${at(0, 6)}`,
    `C${at(29, 6)} ${at(51, 20)} ${at(71, 38)}`,
    `C${at(97, 60)} ${at(126, sides)} ${at(196, sides)}`,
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
