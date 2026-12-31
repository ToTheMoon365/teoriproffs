import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** How long it takes to make room for something, in ms. */
const unfoldTime = 320;
/** Slow at both ends, for what a page follows as it folds out. */
export const unfoldEasing = Easing.bezier(0.36, 0, 0.36, 1);

/**
 * What comes in over something that already shows, such as why a purchase
 * stopped: it makes its own room and fades in, so that nothing jumps, and
 * folds back in the same way.
 *
 * @param time How long it takes, in ms, for something larger than a line or two.
 * @param onHeight Called with the height that it folds out to, as soon as that is known.
 * @param onFolded Called when it has folded back, so that a page can take away what no longer shows.
 */
export function Unfold({
  open,
  time = unfoldTime,
  onHeight,
  onFolded,
  children,
}: {
  open: boolean;
  time?: number;
  onHeight?: (height: number) => void;
  onFolded?: () => void;
  children: ReactNode;
}) {
  const share = useSharedValue(0);
  const height = useSharedValue(0);
  useEffect(() => {
    share.set(
      withTiming(open ? 1 : 0, { duration: time, easing: unfoldEasing }, (finished) => {
        if (finished === true && !open && onFolded !== undefined) scheduleOnRN(onFolded);
      }),
    );
  }, [open, onFolded, share, time]);
  const style = useAnimatedStyle(() => ({
    height: share.get() * height.get(),
    opacity: share.get(),
  }));
  return (
    <Animated.View style={[styles.clip, style]}>
      <View
        style={styles.whole}
        onLayout={(event) => {
          height.set(event.nativeEvent.layout.height);
          onHeight?.(event.nativeEvent.layout.height);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  whole: {
    position: 'absolute',
    start: 0,
    end: 0,
    top: 0,
  },
});
