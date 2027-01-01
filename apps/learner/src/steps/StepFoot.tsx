import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { minTouchSize, pageMargin } from '../design/tokens';
import { rooms } from '../part/rooms';

/** The foot of a step of the way in (WP-258), where that of every page is (Foot): the green button and the quiet way under it. It rides on the keyboard. */
export function StepFoot({
  lift,
  button,
  quiet,
}: {
  /** How far the keyboard takes it up, in dp. */
  lift: SharedValue<number>;
  button: ReactNode;
  quiet: ReactNode;
}) {
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  const rides = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.foot,
        {
          paddingHorizontal: pageMargin * fit,
          paddingTop: rooms.over * fit,
          paddingBottom: bottom + rooms.quiet * fit,
        },
        rides,
      ]}
      testID="action-bar"
    >
      {button}
      <View pointerEvents="box-none" style={[styles.quiet, { minHeight: minTouchSize * fit }]}>
        {quiet}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  quiet: { justifyContent: 'center' },
});
