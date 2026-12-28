// S55, one practice drive (EP-024): the way on the map with the signs of what
// there is to practise, and under it the evaluation, or how fast they drove. A
// press lets the map grow to the full screen, where the car drives the way
// again. Without a drive it is an example that nobody drove.
import type { Notice } from '@teoriproffs/simulator/route';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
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
import { forget, recordedDrives, rename, type Drive } from '../record/drives';

import { Credit } from './Credit';
import { useDriveWords } from './driveName';
import { EditSheet } from './EditSheet';
import { Evaluation, mostToPractise } from './Evaluation';
import { groups, type GroupId } from './groups';
import { momentsOf, toPractise, type DriveMoment } from './lessons';
import { mapColours } from './mapColours';
import { MapTools } from './MapTools';
import { Pace } from './Pace';
import { PlaceSheet, type Shown } from './PlaceSheet';
import { Player } from './Player';
import { PlayPill } from './PlayPill';
import { RoundMap } from './RoundMap';
import { RoundMoment } from './RoundMoment';
import { widest } from './pageWidth';
import { SignSheet } from './SignSheet';
import { stopsIn, stopsOf, type Stop } from './stops';
import { tabs, type Tab } from './tabs';
import { useFilm } from './useFilm';
import { useFullMap } from './useFullMap';
import { useRound } from './useRound';

const look = partColours.drive;
/** How high the map is on the page, its corners, and the air in the card of the speed, in dp. */
const sizes = { map: 300, corner: 26, pad: 16 };

export function RoundPage() {
  const { drive } = useLocalSearchParams<{ drive?: string }>();
  const id = drive === undefined ? undefined : Number(drive);
  return (
    <Fit>
      <OneDrive key={drive ?? 'example'} id={id} />
    </Fit>
  );
}

