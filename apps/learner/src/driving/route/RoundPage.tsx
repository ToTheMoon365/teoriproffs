// S55, one practice drive (EP-024): its way on the map, when it was, what there
// is to practise, and then down the page every place that it met, each a picture
// that opens its theory, its film and its exercise. A press lets the map grow to
// the full screen, where the car drives the way again. Without a drive it is an
// example that nobody drove.
import {
  isSlip,
  type Moment,
  type Notice,
  type Ring,
  type Slip,
} from '@teoriproffs/simulator/route';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { useCallback, useMemo, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Animated as ByThePhone,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn, useSharedValue } from 'react-native-reanimated';

import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { RoundTool } from '../../design/RoundTool';
import { colours, pageMargin, partSizes, spacing } from '../../design/tokens';
import { WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useRoadSigns } from '../../signs/useRoadSigns';
import { forget, recordedDrives, rename, type Drive } from '../record/drives';

import { Credit } from './Credit';
import { useDriveWords } from './driveName';
import { EditSheet } from './EditSheet';
import { groups, type GroupId } from './groups';
import { Journey } from './Journey';
import { keepMap, keptMap } from './keptMaps';
import { momentsOf, toPractise, type DriveMoment } from './lessons';
import { mapColours } from './mapColours';
import { MapTools } from './MapTools';
import { Mark, MomentRow } from './MomentRow';
import { PlaceSheet, type Shown } from './PlaceSheet';
import { Player } from './Player';
import { PlayPill } from './PlayPill';
import { exampleDrive, keptResult } from './results';
import { RoundMap } from './RoundMap';
import { RoundMoment } from './RoundMoment';
import { widest } from './pageWidth';
import { asksOf, SignSheet } from './SignSheet';
import { SignsMet } from './SignsMet';
import { signPostsOf, type SignPost } from './signPosts';
import { signsOn } from './signsOn';
import { Speed } from './Speed';
import { stopsIn, stopsOf, type Stop } from './stops';
import { mostToPractise, ToPractise } from './ToPractise';
import { Trip } from './Trip';
import { useFilm } from './useFilm';
import { useFullMap } from './useFullMap';
import { useRound } from './useRound';
import { Wave, waveHigh } from './Wave';

/**
 * The button of a tester that sends the drive to the computer at home, which only
 * a development build has: Metro drops a require in a __DEV__ branch from a
 * production build.
 */
let SendDrive: ComponentType<{ drive: number }> | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the button into every build */
  const { SendDrive: Sends } =
    require('../../tester/SendDrive') as typeof import('../../tester/SendDrive');
  SendDrive = Sends;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

const look = partColours.drive;
/** How high the map is on the page in dp, and the most of the screen that it takes. */
const sizes = { map: 352, share: 0.42 };
/** The film shows a change of lanes from so many seconds before it, and a roundabout and a slip road from so many metres, for one often waits before them. */
const before = { lanes: 5, rings: 135, slips: 150 };
/** Whether the car is so near a roundabout or a slip road that the film of it begins. */
const isBefore =
  (place: Ring | Slip) =>
  ({ along }: Moment): boolean =>
    isSlip(place)
      ? along >= (place.lane?.over?.from ?? place.from) - before.slips
      : along >= place.from - before.rings;
/** The clock of the example, which nobody drove. */
const exampleBegan = new Date(2026, 11, 28, 16, 1, 30).getTime();

export function RoundPage() {
  const { drive, see } = useLocalSearchParams<{ drive?: string; see?: string }>();
  const id = drive === undefined ? undefined : Number(drive);
  return (
    <Fit>
      <OneDrive
        key={drive ?? 'example'}
        id={id}
        see={see === undefined ? undefined : Number(see)}
      />
    </Fit>
  );
}

