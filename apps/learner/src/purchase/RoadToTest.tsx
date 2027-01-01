// The learner's road on the page of Hela vägen (C60, SWR-APP-304, D-204,
// WP-258). The car stands where the free version ends, at a closed barrier, and
// the flag stands on the test day. The road goes as far as the access lasts:
// past the flag, or to an end before it, after which only its outline goes on.
// A purchase opens the barrier and lets the car drive on (wayMotion.ts).
//
// Nothing here is drawn again while it moves. The asphalt and the green lie as
// whole pictures over each other, and each shows up to where its road has come.
//
// It is a picture, which screen readers skip: the page says all of it in
// words. Where the interface reads from right to left, all of it is mirrored.
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { between } from '../home/headField';
import { Car, sky } from '../home/PartDrawing';
import { pointOn, roadColours, type Curve } from '../home/road';
import { settingsColours } from '../settings/settingsLook';

import { openingSteps, settle, smooth, stepOf, type Followed } from './wayMotion';
import { placeAt, roadEnd, roadPath, turnOn, wayCurve, wayMeasures } from './wayRoad';

/** How the road goes to another end when the learner chooses another access period. */
const roadGoes = { duration: 520, easing: Easing.inOut(Easing.quad) } as const;
/** The arm of the barrier: its white, and the yellow of its stripes. */
const armColours = { arm: '#fffdf6', stripe: '#eaa81c' } as const;

interface RoadToTestProps {
  width: number;
  fit: number;
  mirrored: boolean;
  /** How far the road has opened, from 0, with the barrier closed, to 1. */
  opening: Followed;
  /** How much of the way to the test day the access lasts, from 0 to 1. */
  share: number;
  /** What stands beside the flag. */
  atFlag: ReactNode;
}

