import { Animated, StyleSheet, View } from 'react-native';

import { farthest, stride } from './rowPlaces';
import type { RowMoves } from './useRow';

/** The empty list of a row (useRow), which only says to the phone's native driver how far the row has gone. */
export function RowList({
  row: { list, follow },
  front,
}: {
  row: Pick<RowMoves, 'list' | 'follow'>;
  /** The place that is in front. */
  front: number;
}) {
  return (
    <View style={styles.row}>
      <Animated.ScrollView
        ref={list}
        horizontal
        pointerEvents="none"
        contentOffset={{ x: (front + farthest) * stride, y: 0 }}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        scrollEventThrottle={1}
        onScroll={follow}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.list}
        contentContainerStyle={{ width: 2 * farthest * stride }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The next thing lies to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  list: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
