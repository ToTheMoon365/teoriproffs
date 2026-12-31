// The expected share before and after a session, on its bar against the pass
// mark (S44, SWR-APP-218), with the stretch that is missing up to it
// (SWR-APP-255). A session of questions that the learner has had may leave it
// as it was, and then it says one share and not two alike.
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { colours, meaningColours } from '../../design/tokens';
import { mixColours, partColours } from '../../home/parts';
import type { ShownText } from '../../i18n/contentText';
import { signed } from '../../i18n/signed';
import { useLanguage } from '../../i18n/LanguageProvider';
import { softWhite } from '../../part/SoftRow';

const look = partColours.practice;

interface GainRowProps {
  /** The test area, or all of them together, with the thing of an area. */
  name: ShownText;
  thing: ImageSourcePropType | undefined;
  /** The shares, from 0 to 1. */
  before: number;
  after: number;
  pass: number;
}

const percent = (share: number) => Math.round(100 * share);
const width = (share: number) => `${String(Math.min(100, Math.max(0, percent(share))))}%` as const;

export function GainRow({ name, thing, before, after, pass }: GainRowProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const points = percent(after) - percent(before);
  const words = {
    area: name.text,
    before: percent(before),
    after: percent(after),
    pass: percent(pass),
  };
  const same = { ...words, share: words.after };
  const { mark } = after >= pass ? meaningColours.good : meaningColours.gap;
  const bar = 10 * fit;
  const part = (share: number, colour: string, testID?: string) => (
    <View
      style={[styles.fill, { width: width(share), borderRadius: bar / 2, backgroundColor: colour }]}
      testID={testID}
    />
  );
  return (
    <View
      accessible
      accessibilityLabel={
        points === 0
          ? t('practice.sessionEnd.sameSpoken', same)
          : t('practice.sessionEnd.gainSpoken', words)
      }
      style={[
        styles.row,
        {
          borderRadius: 22 * fit,
          paddingHorizontal: 16 * fit,
          paddingTop: 12 * fit,
          paddingBottom: 18 * fit,
          gap: 14 * fit,
        },
      ]}
      testID="practice-end-gain"
    >
      <View style={[styles.head, { gap: 12 * fit }]}>
        {thing === undefined ? null : (
          <Image source={thing} fadeDuration={0} style={{ width: 42 * fit, height: 42 * fit }} />
        )}
        <View style={styles.words}>
          <ContentText language={name.language} style={styles.name}>
            {name.text}
          </ContentText>
          <AppText style={[styles.line, { color: look.ink }]} testID="practice-end-gain-line">
            {points === 0
              ? t('practice.sessionEnd.same', same)
              : t('practice.sessionEnd.gain', words)}
          </AppText>
        </View>
        {points === 0 ? null : (
          <AppText
            style={[
              styles.points,
              { color: points > 0 ? meaningColours.good.ink : colours.mutedText },
            ]}
            testID="practice-end-gain-points"
          >
            {signed(points, direction)}
          </AppText>
        )}
      </View>
      <View style={[styles.track, { height: bar, borderRadius: bar / 2 }]}>
        {after > 0 && after < pass
          ? part(pass, colours.passGap, 'practice-end-gain-missing')
          : null}
        {before > after ? part(before, mixColours(mark, '#ffffff', 0.7)) : null}
        {part(after, mark, 'practice-end-gain-after')}
        {before < after ? part(before, mixColours(mark, '#ffffff', 0.5)) : null}
        <View
          style={[
            styles.pass,
            {
              start: width(pass),
              top: -bar / 2,
              width: 2 * fit,
              height: 2 * bar,
              marginStart: -fit,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: softWhite },
  head: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1, minWidth: 0 },
  name: { fontSize: 15.5, lineHeight: 20, fontWeight: '600' },
  line: { fontSize: 13.5, lineHeight: 18 },
  points: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.4 },
  track: { backgroundColor: 'rgba(22, 92, 102, 0.13)' },
  fill: { position: 'absolute', top: 0, bottom: 0, start: 0 },
  pass: { position: 'absolute', backgroundColor: colours.text, opacity: 0.6 },
});
