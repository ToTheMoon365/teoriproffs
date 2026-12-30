// S35, the door of Övningskörning (EP-024): the last drive on its round map with
// the places that it met, the drives before it, and the steering wheel at the
// foot that starts another one. What the app found on a drive is on a page of
// its own (RoundPage.tsx). Before the first drive the example stands there,
// which nobody drove.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, minTouchSize, pageMargin, partSizes, spacing } from '../../design/tokens';
import { Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { ConsentSheet, NoDriveSheet } from '../ConsentSheet';
import { allowRecording, mayRecord } from '../record/consent';
import type { Drive } from '../record/drives';
import { useRecording } from '../record/recorder';

import { useDriveWords } from './driveName';
import { DriveRow, driveText } from './DriveRow';
import { Glow } from './Glow';
import { LastDrive } from './LastDrive';
import { widest } from './pageWidth';
import { exampleDrive, type Result } from './results';
import { DrawsSmallMaps } from './SmallMap';
import { StartWheel, useStartRoom } from './StartWheel';
import { useDrives } from './useDrives';

/** The way of a tester with drives of their own to the example. Metro drops a require in a __DEV__ branch from a production build. */
let SeeExample: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the link into every build */
  const { SeeExample: Sees } =
    require('../../tester/SeeExample') as typeof import('../../tester/SeeExample');
  SeeExample = Sees;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/** So many of the drives before the last one stand there at first. */
const few = 3;
const noShape: Drive['shape'] = [];

export function DrivesPage() {
  return (
    <Fit>
      <Page />
    </Fit>
  );
}

function Page() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { sizeOf, spanOf, sumOf } = useDriveWords();
  const recording = useRecording();
  const now = recording.kind === 'drives' ? recording.id : undefined;
  const { drives, found } = useDrives(now);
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
  const [bar, setBar] = useState(0);
  /** Where the middle of the map of the last drive is on the page. */
  const [middle, setMiddle] = useState<number>();
  const { width } = useWindowDimensions();
  const room = useStartRoom();

  const [last, ...before] = drives;
  const [all, setAll] = useState(false);
  const listed = all ? before : before.slice(0, few);
  /** The drive whose round map stands there. Then the web part of the small ones may begin. */
  const [there, setThere] = useState<number>();
  /** The small maps that have been drawn just now. */
  const [drawn, setDrawn] = useState<ReadonlyMap<number, string>>(new Map());
  const isRead = [last, ...listed].every((drive) => drive === undefined || found.has(drive.id));
  const isThere = last !== undefined && (there === last.id || found.get(last.id) === undefined);
  // The licence of the open map wants to be named beside the small ones too.
  const credit = found.get(last?.id ?? exampleDrive)
    ? undefined
    : listed.map(({ id }) => found.get(id)?.credit).find((one) => one !== undefined);
  const opensDrive = (drive: number) => {
    router.push({ pathname: '/driving/round', params: { drive: String(drive) } });
  };
  return (
    <View style={[styles.screen, { direction }]} testID="driving">
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          setBar(nativeEvent.layout.height);
        }}
      >
        <PartBar
          part="drive"
          scrolled={scrolled}
          onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      </View>
      {isRead && isThere ? (
        <DrawsSmallMaps
          drives={listed}
          found={found}
          onMap={(drive, picture) => {
            setDrawn((now) => new Map(now).set(drive, picture));
          }}
        />
      ) : null}
      <ScrollView
        style={styles.grows}
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingHorizontal: pageMargin * fit,
            paddingTop: bar + 14 * fit,
            paddingBottom: room + spacing.m * fit,
          },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={64}
      >
        {middle === undefined ? null : <Glow bar={bar} width={width} height={middle + 330 * fit} />}
        <AppText accessibilityRole="header" style={styles.title}>
          {t(last === undefined ? 'driving.drives.first' : 'driving.drives.title')}
        </AppText>
        <AppText style={[styles.muted, { marginTop: spacing.xs * fit }]}>
          {last === undefined ? t('driving.drives.firstLine') : sumOf(drives)}
        </AppText>
        {last === undefined ? (
          <LastDrive
            drive={exampleDrive}
            title={t('driving.drives.example')}
            line={t('driving.example.line')}
            shape={noShape}
            result={found.get(exampleDrive)}
            reads={!found.has(exampleDrive)}
            onPress={() => {
              router.push('/driving/round');
            }}
            onMiddle={setMiddle}
            onThere={stays}
            testID="example"
          />
        ) : (
          <LastDrive
            key={last.id}
            drive={last.id}
            title={last.name ?? spanOf(last)}
            line={[...(last.name === undefined ? [] : [spanOf(last)]), sizeOf(last)].join(', ')}
            shape={last.shape}
            result={found.get(last.id)}
            reads={!found.has(last.id)}
            onPress={() => {
              opensDrive(last.id);
            }}
            onMiddle={setMiddle}
            onThere={() => {
              setThere(last.id);
            }}
            testID={`drive-${String(last.id)}`}
          />
        )}
        <Before
          drives={listed}
          count={before.length}
          all={all}
          found={found}
          drawn={drawn}
          onDrive={opensDrive}
          onAll={
            before.length <= few
              ? undefined
              : () => {
                  setAll(true);
                }
          }
        />
        {credit === undefined ? null : (
          <AppText style={[styles.credit, { marginTop: 8 * fit }]}>{credit}</AppText>
        )}
        {SeeExample === undefined || last === undefined ? null : <SeeExample />}
      </ScrollView>
      <StartWheel
        label={t(now === undefined ? 'driving.start' : 'driving.backToDrive')}
        onPress={() => {
          if (now !== undefined || mayRecord()) router.push('/driving/drive');
          else setOpens('consent');
        }}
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

