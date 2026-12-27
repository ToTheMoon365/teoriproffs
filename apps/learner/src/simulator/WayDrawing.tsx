// The roundabout as a small drawing, with the way to the road that the teacher
// asks for (SWR-APP-408), as the sign before a roundabout draws it.
import { learnersRoad, outwards, roads, type Road } from '@teoriproffs/simulator';
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../design/fit';

/** The size of the drawing in its own units, the ring's radius, and how far from the middle of a road one drives. */
const size = 44;
const middle = size / 2;
const ring = 9.4;
const side = 2.1;
/** How far from the middle of a road the way meets the ring, in radians. */
const bend = 0.42;
const whole = 2 * Math.PI;

/** A point so far out along a road, and so far to the left of its middle as one drives out. */
const on = (road: Road, out: number, left: number): string => {
  const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
  return `${(middle + cos * out - sin * left).toFixed(1)} ${(middle - sin * out - cos * left).toFixed(1)}`;
};
const onRing = (angle: number): string =>
  `${(middle + Math.cos(angle) * ring).toFixed(1)} ${(middle - Math.sin(angle) * ring).toFixed(1)}`;

const allRoads = roads.map((road) => `M${on(road, ring, 0)}L${on(road, 21.5, 0)}`).join('');

/** The way in by the learner's road, round against the clock, and out by another, with the tip of its arrow. */
function wayTo(to: Road): { way: string; tip: string } {
  const from = learnersRoad;
  const enters = outwards[from] + bend;
  const turn = (((outwards[to] - bend - enters) % whole) + whole) % whole;
  const way = [
    `M${on(from, 21, side)}`,
    `L${on(from, ring + 4.5, side)}`,
    `Q${on(from, ring + 1, side)} ${onRing(enters)}`,
    `A${String(ring)} ${String(ring)} 0 ${turn > Math.PI ? '1' : '0'} 0 ${onRing(enters + turn)}`,
    `Q${on(to, ring + 1, -side)} ${on(to, ring + 4.5, -side)}`,
    `L${on(to, 16.5, -side)}`,
  ].join('');
  const tip = `M${on(to, 15.6, -side - 3.7)}L${on(to, 21.6, -side)}L${on(to, 15.6, -side + 3.7)}Z`;
  return { way, tip };
}

export function WayDrawing({ to, ink, ground }: { to: Road; ink: string; ground: string }) {
  const fit = useFit();
  const { way, tip } = wayTo(to);
  return (
    <Svg
      width={42 * fit}
      height={42 * fit}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      fill="none"
      testID={`way-to-${to}`}
    >
      <Circle cx={middle} cy={middle} r={ring} stroke={ground} strokeWidth={6.6} />
      <Path d={allRoads} stroke={ground} strokeWidth={6.6} />
      <Path d={way} stroke={ink} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
      <Path d={tip} fill={ink} />
    </Svg>
  );
}
