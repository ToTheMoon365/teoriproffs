// The steering wheel at the foot of the page of the drives (EP-024), low, so that
// the drives have the screen. It stands on the light blue of the door, which
// melts into the page above it. A press turns the wheel a little and starts a
// drive. It is the same wheel as on the page while they drive (record/Wheel.tsx).
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import wheel from '../../../assets/driving/wheel-small.webp';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { partColours } from '../../home/parts';

import { Glow } from './Glow';

/** In dp: how wide the wheel is, the room under it, and how far over it the light melts into the page. */
const sizes = { wheel: 66, under: 8, melts: 44 };
/** How much of the page the foot covers, in dp of the phone. */
export function useStartRoom(): number {
  return (sizes.wheel + sizes.under) * useFit() + useSafeAreaInsets().bottom;
}

export function StartWheel({ label, onPress }: { label: string; onPress: () => void }) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const high = useStartRoom() + sizes.melts * fit;
  const turn = useSharedValue(0);
  const turns = useAnimatedStyle(() => ({ transform: [{ rotate: `${String(turn.get())}deg` }] }));
  const side = sizes.wheel * fit;
  return (
    <View style={[styles.foot, { height: high }]} pointerEvents="box-none" testID="start-wheel">
      <Glow at="foot" width={width} height={high} />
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
            bottom: bottom + sizes.under * fit,
            minHeight: side,
            minWidth: 2 * side,
            gap: 13 * fit,
            paddingHorizontal: 16 * fit,
          },
        ]}
        testID="drive"
      >
        <Animated.View style={[styles.wheel, { width: side, height: side }, turns]}>
          <Image source={wheel} style={{ width: side, height: side }} fadeDuration={0} />
        </Animated.View>
        <AppText style={styles.label}>{label}</AppText>
      </Pressable>
    </View>
  );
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  /** The mark in its hub lies a little over the middle of the picture. */
  wheel: {
    transformOrigin: ['50%', '48.7%', 0],
    filter: 'drop-shadow(0 5px 6px rgba(15, 35, 64, 0.26))',
  },
  label: {
    color: partColours.drive.ink,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
});
