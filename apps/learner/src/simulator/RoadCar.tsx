// The learner's car on the road of S34 (C84, SWR-APP-475), as the simulator
// has it: a sheet with a picture of it from every side, of which the one that
// goes the way of the road shows. The thread that draws moves it.
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import sheet from '../../assets/simulator/car-round.webp';
import { useFit } from '../design/fit';

import carSheet from './carSheet.json';
import { pictureOfCar, placeOn, type CarWay } from './roadOfWorlds';

const { across, count } = carSheet;
const down = Math.ceil(count / across);

/** How large a picture of the car is on the page, in dp. */
const carSize = 74;

export function RoadCar({ way, far }: { way: CarWay; far: SharedValue<number> }) {
  const size = carSize * useFit();
  const stands = useAnimatedStyle(() => {
    const { x, y, turn } = placeOn(way, far.get());
    const [, more] = pictureOfCar(turn, count);
    return {
      transform: [
        { translateX: x - size / 2 },
        { translateY: y - size / 2 },
        { rotate: `${String(more)}rad` },
      ],
    };
  });
  const shows = useAnimatedStyle(() => {
    const [index] = pictureOfCar(placeOn(way, far.get()).turn, count);
    return {
      transform: [
        { translateX: -(index % across) * size },
        { translateY: -Math.floor(index / across) * size },
      ],
    };
  });
  return (
    <Animated.View style={[styles.car, { width: size, height: size }, stands]} testID="road-car">
      <Animated.Image
        source={sheet}
        resizeMode="stretch"
        fadeDuration={0}
        style={[{ width: across * size, height: down * size }, shows]}
        accessibilityIgnoresInvertColors
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  car: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'hidden',
  },
});