export function RoadToTest({ width, fit, mirrored, opening, share, atFlag }: RoadToTestProps) {
  const height = wayMeasures.height * fit;
  const curve = wayCurve(width, height, fit);
  const car = placeAt(curve, wayMeasures.car * fit);
  const openCar = placeAt(curve, wayMeasures.openCar * fit);
  const barrier = placeAt(curve, wayMeasures.barrier * fit);
  const flagX = width - wayMeasures.flagFromEnd * fit;
  const flag = placeAt(curve, flagX);
  const target = pointOn(curve, roadEnd(curve, share, wayMeasures.car * fit, flagX))[0];
  const end = useSharedValue(target);
  useEffect(() => {
    end.set(withTiming(target, roadGoes));
  }, [end, target]);
  const carPlace = useDerivedValue(() =>
    between(car, openCar, smooth(stepOf(opening.get(), openingSteps.car))),
  );
  const carX = useDerivedValue(() => pointOn(curve, carPlace.get())[0]);
  const carStyle = useAnimatedStyle(() => {
    const [x, y] = pointOn(curve, carPlace.get());
    return {
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${String(turnOn(curve, carPlace.get()))}deg` },
      ],
    };
  });
  const picture = { curve, width, height, fit };
  return (
    <View style={{ width, height }}>
      <View
        style={[styles.drawing, mirrored && styles.mirrored]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        testID="way-head"
      >
        <View style={styles.over} testID="way-outline">
          <Outline {...picture} />
        </View>
        <UpTo x={end} width={width} height={height} testID="way-road">
          <Lanes {...picture} id="way-ahead" from={roadColours.asphalt} to={roadColours.asphalt} />
        </UpTo>
        <UpTo x={carX} width={width} height={height} testID="way-driven">
          <Lanes
            {...picture}
            id="way-behind"
            from={roadColours.greenStart}
            to={roadColours.greenEnd}
          />
        </UpTo>
        <Flag at={pointOn(curve, flag)} turn={turnOn(curve, flag)} fit={fit} />
        <Barrier
          at={pointOn(curve, barrier)}
          turn={turnOn(curve, barrier)}
          fit={fit}
          opening={opening}
        />
        <Animated.View style={[boxed(carBox * fit), carStyle]} testID="way-car">
          <Svg
            width={2 * carBox * fit}
            height={2 * carBox * fit}
            viewBox={[-carBox, -carBox, 2 * carBox, 2 * carBox].join(' ')}
          >
            <Car x={0} y={0} angle={-90} scale={1.38} colours={sky} />
          </Svg>
        </Animated.View>
      </View>
      <View
        style={{
          position: 'absolute',
          end: (wayMeasures.flagFromEnd + 11) * fit,
          bottom: height - pointOn(curve, flag)[1] + 15 * fit,
        }}
      >
        {atFlag}
      </View>
    </View>
  );
}

/** Half the side of the box of the car. */
const carBox = 27;

/** A box round a point of the road, which a transform then moves there. */
function boxed(half: number) {
  return {
    position: 'absolute',
    left: -half,
    top: -half,
    width: 2 * half,
    height: 2 * half,
  } as const;
}

/** A picture as wide as the page that shows from its start up to `x`, without being drawn again as that moves. */
function UpTo({
  x,
  width,
  height,
  children,
  testID,
}: {
  x: Followed;
  width: number;
  height: number;
  children: ReactNode;
  testID: string;
}) {
  const edge = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() - width }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: width - x.get() }] }));
  return (
    <Animated.View style={[styles.over, styles.cut, { width, height }, edge]} testID={testID}>
      <Animated.View style={still}>{children}</Animated.View>
    </Animated.View>
  );
}

interface PictureProps {
  curve: Curve;
  width: number;
  height: number;
  fit: number;
}

/** The whole road with its white edges and its centre line, in one colour or from one to another. */
function Lanes({
  curve,
  width,
  height,
  fit,
  id,
  from,
  to,
}: PictureProps & { id: string; from: string; to: string }) {
  const road = roadPath(curve);
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={0}
          x2={wayMeasures.openCar * fit}
          y2={0}
        >
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <G transform={`translate(0 ${String(5 * fit)})`}>
        <Path
          d={road}
          fill="none"
          stroke={settingsColours.ink}
          strokeOpacity={0.14}
          strokeWidth={(wayMeasures.road + 2) * fit}
        />
      </G>
      <Path d={road} fill="none" stroke="#ffffff" strokeWidth={wayMeasures.road * fit} />
      <Path d={road} fill="none" stroke={`url(#${id})`} strokeWidth={wayMeasures.asphalt * fit} />
      <Path
        d={road}
        fill="none"
        stroke="#ffffff"
        strokeWidth={2 * fit}
        strokeDasharray={[9 * fit, 8 * fit]}
      />
    </Svg>
  );
}

/** What is left of the road past the end of an access that is too short: a pale strip between dashed edges. */
function Outline({ curve, width, height, fit }: PictureProps) {
  const road = roadPath(curve);
  const side = (wayMeasures.road / 2 - 1.6) * fit;
  return (
    <Svg width={width} height={height}>
      <Path
        d={road}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.5}
        strokeWidth={(wayMeasures.road - 3) * fit}
      />
      {[-side, side].map((off) => (
        <G key={off} transform={`translate(0 ${String(off)})`}>
          <Path
            d={road}
            fill="none"
            stroke={settingsColours.line}
            strokeWidth={1.6 * fit}
            strokeDasharray={[4 * fit, 5 * fit]}
          />
        </G>
      ))}
    </Svg>
  );
}

/** The side of the squares of the flag and of the finish line. */
const square = 3.2;

/** The black squares of a pattern of `columns` by `rows`, each at most down to `bottom`. */
function Squares({ columns, rows, bottom }: { columns: number; rows: number; bottom: number }) {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (__, column) =>
      (row + column) % 2 === 0 ? (
        <Rect
          key={`${String(row)}-${String(column)}`}
          transform={`translate(${String(column * square)} ${String(row * square)})`}
          width={square}
          height={Math.min(square, bottom - row * square)}
          fill={roadColours.flag}
        />
      ) : null,
    ),
  );
}