/** One drive by its number, or the example. */
function OneDrive({ id }: { id: number | undefined }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { spanOf, sizeOf, nameOf } = useDriveWords();
  const [drive, setDrive] = useState<Drive | undefined>(() =>
    recordedDrives().find((one) => one.id === id),
  );
  const { round, denies, sees } = useRound(id);
  const film = useFilm();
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
  const [shown, setShown] = useState<Shown>();
  const [moment, setMoment] = useState<DriveMoment>();
  const [opens, setOpens] = useState<'signs' | 'edit'>();
  /** The map in full screen, whether one sees it from the side, and which main kind one looks for on it. */
  const [tilted, setTilted] = useState(false);
  const [chosen, setChosen] = useState<GroupId>();
  const {
    full,
    screen,
    opens: grows,
    closes,
    onLayout,
    hides,
  } = useFullMap(() => {
    setTilted(false);
    setChosen(undefined);
    film.looks(undefined);
  });
  const [heights, setHeights] = useState({ bar: 0, card: 300 });

  const practise = useMemo(() => toPractise(round?.notices ?? none), [round]);
  const pinned = useMemo(
    () => practise.slice(0, mostToPractise).map(({ notice }) => notice),
    [practise],
  );
  const moments = useMemo(() => (round === undefined ? [] : momentsOf(round)), [round]);
  const stops = useMemo(() => (round === undefined ? noStops : stopsOf(round)), [round]);
  const kinds = useMemo(
    () =>
      groups
        .map(({ id: kind }) => {
          const those = stopsIn(stops, kind);
          return { id: kind, count: those.length, types: those.flatMap((stop) => stop.kinds) };
        })
        .filter(({ count }) => count > 0),
    [stops],
  );
  const looked = useMemo(
    () => (chosen === undefined ? stops : stopsIn(stops, chosen)),
    [stops, chosen],
  );
  const told = useMemo(() => looked.filter((stop) => stop.tells), [looked]);
  const covered = useMemo(
    () => ({ top: heights.bar, bottom: heights.card }),
    [heights.bar, heights.card],
  );

  if (id !== undefined && drive === undefined) return <Redirect href="/driving" />;
  const room = [Math.min(screen.width / fit, widest) - 2 * pageMargin, sizes.map] as const;
  const size =
    round === undefined && drive === undefined
      ? undefined
      : sizeOf({
          metres: round?.length ?? drive?.metres ?? 0,
          lasted: drive?.lasted ?? round?.lasted ?? 0,
          ...(drive === undefined ? {} : { id: drive.id }),
        });
  const before =
    drive === undefined
      ? t('driving.example.line')
      : drive.name === undefined
        ? undefined
        : spanOf(drive);
  const hasMap = round !== undefined && round.ways.length > 0;
  // One sheet goes as the next one comes.
  const opensNotice = (notice: Notice) => {
    setMoment(undefined);
    setShown({ kind: 'notice', notice });
  };
  const opensStop = ({ notice, kinds: [kind], places }: Stop) => {
    if (film.plays) film.toggles();
    if (notice !== undefined) {
      opensNotice(notice);
      return;
    }
    const place = places.find((one) => one.kind === kind)?.place;
    if (place !== undefined && kind !== 'speed' && kind !== 'braking') {
      setShown({ kind: 'place', met: kind, place });
    }
  };
  /** Lets the car drive the way again, from the side, which shows it best. */
  const plays = () => {
    if (!film.plays) setTilted(true);
    film.toggles();
  };
  return (
    <View style={[styles.screen, { direction }]} onLayout={onLayout} testID="round">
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
          {[before, size].filter(Boolean).join(', ')}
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
            <RoundMap
              round={round}
              name={String(id)}
              room={room}
              screen={screen}
              corner={sizes.corner * fit}
              full={full}
              tilted={tilted}
              pinned={tab === 'went' ? pinned : none}
              stops={looked}
              few={chosen !== undefined}
              top={mapTop}
              scrolled={down}
              covered={covered}
              handle={film.map}
              onOpen={grows}
              onStop={opensStop}
              onNotice={opensNotice}
              onMoves={film.moves}
              onRests={film.rests}
              onFree={film.frees}
              whenDrawn={
                hasMap ? (
                  <PlayPill
                    label={t('driving.film.open')}
                    onPress={() => {
                      grows();
                      plays();
                    }}
                  />
                ) : null
              }
            >
              <Credit text={hasMap ? round.roads.credit : t('driving.noMap')} />
            </RoundMap>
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
                  film.looks(undefined);
                }}
                look={look}
                testID="tabs"
              />
            </View>
            <Animated.View key={tab} entering={FadeIn.duration(180)}>
              {tab === 'went' ? (
                <Evaluation
                  round={round}
                  practise={practise}
                  moments={moments}
                  onNotice={opensNotice}
                  onAsk={() => {
                    setOpens('signs');
                  }}
                  onMoment={setMoment}
                />
              ) : (
                <WhiteCard padded>
                  <View style={{ paddingTop: 9 * fit, paddingBottom: 6 * fit }}>
                    <Pace
                      round={round}
                      width={room[0] - 2 * sizes.pad}
                      clock={film.clock}
                      onAt={film.looks}
                    />
                  </View>
                </WhiteCard>
              )}
            </Animated.View>
          </>
        ) : null}
      </Animated.ScrollView>
      {full && hasMap ? (
        <MapTools top={heights.bar} free={film.free} onZoom={film.zooms} onSees={film.sees} />
      ) : null}
      {full && round !== undefined && hasMap ? (
        <Player
          round={round}
          clock={film.clock}
          plays={film.plays}
          stops={told}
          kinds={kinds}
          chosen={chosen}
          onChoose={setChosen}
          onAt={film.looks}
          onPlay={plays}
          onGo={(second) => {
            setTilted(true);
            film.goes(second);
          }}
          onOpen={opensStop}
          onHeight={(card) => {
            setHeights((now) => ({ ...now, card }));
          }}
        />
      ) : null}
      {round === undefined ? null : (
        <>
          <RoundMoment
            round={round}
            moment={moment}
            onClose={() => {
              setMoment(undefined);
            }}
            onPlace={(met, place) => {
              setMoment(undefined);
              setShown({ kind: 'place', met, place });
            }}
            onNotice={opensNotice}
          />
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

/** The pins on the map belong to the evaluation. One and the same list keeps the web part still. */
const none: readonly Notice[] = [];
const noStops: readonly Stop[] = [];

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
