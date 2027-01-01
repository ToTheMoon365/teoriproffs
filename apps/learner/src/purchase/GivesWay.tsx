import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { skipped } from '../design/Aside';

import { openingSteps, stepOf, type Followed } from './wayMotion';

/**
 * What gives way to something else in the same place as a purchase opens the
 * road (S49). The first is gone before the other comes, and the place keeps
 * its height, so that nothing under it moves.
 */
export function GivesWay({
  change,
  after,
  children,
}: {
  change: Followed;
  /** What comes, once a purchase opens the road. */
  after: ReactNode | undefined;
  children: ReactNode;
}) {
  const comesThen = after !== undefined;
  const goes = useAnimatedStyle(() => ({
    opacity: 1 - stepOf(change.get(), openingSteps.goes),
  }));
  const comes = useAnimatedStyle(() => ({ opacity: stepOf(change.get(), openingSteps.comes) }));
  return (
    <View>
      <Animated.View {...skipped(!comesThen)} style={[comesThen && styles.untouched, goes]}>
        {children}
      </Animated.View>
      {comesThen ? <Animated.View style={[styles.over, comes]}>{after}</Animated.View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  untouched: { pointerEvents: 'none' },
  over: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
});