/** Nothing waits for the map of the example. */
const stays = () => undefined;

/** The drives before the last one, and all of them month by month when they ask for them. */
function Before({
  drives,
  count,
  all,
  found,
  drawn,
  onDrive,
  onAll,
}: {
  drives: readonly Drive[];
  /** How many there are, also those that do not stand there yet. */
  count: number;
  all: boolean;
  found: ReadonlyMap<number, Result | undefined>;
  drawn: ReadonlyMap<number, string>;
  onDrive: (drive: number) => void;
  /** Shows them all, when there are more. */
  onAll: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { monthOf } = useDriveWords();
  const months = new Map<string, readonly Drive[]>();
  for (const drive of drives) {
    const month = all ? monthOf(drive.id) : t('driving.drives.before');
    months.set(month, [...(months.get(month) ?? []), drive]);
  }
  return [...months].map(([month, those]) => (
    <Fragment key={month}>
      <AppText accessibilityRole="header" style={[styles.head, { marginTop: 28 * fit }]}>
        {month}
      </AppText>
      <WhiteCard>
        {those.map((drive, i) => (
          <Fragment key={drive.id}>
            {i === 0 ? null : <Hairline start={driveText} />}
            <DriveRow
              drive={drive}
              result={found.get(drive.id)}
              drawn={drawn.get(drive.id)}
              onPress={() => {
                onDrive(drive.id);
              }}
            />
          </Fragment>
        ))}
        {all || onAll === undefined ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={onAll}
            style={({ pressed }) => [
              styles.more,
              { minHeight: minTouchSize * fit },
              pressed && styles.pressed,
            ]}
            testID="all-drives"
          >
            <AppText style={styles.moreText}>{t('driving.moment.all', { count })}</AppText>
          </Pressable>
        )}
      </WhiteCard>
    </Fragment>
  ));
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 5,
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
  /** The muted text of the app, a little darker for the light of the door behind it. */
  muted: {
    color: '#3d5270',
  },
  head: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: partColours.drive.ink,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  credit: {
    color: colours.mutedText,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
});
