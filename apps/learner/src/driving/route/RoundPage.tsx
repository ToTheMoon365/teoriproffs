// S55, one practice drive (EP-024): the way on the map, and under it one thing
// at a time: how it went, how fast they drove, or what they met. The map shows
// the same thing. A press lets it grow to the full screen, where the car drives
// the way again. Without a drive it is an example that nobody drove.
import type { Assessed, Notice } from '@teoriproffs/simulator/route';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Choices } from '../../design/Choices';
import { Fit, useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { RoundTool } from '../../design/RoundTool';
import { colours, pageMargin, partSizes, spacing } from '../../design/tokens';
import { WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { WatchPill } from '../film/WatchPill';
import { forget, recordedDrives, rename, type Drive } from '../record/drives';

import { DriveMap } from './DriveMap';
import { useDriveWords } from './driveName';
import { EditSheet } from './EditSheet';
import { Credit, FullMap } from './FullMap';
import { inOrder, metsOf } from './lessons';
import { mapColours } from './mapColours';
import { MetSigns } from './MetSigns';
import { NoticesSheet } from './Notices';
import { Pace } from './Pace';
import { PlaceSheet, type Shown } from './PlaceSheet';
import { widest } from './pageWidth';
import { SignSheet } from './SignSheet';
import { met, type Met } from './signs';
import { tabs, type Tab } from './tabs';
import { useFilm } from './useFilm';
import { useRound } from './useRound';
import { Went } from './Went';

const look = partColours.drive;
/** How high the map is on the page, its corners, and the air in the card of the speed, in dp. */
const sizes = { map: 300, corner: 26, pad: 16 };

export function RoundPage() {
  const { drive, after } = useLocalSearchParams<{ drive?: string; after?: string }>();
  const id = drive === undefined ? undefined : Number(drive);
  return (
    <Fit>
      <OneDrive key={drive ?? 'example'} id={id} comes={after === 'drive'} />
    </Fit>
  );
}

function OneDrive({
  id,
  comes,
}: {
  /** The number of the drive, or nothing for the example. */
  id: number | undefined;
  /** Whether they have just arrived. Then the way draws itself. */
  comes: boolean;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { timeOf, sizeOf, nameOf } = useDriveWords();
  const window = useWindowDimensions();
  // The map fills the whole screen, which can be larger than what the phone calls its window.
  const [screen, setScreen] = useState({ width: window.width, height: window.height });
  const [drive, setDrive] = useState<Drive | undefined>(() =>
    recordedDrives().find((one) => one.id === id),
  );
  const { round, denies, sees } = useRound(id);
  const film = useFilm(round);
  const [scrolled, setScrolled] = useState(false);
  const down = useSharedValue(0);
  const mapTop = useSharedValue(0);
  const scrolls = useAnimatedScrollHandler({
    onScroll: ({ contentOffset }) => {
      if (down.get() > 0 !== contentOffset.y > 0) scheduleOnRN(setScrolled, contentOffset.y > 0);
      down.set(contentOffset.y);
    },
  });
  const [tab, setTab] = useState<Tab>('went');
  /** The only kind of sign on the map, or nothing for all of them. */
  const [lit, setLit] = useState<Met>();
  const [shown, setShown] = useState<Shown>();
  const [listed, setListed] = useState<Assessed>();
  const [opens, setOpens] = useState<'signs' | 'edit'>();
  /** The map in full screen, and whether one sees it from the side. */
  const [full, setFull] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [heights, setHeights] = useState({ bar: 0, card: 210 });

  const areas = useMemo(() => inOrder(round), [round]);
  const first = useMemo(() => areas.flatMap(({ notices }) => notices.slice(0, 1)), [areas]);
  const covered = useMemo(
    () => ({ top: heights.bar, bottom: heights.card }),
    [heights.bar, heights.card],
  );
  const { stops } = film;
  const closes = () => {
    setFull(false);
    setTilted(false);
    stops();
  };
  useEffect(() => {
    if (!full) return undefined;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setFull(false);
      setTilted(false);
      stops();
      return true;
    });
    return () => {
      back.remove();
    };
  }, [full, stops]);

  if (id !== undefined && drive === undefined) return <Redirect href="/driving" />;
  const room = [Math.min(screen.width / fit, widest) - 2 * pageMargin, sizes.map] as const;
  const size =
    round === undefined && drive === undefined
      ? undefined
      : sizeOf(round?.length ?? drive?.metres ?? 0, round?.lasted ?? drive?.lasted ?? 0);
  const before =
    drive === undefined
      ? t('driving.example.line')
      : drive.name === undefined
        ? undefined
        : timeOf(drive.id);
  // Under the map in full screen a screen reader finds nothing of the page.
  const hides = {
    accessibilityElementsHidden: full,
    importantForAccessibility: full ? 'no-hide-descendants' : 'auto',
  } as const;
  const hasMap = round !== undefined && round.ways.length > 0;
  const opensNotice = (notice: Notice) => {
    setShown({ kind: 'notice', notice });
  };
  return (
    <View
      style={[styles.screen, { direction }]}
      onLayout={({ nativeEvent: { layout } }) => {
        setScreen({ width: layout.width, height: layout.height });
      }}
      testID="round"
    >
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          const bar = nativeEvent.layout.height;
          setHeights((now) => ({ ...now, bar }));
        }}
      >
        <PartBar
          part="drive"
          scrolled={scrolled && !full}
          clear={full}
          onBack={() => {
            if (full) closes();
            else if (router.canGoBack()) router.back();
            else router.replace('/driving');
          }}
          tool={
            full ? (
              <Animated.View entering={FadeIn.duration(260)}>
                <RoundTool
                  label={t('driving.film.tilted')}
                  role="switch"
                  checked={tilted}
                  overPicture
                  {...(tilted ? { fill: look.ink } : {})}
                  onPress={() => {
                    setTilted(!tilted);
                  }}
                  testID="tilt-map"
                >
                  <AppText style={[styles.tilt, tilted && styles.tiltOn]}>3D</AppText>
                </RoundTool>
              </Animated.View>
            ) : drive === undefined ? undefined : (
              <RoundTool
                label={t('driving.edit.title')}
                onPress={() => {
                  setOpens('edit');
                }}
                testID="edit"
              >
                <Icon icon={Ellipsis} colour={look.ink} size={22} />
              </RoundTool>
            )
          }
        />
      </View>
      <Animated.ScrollView
        scrollEnabled={!full}
        {...hides}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingTop: heights.bar + 14 * fit,
            paddingHorizontal: pageMargin * fit,
            paddingBottom: spacing.xl * fit,
          },
        ]}
        onScroll={scrolls}
        scrollEventThrottle={16}
      >
        <AppText accessibilityRole="header" style={styles.title} numberOfLines={1}>
          {drive === undefined ? t('driving.example.title') : nameOf(drive)}
        </AppText>
        <AppText style={[styles.muted, { marginTop: spacing.xs * fit }]} numberOfLines={1}>
          {[before, size].filter(Boolean).join(' · ')}
        </AppText>

        <View
          style={[styles.over, { marginTop: 14 * fit }]}
          onLayout={({ nativeEvent }) => {
            mapTop.set(nativeEvent.layout.y);
          }}
        >
          {round === undefined ? (
            <View
              style={[styles.map, { height: sizes.map * fit, borderRadius: sizes.corner * fit }]}
            >
              <AppText style={styles.waits}>{t('driving.reads')}</AppText>
            </View>
          ) : (
            <DriveMap
              round={round}
              name={String(id)}
              room={room}
              screen={screen}
              corner={sizes.corner * fit}
              full={full}
              tilted={tilted}
              lit={tab === 'met' ? (lit ?? 'all') : undefined}
              numbered={tab === 'went' ? first : none}
              comes={comes}
              top={mapTop}
              scrolled={down}
              covered={covered}
              handle={film.map}
              onOpen={() => {
                setFull(true);
              }}
              onPlace={(place) => {
                const [kind] = tab === 'met' && lit !== undefined ? [lit] : metsOf(place);
                if (kind !== undefined) setShown({ kind: 'place', met: kind, place });
              }}
              onNotice={opensNotice}
              onMoves={film.moves}
              onRests={film.rests}
            >
              {hasMap ? <WatchPill round={round} /> : null}
              <Credit text={hasMap ? round.roads.credit : t('driving.noMap')} />
            </DriveMap>
          )}
        </View>

        {hasMap ? (
          <>
            <View style={{ marginTop: 14 * fit }}>
              <Choices
                options={tabs.map((key) => ({ key, label: t(`driving.tabs.${key}`) }))}
                chosen={tab}
                onChoose={(chosen) => {
                  setTab(tabs.find((one) => one === chosen) ?? 'went');
                  setLit(undefined);
                  film.looks(undefined);
                }}
                look={look}
                testID="tabs"
              />
            </View>
            <Animated.View key={tab} entering={FadeIn.duration(180)}>
              {tab === 'went' ? (
                <Went
                  areas={areas}
                  asks={round.asks.length}
                  onOpen={(area) => {
                    const [only, ...others] = area.notices;
                    if (only !== undefined && others.length === 0) opensNotice(only);
                    else setListed(area);
                  }}
                  onAsk={() => {
                    setOpens('signs');
                  }}
                />
              ) : tab === 'pace' ? (
                <WhiteCard padded>
                  <View style={{ paddingTop: 9 * fit, paddingBottom: 6 * fit }}>
                    <Pace
                      round={round}
                      width={room[0] - 2 * sizes.pad}
                      at={film.at}
                      onAt={film.looks}
                    />
                  </View>
                </WhiteCard>
              ) : (
                <MetSigns
                  counts={met.flatMap((kind) => {
                    const times = round.places.filter((place) => metsOf(place).includes(kind));
                    return times.length === 0 ? [] : [[kind, times.length] as const];
                  })}
                  lit={lit}
                  onLight={setLit}
                />
              )}
            </Animated.View>
          </>
        ) : null}
      </Animated.ScrollView>
      {full && round !== undefined ? (
        <FullMap
          round={round}
          at={film.at}
          plays={film.plays}
          onAt={film.looks}
          onPlay={() => {
            // The car drives from the side the first time, which shows the way best.
            if (!film.plays) setTilted(true);
            film.toggles();
          }}
          onHeight={(card) => {
            setHeights((now) => ({ ...now, card }));
          }}
        />
      ) : null}
      <NoticesSheet
        notices={listed?.notices}
        title={listed === undefined ? '' : t(`driving.went.${listed.area}`)}
        onOpen={(notice) => {
          setListed(undefined);
          opensNotice(notice);
        }}
        onClose={() => {
          setListed(undefined);
        }}
      />
      {round === undefined ? null : (
        <>
          <PlaceSheet
            round={round}
            shown={shown}
            onClose={() => {
              setShown(undefined);
            }}
            onWrong={(notice) => {
              denies(notice);
              setShown(undefined);
            }}
          />
          <SignSheet
            round={round}
            open={opens === 'signs'}
            onClose={() => {
              setOpens(undefined);
            }}
            onSay={sees}
          />
        </>
      )}
      {drive === undefined ? null : (
        <EditSheet
          open={opens === 'edit'}
          drive={drive}
          onClose={() => {
            setOpens(undefined);
          }}
          onName={(name) => {
            rename(drive.id, name);
            setDrive(recordedDrives().find((one) => one.id === drive.id));
            setOpens(undefined);
          }}
          onForget={() => {
            forget(drive.id);
            if (router.canGoBack()) router.back();
            else router.replace('/driving');
          }}
        />
      )}
    </View>
  );
}

/** The numbers on the map belong to how it went. One and the same list keeps the web part still. */
const none: readonly Notice[] = [];

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 5,
  },
  /** The map grows over everything that comes after it on the page. */
  over: {
    zIndex: 3,
  },
  tilt: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  tiltOn: {
    color: '#ffffff',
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
});
