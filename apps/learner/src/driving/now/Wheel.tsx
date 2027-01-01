// The steering wheel of the page while they drive (S37, EP-024, WP-258), with the
// mark of Teoriproffs in its hub, as the PO chose it. It lies on the button that
// starts a drive, and from there it rises into the ring of the page.
import { Animated, Image, StyleSheet, View } from 'react-native';

import small from '../../../assets/driving/wheel-small.webp';
import large from '../../../assets/driving/wheel.webp';

/** How much wider its picture is than the wheel, which lies in the middle with room for its shadow. */
const picture = 880 / 784;
/** The wheel of the button in its picture, which is a square: how wide it is there, and where the middle of its rim is. */
const onButton = { square: 384, wide: 352, x: 191.5, y: 187 } as const;
/** How the one picture gives way to the other on the way up, and how the wheel turns. */
const ways = {
  large: { inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' },
  small: { inputRange: [0.2, 0.5], outputRange: [1, 0], extrapolate: 'clamp' },
  turns: { inputRange: [0, 0.45, 1], outputRange: ['0deg', '-20deg', '0deg'] },
} as const;

/** @param wide How wide the rim is, in dp. */
export function Wheel({ wide }: { wide: number }) {
  const side = wide * picture;
  return (
    <Image
      source={large}
      fadeDuration={0}
      style={{ width: side, height: side, margin: (wide - side) / 2 }}
    />
  );
}

/** Where the middle of a wheel is on the screen, and how wide its rim is, in dp. */
export interface WheelPlace {
  x: number;
  y: number;
  wide: number;
}

/** The wheel between the button and the ring. */
export function FlyingWheel({
  flight,
  from,
  to,
}: {
  /** From 0 on the button to 1 in the ring. */
  flight: Animated.Value;
  from: WheelPlace;
  to: WheelPlace;
}) {
  const { wide } = to;
  const scale = wide / onButton.wide;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        style={[
          styles.at,
          {
            left: to.x - wide / 2,
            top: to.y - wide / 2,
            width: wide,
            height: wide,
            transform: [
              {
                translateX: flight.interpolate({
                  inputRange: [0, 1],
                  outputRange: [from.x - to.x, 0],
                }),
              },
              {
                translateY: flight.interpolate({
                  inputRange: [0, 1],
                  outputRange: [from.y - to.y, 0],
                }),
              },
              {
                scale: flight.interpolate({
                  inputRange: [0, 1],
                  outputRange: [from.wide / wide, 1],
                }),
              },
              { rotate: flight.interpolate(ways.turns) },
            ],
          },
        ]}
      >
        <Animated.View style={{ opacity: flight.interpolate(ways.large) }}>
          <Wheel wide={wide} />
        </Animated.View>
        <Animated.Image
          source={small}
          fadeDuration={0}
          style={[
            styles.at,
            {
              left: wide / 2 - onButton.x * scale,
              top: wide / 2 - onButton.y * scale,
              width: onButton.square * scale,
              height: onButton.square * scale,
              opacity: flight.interpolate(ways.small),
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
});
