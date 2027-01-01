import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { farthest, stride } from './rowPlaces';
import type { RowMoves } from './useRow';

/** The empty list of a row (useRow), which only says to the phone's native driver how far the row has gone. */
export function RowList({
  row: { list, follow },
  front,
}: {
  row: Pick<RowMoves, 'list' | 'follow'>;
  /** The place that is in front as the row begins. */
  front: number;
}) {
  // Only for the first drawing. A new offset later would throw the row to its
  // place at rest in the middle of a swipe, and the finger would draw it back.
  const [begins] = useState(() => ({ x: (front + farthest) * stride, y: 0 }));
  return (
    <View style={styles.row}>
      <Animated.ScrollView
        ref={list}
        horizontal
        pointerEvents="none"
        contentOffset={begins}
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
