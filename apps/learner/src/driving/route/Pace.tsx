// How fast they drove (EP-024), as one small picture of the whole drive: its
// height is the speed, its colour where they were, and the thin line over it is
// the limit. What is over the limit is orange. A finger on it says the speed at
// that moment, and the map shows where it was. Under it stands for how long
// they drove in a town, on country roads and on a motorway.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';

import { stepAt, type Slice } from '@teoriproffs/simulator/route';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours, meaningColours } from '../../design/tokens';
import { limitPicture } from '../../simulator/signPictures';

import { groundColours, grounds } from './grounds';
import { paceShape, shares } from './paceShape';
import type { Round } from './round';

/** How high the picture is, in dp. */
const high = 64;

export function Pace({
  round,
  width,
  at,
  onAt,
  lead,
  legend = true,
}: {
  round: Round;
  /** In dp at a fit of 1. */
  width: number;
  /** The second of the drive that they look at. */
  at: number | undefined;
  onAt: (second: number) => void;
  /** What stands before the speed, such as the button that lets the car drive. */
  lead?: ReactNode;
  legend?: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { pace, parts, roads, ways, from, lasted } = round;
  const shape = paceShape(round, width, high);
  const looks = (second: number) => {
    onAt(from + Math.min(Math.max(second - from, 0), lasted));
  };
  const touches = ({ nativeEvent }: GestureResponderEvent) => {
    looks(from + (nativeEvent.locationX / fit / width) * lasted);
  };

  const share = at === undefined ? undefined : (at - from) / Math.max(lasted, 1);
  const slice = share === undefined ? undefined : nearest(pace, Math.floor(share * pace.length));
  const seen = slice === undefined ? undefined : pace[slice];
  const way = seen === undefined ? undefined : ways[seen.way];
  const street =
    seen === undefined || way === undefined ? '' : roads.roadOf(stepAt(way, seen.along)).name;
  const said =
    seen === undefined
      ? t('driving.pace.title')
      : t('driving.pace.at', { speed: Math.round(seen.speed) });
  const where = seen === undefined ? t('driving.pace.hint') : street;
  const limit =
    seen === undefined
      ? t('driving.pace.legend')
      : seen.limit === undefined
        ? t('driving.pace.noLimit')
        : t('driving.pace.limit', { limit: seen.limit });
  const sign = seen?.limit === undefined ? undefined : limitPicture(seen.limit);
  return (
    <View style={{ gap: 10 * fit }}>
      <View style={[styles.head, { gap: 12 * fit, minHeight: 42 * fit }]}>
        {lead}
        <View style={styles.grows}>
          <AppText style={[styles.title, seen?.over === true && styles.over]}>{said}</AppText>
          <AppText style={styles.small} numberOfLines={1}>
            {where}
          </AppText>
        </View>
        {sign === undefined ? (
          <View style={[styles.head, { gap: 6 * fit }]}>
            {seen === undefined ? (
              <View
                style={[styles.line, { width: 14 * fit, height: 2 * fit, borderRadius: fit }]}
              />
            ) : null}
            <AppText style={styles.small}>{limit}</AppText>
          </View>
        ) : (
          <SvgXml xml={sign} width={38 * fit} height={38 * fit} />
        )}
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('driving.pace.spoken')}
        accessibilityValue={{ text: seen === undefined ? '' : `${said}. ${where}. ${limit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          const step = lasted / 20;
          looks((at ?? from) + (nativeEvent.actionName === 'increment' ? step : -step));
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={touches}
        onResponderMove={touches}
        style={{ height: high * fit }}
        testID="pace"
      >
        <View pointerEvents="none">
          <Svg
            width={width * fit}
            height={high * fit}
            viewBox={`0 0 ${String(width)} ${String(high)}`}
          >
            {grounds.map((ground) => (
              <Path key={ground} d={shape.under[ground]} fill={groundColours[ground]} />
            ))}
            <Path d={shape.over} fill={meaningColours.gap.mark} />
            <Path
              d={shape.limits}
              stroke={colours.text}
              strokeOpacity={0.45}
              strokeWidth={1.4}
              fill="none"
            />
            {share === undefined ? null : (
              <Path
                d={`M${String(share * width)} 1V${String(high - 1)}`}
                stroke={colours.text}
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}
          </Svg>
        </View>
      </View>
      {legend ? (
        <View style={[styles.legend, { columnGap: 18 * fit, rowGap: 4 * fit }]} testID="grounds">
          {shares(parts).map(([ground, lasted]) => (
            <View key={ground} style={[styles.head, { gap: 6 * fit }]} accessible>
              <View
                style={{
                  width: 10 * fit,
                  height: 10 * fit,
                  borderRadius: 3 * fit,
                  backgroundColor: groundColours[ground],
                }}
              />
              <AppText style={styles.small}>
                {t(`driving.grounds.${ground}`)}{' '}
                <AppText style={styles.figure}>
                  {t('driving.drives.minutes', { minutes: Math.max(1, Math.round(lasted / 60)) })}
                </AppText>
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The slice nearest to one that has a speed, for a finger on a moment when the phone was silent. */
function nearest(pace: readonly (Slice | undefined)[], slice: number): number | undefined {
  const wanted = Math.min(Math.max(slice, 0), pace.length - 1);
  for (let by = 0; by < pace.length; by += 1) {
    const found = [wanted - by, wanted + by].find((one) => pace[one] !== undefined);
    if (found !== undefined) return found;
  }
  return undefined;
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grows: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  over: {
    color: meaningColours.gap.ink,
  },
  small: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
  figure: {
    color: colours.text,
    fontWeight: '600',
  },
  line: {
    backgroundColor: colours.text,
    opacity: 0.45,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
