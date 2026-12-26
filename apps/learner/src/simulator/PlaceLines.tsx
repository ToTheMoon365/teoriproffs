import type { Place, RoundaboutPlace } from '@teoriproffs/simulator';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import { linesOfRoads, type Part, type RoadLine } from './fromAbove';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** How long the lines take to be drawn, each a little after the one before it, in milliseconds. */
const drawing = 950;
const after = 0.06;
/** How the sheet of lines comes over a scene that the learner leaves, and goes when the next one stands there. */
const comes = 260;
const goes = 480;

/**
 * The lines of the roads on milk white, where the scene will stand, while it
 * is built (SWR-APP-375). The scene then comes in their place.
 */
export function PlaceLines({
  shown,
  place,
  part,
  size,
  covered,
}: {
  shown: boolean;
  place: Place | RoundaboutPlace;
  /** What the scene shows of the place at first, or undefined when it is the whole. */
  part?: Part | undefined;
  size: { readonly width: number; readonly height: number };
  /** How much of the screen the sheet covers from below, in dp, or undefined until it is known. */
  covered: number | undefined;
}) {
  const still = useReducedMotion();
  const cover = useSharedValue(1);
  const drawn = useSharedValue(0);
  const known = covered !== undefined;

  useEffect(() => {
    cover.set(withTiming(shown ? 1 : 0, { duration: shown ? comes : goes }));
  }, [shown, cover]);
  useEffect(() => {
    if (!shown || !known) return;
    drawn.set(0);
    drawn.set(still ? 1 : withTiming(1, { duration: drawing, easing: Easing.linear }));
  }, [shown, known, still, drawn]);

  const fading = useAnimatedStyle(() => ({ opacity: cover.get() }));
  const lines = known
    ? linesOfRoads(size.width, size.height, covered / size.height, place, part)
    : [];
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.sheet, fading]}
      testID="place-lines"
    >
      <Svg width={size.width} height={size.height}>
        {lines.map((line, index) => (
          <DrawnLine key={line.path} line={line} from={index * after} drawn={drawn} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** One line, which grows from its start to its end. */
function DrawnLine({
  line: { path, long },
  from,
  drawn,
}: {
  line: RoadLine;
  /** When it begins, as a share of the whole drawing. */
  from: number;
  drawn: SharedValue<number>;
}) {
  const growing = useAnimatedProps(() => {
    const part = Math.min(1, Math.max(0, (drawn.get() - from) / (1 - from)));
    const eased = part < 0.5 ? 2 * part * part : 1 - (-2 * part + 2) ** 2 / 2;
    return { strokeDashoffset: long * (1 - eased) };
  });
  return (
    <AnimatedPath
      animatedProps={growing}
      d={path}
      fill="none"
      stroke={partColours.sim.line}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={[long, long]}
    />
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: colours.background,
  },
});
