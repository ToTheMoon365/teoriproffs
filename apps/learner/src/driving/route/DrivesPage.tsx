// S35 Övningskörning (EP-024, D-238, WP-258): the door of the drives, behind its
// sign on Home. It is one page with two views, and each has one thing to look at:
//
// - the newest drive, large on its round map with the places that it met, with
//   the one before it at the side. Under it stands when it was, and the row that
//   opens it, which says what there is to practise (S55). One button starts
//   another drive (S37);
// - all the drives on the table.
//
// Before the first drive the example stands there, which nobody drove.
import { useLocalSearchParams, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useArrival } from '../../part/arrival';
import { BarPill } from '../../part/BarPill';
import { Dots } from '../../part/Dots';
import { groundOf } from '../../part/ground';
import { reachOf, waysOf } from '../../part/inFrontWays';
import { PageBar } from '../../part/PageBar';
import { rooms } from '../../part/rooms';
import { useBack } from '../../part/useBack';
import { useCovered } from '../../part/useCovered';
import { useInFront } from '../../part/useInFront';
import { useTable } from '../../part/useTable';
import { ConsentSheet, NoDriveSheet } from '../ConsentSheet';
import { allowRecording, mayRecord } from '../record/consent';
import { useRecording } from '../record/recorder';

import { smallWide, type RoundPlace } from './Globe';
import { useDriveWords } from './driveName';
import { DrawsMaps, mapKey, type WantedMap } from './DrawsMaps';
import { exampleDrive } from './results';
import { driveLayout } from './stage/driveLayout';
import { DriveStage } from './stage/DriveStage';
import type { DriveToSee } from './stage/drivesToSee';
import { DrivesTable } from './stage/DrivesTable';
import { DriveWords } from './stage/DriveWords';
import { StartFoot, wheelLands } from './StartWheel';
import { useDrives, type Drives } from './useDrives';

/** The way of a tester with drives of their own to the example. Metro drops a require in a __DEV__ branch from a production build. */
let SeeExample: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the link into every build */
  const { SeeExample: Sees } =
    require('../../tester/SeeExample') as typeof import('../../tester/SeeExample');
  SeeExample = Sees;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

const look = partColours.drive;
/** In ms: the cards are dealt, the page stands still before the phone draws a map, and by then the page of a drive has covered this one. */
const time = { deals: 760, rest: 700, covered: 1_200 } as const;
/** So many drives have a dot each. With more of them the dots say nothing. */
const mostDots = 12;
/** So many of the small maps are drawn before they open the table. */
const ahead = 12;

export function DrivesPage() {
  return (
    <Fit>
      <Door />
    </Fit>
  );
}

function Door() {
  const { width, height } = useSafeAreaFrame();
  const recording = useRecording();
  const now = recording.kind === 'drives' ? recording.id : undefined;
  const all = useDrives(now);
  const { drives } = all;
  /** The drive that they looked at last, which is in front again when another one is gone. */
  const [looked, setLooked] = useState<{ drive: number; newest: number | undefined }>();
  const newest = drives[0]?.id;
  const start =
    looked?.newest === newest ? drives.findIndex(({ id }) => id <= (looked?.drive ?? 0)) : 0;
  return (
    <Page
      // The row begins anew on a screen that has turned, and with a drive more or less.
      key={`${String(width)} ${String(height)} ${drives.map(({ id }) => id).join(' ')}`}
      {...all}
      start={start === -1 ? Math.max(0, drives.length - 1) : start}
      drivesNow={now !== undefined}
      onLook={(drive) => {
        setLooked({ drive, newest });
      }}
    />
  );
}

interface PageProps extends Drives {
  /** The place in the row of the drive in front. */
  start: number;
  /** Whether a drive is being recorded now. */
  drivesNow: boolean;
  /** They open a drive. */
  onLook: (drive: number) => void;
}

