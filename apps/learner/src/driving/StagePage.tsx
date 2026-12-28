// A stage on the road to the driving test (EP-024, WP-128): its world, and its
// moments in the order that one practises them, each with how it stands and
// the film of it when the simulator has one.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { colours, minTouchSize, pageMargin, partSizes } from '../design/tokens';
import { Hairline } from '../design/WhiteCard';
import { pictureShape } from '../simulator/SituationPicture';

import { DrivePage } from './DrivePage';
import { FilmButton } from './FilmButton';
import { nextPass, standOf, useSketch } from './sketch';
import { stageOf, stages } from './stages';
import { StandSymbol } from './StandSymbol';

export function StagePage() {
  return (
    <Fit>
      <Moments />
    </Fit>
  );
}

function Moments() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const now = useSketch();
  const stage = stages.find((one) => one.id === id) ?? stages[0];
  const { moment: next } = nextPass(now);
  const wide = 236 * fit;
  return (
    <DrivePage
      foot={
        stageOf(next) === stage ? (
          <BookFooter
            label={t('driving.prepare')}
            quiet={t('driving.nextIs', { moment: t(`driving.moments.${next}`) })}
            onPress={() => {
              router.push('/driving/before');
            }}
            testID="prepare-drive"
          />
        ) : null
      }
      testID="stage"
    >
      <View style={{ paddingHorizontal: (pageMargin - 4) * fit }}>
        <Image
          source={stage.picture}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityIgnoresInvertColors
          accessible={false}
          style={[styles.world, { width: wide, height: wide / pictureShape }]}
        />
        <View style={{ paddingHorizontal: 4 * fit }}>
          <AppText accessibilityRole="header" style={styles.title}>
            {t(`driving.stages.${stage.id}.name`)}
          </AppText>
          <AppText style={styles.muted}>{t(`driving.stages.${stage.id}.about`)}</AppText>
        </View>
        <View
          style={[
            styles.card,
            { borderRadius: 24 * fit, paddingVertical: 5 * fit, marginTop: 16 * fit },
          ]}
        >
          {stage.moments.map((moment, index) => {
            const stand = standOf(now, moment);
            return (
              <View key={moment}>
                {index === 0 ? null : <Hairline start={56} />}
                <View
                  style={[
                    styles.row,
                    {
                      minHeight: (minTouchSize + 14) * fit,
                      paddingStart: 16 * fit,
                      paddingEnd: 14 * fit,
                      gap: 14 * fit,
                    },
                  ]}
                  testID={`moment-${moment}`}
                >
                  <StandSymbol stand={stand} size={26} />
                  <View style={styles.words}>
                    <AppText style={styles.name}>{t(`driving.moments.${moment}`)}</AppText>
                    <AppText style={styles.line}>{t(`driving.stands.${stand}`)}</AppText>
                  </View>
                  <FilmButton moment={moment} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </DrivePage>
  );
}

const styles = StyleSheet.create({
  world: {
    alignSelf: 'center',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.08)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
