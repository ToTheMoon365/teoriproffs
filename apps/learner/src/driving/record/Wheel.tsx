// The steering wheel of the page while they drive (S37, EP-024), with the mark of
// Teoriproffs in its hub, as the PO chose it: a picture of a real one, by day and
// by night. A ring of light as green as the logo runs around it. It seeks while
// the phone looks for its place, sweeps once when it has found it, as the dials
// of a car do when it starts, and then says how fast they go.
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import byDay from '../../../assets/driving/wheel.webp';
import byNight from '../../../assets/driving/wheel-night.webp';

const AnimatedPath = Animated.createAnimatedComponent(Path);
/** The logo's green, lit. */
const lit = '#1fd299';

/** The box of the drawing. The middle of the wheel lies a little over that of its picture. */
const reach = 176;
const middle = { up: 4.5, share: '48.7%' } as const;
const box = `${String(-reach)} ${String(-reach)} ${String(2 * reach)} ${String(2 * reach)}`;
/** The ring of light: how far out it lies, and from where to where it says the speed, in degrees with the clock from the top. */
const ring = { radius: 171, from: -130, to: 130, wide: 5 };
const ringLength = (2 * Math.PI * ring.radius * (ring.to - ring.from)) / 360;
/** The light that seeks: how long it is, in degrees, and how long a round takes it, in milliseconds. */
const seeker = { long: 52, round: 1_700 };
/** The speed at the end of the ring, in km/h, and how far the wheel turns at most, in degrees. */
const most = { speed: 130, turn: 100 };
/** How many degrees the wheel turns when the car turns by one degree a second. */
const steers = 4;

/** An arc around the middle, with the clock from the top. */
function arc(radius: number, from: number, to: number): string {
  const at = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    const [x, y] = [radius * Math.sin(angle), -middle.up - radius * Math.cos(angle)];
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${at(from)}A${String(radius)} ${String(radius)} 0 ${String(large)} 1 ${at(to)}`;
}
const speedArc = arc(ring.radius, ring.from, ring.to);
const seekArc = arc(ring.radius, 0, seeker.long);

export function Wheel({
  size,
  mode,
  speed,
  turns,
  night,
}: {
  size: number;
  /** The phone looks for its place, they drive, or the phone may not say where it is. */
  mode: 'seeks' | 'drives' | 'stands';
  /** In km/h, and in degrees a second to the right. */
  speed: number;
  turns: number;
  /** How much of the night has come, from 0 to 1. */
  night: SharedValue<number>;
}) {
  const still = useReducedMotion();
  const [seeks, drives] = [mode === 'seeks', mode === 'drives'];
  const place = useSharedValue(0);
  const lights = useSharedValue(0);
  const wheel = useSharedValue(still ? 0 : -26);
  const seeking = useSharedValue(seeks ? 1 : 0);

  // The light runs round until the phone knows where it is.
  useEffect(() => {
    seeking.set(withTiming(seeks ? 1 : 0, { duration: 260 }));
    if (!seeks || still) return;
    wheel.set(withSpring(0, { damping: 11, stiffness: 60 }));
    place.set(0);
    place.set(
      withRepeat(withTiming(360, { duration: seeker.round, easing: Easing.linear }), -1, false),
    );
    return () => {
      cancelAnimation(place);
    };
  }, [place, seeking, seeks, still, wheel]);

  // The dials sweep once when the drive begins.
  useEffect(() => {
    if (!drives) return;
    wheel.set(withSpring(0, { damping: 11, stiffness: 60 }));
    if (still) return;
    const out = Easing.out(Easing.cubic);
    lights.set(
      withDelay(
        120,
        withSequence(
          withTiming(1, { duration: 760, easing: out }),
          withTiming(0, { duration: 620, easing: Easing.inOut(Easing.cubic) }),
        ),
      ),
    );
  }, [drives, lights, still, wheel]);

  useEffect(() => {
    if (!drives || speed < 1) return;
    lights.set(withTiming(Math.min(speed / most.speed, 1), { duration: 900 }));
    const turn = Math.min(Math.max(turns * steers, -most.turn), most.turn);
    if (!still) wheel.set(withSpring(turn, { damping: 16, stiffness: 40 }));
  }, [drives, lights, speed, still, turns, wheel]);

  const steering = useAnimatedStyle(() => ({
    transform: [{ rotate: `${String(wheel.get())}deg` }],
  }));
  const darkens = useAnimatedStyle(() => ({ opacity: night.get() }));
  const seekingLight = useAnimatedStyle(() => ({
    opacity: seeking.get(),
    transform: [{ rotate: `${String(place.get())}deg` }],
  }));
  const light = useAnimatedProps(() => ({
    strokeDashoffset: ringLength * (1 - lights.get()),
    strokeOpacity: lights.get() < 0.004 ? 0 : 1,
  }));
  const picture = { width: size, height: size };
  return (
    <View
      style={picture}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.turns, steering]}>
        <Image source={byDay} style={picture} fadeDuration={0} />
        <Animated.Image
          source={byNight}
          style={[StyleSheet.absoluteFill, picture, darkens]}
          fadeDuration={0}
        />
      </Animated.View>
      <Svg width={size} height={size} viewBox={box} style={StyleSheet.absoluteFill}>
        <Circle
          cy={-middle.up}
          r={ring.radius}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.34}
          strokeWidth={ring.wide}
        />
        <AnimatedPath
          d={speedArc}
          fill="none"
          stroke={lit}
          strokeWidth={ring.wide}
          strokeLinecap="round"
          strokeDasharray={[ringLength, 2 * ringLength]}
          animatedProps={light}
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, styles.turns, seekingLight]}>
        <Svg width={size} height={size} viewBox={box}>
          <Path
            d={seekArc}
            fill="none"
            stroke={lit}
            strokeWidth={ring.wide}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  turns: {
    transformOrigin: ['50%', middle.share, 0],
  },
});
