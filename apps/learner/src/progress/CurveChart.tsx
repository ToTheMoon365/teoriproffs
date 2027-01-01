import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { brandColours, colours, meaningColours, partSizes } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { curveOf } from './curve';
import { progressLook as look } from './progressLook';
import type { Development } from './progressPage';

/** The height of the chart in dp at a fit of 1, and the room over it for a dot at its top. */
const chart = { height: 190, over: 10 } as const;
/** White round the scores on the chart, so that the curve never runs through their figures. */
const halo = {
  textShadowColor: colours.surface,
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 4,
} as const;

/** The curve with its field, its exams and its first and last scores. Screen readers hear it in one sentence. */
export function CurveChart({
  development: { points, exams },
  passMark,
  scored,
  width,
}: {
  development: Development;
  passMark: number;
  scored: number;
  /** In dp of the phone. */
  width: number;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const height = chart.height * fit;
  const over = chart.over * fit;
  const mirrored = direction === 'rtl';
  const curve = curveOf({
    points,
    exams,
    passMark,
    scored,
    width,
    height,
    fit,
    mirrored,
  });
  const side = (x: number) => (mirrored ? width - x : x);
  const one = points.length === 1;
  const [lastX, lastY] = curve.last;
  const [firstX] = curve.first;
  /** A score over its dot or under it, whose place counts from the top of the chart. */
  const placeOf = (score: { over: boolean; at: number }) =>
    score.over ? { bottom: height - score.at } : { top: over + score.at };
  // The last score stands in a box round its dot, in the middle of it or beside it.
  const box = 48 * fit;
  return (
    <View
      style={{ height: height + over }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height + over} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="developmentArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brandColours.wave} stopOpacity={0.36} />
            <Stop offset="1" stopColor={brandColours.wave} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(0 ${String(over)})`}>
          <Rect width={width} height={curve.pass} rx={10 * fit} fill={look.passField} />
          <Path
            d={`M0 ${String(height)}H${String(width)}`}
            stroke={colours.divider}
            strokeWidth={fit}
          />
          {curve.area === undefined ? null : <Path d={curve.area} fill="url(#developmentArea)" />}
          {curve.line === undefined ? null : (
            <Path
              d={curve.line}
              fill="none"
              stroke={look.mark}
              strokeWidth={3 * fit}
              strokeLinecap="round"
              strokeLinejoin="round"
              testID="progress-curve-line"
            />
          )}
          {curve.exams.map(([x, y], index) => (
            <Circle
              key={index}
              cx={side(x)}
              cy={y}
              r={4.6 * fit}
              fill="#ffffff"
              stroke={look.ink}
              strokeWidth={2.2 * fit}
              testID="progress-curve-exam"
            />
          ))}
          <Circle cx={side(lastX)} cy={lastY} r={8 * fit} fill="#ffffff" />
          <Circle cx={side(lastX)} cy={lastY} r={6 * fit} fill={look.mark} />
        </G>
      </Svg>
      <AppText
        style={[
          styles.pass,
          { start: 10 * fit },
          curve.passAtFoot ? { bottom: height - curve.pass + 5 * fit } : { top: over + 5 * fit },
        ]}
      >
        {t('progress.development.passFrom', { passMark })}
      </AppText>
      {one ? null : (
        <AppText style={[styles.first, { start: firstX - 4 * fit }, placeOf(curve.firstScore)]}>
          {String(Math.round(points[0]?.score ?? 0))}
        </AppText>
      )}
      <AppText
        style={[
          styles.last,
          one
            ? { start: lastX + 14 * fit, top: over + lastY - 12 * fit }
            : {
                start: Math.min(lastX, width - 11 * fit) - box / 2,
                width: box,
                textAlign: 'center',
                ...placeOf(curve.lastScore),
              },
        ]}
        testID="progress-curve-last"
      >
        {String(Math.round(points.at(-1)?.score ?? 0))}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    position: 'absolute',
    color: meaningColours.good.ink,
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  first: {
    position: 'absolute',
    color: colours.mutedText,
    fontSize: partSizes.source,
    lineHeight: 17,
    ...halo,
  },
  last: {
    position: 'absolute',
    fontSize: partSizes.lesson,
    lineHeight: 22,
    fontWeight: '600',
    ...halo,
  },
});
