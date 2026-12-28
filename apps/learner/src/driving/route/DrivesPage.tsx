// S35, the door of Övningskörning (EP-024): the map with every way that they have
// driven, the last drives with how each one went, how the driving comes on, and
// one button that starts another drive. What the app found on a drive is on a
// page of its own (RoundPage.tsx). Before the first drive there is one that
// nobody drove, and how it all goes.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BookFooter } from '../../book/BookFooter';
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

import { AllWays } from './AllWays';
import { ComingOn } from './ComingOn';
import type { DriveMapHandle } from './DriveMap';
import { useDriveWords } from './driveName';
import { DriveRow, driveText } from './DriveRow';
import { mapColours } from './mapColours';
import { MapTools } from './MapTools';
import { widest } from './pageWidth';
import { PlayPill } from './PlayPill';
import { progressOf } from './progress';
import type { Result } from './results';
import { useDrives, wanted } from './useDrives';
import { useFullMap } from './useFullMap';

const look = partColours.drive;
/** How high the map is on the page, and its corners, in dp. */
const sizes = { map: 300, corner: 26 };
/** So many of the last drives stand there at first. */
const few = 3;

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
  const { sizeOf } = useDriveWords();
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
  const down = useSharedValue(0);
  const mapTop = useSharedValue(0);
  const scrolls = useAnimatedScrollHandler({
    onScroll: ({ contentOffset }) => {
      if (down.get() > 0 !== contentOffset.y > 0) scheduleOnRN(setScrolled, contentOffset.y > 0);
      down.set(contentOffset.y);
    },
  });
  const { full, screen, opens: grows, closes, onLayout, hides } = useFullMap();
  const map = useRef<DriveMapHandle>(null);
  const [bar, setBar] = useState(0);
  const covered = useMemo(() => ({ top: bar, bottom: 24 }), [bar]);

  const isFirst = drives.length === 0;
  const ids = useMemo(() => wanted(drives), [drives]);
  const ways = useMemo(() => waysOf(ids, found), [ids, found]);
  const progress = useMemo(() => progressOf(drives, found), [drives, found]);
  /** The phone still reads the newest drive over the map. */
  const reads = ids.slice(0, 1).some((newest) => !found.has(newest));
  const wide = (Math.min(screen.width / fit, widest) - 2 * pageMargin) * fit;
  const card = useMemo(() => ({ width: wide, height: sizes.map * fit }), [wide, fit]);
  const opensDrive = (drive: number) => {
    router.push({ pathname: '/driving/round', params: { drive: String(drive) } });
  };
  const opensExample = () => {
    router.push('/driving/round');
  };
  return (
    <View style={[styles.screen, { direction }]} onLayout={onLayout} testID="driving">
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          setBar(nativeEvent.layout.height);
        }}
      >
        <PartBar
          part="drive"
          scrolled={scrolled && !full}
          clear={full}
          onBack={() => {
            if (full) closes();
            else if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      </View>
      <Animated.ScrollView
        scrollEnabled={!full}
        {...hides}
        style={styles.grows}
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingHorizontal: pageMargin * fit,
            paddingTop: bar + 14 * fit,
            paddingBottom: spacing.l * fit,
          },
        ]}
        onScroll={scrolls}
        scrollEventThrottle={16}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t(isFirst ? 'driving.drives.first' : 'driving.drives.title')}
        </AppText>
        <AppText style={[styles.muted, { marginTop: spacing.xs * fit }]}>
          {isFirst
            ? t('driving.drives.firstLine')
            : t('driving.drives.sum', {
                count: drives.length,
                size: sizeOf(
                  drives.reduce((sum, { metres }) => sum + metres, 0),
                  drives.reduce((sum, { lasted }) => sum + lasted, 0),
                ),
              })}
        </AppText>
        <View
          style={[styles.over, { marginTop: 14 * fit }]}
          onLayout={({ nativeEvent }) => {
            mapTop.set(nativeEvent.layout.y);
          }}
        >
          {ways !== undefined ? (
            <AllWays
              results={ways}
              card={card}
              screen={screen}
              corner={sizes.corner * fit}
              full={full}
              top={mapTop}
              scrolled={down}
              covered={covered}
              handle={map}
              onOpen={isFirst ? opensExample : grows}
            >
              {isFirst ? (
                <PlayPill label={t('driving.drives.example')} onPress={opensExample} />
              ) : (
                <Label words={t('driving.drives.here')} />
              )}
            </AllWays>
          ) : reads ? (
            <View
              style={[styles.map, { height: sizes.map * fit, borderRadius: sizes.corner * fit }]}
            >
              <AppText style={styles.waits}>{t('driving.reads')}</AppText>
            </View>
          ) : null}
        </View>
        {isFirst ? (
          <Steps />
        ) : (
          <>
            <List drives={drives} found={found} onDrive={opensDrive} />
            {progress.length === 0 ? null : (
              <ComingOn drives={drives} progress={progress} onDrive={opensDrive} />
            )}
          </>
        )}
      </Animated.ScrollView>
      {full ? (
        <MapTools
          top={bar}
          onZoom={(by) => {
            map.current?.tell({ kind: 'zoom', by });
          }}
          onSees={(what) => {
            map.current?.tell({ kind: 'sees', what });
          }}
        />
      ) : (
        <BookFooter
          label={t(now === undefined ? 'driving.start' : 'driving.backToDrive')}
          onPress={() => {
            if (now !== undefined || mayRecord()) router.push('/driving/drive');
            else setOpens('consent');
          }}
          testID="drive"
        />
      )}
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

