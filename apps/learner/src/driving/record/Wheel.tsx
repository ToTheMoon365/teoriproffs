// The steering wheel of the page while they drive (S37, EP-024), with the mark
// of Teoriproffs in its hub. What shines on it is as green as the logo, as the
// PO asked. A ring of light runs around it: it seeks while the phone looks for its place, sweeps once when it
// has found it, as the dials of a car do when it starts, and then says how fast
// they go.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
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
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { checkUpTo, laneUpTo, rightEdgeUpTo, roadUpTo } from '../../design/logo';
import { logoColours } from '../../design/tokens';
import { night } from '../night';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const { green } = logoColours;

/** The box of the drawing. The wheel has its middle at 0, and the light around it reaches the edge. */
const reach = 170;
const box = `${String(-reach)} ${String(-reach)} ${String(2 * reach)} ${String(2 * reach)}`;
/** The ring of light: how far out it lies, and from where to where it runs, in degrees with the clock from the top. */
const ring = { radius: 136, from: -130, to: 130, wide: 5 };
const ringLength = (2 * Math.PI * ring.radius * (ring.to - ring.from)) / 360;
/** The short light that seeks along the ring. */
const seeker = 64;
/** The speed at the end of the ring, in km/h, and how far the wheel turns at most, in degrees. */
const most = { speed: 130, turn: 100 };
/** How many degrees the wheel turns when the car turns by one degree a second. */
const steers = 4;

/** An arc around the middle, with the clock from the top. */
function arc(radius: number, from: number, to: number): string {
  const at = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${(radius * Math.sin(angle)).toFixed(2)} ${(-radius * Math.cos(angle)).toFixed(2)}`;
  };
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${at(from)}A${String(radius)} ${String(radius)} 0 ${String(large)} 1 ${at(to)}`;
}
const wholeRing = arc(ring.radius, ring.from, ring.to);

export function Wheel({
  size,
  mode,
  speed,
  turns,
}: {
  size: number;
  /** The phone looks for its place, they drive, or the phone may not say where it is. */
  mode: 'seeks' | 'drives' | 'stands';
  /** In km/h, and in degrees a second to the right. */
  speed: number;
  turns: number;
}) {
  const still = useReducedMotion();
  const [seeks, drives] = [mode === 'seeks', mode === 'drives'];
  const place = useSharedValue(0);
  const lights = useSharedValue(0);
  const wheel = useSharedValue(still ? 0 : -42);
  const seeking = useSharedValue(seeks ? 1 : 0);

  // The light seeks to and fro until the phone knows where it is.
  useEffect(() => {
    seeking.set(withTiming(seeks ? 1 : 0, { duration: 260 }));
    if (!seeks || still) return;
    place.set(
      withRepeat(withTiming(1, { duration: 1_500, easing: Easing.inOut(Easing.cubic) }), -1, true),
    );
    return () => {
      cancelAnimation(place);
    };
  }, [place, seeking, seeks, still]);

  // The dials sweep once when the drive begins, and the wheel comes straight.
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
  const light = useAnimatedProps(() => ({
    strokeDashoffset: ringLength * (1 - lights.get()),
    strokeOpacity: lights.get() < 0.004 ? 0 : 1,
  }));
  const seekingLight = useAnimatedProps(() => ({
    strokeDashoffset: -place.get() * (ringLength - seeker),
    strokeOpacity: seeking.get(),
  }));
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox={box} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="wheel-glow">
            <Stop offset="0.62" stopColor={green} stopOpacity={0} />
            <Stop offset="0.84" stopColor={green} stopOpacity={0.24} />
            <Stop offset="1" stopColor={green} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle r={reach} fill="url(#wheel-glow)" />
        <G fill="none" strokeWidth={ring.wide} strokeLinecap="round">
          <Path d={wholeRing} stroke="#1d2d49" />
          <AnimatedPath
            d={wholeRing}
            stroke={green}
            strokeDasharray={[seeker, 2 * ringLength]}
            animatedProps={seekingLight}
          />
          <AnimatedPath
            d={wholeRing}
            stroke={green}
            strokeDasharray={[ringLength, 2 * ringLength]}
            animatedProps={light}
          />
        </G>
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, steering]}>
        <WheelDrawing size={size} />
      </Animated.View>
    </View>
  );
}