/** The finish flag of the test day on its pole at the far side of the road, with the finish line across it. */
function Flag({
  at: [x, y],
  turn,
  fit,
}: {
  at: readonly [number, number];
  turn: number;
  fit: number;
}) {
  const cloth = 'M0 0.8C6 -2 11 3 19.2 0V16C11 19 6 14 0 16.8Z';
  const half = wayMeasures.asphalt / 2;
  return (
    <Svg
      width={44 * fit}
      height={80 * fit}
      viewBox="-16 -62 44 80"
      style={{ position: 'absolute', left: x - 16 * fit, top: y - 62 * fit }}
    >
      <G transform={`rotate(${String(turn)}) translate(${String(-square)} ${String(-half)})`}>
        <Rect width={2 * square} height={2 * half} fill="#ffffff" />
        <Squares columns={2} rows={8} bottom={2 * half} />
      </G>
      <Ellipse cx={1} cy={-15.4} rx={8} ry={2.3} fill={settingsColours.ink} opacity={0.24} />
      <Path d="M0 -16V-57" stroke={roadColours.flag} strokeWidth={2.4} strokeLinecap="round" />
      <G transform="translate(1.2 -56.4)">
        <Defs>
          <ClipPath id="way-flag">
            <Path d={cloth} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#way-flag)">
          <Rect transform="translate(0 -2)" width={20} height={22} fill="#ffffff" />
          <Squares columns={6} rows={6} bottom={19.2} />
        </G>
        <Path
          d={cloth}
          fill="none"
          stroke={roadColours.flag}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

/** The arm of the barrier reaches across the road from its foot at the near side, and opens along that side. */
const arm = { foot: wayMeasures.road / 2 + 9, length: wayMeasures.road + 15, box: 50, opens: 84 };

/** The barrier where the free version ends, seen from above as the road is. */
function Barrier({
  at: [x, y],
  turn,
  fit,
  opening,
}: {
  at: readonly [number, number];
  turn: number;
  fit: number;
  opening: Followed;
}) {
  const armStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${String(arm.opens * settle(stepOf(opening.get(), openingSteps.barrier)))}deg`,
      },
    ],
  }));
  const { foot, length, box } = arm;
  const half = foot + box;
  const capsule = `M-3.2 ${String(3.2 - length)}a3.2 3.2 0 0 1 6.4 0V-3.2a3.2 3.2 0 0 1 -6.4 0Z`;
  const around = {
    position: 'absolute',
    left: (half - box) * fit,
    top: (half + foot - box) * fit,
    width: 2 * box * fit,
    height: 2 * box * fit,
  } as const;
  const view = [-box, -box, 2 * box, 2 * box].join(' ');
  return (
    <View
      style={{
        position: 'absolute',
        left: x - half * fit,
        top: y - half * fit,
        width: 2 * half * fit,
        height: 2 * half * fit,
        transform: [{ rotate: `${String(turn)}deg` }],
      }}
    >
      <Animated.View style={[around, armStyle]} testID="way-barrier">
        <Svg width={2 * box * fit} height={2 * box * fit} viewBox={view}>
          <Defs>
            <ClipPath id="way-arm">
              <Path d={capsule} />
            </ClipPath>
            <LinearGradient id="way-arm-light" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
              <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0.22} />
            </LinearGradient>
          </Defs>
          <G transform="translate(2 2.4)">
            <Path d={capsule} fill="#0f1b2c" opacity={0.26} />
          </G>
          <G clipPath="url(#way-arm)">
            <Path d={capsule} fill={armColours.arm} />
            {[0, 1, 2, 3].map((stripe) => (
              <Path
                key={stripe}
                d={`M-3.4 ${String(3.6 - length + stripe * 11.6)}l6.8 -2.4v6l-6.8 2.4z`}
                fill={armColours.stripe}
              />
            ))}
            <Path d={capsule} fill="url(#way-arm-light)" />
          </G>
        </Svg>
      </Animated.View>
      <Svg width={2 * box * fit} height={2 * box * fit} viewBox={view} style={around}>
        <Defs>
          <LinearGradient id="way-housing" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#707782" />
            <Stop offset="1" stopColor="#3a4048" />
          </LinearGradient>
        </Defs>
        <Rect
          transform="translate(-6 -6)"
          width={13.4}
          height={13.4}
          rx={4}
          fill="#0f1b2c"
          opacity={0.24}
        />
        <Rect
          transform="translate(-6.6 -7)"
          width={13.2}
          height={13.2}
          rx={4}
          fill="url(#way-housing)"
        />
        <Circle cx={0} cy={-0.4} r={2.5} fill="#c9ced5" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  drawing: { ...StyleSheet.absoluteFill },
  // Every place in the drawing is from its left, which the mirror turns for Arabic.
  mirrored: { transform: [{ scaleX: -1 }] },
  over: { position: 'absolute', left: 0, top: 0 },
  cut: { overflow: 'hidden' },
});
