// I verkligheten (C90, C91, SWR-APP-530, D-231): how many died in one year at
// places like the one that a page is about, from the official statistics in the
// package (SWR-CMS-089). A row says it, with the most common kinds of accidents
// as small bars. It opens a sheet with each kind, what one practises against it,
// and the source, and so does the sign of a risk on a world. Under it stands what
// these signs mean (SWR-APP-542).
import type { LocalizedText } from '@teoriproffs/content-schema';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet, sheetGroundOf } from '../design/Sheet';
import { colours, fontSizes, partSizes } from '../design/tokens';
import { BarRow, WhiteCard, whiteTrack } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { inSentence, listed, textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { SoftRow } from '../part/SoftRow';

import { riskGrades, RiskTriangles } from './RiskMark';
import type { PlaceGroup } from './situationFacts';
import { useSpokenRisk } from './spokenExercise';

const look = partColours.sim;

type Statistics = NonNullable<InstalledRelease['definition']['accidents']>;
type Accidents = Statistics['places'][number];

/** What the statistics of the package say about a place, when they say something. */
export const accidentsAt = (
  statistics: Statistics | undefined,
  { id }: PlaceGroup['place'],
): Accidents | undefined => statistics?.places.find(({ place }) => place === id);

/** How many died at such places, in words. */
function useDied(): (statistics: Statistics, accidents: Accidents) => string {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return ({ year }, { killed, where }) =>
    t('simulator.inReality.died', {
      killed,
      where: textIn(where, language).text,
      // As a number it would get a space for its thousands.
      year: String(year),
    });
}

/** The row that says it. */
export function RealityRow({
  statistics,
  accidents,
  onPress,
}: {
  statistics: Statistics;
  accidents: Accidents;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const died = useDied();
  return (
    <SoftRow
      look={look}
      white
      art={<SmallBars accidents={accidents} />}
      title={t('simulator.inReality.title')}
      line={died(statistics, accidents)}
      onPress={onPress}
      testID="in-reality"
    />
  );
}

interface RealitySheetProps {
  statistics: Statistics | undefined;
  /** The place that it is about, or undefined while it is closed, and every place with something to practise. */
  group: PlaceGroup | undefined;
  places: readonly PlaceGroup[];
  onClose: () => void;
  /** Starts a round of the place. */
  onPractise: (place: PlaceGroup['place']) => void;
}

export function RealitySheet({
  statistics,
  group,
  places,
  onClose: close,
  onPractise,
}: RealitySheetProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const says = useDied();
  const open = group !== undefined;
  // The sheet keeps what it shows while it goes out.
  const [kept, setKept] = useState(group);
  if (open && kept !== group) setKept(group);
  const accidents = kept && accidentsAt(statistics, kept.place);
  if (statistics === undefined || kept === undefined || accidents === undefined) return null;
  const { place } = kept;
  const { kinds, killed } = accidents;
  const words = (text: LocalizedText): string => textIn(text, language).text;
  const died = says(statistics, accidents);
  const practised = places.flatMap((group) => [
    group.place,
    ...group.exercises.map(({ exercise }) => exercise),
  ]);
  /** The names of what the learner can practise against an accident, such as omkörning och kurva. */
  const against = (ids: readonly string[]): string => {
    const names = ids.flatMap((id) => practised.filter((one) => one.id === id));
    return listed(
      names.map(({ name }) => inSentence(textIn(name, language))),
      t('simulator.and'),
    );
  };
  const sources = [
    statistics.source,
    ...(accidents.source === undefined ? [] : [accidents.source]),
  ];
  return (
    <Sheet
      open={open}
      onClose={close}
      title={died}
      ground={sheetGroundOf(look)}
      line={words(accidents.says)}
      action={{
        label: t('simulator.place.start', { place: inSentence(textIn(place.name, language)) }),
        onPress: () => {
          close();
          onPractise(place);
        },
        testID: 'in-reality-practise',
      }}
      quiet={{
        label: t('simulator.inReality.close'),
        onPress: close,
        testID: 'in-reality-close',
      }}
      testID="in-reality-sheet"
    >
      {kinds.length === 0 ? null : (
        <WhiteCard
          title={t('simulator.inReality.kindsTitle')}
          end={<AppText style={styles.practise}>{t('simulator.inReality.practise')}</AppText>}
          padded
          testID="in-reality-kinds"
        >
          {kinds.map((one, index) => {
            const kind = t(`simulator.inReality.kinds.${one.kind}`);
            const names = against(one.practise);
            const spoken = t('simulator.inReality.kindSpoken', {
              kind,
              killed: one.killed,
              of: killed,
            });
            return (
              <BarRow
                key={one.kind}
                name={
                  <View style={[styles.row, { gap: 12 * fit }]}>
                    <AppText style={styles.kind}>{kind}</AppText>
                    {names === '' ? null : (
                      <AppText style={styles.practise}>
                        {names.charAt(0).toLocaleUpperCase(language) + names.slice(1)}
                      </AppText>
                    )}
                  </View>
                }
                meter={
                  <>
                    <View style={[styles.track, { height: 10 * fit, borderRadius: 5 * fit }]}>
                      <View
                        style={{
                          width: `${String((100 * one.killed) / killed)}%`,
                          height: '100%',
                          borderRadius: 5 * fit,
                          backgroundColor: index === 0 ? look.ink : look.line,
                        }}
                      />
                    </View>
                    <AppText style={[styles.count, { minWidth: 24 * fit }]}>{one.killed}</AppText>
                  </>
                }
                spoken={
                  names === ''
                    ? spoken
                    : `${spoken}. ${t('simulator.inReality.practiseSpoken', { names })}`
                }
                testID={`in-reality-${one.kind}`}
              />
            );
          })}
        </WhiteCard>
      )}
      <View style={{ marginTop: 14 * fit }} testID="in-reality-sources">
        {sources.map(({ name, work, part }) => (
          <AppText key={name} style={styles.source}>
            {t('simulator.inReality.source', { name, work, part })}
          </AppText>
        ))}
      </View>
      {places.some(({ exercises }) => exercises.some(({ risk }) => risk !== undefined)) ? (
        <WhatRiskMeans />
      ) : null}
    </Sheet>
  );
}

/** What one, two and three triangles stand for. The scale is ours, so it stands apart from the source of the numbers and names none (D-235). */
function WhatRiskMeans() {
  const { t } = useTranslation();
  const spokenRisk = useSpokenRisk();
  const fit = useFit();
  const means = {
    1: t('simulator.risk.first'),
    2: t('simulator.risk.second'),
    3: t('simulator.risk.third'),
  };
  return (
    <WhiteCard title={t('simulator.risk.title')} padded testID="risk-scale">
      {riskGrades.map((grade) => (
        <View
          key={grade}
          accessible
          accessibilityLabel={`${spokenRisk(grade)}: ${means[grade]}`}
          style={[styles.grade, { minHeight: 34 * fit, gap: 14 * fit }]}
        >
          <RiskTriangles grade={grade} size={15} />
          <AppText style={styles.means}>{means[grade]}</AppText>
        </View>
      ))}
      <AppText style={[styles.source, { marginVertical: 6 * fit }]}>
        {t('simulator.risk.ours')}
      </AppText>
    </WhiteCard>
  );
}

/** How the kinds of accidents compare, as small bars in a tile before the words that say it. */
function SmallBars({ accidents: { kinds } }: { accidents: Accidents }) {
  const fit = useFit();
  const most = kinds[0]?.killed ?? 1;
  const parts = kinds.length === 0 ? [1] : kinds.map(({ killed }) => killed / most);
  return (
    <View
      style={[
        styles.tile,
        {
          width: 44 * fit,
          height: 44 * fit,
          gap: 3 * fit,
          paddingBottom: 10 * fit,
          borderRadius: 13 * fit,
        },
      ]}
    >
      {parts.map((part, index) => (
        <View
          key={index}
          style={{
            width: 5 * fit,
            height: Math.max(3, 24 * part) * fit,
            borderRadius: 1.5 * fit,
            backgroundColor: index === 0 ? look.ink : look.line,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    backgroundColor: look.tint,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  grade: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  means: {
    flex: 1,
    fontSize: partSizes.moment,
  },
  kind: {
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
  practise: {
    flexShrink: 1,
    color: colours.mutedText,
    fontSize: partSizes.source,
    textAlign: 'right',
  },
  track: {
    flex: 1,
    backgroundColor: whiteTrack,
  },
  count: {
    fontSize: fontSizes.body,
    fontWeight: '600',
    textAlign: 'right',
  },
  source: {
    color: colours.mutedText,
    fontSize: partSizes.source,
  },
});