function Page({ drives, found, start, drivesNow, onLook }: PageProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const { sizeOf, nameOf, spanOf, sumOf } = useDriveWords();
  const isFirst = drives.length === 0;
  const layout = driveLayout(screen, bars, fit, fontScale, isFirst);

  const seen: readonly DriveToSee[] = isFirst
    ? [
        {
          id: exampleDrive,
          shape: [],
          name: t('driving.drives.example'),
          line: t('driving.example.line'),
          result: found.get(exampleDrive),
          reads: !found.has(exampleDrive),
        },
      ]
    : drives.map((drive) => ({
        id: drive.id,
        shape: drive.shape,
        name: nameOf(drive),
        line: [...(drive.name === undefined ? [] : [spanOf(drive)]), sizeOf(drive)].join(', '),
        result: found.get(drive.id),
        reads: !found.has(drive.id),
      }));

  const arrival = useArrival();
  const everyDrive = { from: 0, to: seen.length - 1 };
  const moving = useInFront(() => everyDrive, start, reachOf(screen.width), arrival);
  const { values, front, there, rests, goIn } = moving;
  const [ways] = useState(() => waysOf(screen.width, layout.map));
  const table = useTable(time.deals);
  useBack(table.open ? table.close : undefined);
  const page = useCovered(time.covered);

  // The wheel on the sign of Home flies here and lies on the button, and back again.
  const { width, height } = screen;
  const { bottom } = bars;
  const isRtl = direction === 'rtl';
  useEffect(
    () => arrival?.lands(wheelLands({ width, height }, bottom, fit, isRtl)),
    [arrival, width, height, bottom, fit, isRtl],
  );

  // The maps that the phone does not have yet are drawn while nothing moves, those near the front first.
  const [draws, setDraws] = useState(false);
  useEffect(() => {
    if (!rests) return undefined;
    const timer = setTimeout(() => {
      setDraws(true);
    }, time.rest);
    return () => {
      clearTimeout(timer);
    };
  }, [rests]);
  const [drawn, setDrawn] = useState<ReadonlyMap<string, string>>(new Map());
  const wanted = useMemo((): readonly WantedMap[] => {
    const large = (drive: number) => ({ drive, place: 'round' as const, side: layout.map });
    if (drives.length === 0) return [large(exampleDrive)];
    const near = [0, 1, -1, 2, -2].flatMap((by) => drives[front + by] ?? []);
    return [
      ...near.map(({ id }) => large(id)),
      ...(table.open ? drives : drives.slice(0, drives.length > 1 ? ahead : 0)).map(({ id }) => ({
        drive: id,
        place: 'small' as const,
        side: smallWide * fit,
      })),
    ];
  }, [drives, front, table.open, layout.map, fit]);

  const { short } = useLocalSearchParams<{ short?: string }>();
  const [opens, setOpens] = useState<'consent' | 'short' | undefined>(
    short === undefined ? undefined : 'short',
  );
  const [told, setTold] = useState(short);
  if (short !== told) {
    // They come back from a drive that was too short to keep.
    setTold(short);
    if (short !== undefined) setOpens('short');
  }

  const opensDrive = (drive: number) => {
    onLook(drive);
    router.push({
      pathname: '/driving/round',
      params: drive === exampleDrive ? {} : { drive: String(drive) },
    });
    page.opens();
  };
  const opensFront = () => {
    const drive = seen[front];
    if (!rests || drive === undefined) return;
    goIn(() => {
      opensDrive(drive.id);
    });
  };

  const top = bars.top + rooms.bar * fit;
  // The licence of the open map wants whoever made it to be named beside each map.
  const credit = [found.get(seen[front]?.id ?? exampleDrive), ...found.values()].find(
    (result) => result !== undefined,
  )?.credit;
  return (
    <View style={[styles.page, { direction }, page.covered && styles.covered]} testID="driving">
      {draws ? (
        <DrawsMaps
          wanted={wanted}
          found={found}
          onMap={(drive, place: RoundPlace, picture) => {
            setDrawn((now) => new Map(now).set(mapKey(drive, place), picture));
          }}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, groundOf(look)]} pointerEvents="none" />
      {table.there ? (
        <View style={StyleSheet.absoluteFill} pointerEvents={table.open ? 'box-none' : 'none'}>
          <DrivesTable
            drives={drives}
            found={found}
            drawn={drawn}
            room={{ top, width, height: height - top, under: bottom + rooms.under * fit }}
            from={{ x: width / 2, y: layout.down }}
            shown={table.shown}
            credit={credit}
            onDrive={opensDrive}
            example={SeeExample === undefined ? undefined : <SeeExample />}
          />
        </View>
      ) : null}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: table.front }]}
        pointerEvents={table.open ? 'none' : 'box-none'}
        accessibilityElementsHidden={table.open}
        importantForAccessibility={table.open ? 'no-hide-descendants' : 'auto'}
      >
        <ScrollView
          scrollEnabled={layout.height > height + 1}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: layout.height, paddingTop: top }}
        >
          <View style={{ height: layout.stage }}>
            <DriveStage
              drives={seen}
              moving={moving}
              drawn={drawn}
              width={width}
              map={layout.map}
              middle={layout.middle}
              rises={0.3 * layout.down}
              onFront={opensFront}
            />
          </View>
          <View style={[styles.dots, { height: rooms.dots * fit }]}>
            {seen.length > 1 && seen.length <= mostDots ? (
              <Dots count={seen.length} at={values.at} shown={values.words} look={look} />
            ) : null}
          </View>
          <View style={{ height: layout.words + layout.row }}>
            {seen.slice(there.from, there.to + 1).map((drive, index) => (
              <DriveWords
                key={drive.id}
                drive={drive}
                index={there.from + index}
                inFront={there.from + index === front}
                values={values}
                ways={ways}
                layout={layout}
                onOpen={opensFront}
              />
            ))}
          </View>
          <Animated.View style={{ height: layout.credit, opacity: values.words }}>
            {credit === undefined ? null : <AppText style={styles.credit}>{credit}</AppText>}
          </Animated.View>
        </ScrollView>
        <View style={styles.foot} pointerEvents="box-none">
          <StartFoot
            label={t(drivesNow ? 'driving.backToDrive' : 'driving.start')}
            stands={arrival?.stands}
            onPress={() => {
              if (drivesNow || mayRecord()) router.push('/driving/drive');
              else setOpens('consent');
            }}
          />
        </View>
      </Animated.View>
      <View style={styles.top} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="driving"
          title={{
            text: t(table.open ? 'driving.drives.title' : 'home.parts.drive'),
            language,
          }}
          line={isFirst ? t('driving.drives.first') : sumOf(drives)}
          onPress={() => {
            if (table.open) table.close();
            else if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          tools={
            table.open || drives.length < 2 ? undefined : (
              <BarPill
                icon={LayoutGrid}
                label={t('driving.drives.all')}
                onPress={() => {
                  if (rests) table.deal();
                }}
                testID="all-drives"
              />
            )
          }
        />
      </View>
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
  page: { flex: 1, backgroundColor: colours.background },
  covered: { opacity: 0 },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  foot: { position: 'absolute', bottom: 0, start: 0, end: 0 },
  dots: { justifyContent: 'center' },
  credit: { color: '#4c5a6e', fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