/** One drive by its number, or the example, and the second of a change of lanes that the page of the moment wants to show on the map. */
function OneDrive({ id, see }: { id: number | undefined; see: number | undefined }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { sizeOf, dayOf, clockOf } = useDriveWords();
  const [drive, setDrive] = useState<Drive | undefined>(() =>
    recordedDrives().find((one) => one.id === id),
  );
  const { round, denies, sees, counts, takes } = useRound(id);
  const number = id ?? exampleDrive;
  const film = useFilm();
  /** Whether the page has scrolled past its map, and how far down that is. */
  const [scrolled, setScrolled] = useState(false);
  const past = useSharedValue(1);
  const down = useSharedValue(0);
  const mapTop = useSharedValue(0);
  const [journeyTop, setJourneyTop] = useState<number>();
  /** The same for the car on the way, which the phone moves with the page. */
  const [rolled] = useState(() => new ByThePhone.Value(0));
  const [scrolls] = useState(() =>
    ByThePhone.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { y: rolled } } }], {
      useNativeDriver: true,
      listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { y } = nativeEvent.contentOffset;
        setScrolled(y > past.get());
        down.set(y);
      },
    }),
  );
  /** What stands at the top of the page when it has come to rest: the map, or the simple one where the phone cannot draw it. */
  const [drawn, setDrawn] = useState<'map' | 'simple'>();
  /** Whether they have pressed "Se rundan" before the map stands there. */
  const [wants, setWants] = useState(false);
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
  const { playsFrom } = film;
  /** Shows a change of lanes, a roundabout or a slip road on the map in full screen, and from there one goes to the others. */
  const seesOnMap = useCallback(
    (second: number) => {
      const place = round?.places.find(
        (one): one is Ring | Slip =>
          (one.kind === 'ring' || isSlip(one)) && Math.round(one.at) === Math.round(second),
      );
      const comes = place && round?.ways[place.way]?.moments.find(isBefore(place));
      setShown(undefined);
      setTilted(true);
      setChosen(place === undefined ? 'lanes' : isSlip(place) ? 'slips' : 'rings');
      grows();
      playsFrom(comes?.at ?? Math.max(second - before.lanes, 0));
    },
    [round, grows, playsFrom],
  );
  useFocusEffect(
    useCallback(() => {
      if (see === undefined || drawn !== 'map') return;
      router.setParams({ see: undefined });
      seesOnMap(see);
    }, [see, drawn, router, seesOnMap]),
  );

  const practise = useMemo(() => toPractise(round?.notices ?? none), [round]);
  const pinned = useMemo(
    () => practise.slice(0, mostToPractise).map(({ notice }) => notice),
    [practise],
  );
  const moments = useMemo(() => (round === undefined ? [] : momentsOf(round)), [round]);
  const signs = useMemo(() => (round === undefined ? [] : signsOn(round)), [round]);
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
  /** Those that stand by themselves, while one does not look for one main kind. */
  const posts = useMemo(
    () => (chosen !== undefined || round === undefined ? noPosts : signPostsOf(round, stops)),
    [chosen, round, stops],
  );
  const { signOf, opens: opensSign } = useRoadSigns();
  const told = useMemo(() => looked.filter((stop) => stop.tells), [looked]);
  const covered = useMemo(
    () => ({ top: heights.bar, bottom: heights.card }),
    [heights.bar, heights.card],
  );

  const wide = screen.width / fit;
  const high = Math.min(sizes.map, (sizes.share * screen.height) / fit);
  /** The map as the phone drew it the last time, which stands there before the drive is read. */
  const [size] = useState({ width: wide * fit, height: high * fit });
  const [kept] = useState(() => keptMap(number, 'page', keptResult(number), size));

  if (id !== undefined && drive === undefined) return <Redirect href="/driving" />;
  const began = drive?.id ?? exampleBegan;
  const lasted = drive?.lasted ?? round?.lasted;
  const day = drive === undefined ? t('driving.example.line') : dayOf(drive.id);
  const name = drive === undefined ? t('driving.example.title') : drive.name;
  const hasMap = round !== undefined && round.ways.length > 0;
  const mayPlay = (round === undefined ? kept !== undefined : hasMap) && drawn !== 'simple';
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
  /** A sign that stands by itself opens in Vägmärken, and the way back leads here again. */
  const opensPost = ({ sign: { code } }: SignPost) => {
    if (film.plays) film.toggles();
    const [kind = code] = code.split('-');
    const known = signOf(kind);
    if (known !== undefined) opensSign(known);
  };
  /** Lets the car drive the way again, from the side, which shows it best. */
  const plays = () => {
    if (!film.plays) setTilted(true);
    film.toggles();
  };
  const opensFilm = () => {
    grows();
    plays();
  };
  const column = [
    styles.column,
    { maxWidth: widest * fit, paddingHorizontal: pageMargin * fit },
  ] as const;
  return (
    <View style={[styles.screen, { direction }]} onLayout={onLayout} testID="round">
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          const bar = nativeEvent.layout.height;
          past.set(high * fit - bar - (waveHigh / 2) * fit);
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
                overPicture={!scrolled}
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
      <ByThePhone.ScrollView
        scrollEnabled={!full}
        {...hides}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ paddingBottom: spacing.xl * fit }}
        onScroll={scrolls}
        scrollEventThrottle={16}
      >
        <View style={styles.over}>
          {round === undefined ? (
            <View style={[styles.map, { height: high * fit }]}>
              {kept === undefined ? (
                <AppText style={styles.waits}>{t('driving.reads')}</AppText>
              ) : (
                <Image source={{ uri: kept }} style={StyleSheet.absoluteFill} fadeDuration={0} />
              )}
              <Wave fit={fit} />
            </View>
          ) : (
            <RoundMap
              round={round}
              name={String(id)}
              picture={kept}
              onPicture={(picture) => {
                const result = keptResult(number);
                if (result !== undefined) keepMap(number, 'page', result, size, picture);
              }}
              room={[wide, high]}
              over={{ top: heights.bar / fit + 16, bottom: 104 }}
              screen={screen}
              corner={0}
              full={full}
              tilted={tilted}
              pinned={pinned}
              stops={looked}
              posts={posts}
              few={chosen !== undefined}
              top={mapTop}
              scrolled={down}
              covered={covered}
              handle={film.map}
              onOpen={grows}
              onStop={opensStop}
              onSign={opensPost}
              onNotice={opensNotice}
              onMoves={film.moves}
              onRests={film.rests}
              onFree={film.frees}
              onDrawn={(what) => {
                setDrawn(what);
                setWants(false);
                if (wants && what === 'map') opensFilm();
              }}
            >
              <Wave fit={fit} />
              <Credit
                text={hasMap ? round.roads.credit : t('driving.noMap')}
                over={waveHigh}
                signsBy={hasMap ? round.signsBy : undefined}
                isNarrow
              />
            </RoundMap>
          )}
          {mayPlay && !full ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              style={[StyleSheet.absoluteFill, styles.onMap]}
              pointerEvents="box-none"
            >
              <PlayPill
                label={t('driving.film.open')}
                waits={wants}
                onPress={() => {
                  if (drawn === 'map') opensFilm();
                  else setWants(!wants);
                }}
              />
            </Animated.View>
          ) : null}
        </View>

        <View style={column}>
          <AppText accessibilityRole="header" style={styles.title}>
            {name ?? day}
          </AppText>
          {name === undefined ? null : <AppText style={styles.muted}>{day}</AppText>}
          {lasted === undefined ? null : (
            <>
              <View style={{ marginTop: 6 * fit }}>
                <Trip began={began} lasted={lasted} goes={drawn !== undefined} />
              </View>
              <AppText style={[styles.muted, { marginTop: 4 * fit }]}>
                {sizeOf({ metres: round?.length ?? drive?.metres ?? 0, lasted, id: began })}
              </AppText>
            </>
          )}
          {hasMap ? (
            <Animated.View entering={FadeIn.duration(220)}>
              <AppText accessibilityRole="header" style={[styles.head, { marginTop: 26 * fit }]}>
                {t('driving.toPractise')}
              </AppText>
              <ToPractise practise={practise} held={round.held} onNotice={opensNotice} />
              {round.asks.length === 0 ? null : (
                <WhiteCard>
                  <MomentRow
                    mark={<Mark of="asks" />}
                    name={t(asksOf(round.asks[0]).asks)}
                    line={t('driving.sign.where', { count: round.asks.length })}
                    onPress={() => {
                      setOpens('signs');
                    }}
                    testID="ask-signs"
                  />
                </WhiteCard>
              )}
              <AppText accessibilityRole="header" style={[styles.head, { marginTop: 36 * fit }]}>
                {t('driving.moments')}
              </AppText>
              <AppText style={[styles.muted, { marginBottom: 10 * fit }]}>
                {t('driving.momentsLine')}
              </AppText>
            </Animated.View>
          ) : null}
        </View>
        {hasMap && lasted !== undefined ? (
          <>
            <View
              onLayout={({ nativeEvent }) => {
                setJourneyTop(nativeEvent.layout.y);
              }}
            >
              <Journey
                moments={moments}
                times={{ from: clockOf(began), to: clockOf(began + lasted * 1000) }}
                top={journeyTop ?? 0}
                scrolled={rolled}
                onMoment={({ kind }) => {
                  router.push({
                    pathname: '/driving/moment',
                    params: { kind, ...(id === undefined ? {} : { drive: String(id) }) },
                  });
                }}
              />
            </View>
            <SignsMet signs={signs} inPage={[column, { marginTop: 30 * fit }]} />
            <View style={column}>
              <AppText accessibilityRole="header" style={[styles.head, { marginTop: 24 * fit }]}>
                {t('driving.pace.title')}
              </AppText>
              <Speed
                round={round}
                moments={moments}
                clock={film.clock}
                onAt={film.looks}
                onMoment={setMoment}
              />
              <AppText style={[styles.unseen, { marginTop: 24 * fit }]}>
                {t('driving.unseen')}
              </AppText>
              {round.changes === undefined ? (
                <AppText style={[styles.unseen, { marginTop: 8 * fit }]}>
                  {t('driving.unseenLanes')}
                </AppText>
              ) : null}
            </View>
          </>
        ) : null}
        {SendDrive === undefined || id === undefined ? null : (
          <View style={column}>
            <SendDrive drive={id} />
          </View>
        )}
      </ByThePhone.ScrollView>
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
            onSee={seesOnMap}
            onWrong={(notice) => {
              denies(notice);
              setShown(undefined);
            }}
            onCount={counts}
            onLane={takes}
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
          onName={(given) => {
            rename(drive.id, given);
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

/** One and the same list keeps the web part still. */
const none: readonly Notice[] = [];
const noStops: readonly Stop[] = [];
const noPosts: readonly SignPost[] = [];

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  column: {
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
  onMap: {
    zIndex: 4,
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
  head: {
    fontSize: 20,
    lineHeight: 28,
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
  unseen: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