/** The wheel itself: its rim with a mark at the top, three spokes, the buttons of the thumbs and the hub. */
function WheelDrawing({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox={box}>
      <Defs>
        <LinearGradient
          id="wheel-rim"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-122"
          x2="0"
          y2="122"
        >
          <Stop offset="0" stopColor="#4a6791" />
          <Stop offset="0.3" stopColor="#2a3f62" />
          <Stop offset="1" stopColor="#121f36" />
        </LinearGradient>
        <LinearGradient
          id="wheel-spoke"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-20"
          x2="0"
          y2="96"
        >
          <Stop offset="0" stopColor="#3a5378" />
          <Stop offset="1" stopColor="#1b2b48" />
        </LinearGradient>
        <LinearGradient id="wheel-hub" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#44608a" />
          <Stop offset="1" stopColor="#1a2a47" />
        </LinearGradient>
        <LinearGradient id="wheel-green" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#58dcae" />
          <Stop offset="1" stopColor={green} />
        </LinearGradient>
      </Defs>
      {[1, -1].map((side) => (
        <G key={side} transform={`scale(${String(side)} 1)`}>
          <Path
            d="M-98 -11C-72 -18 -52 -20 -32 -19L-32 19C-46 18 -66 26 -84 37C-92 26 -97 8 -98 -11Z"
            fill="url(#wheel-spoke)"
          />
          <Path
            d="M-94 -8.5C-70 -15 -52 -17 -33 -16"
            fill="none"
            stroke="#8fb3e3"
            strokeOpacity={0.5}
            strokeWidth={1.4}
          />
        </G>
      ))}
      <Path
        d="M-17 28L17 28C17 50 20 72 30 93C11 101 -11 101 -30 93C-20 72 -17 50 -17 28Z"
        fill="url(#wheel-spoke)"
      />
      <Path d="M-7 40L7 40C7 58 9 72 14 87C5 90 -5 90 -14 87C-9 72 -7 58 -7 40Z" fill="#070e1b" />
      <G fill="#0a1424" stroke="#5f7fa8" strokeOpacity={0.45} strokeWidth={0.8}>
        <Rect transform="translate(-70 -7)" width={24} height={15} rx={6} />
        <Rect transform="translate(46 -7)" width={24} height={15} rx={6} />
      </G>
      <G fill="none" stroke={night.muted} strokeWidth={1.6} strokeLinecap="round">
        <Path d="M-65 0.5h5M-53 -2v5M-55.5 0.5h5" />
        <Path d="M52 -2l-2.5 2.5l2.5 2.5M64 -2l2.5 2.5l-2.5 2.5" />
      </G>
      <G fill="none">
        <Circle r={108} stroke="#050b15" strokeWidth={31} />
        <Circle r={108} stroke="url(#wheel-rim)" strokeWidth={27} />
        <Circle r={108} stroke="#9fb6d6" strokeOpacity={0.18} strokeDasharray={[2.4, 3]} />
        <G stroke="#cfe0f7" strokeLinecap="round">
          <Path d={arc(116.5, -62, 62)} strokeOpacity={0.38} strokeWidth={2} />
          <Path d={arc(97.5, 120, 240)} strokeOpacity={0.2} strokeWidth={1.6} />
        </G>
      </G>
      <Rect
        transform="translate(-6.5 -121.4)"
        width={13}
        height={27}
        rx={3}
        fill="url(#wheel-green)"
      />
      <Path
        d="M-42 -10C-42 -29 -23 -37 0 -37C23 -37 42 -29 42 -10L39 15C37 31 21 39 0 39C-21 39 -37 31 -39 15Z"
        fill="url(#wheel-hub)"
        stroke="#0a1424"
        strokeWidth={2.4}
      />
      <Path
        d="M-37.5 -12C-36.5 -27 -20 -33 0 -33C20 -33 36.5 -27 37.5 -12"
        fill="none"
        stroke="#dbe8fa"
        strokeOpacity={0.5}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <G transform="translate(-39.4 -16.5) scale(0.133)">
        <Path d={roadUpTo(1)} fill="#0a1424" />
        <Path d={laneUpTo(1, 0)} fill={logoColours.lines} />
        <Path d={checkUpTo(1, 1)} fill={green} />
        <Path d={rightEdgeUpTo(1)} fill={green} />
      </G>
    </Svg>
  );
}
