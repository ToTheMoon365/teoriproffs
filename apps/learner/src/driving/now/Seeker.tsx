// The light that runs round the ring while the phone looks for its place (S37,
// EP-024, WP-258).
import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { even, move, native } from '../../part/motion';

/** How much of the ring it takes, and in ms how long a round is and how it comes and goes. */
const long = 0.17;
const time = { round: 1_900, fades: 320 } as const;
/** The air round the ring in its picture, in dp, which would otherwise cut its edge. */
const air = 2;

export function Seeker({
  size,
  thick,
  colour,
  seeks,
}: {
  size: number;
  thick: number;
  colour: string;
  seeks: boolean;
}) {
  const still = useReducedMotion();
  const [round] = useState(() => native(0));
  const [light] = useState(() => native(0));
  useEffect(() => {
    const fades = move(light, seeks ? 1 : 0, time.fades, even);
    fades.start();
    return () => {
      fades.stop();
    };
  }, [light, seeks]);
  useEffect(() => {
    if (!seeks || still) return undefined;
    round.setValue(0);
    const runs = Animated.loop(move(round, 1, time.round, even));
    runs.start();
    return () => {
      runs.stop();
    };
  }, [round, seeks, still]);
  const whole = size + 2 * air;
  const radius = (size - thick) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <Animated.View
      pointerEvents="none"
      renderToHardwareTextureAndroid
      style={{
        position: 'absolute',
        left: -air,
        top: -air,
        opacity: light,
        transform: [
          { rotate: round.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    >
      <Svg width={whole} height={whole}>
        <Circle
          cx={whole / 2}
          cy={whole / 2}
          r={radius}
          fill="none"
          stroke={colour}
          strokeWidth={thick}
          strokeLinecap="round"
          strokeDasharray={[long * length, length]}
          transform={`rotate(-90 ${String(whole / 2)} ${String(whole / 2)})`}
        />
      </Svg>
    </Animated.View>
  );
}
