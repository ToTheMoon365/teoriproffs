// The way to the test as an island in 3D (S28, S49, WP-258): the learner's car
// waits at a barrier, and the finish of the road is the test. As a purchase
// opens the way, the barrier goes up and the car drives to the finish.
//
// The pictures come from a camera without perspective. The car therefore goes
// along a straight line of the picture, and no other pictures are needed.
import { Image, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import arm from '../../../assets/purchase/arm.webp';
import car from '../../../assets/purchase/car.webp';
import island from '../../../assets/purchase/way.webp';
import { openingSteps, smooth, stepOf, type Followed } from '../wayMotion';

/** Where the barrier and the car lie on the picture of the island, in shares of its side. */
const boxes = {
  arm: { x: 0.30833, y: 0.44479, wide: 0.27813, high: 0.13542 },
  car: { x: 0.27604, y: 0.56146, wide: 0.28437, high: 0.17188 },
} as const;
/** What the barrier turns round there, and a piece of it from there as it lies over the road and as it would stand straight up. */
const hinge = { x: 0.32864, y: 0.46512 } as const;
const lies = { x: 0.03371, y: 0.01405 } as const;
const stands = { x: 0, y: -0.03413 } as const;
/** How far the car drives to the finish. */
const drives = { x: 0.2204, y: -0.17397 } as const;
/** How far up the barrier goes, in degrees. */
const up = 80;
/** How much of its picture the island fills, and how far down in it its middle is. */
export const islandIn = { wide: 0.83334, middle: 0.53072 } as const;

/** How the barrier looks from the eye on its way up: how far it has turned in the picture, in radians, and how long it is against how it lies. */
const way = Array.from({ length: 9 }, (_, step) => {
  const angle = ((step / 8) * up * Math.PI) / 180;
  const x = Math.cos(angle) * lies.x + Math.sin(angle) * stands.x;
  const y = Math.cos(angle) * lies.y + Math.sin(angle) * stands.y;
  return {
    at: step / 8,
    turn: Math.atan2(y, x) - Math.atan2(lies.y, lies.x),
    long: Math.hypot(x, y) / Math.hypot(lies.x, lies.y),
  };
});
const at = way.map((step) => step.at);
const turn = way.map((step) => step.turn);
const long = way.map((step) => step.long);

const placed = (box: { x: number; y: number; wide: number; high: number }, side: number) => ({
  left: box.x * side,
  top: box.y * side,
  width: box.wide * side,
  height: box.high * side,
});

export function WayIsland({
  side,
  opening,
}: {
  /** How wide the picture of the island is, in dp. */
  side: number;
  /** How far the way has opened, from 0 to 1. */
  opening: Followed;
}) {
  const goesUp = useAnimatedStyle(() => {
    const share = smooth(stepOf(opening.get(), openingSteps.barrier));
    return {
      transform: [
        { rotate: `${String(interpolate(share, at, turn))}rad` },
        { scale: interpolate(share, at, long) },
      ],
    };
  });
  const goesOn = useAnimatedStyle(() => {
    const share = smooth(stepOf(opening.get(), openingSteps.car));
    return {
      transform: [{ translateX: share * drives.x * side }, { translateY: share * drives.y * side }],
    };
  });
  return (
    <View style={{ width: side, height: side }} testID="way-island">
      <Image source={island} fadeDuration={0} style={{ width: side, height: side }} />
      <Animated.Image
        source={arm}
        fadeDuration={0}
        style={[
          styles.at,
          placed(boxes.arm, side),
          {
            transformOrigin: [(hinge.x - boxes.arm.x) * side, (hinge.y - boxes.arm.y) * side, 0],
          },
          goesUp,
        ]}
        testID="way-barrier"
      />
      <Animated.Image
        source={car}
        fadeDuration={0}
        style={[styles.at, placed(boxes.car, side), goesOn]}
        testID="way-car"
      />
    </View>
  );
}

const styles = StyleSheet.create({ at: { position: 'absolute' } });
