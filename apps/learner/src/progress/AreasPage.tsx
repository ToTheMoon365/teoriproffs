// Dina områden behind its card on Framsteg (SWR-APP-032, SWR-APP-034, WP-258):
// every test area with its bar against the pass mark, the weakest first, and
// how it has changed. A tap opens the area with what raises its share (S48).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { PassBar } from '../design/PassBar';
import { Pressable } from '../design/Pressable';
import { colours, meaningColours } from '../design/tokens';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { ScrollPage } from '../part/ScrollPage';
import { softWhite } from '../part/SoftRow';
import { areaThing } from '../practice/things';

import type { ProgressArea } from './progressFacts';
import { progressLook as look } from './progressLook';
import type { Since } from './progressPage';
import { useChangeWords } from './stage/standings';
import { useAskArea } from './useAskArea';
import { useProgress } from './useProgress';

export function AreasPage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const fit = useFit();
  const facts = useProgress(release);
  const { asks, popup } = useAskArea(release, facts);
  const shares = facts.areas.some(({ share }) => share !== undefined);
  return (
    <>
      <ScrollPage
        look={look}
        under="/progress"
        title={t('practice.page.areas')}
        line={
          shares
            ? t('progress.stage.passIs', { percent: Math.round(100 * facts.pass) })
            : t('progress.stage.what')
        }
        testID="progress-areas-page"
      >
        {(room) => (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[room, { gap: 10 * fit }]}
          >
            {facts.areas.map((area) => (
              <AreaRow
                key={area.id}
                area={area}
                release={release}
                pass={facts.pass}
                since={facts.development?.change?.since}
                onPress={() => {
                  asks(area);
                }}
              />
            ))}
          </ScrollView>
        )}
      </ScrollPage>
      {popup}
    </>
  );
}

/** A test area: its thing and name, and its share with the bar and how it has changed, or its answers before the first picture. */
function AreaRow({
  area,
  release,
  pass,
  since,
  onPress,
}: {
  area: ProgressArea;
  release: InstalledRelease;
  pass: number;
  since: Since | undefined;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const changeOf = useChangeWords();
  const { id, share, free } = area;
  const name = areaNameIn(release.definition.testAreas, id, language);
  const percent = Math.round(100 * (share ?? 0));
  const line =
    share !== undefined
      ? changeOf(area, since)
      : free !== undefined
        ? t('progress.stage.freeRight')
        : t('progress.stage.answeredHere');
  const figure =
    share !== undefined
      ? t('practice.page.percent', { percent })
      : free !== undefined
        ? t('practice.page.ofCount', { done: free.right, total: free.of })
        : t('practice.page.ofCount', { done: area.answered, total: area.questions });
  const meaning = (share ?? 0) >= pass ? meaningColours.good : meaningColours.gap;
  return (
    <Pressable
      accessible
      accessibilityRole={share === undefined ? undefined : 'button'}
      accessibilityLabel={
        share === undefined
          ? `${name.text}, ${figure}, ${line}`
          : `${t('practice.page.areaSpoken', { area: name.text, percent, pass: Math.round(100 * pass) })} ${line}.`
      }
      disabled={share === undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          borderRadius: 22 * fit,
          gap: 14 * fit,
          paddingHorizontal: 16 * fit,
          paddingVertical: 14 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`progress-area-${id}`}
    >
      <Image
        source={areaThing(id).small}
        fadeDuration={0}
        resizeMode="contain"
        style={{ width: 46 * fit, height: 46 * fit }}
      />
      <View style={styles.words}>
        <View style={[styles.head, { gap: 10 * fit }]}>
          <ContentText language={name.language} style={styles.name}>
            {name.text}
          </ContentText>
          <AppText
            style={[styles.figure, { color: share === undefined ? look.ink : meaning.ink }]}
            testID={`progress-share-${id}`}
          >
            {figure}
          </AppText>
        </View>
        {share === undefined ? null : (
          <PassBar
            share={share}
            pass={pass}
            style={{ marginTop: 9 * fit, marginBottom: 7 * fit, backgroundColor: colours.surface }}
            testID={`progress-bar-${id}`}
          />
        )}
        <AppText style={styles.line} testID={`progress-change-${id}`}>
          {line}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: softWhite },
  pressed: { backgroundColor: colours.surface, transform: [{ scale: 0.98 }] },
  words: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'baseline' },
  name: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 21, fontWeight: '600' },
  figure: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  line: { color: colours.mutedText, fontSize: 14, lineHeight: 19 },
});
