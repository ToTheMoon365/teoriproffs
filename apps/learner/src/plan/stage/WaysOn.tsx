// The three ways on from the door of Din plan (S32, WP-258), as small cards: the
// way to the test, the week, and Framsteg. Each says with a picture and one
// number how it stands.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { LockCorner } from '../../access/LockCorner';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, pageMargin } from '../../design/tokens';
import type { PartColours } from '../../home/parts';
import { roadColours } from '../../home/road';
import { cardStyles, shadowOf } from '../../part/ThingCard';
import { barHeight, chartOf, type Week } from '../week';

import { wayHigh } from './planLayout';

/** In dp at a fit of 1: the air between the cards and the room round them for their shadow, the picture on a card, and how round a card is. */
const sizes = { gap: 10, air: 22, art: 42, round: 22 } as const;

export interface WayOn {
  id: 'way' | 'week' | 'progress';
  name: string;
  line: string;
  locked?: boolean;
  onPress: () => void;
}

export function WaysOn({
  ways,
  week,
  score,
  look,
}: {
  ways: readonly WayOn[];
  week: Week;
  /** The likely score out of the scored questions, once the learner has one. */
  score: { expected: number; scored: number } | undefined;
  look: PartColours;
}) {
  const fit = useFit();
  const art: Readonly<Record<WayOn['id'], ReactNode>> = {
    way: <WayArt />,
    week: <WeekArt week={week} look={look} />,
    progress: <ProgressArt score={score} />,
  };
  return (
    // Android keeps one picture of the cards with their shadows, which comes and goes as one.
    <View
      renderToHardwareTextureAndroid
      pointerEvents="box-none"
      style={[
        styles.row,
        {
          gap: sizes.gap * fit,
          paddingHorizontal: pageMargin * fit,
          paddingVertical: sizes.air * fit,
          marginVertical: -sizes.air * fit,
        },
      ]}
      testID="plan-ways"
    >
      {ways.map(({ id, name, line, locked = false, onPress }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${line}`}
          onPress={onPress}
          style={({ pressed }) => [
            cardStyles.card,
            shadowOf(look),
            styles.card,
            {
              minHeight: wayHigh * fit,
              borderRadius: sizes.round * fit,
              paddingHorizontal: 6 * fit,
              paddingVertical: 8 * fit,
            },
            pressed && cardStyles.pressed,
          ]}
          testID={`plan-${id}`}
        >
          <View style={[styles.art, { height: sizes.art * fit }, locked && styles.pale]}>
            {art[id]}
          </View>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={styles.name}
          >
            {name}
          </AppText>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[styles.line, { color: look.ink }]}
            testID={`plan-${id}-line`}
          >
            {line}
          </AppText>
          {locked ? <LockCorner size={52 * fit} look={look} round={sizes.round / 52} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

/** The way to the test: a road that goes up to its flag. */
function WayArt() {
  const fit = useFit();
  return (
    <Svg width={62 * fit} height={sizes.art * fit} viewBox="0 0 62 42">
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
function WeekArt({ week, look }: { week: Week; look: PartColours }) {
  const fit = useFit();
  const { bars, height } = chartOf(week, undefined);
  const most = Math.max(1, ...bars.map(barHeight), 0.5 * height);
  return (
    <Svg width={62 * fit} height={sizes.art * fit} viewBox="0 0 62 42">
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
function ProgressArt({ score }: { score: { expected: number; scored: number } | undefined }) {
  const fit = useFit();
  const size = sizes.art * fit;
  const round = 2 * Math.PI * 16;
  const arc = (share: number) => [0.75 * round * share, round];
  const share = score === undefined ? 0 : Math.min(1, score.expected / score.scored);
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
          <Circle cx={21} cy={21} r={16} stroke="#35c98f" strokeDasharray={arc(share)} />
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
  row: { flexDirection: 'row' },
  card: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  art: { alignItems: 'center', justifyContent: 'center' },
  pale: { opacity: 0.6 },
  score: { color: '#ffffff', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  name: { color: colours.text, fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: 4 },
  line: { fontSize: 13, lineHeight: 17 },
});
