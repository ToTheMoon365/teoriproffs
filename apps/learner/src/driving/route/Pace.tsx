// How fast they drove (EP-024), on the page of a drive: the picture of the speed,
// what it was at the moment under the finger, with the limit there, and under it
// for how long they drove in a town, on country roads and on a motorway.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { limitPicture } from '../../simulator/signPictures';

import { groundColours } from './grounds';
import { momentAt } from './momentAt';
import { shares } from './paceShape';
import type { Round } from './round';
import { SpeedLine } from './SpeedLine';
import { useSecond, type Clock } from './useFilm';

/** How high the picture is, in dp. */
const high = 64;

export function Pace({
  round,
  width,
  clock,
  onAt,
}: {
  round: Round;
  /** In dp at a fit of 1. */
  width: number;
  /** The second of the drive that they look at. */
  clock: Clock;
  onAt: (second: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const at = useSecond(clock);
  const seen = at === undefined ? undefined : momentAt(round, at);
  const said =
    seen === undefined ? undefined : t('driving.pace.at', { speed: Math.round(seen.speed) });
  const where = seen === undefined ? t('driving.pace.hint') : seen.name;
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
        <View style={styles.grows}>
          {said === undefined ? null : <AppText style={styles.title}>{said}</AppText>}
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
      <SpeedLine
        round={round}
        width={width}
        high={high}
        at={at}
        said={said === undefined ? '' : `${said}. ${where}. ${limit}`}
        onAt={onAt}
        testID="pace"
      />
      <View style={[styles.legend, { columnGap: 18 * fit, rowGap: 4 * fit }]} testID="grounds">
        {shares(round.parts).map(([ground, lasted]) => (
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
                {t('driving.drives.short', { minutes: Math.max(1, Math.round(lasted / 60)) })}
              </AppText>
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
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
