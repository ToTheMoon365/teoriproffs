// What the teacher asks for on a motorway as a small drawing (SWR-APP-443): the
// lanes with the way through them, as WayDrawing has it for a roundabout.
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
  /** Whether a lorry is in the way. */
  readonly lorry?: true;
}
const lanes = [upright(left), upright(right)];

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
  pass: {
    roads: lanes,
    way: 'M28.5 41C28.5 35.5 15.5 37 15.5 30V20C15.5 13 28.5 15 28.5 11',
    tip: tip(right, 5.2),
    lorry: true,
  },
  over: {
    roads: lanes,
    way: 'M28.5 41V34C28.5 24 15.5 26 15.5 16V11',
    tip: tip(left, 5.4),
  },
  along: { roads: lanes, way: 'M28.5 41V11', tip: tip(right, 5.4) },
};

export function RoadDrawing({ asks, ink, ground }: { asks: Asks; ink: string; ground: string }) {
  const fit = useFit();
  const { roads, way, tip: ends, lorry } = looks[asks];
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
      {lorry === undefined ? null : (
        <Path d={`M${String(right)} 17.6V32`} stroke={ink} strokeWidth={7.2} opacity={0.5} />
      )}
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
