import { Animated, StyleSheet, View } from 'react-native';

import type { PartColours } from '../home/parts';

import { groundAt } from './ground';

/** So far under the bar the page still shines through, in dp at a fit of 1. */
const melts = 14;

/**
 * What the bar of a page stands on when the page scrolls under it (WP-258): the
 * colours that the page has there, into which it goes away softly, without a
 * line.
 */
export function BarGround({
  look,
  high,
  fit,
  tall,
  shown = 1,
}: {
  look: PartColours;
  /** How high the bar is with the room of the phone over it, in dp of the phone. */
  high: number;
  fit: number;
  /** How tall the page is, in dp of the phone, when its ground goes over from the top on (`groundOf`) and is not even there (`evenGroundOf`). */
  tall?: number;
  /** How much of it shows, for a page whose picture takes the whole screen. */
  shown?: number | Animated.Value;
}) {
  const [upper, lower] =
    tall === undefined ? [look.tint, look.tint] : [look.pill, groundAt(look, high / tall)];
  return (
    <Animated.View style={[styles.ground, { opacity: shown }]} pointerEvents="none">
      <View
        style={{
          height: high,
          experimental_backgroundImage: `linear-gradient(180deg, ${upper}, ${lower})`,
        }}
      />
      <View
        style={{
          height: melts * fit,
          experimental_backgroundImage: `linear-gradient(180deg, ${lower}, ${lower}00)`,
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ground: { position: 'absolute', top: 0, start: 0, end: 0 },
});
