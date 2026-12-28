// S35, the door of Övningskörning (EP-024): every drive that the phone has
// recorded, the newest first and month by month, and one button that starts
// another. What the app found on a drive is on a page of its own
// (RoundPage.tsx). Before the first drive there is one that nobody drove.
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookFooter } from '../../book/BookFooter';
import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { colours, pageMargin, partSizes, spacing } from '../../design/tokens';
import { CardRow, Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { ConsentSheet, NoDriveSheet } from '../ConsentSheet';
import { allowRecording, mayRecord } from '../record/consent';
import { recordedDrives, type Drive } from '../record/drives';
import { useRecording } from '../record/recorder';

import { useDriveWords } from './driveName';
import { widest } from './pageWidth';
import { exampleShape } from './round';
import { SmallRoute } from './SmallRoute';

export function DrivesPage() {
  return (
    <Fit>
      <Drives />
    </Fit>
  );
}

function Drives() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { timeOf, sizeOf, nameOf, monthOf } = useDriveWords();
  const recording = useRecording();
  const now = recording.kind === 'drives' ? recording.id : undefined;
  // The page is read again each time it comes into view, after a drive, a new name or a drive that is gone.
  const [drives, setDrives] = useState(() => recordedDrives(now));
  useFocusEffect(
    useCallback(() => {
      setDrives(recordedDrives(now));
    }, [now]),
  );
  const { short } = useLocalSearchParams<{ short?: string }>();
  const [opens, setOpens] = useState<'consent' | 'short' | undefined>(
    short === undefined ? undefined : 'short',
  );
  const [seen, setSeen] = useState(short);
  if (short !== seen) {
    // They come back from a drive that was too short to keep.
    setSeen(short);
    if (short !== undefined) setOpens('short');
  }
  const [scrolled, setScrolled] = useState(false);

  const months = new Map<string, readonly Drive[]>();
  for (const drive of drives) {
    const month = monthOf(drive.id);
    months.set(month, [...(months.get(month) ?? []), drive]);
  }
  const rowOf = (drive: Drive) => {
    const size = sizeOf(drive.metres, drive.lasted);
    return (
      <CardRow
        art={<SmallRoute shape={drive.shape} />}
        name={nameOf(drive)}
        line={drive.name === undefined ? size : `${timeOf(drive.id)} · ${size}`}
        ink={partColours.drive.ink}
        onPress={() => {
          router.push({ pathname: '/driving/round', params: { drive: String(drive.id) } });
        }}
        testID={`drive-${String(drive.id)}`}
      />
    );
  };
  return (
    <View style={[styles.screen, { direction }]} testID="driving">
      <PartBar
        part="drive"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <ScrollView
        style={styles.grows}
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingHorizontal: pageMargin * fit,
            paddingTop: 14 * fit,
            paddingBottom: spacing.l * fit,
          },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t(drives.length === 0 ? 'driving.drives.first' : 'driving.drives.title')}
        </AppText>
        <AppText style={[styles.muted, { marginTop: spacing.xs * fit }]}>
          {drives.length === 0
            ? t('driving.drives.firstLine')
            : t('driving.drives.sum', {
                count: drives.length,
                size: sizeOf(
                  drives.reduce((sum, { metres }) => sum + metres, 0),
                  drives.reduce((sum, { lasted }) => sum + lasted, 0),
                ),
              })}
        </AppText>
        <View style={{ height: spacing.s * fit }} />
        {drives.length === 0 ? (
          <WhiteCard>
            <CardRow
              art={<SmallRoute shape={exampleShape()} />}
              name={t('driving.drives.example')}
              line={t('driving.drives.exampleLine')}
              ink={partColours.drive.ink}
              onPress={() => {
                router.push('/driving/round');
              }}
              testID="drive-example"
            />
          </WhiteCard>
        ) : (
          [...months].map(([month, those]) => (
            <WhiteCard key={month} {...(months.size === 1 ? {} : { title: month })}>
              {those.map((drive, i) => (
                <Fragment key={drive.id}>
                  {i === 0 ? null : <Hairline start={78} />}
                  {rowOf(drive)}
                </Fragment>
              ))}
            </WhiteCard>
          ))
        )}
      </ScrollView>
      <BookFooter
        label={t(now === undefined ? 'driving.start' : 'driving.backToDrive')}
        onPress={() => {
          if (now !== undefined || mayRecord()) router.push('/driving/drive');
          else setOpens('consent');
        }}
        testID="drive"
      />
      <ConsentSheet
        open={opens === 'consent'}
        onClose={() => {
          setOpens(undefined);
        }}
        onGo={() => {
          allowRecording();
          setOpens(undefined);
          router.push('/driving/drive');
        }}
      />
      <NoDriveSheet
        open={opens === 'short'}
        onClose={() => {
          setOpens(undefined);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  grows: {
    flex: 1,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
});
