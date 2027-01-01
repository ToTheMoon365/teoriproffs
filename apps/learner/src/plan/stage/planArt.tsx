// The pictures on the cards of Din plan (S32, WP-258), which say how things
// stand: the road to the test, the week, and the likely score.
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { gaugeColours } from '../../design/tokens';
import type { PartColours } from '../../home/parts';
import { roadColours } from '../../home/road';
import { wayArt } from '../../part/WaysOn';
import { barHeight, chartOf, type Week } from '../week';

/** The way to the test: a road that goes up to its flag. */
export function WayArt() {
  const fit = useFit();
  return (
    <Svg width={wayArt.wide * fit} height={wayArt.high * fit} viewBox="0 0 62 42">
      <Path
        d="M1 35C17 35 21 29 31 26S48 22 61 21"
        fill="none"
        stroke={roadColours.asphalt}
        strokeWidth={10}
      />
      <Path
        d="M1 35C17 35 21 29 31 26S48 22 61 21"
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.4}
        strokeDasharray={[5, 4]}
      />
      <Line
        x1={47}
        y1={22}
        x2={47}
        y2={3}
        stroke="#3a4556"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path d="M47.6 3.4h12.8v9.6H47.6z" fill="#ffffff" stroke="#3a4556" strokeWidth={0.8} />
      <Path
        d="M47.6 3.4h3.2v3.2h-3.2zM54 3.4h3.2v3.2H54zM50.8 6.6H54v3.2h-3.2zM57.2 6.6h3.2v3.2h-3.2zM47.6 9.8h3.2V13h-3.2zM54 9.8h3.2V13H54z"
        fill="#1e2a3b"
      />
    </Svg>
  );
}

/** The seven days as small bars, today last. */
export function WeekArt({ week, look }: { week: Week; look: PartColours }) {
  const fit = useFit();
  const { bars, height } = chartOf(week, undefined);
  const most = Math.max(1, ...bars.map(barHeight), 0.5 * height);
  return (
    <Svg width={wayArt.wide * fit} height={wayArt.high * fit} viewBox="0 0 62 42">
      {bars.map((bar, day) => {
        const high = Math.max(4, (36 * barHeight(bar)) / most);
        const isToday = day === bars.length - 1;
        return (
          <Rect
            key={day}
            transform={`translate(${String(2 + day * 8.6)} ${String(39 - high)})`}
            width={6.2}
            height={high}
            rx={3.1}
            fill={barHeight(bar) === 0 ? `${look.ink}2e` : isToday ? look.ink : look.line}
          />
        );
      })}
    </Svg>
  );
}

/** Framsteg: its gauge, with the likely score on it. Before the learner has one, it stands at nothing. */
export function ProgressArt({
  score,
}: {
  score: { expected: number; scored: number; passMark: number } | undefined;
}) {
  const fit = useFit();
  const size = wayArt.high * fit;
  const round = 2 * Math.PI * 16;
  const arc = (share: number) => [0.75 * round * share, round];
  const share = score === undefined ? 0 : Math.min(1, score.expected / score.scored);
  const passes = score !== undefined && score.expected >= score.passMark;
  return (
    <View style={[styles.art, { width: size, height: size }]}>
      <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 42 42">
        <Circle cx={21} cy={21} r={20.4} fill="#33415a" stroke="#1e2a3b" strokeWidth={1.2} />
        <G transform="rotate(135 21 21)" fill="none" strokeWidth={4.2}>
          <Circle
            cx={21}
            cy={21}
            r={16}
            stroke="#ffffff"
            strokeOpacity={0.2}
            strokeDasharray={arc(1)}
          />
          <Circle
            cx={21}
            cy={21}
            r={16}
            stroke={passes ? gaugeColours.good : gaugeColours.gap}
            strokeDasharray={arc(share)}
          />
        </G>
      </Svg>
      {score === undefined ? null : (
        <AppText maxFontSizeMultiplier={1} style={styles.score}>
          {String(score.expected)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center', justifyContent: 'center' },
  score: { color: '#ffffff', fontSize: 15, lineHeight: 20, fontWeight: '600' },
});
