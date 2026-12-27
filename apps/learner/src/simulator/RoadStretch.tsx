// A stretch of the road on S34 (C82): asphalt with a white line in its middle,
// which turns green where the learner has practised, and behind the car as it
// drives.
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { f, roadColours, type Curve } from '../home/road';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** How wide the road is with its edges, how wide its asphalt is, and how wide its middle line is, in dp. */
const wide = { edge: 46, asphalt: 40, line: 2.4 } as const;

export function RoadStretch({
  curve,
  from,
  long,
  driven,
  comes,
  far,
  testID,
}: {
  curve: Curve;
  /** How far along the way of the car it begins, and how long it is. */
  from: number;
  long: number;
  /** Whether the learner has practised in the exercise that it goes to. */
  driven: boolean;
  /** Whether the car is on it or drives over it now, so that it turns green behind the car. */
  comes: boolean;
  far: SharedValue<number>;
  testID: string;
}) {
  const fit = useFit();
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = curve;
  const edge = (wide.edge / 2 + 8) * fit;
  const [left, width] = [Math.min(x0, x3) - edge, Math.abs(x3 - x0) + 2 * edge];
  const height = y3 - y0;
  const d = `M${f(x0)} ${f(y0)}C${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)} ${f(x3)} ${f(y3)}`;
  const behind = useAnimatedProps(() => ({
    strokeDashoffset: long - Math.min(long, Math.max(0, far.get() - from)),
  }));
  const road = { d, fill: 'none' } as const;
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`${f(left)} ${f(y0)} ${f(width)} ${f(height)}`}
      style={{ position: 'absolute', left, top: y0 }}
      testID={driven ? `${testID}-driven` : testID}
    >
      <Path
        {...road}
        transform={`translate(0 ${f(3 * fit)})`}
        stroke="#1e2a3b"
        strokeOpacity={0.1}
        strokeWidth={(wide.edge + 5) * fit}
      />
      <Path {...road} stroke={roadColours.edge} strokeWidth={wide.edge * fit} />
      <Path {...road} stroke={roadColours.asphalt} strokeWidth={wide.asphalt * fit} />
      {driven && !comes ? (
        <>
          <Path {...road} stroke={roadColours.greenEdge} strokeWidth={wide.edge * fit} />
          <Path {...road} stroke={roadColours.greenStart} strokeWidth={wide.asphalt * fit} />
        </>
      ) : comes ? (
        <>
          <AnimatedPath
            {...road}
            stroke={roadColours.greenEdge}
            strokeWidth={wide.edge * fit}
            strokeDasharray={[long, long]}
            animatedProps={behind}
          />
          <AnimatedPath
            {...road}
            stroke={roadColours.greenStart}
            strokeWidth={wide.asphalt * fit}
            strokeDasharray={[long, long]}
            animatedProps={behind}
          />
        </>
      ) : null}
      <Path
        {...road}
        stroke="#ffffff"
        strokeWidth={wide.line * fit}
        strokeDasharray={[11 * fit, 10 * fit]}
      />
    </Svg>
  );
}
