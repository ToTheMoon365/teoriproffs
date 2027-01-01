// The pictures on the cards of Framsteg (S16, WP-258), which say how things
// stand: the test areas, the curve, and the chance to pass.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';
import { wayArt } from '../../part/WaysOn';
import { curveOf } from '../curve';
import type { ProgressArea } from '../progressFacts';
import { progressLook as look } from '../progressLook';
import type { Development } from '../progressPage';

const quiet = `${look.ink}24`;

/** A bar for each test area, as full as its share. */
export function AreasArt({ areas, pass }: { areas: readonly ProgressArea[]; pass: number }) {
  const fit = useFit();
  const step = 38 / Math.max(1, areas.length);
  return (
    <Svg width={wayArt.wide * fit} height={wayArt.high * fit} viewBox="0 0 62 42">
      {areas.map(({ id, share = 0 }, index) => (
        <Bar
          key={id}
          top={2 + index * step}
          high={step - 2.6}
          share={share}
          colour={(share >= pass ? meaningColours.good : meaningColours.gap).mark}
        />
      ))}
    </Svg>
  );
}

function Bar({
  top,
  high,
  share,
  colour,
}: {
  top: number;
  high: number;
  share: number;
  colour: string;
}) {
  const place = { transform: `translate(4 ${String(top)})`, height: high, rx: high / 2 };
  return (
    <>
      <Rect {...place} width={54} fill={quiet} />
      {share > 0 ? <Rect {...place} width={Math.max(high, 54 * share)} fill={colour} /> : null}
    </>
  );
}

/** The likely score from the first day to now, or a still line before there is one. */
export function CurveArt({
  development,
  passMark,
  scored,
}: {
  development: Development | undefined;
  passMark: number;
  scored: number;
}) {
  const fit = useFit();
  const curve =
    development === undefined
      ? undefined
      : curveOf({
          points: development.points,
          exams: [],
          passMark,
          scored,
          width: 62,
          height: 34,
          fit: 0.5,
          mirrored: false,
        });
  return (
    <Svg width={wayArt.wide * fit} height={wayArt.high * fit} viewBox="0 -4 62 42">
      <Path
        d={curve?.line ?? 'M5 26H57'}
        fill="none"
        stroke={curve?.line === undefined ? quiet : look.mark}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {curve === undefined ? null : (
        <Circle
          cx={curve.last[0]}
          cy={curve.last[1]}
          r={4.6}
          fill={look.mark}
          stroke="#ffffff"
          strokeWidth={1.6}
        />
      )}
    </Svg>
  );
}

/** The chance to pass as ten rounds, of which the tenth never fills, because nobody can promise it. */
export function ChanceArt({ parts, size = 1 }: { parts: number; size?: number }) {
  const fit = useFit();
  return (
    <Svg width={62 * size * fit} height={42 * size * fit} viewBox="0 0 62 42">
      {Array.from({ length: 10 }, (_, part) => (
        <Circle
          key={part}
          cx={9 + (part % 5) * 11}
          cy={part < 5 ? 15 : 27}
          r={4.4}
          fill={part < parts ? meaningColours.good.mark : quiet}
        />
      ))}
    </Svg>
  );
}