/** The ways that the map shows: those of the area where the newest one is that the app has a map of. */
function waysOf(
  drives: readonly number[],
  found: ReadonlyMap<number, Result | undefined>,
): readonly [Result, ...Result[]] | undefined {
  // The map waits for the newest drive, or it would have to draw itself twice.
  const [newest] = drives;
  if (newest === undefined || !found.has(newest)) return undefined;
  const all = drives.flatMap((id) => found.get(id) ?? []);
  const [first, ...others] = all.filter(({ area }) => area === all[0]?.area);
  return first === undefined ? undefined : [first, ...others];
}

/** The last drives, and all of them month by month when they ask for them. */
function List({
  drives,
  found,
  onDrive,
}: {
  drives: readonly Drive[];
  found: ReadonlyMap<number, Result | undefined>;
  onDrive: (drive: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { monthOf } = useDriveWords();
  const [all, setAll] = useState(false);
  const months = new Map<string, readonly Drive[]>();
  for (const drive of all ? drives : drives.slice(0, few)) {
    const month = all ? monthOf(drive.id) : '';
    months.set(month, [...(months.get(month) ?? []), drive]);
  }
  return [...months].map(([month, those]) => (
    <WhiteCard key={month} {...(months.size === 1 ? {} : { title: month })}>
      {those.map((drive, i) => (
        <Fragment key={drive.id}>
          {i === 0 ? null : <Hairline start={driveText} />}
          <DriveRow
            drive={drive}
            result={found.get(drive.id)}
            onPress={() => {
              onDrive(drive.id);
            }}
          />
        </Fragment>
      ))}
      {all || drives.length <= few ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setAll(true);
          }}
          style={({ pressed }) => [
            styles.more,
            { minHeight: minTouchSize * fit },
            pressed && styles.pressed,
          ]}
          testID="all-drives"
        >
          <AppText style={styles.moreText}>
            {t('driving.moment.all', { count: drives.length })}
          </AppText>
        </Pressable>
      )}
    </WhiteCard>
  ));
}

/** How a drive goes, before the first one. */
function Steps() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <WhiteCard>
      {(['start', 'drive', 'see'] as const).map((step, i) => (
        <Fragment key={step}>
          {i === 0 ? null : <Hairline start={68} />}
          <View
            style={[
              styles.step,
              {
                gap: 14 * fit,
                paddingHorizontal: 16 * fit,
                paddingVertical: 12 * fit,
              },
            ]}
            accessible
          >
            <View
              style={[styles.number, { width: 38 * fit, height: 38 * fit, borderRadius: 19 * fit }]}
            >
              <AppText style={styles.numberText}>{i + 1}</AppText>
            </View>
            <View style={styles.grows}>
              <AppText style={styles.name}>{t(`driving.steps.${step}.title`)}</AppText>
              <AppText style={styles.small}>{t(`driving.steps.${step}.line`)}</AppText>
            </View>
          </View>
        </Fragment>
      ))}
    </WhiteCard>
  );
}

function Label({ words }: { words: string }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.label,
        {
          start: 12 * fit,
          bottom: 12 * fit,
          height: 34 * fit,
          borderRadius: 17 * fit,
          paddingHorizontal: 14 * fit,
        },
      ]}
      pointerEvents="none"
    >
      <AppText style={styles.labelWords}>{words}</AppText>
    </View>
  );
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
  /** The map grows over everything that comes after it on the page. */
  over: {
    zIndex: 3,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  map: {
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: mapColours.ground,
  },
  waits: {
    color: look.ink,
    textAlign: 'center',
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: look.ink,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.tint,
  },
  numberText: {
    color: look.ink,
    fontWeight: '700',
  },
  name: {
    fontWeight: '600',
  },
  small: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    position: 'absolute',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.12), 0 4px 12px rgba(30, 42, 59, 0.14)',
  },
  labelWords: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
});
