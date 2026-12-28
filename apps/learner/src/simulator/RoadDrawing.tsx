// What the teacher asks for on a motorway or a country road as a small drawing
// (SWR-APP-443): the lanes with the way through them, as WayDrawing has it for a
// roundabout.
import type { Asks } from '@teoriproffs/simulator';
import Svg, { Path } from 'react-native-svg';

import { useFit } from '../design/fit';

/** The size of the drawing in its own units, and where the middles of its two lanes are from the left. */
const size = 44;
const [left, right] = [15.5, 28.5];
const upright = (x: number): string => `M${String(x)} 1.5V42.5`;
/** The tip of an arrow whose way ends there, turned so many degrees to the right of straight up. */
const tip = (x: number, y: number, turn = 0) => ({ x, y, turn });

interface Look {
  /** The lanes. */
  readonly roads: readonly string[];
  readonly way: string;
  readonly tip: ReturnType<typeof tip>;
  /** Somebody slow in the way. */
  readonly slow?: true;
  /** What stands beside the road, and what crosses it. */
  readonly houses?: true;
  readonly rails?: true;
}
const lanes = [upright(left), upright(right)];
/** Past somebody slow and back to the right. */
const past: Look = {
  roads: lanes,
  way: 'M28.5 41C28.5 35.5 15.5 37 15.5 30V20C15.5 13 28.5 15 28.5 11',
  tip: tip(right, 5.2),
  slow: true,
};

const looks: Readonly<Record<Asks, Look>> = {
  on: {
    roads: [upright(left), 'M41 42.5C39 34 28.5 33 28.5 22V7'],
    way: 'M41 41C39.4 34 28.5 34 28.5 26C28.5 20 15.5 21 15.5 13V11',
    tip: tip(left, 5.4),
  },
  off: {
    roads: [upright(left), 'M28.5 37V22C28.5 11 39 10 41 1.5'],
    way: 'M15.5 41V35C15.5 27 28.5 28 28.5 21C28.5 14.5 34 13 37 9.6',
    tip: tip(40.4, 5.4, 38),
  },
  pass: past,
  over: {
    roads: lanes,
    way: 'M28.5 41V34C28.5 24 15.5 26 15.5 16V11',
    tip: tip(left, 5.4),
  },
  along: { roads: lanes, way: 'M28.5 41V11', tip: tip(right, 5.4) },
  follow: {
    roads: ['M12 42.5C12 31 19 31 19 22S12 13 12 1.5', 'M25 42.5C25 31 32 31 32 22S25 13 25 1.5'],
    way: 'M25 41C25 31 32 31 32 22C32 15.5 27 16 25.4 11',
    tip: tip(24.6, 5.4, -8),
  },
  overtake: past,
  turn: {
    roads: [...lanes, 'M15.5 18H1.5'],
    way: 'M27.5 41V28C27.5 21 24 18 17.5 18H11',
    tip: tip(5.4, 18, -90),
  },
  village: { roads: lanes, way: 'M28.5 41V11', tip: tip(right, 5.4), houses: true },
  rails: { roads: lanes, way: 'M28.5 41V11', tip: tip(right, 5.4), rails: true },
};
/** A house from in front, so far down in the drawing, on one side of the road or the other. */
const house = (x: number, y: number): string =>
  `M${String(x)} ${String(y + 9)}V${String(y + 3.4)}l3.4 -3.4l3.4 3.4v5.6z`;
const houses = [house(1, 8), house(1, 24), house(36.2, 14), house(36.2, 30)].join('');
/** The two rails and what they lie on. */
const rails = [
  'M0.5 17.6H43.5M0.5 24.4H43.5',
  'M4 14.4V27.6M13.5 14.4V27.6M22 14.4V27.6M35 14.4V27.6M41 14.4V27.6',
];

export function RoadDrawing({ asks, ink, ground }: { asks: Asks; ink: string; ground: string }) {
  const fit = useFit();
  const { roads, way, tip: ends, ...has } = looks[asks];
  return (
    <Svg
      width={42 * fit}
      height={42 * fit}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      fill="none"
      testID={`way-${asks}`}
    >
      {roads.map((road) => (
        <Path key={road} d={road} stroke={ground} strokeWidth={11.4} />
      ))}
      {has.slow ? (
        <Path d={`M${String(right)} 17.6V32`} stroke={ink} strokeWidth={7.2} opacity={0.5} />
      ) : null}
      {has.houses ? <Path d={houses} fill={ink} opacity={0.5} /> : null}
      {has.rails
        ? rails.map((d) => <Path key={d} d={d} stroke={ink} strokeWidth={1.7} opacity={0.5} />)
        : null}
      <Path d={way} stroke={ink} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
      <Path
        d="M-3.9 5.4L0 -0.8L3.9 5.4Z"
        fill={ink}
        stroke={ink}
        strokeWidth={1}
        strokeLinejoin="round"
        transform={`translate(${String(ends.x)} ${String(ends.y)}) rotate(${String(ends.turn)})`}
      />
    </Svg>
  );
}
