// S34 Simulator (D-211, D-218, WP-258): the page of the traffic simulator,
// behind its sign on Home. It is one page with three views, and each has one
// thing to look at:
//
// - the world of one exercise, large in the middle, with the next one on each
//   side, and one button that starts a round of it. The row goes through every
//   exercise in the order in which one learns to drive, and begins after the
//   one that the learner finished last (SWR-APP-403). The bar says at which
//   place that is. Under the world stands what belongs to it: its lesson in the
//   book, its sign and the questions about it;
// - the places on the table (SWR-APP-389);
// - a place with all its exercises (S53, SWR-APP-391), and what the accidents
//   there are (SWR-APP-530). From here the row has the exercises of this place
//   and no others.
//
// The free version has the first situation of each place, with the way to the
// others (SWR-APP-401).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { Redirect, useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useArrival } from '../part/arrival';
import { BarPill } from '../part/BarPill';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { afterDrawing, move, native } from '../part/motion';
import { PageBar } from '../part/PageBar';
import { useRising } from '../part/rising';
import { rooms } from '../part/rooms';
import type { TablePlace } from '../part/table';
import { useBack } from '../part/useBack';
import { useFresh } from '../part/useFresh';
import { useRelated } from '../related/useRelated';
import { useStore } from '../store/StoreProvider';

import { RealitySheet } from './InReality';
import { filmParams, roundParams, type RoundScope } from './roundScope';
import {
  goesOnWith,
  readSituationFacts,
  type ExerciseGroup,
  type PlaceGroup,
  type SituationFacts,
} from './situationFacts';
import { PlaceDots } from './stage/PlaceDots';
import { PlacesTable, PlaceTable } from './stage/PlaceTables';
import { useWorlds } from './stage/useWorlds';
import { reachOf, waysOf, worldLayout } from './stage/worldLayout';
import { WorldOnSign, WorldStage } from './stage/WorldStage';
import { WorldWords } from './stage/WorldWords';

const look = partColours.sim;

/** In ms: the cards are dealt, what the page shows goes out for another view and comes in again, after a round the row waits this long before it goes on, and by then a round has covered the page. */
const time = { deals: 760, away: 170, back: 280, rest: 900, covered: 1_500 } as const;

/**
 * What the page shows: every exercise in its order, the places, the exercises
 * of a place, which were dealt from a point, or one of them, which the learner
 * chose, with the others of its place.
 */
type Showing =
  | { kind: 'all'; at?: number }
  | { kind: 'places' }
  | { kind: 'place'; id: string; from?: { x: number; y: number } }
  | { kind: 'exercise' };

export function SimulatorPage({
  release,
  place,
}: {
  release: InstalledRelease;
  /** The place whose exercises it opens with (S53). */
  place?: string | undefined;
}) {
  const db = useStore();
  const offer = useOffer();
  const facts = useFresh(
    useCallback(() => readSituationFacts(db, release, offer), [db, release, offer]),
  );
  const { width, height } = useSafeAreaFrame();
  // Without any situation on the device, the page of a part that is still to come shows (SWR-APP-378).
  if (facts.all.length === 0) {
    return <Redirect href={{ pathname: '/soon', params: { part: 'sim' } }} />;
  }
  return (
    <Simulator
      // On a screen that has turned, and with another version, the worlds lie there anew.
      key={`${String(width)} ${String(height)} ${offer}`}
      release={release}
      facts={facts}
      place={place}
    />
  );
}

interface SimulatorProps {
  release: InstalledRelease;
  facts: SituationFacts;
  place: string | undefined;
}

function Simulator({ release, facts, place: opensWith }: SimulatorProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const explainLock = useExplainLock();
  const fit = useFit();
  const still = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = worldLayout(screen, bars, fit, fontScale);
  const { places, all, open, records } = facts;
  const worlds = places.flatMap(({ place, exercises }) =>
    exercises.map((group) => ({ place, group })),
  );
  const indexOf = (exercise: string) =>
    Math.max(
      0,
      worlds.findIndex(({ group }) => group.exercise.id === exercise),
    );

  /** The views that the learner has come through, the one that shows last. */
  const [way, setWay] = useState<readonly Showing[]>(() => [
    places.some(({ place }) => place.id === opensWith) && opensWith !== undefined
      ? { kind: 'place', id: opensWith }
      : { kind: 'all' },
  ]);
  const view = way.at(-1) ?? { kind: 'all' };
  const onWorld = view.kind === 'all' || view.kind === 'exercise';

  const arrival = useArrival();
  const [starts] = useState(() =>
    goesOnWith(
      worlds.map(({ group }) => group),
      records,
    ),
  );
  /** The learner who chose an exercise of a place stays at that place. */
  const partOf = (index: number) => {
    if (view.kind !== 'exercise') return { from: 0, to: worlds.length - 1 };
    const at = (world: (typeof worlds)[number]) => world.place === worlds[index]?.place;
    const from = worlds.findIndex(at);
    return { from, to: from + worlds.filter(at).length - 1 };
  };
  const moving = useWorlds(partOf, starts, reachOf(screen.width), arrival);
  const { values, front, standing, part, there, rests, put, goTo, goIn, comeOut } = moving;
  const [ways] = useState(() => waysOf(screen.width, layout.world));
  const inFront = worlds[front];
  const related = useRelated(release);

  // The small world on the sign of Home flies here and becomes the one in front, and back again.
  const { world, down } = layout;
  const landing = worlds[standing]?.group.face;
  useEffect(
    () =>
      landing &&
      arrival?.lands({
        foot: { x: screen.width / 2, y: down },
        square: { x: 0, y: 0, side: world },
        thing: <WorldOnSign face={landing} width={world} />,
      }),
    [arrival, landing, world, down, screen.width],
  );

  /** Whether the learner is in a round, which lies over the page. */
  const [round, setRound] = useState(false);
  const [shows] = useState(() => native(onWorld ? 1 : 0));
  const placesTable = useRising(view.kind === 'places' ? true : undefined, time.deals);
  const placeTable = useRising(view.kind === 'place' ? view : undefined, time.deals);
  const ofPlace = (id: string | undefined) => places.find(({ place }) => place.id === id);

  function go(to: readonly Showing[]) {
    const { kind } = to.at(-1) ?? { kind: 'all' };
    const world = kind === 'all' || kind === 'exercise';
    setWay(to);
    if (world === onWorld) return;
    afterDrawing(() => {
      move(shows, world ? 1 : 0, still ? 0 : world ? time.back : time.away).start();
    });
  }

  /** From any world to the places. The one that came first is there again when the learner comes back. */
  function toPlaces() {
    const [first = view] = way;
    go([view.kind === 'all' ? { kind: 'all', at: front } : first, { kind: 'places' }]);
  }

  /** The view before this one, or the page that the learner came from. */
  function back() {
    const before = way.slice(0, -1);
    const to = before.at(-1);
    if (to === undefined) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    if (to.kind === 'all' && to.at !== undefined) put(to.at);
    go(before);
  }
  useBack(way.length > 1 ? back : undefined);

  function explain() {
    explainLock({ what: 'situations', target: { pathname: '/simulator' } });
  }

  const practise = (scope: RoundScope, film = false) => {
    router.push({
      pathname: '/simulator/practice',
      params: film ? filmParams(scope) : roundParams(scope),
    });
    setRound(true);
  };
  /** The learner goes into the world in front, whose scene then comes over the page. */
  const goneIn = useRef(false);
  useFocusEffect(
    useCallback(() => {
      setRound(false);
      if (!goneIn.current) return;
      goneIn.current = false;
      comeOut();
    }, [comeOut]),
  );

  function start(film = false) {
    if (!rests || inFront === undefined) return;
    const { group } = inFront;
    if (!group.open) {
      explain();
      return;
    }
    goneIn.current = true;
    goIn(() => {
      practise({ kind: 'exercise', exercise: group.exercise.id }, film);
    });
  }

  // After a round that has finished the exercise in front, the row goes on to the next one that is left.
  const before = useRef(facts);
  const goesOn = useEffectEvent((was: SituationFacts) => {
    if (!onWorld || inFront?.group.done !== true) return undefined;
    const { id } = inFront.group.exercise;
    const then = was.places
      .flatMap(({ exercises }) => exercises)
      .find(({ exercise }) => exercise.id === id);
    if (then?.done !== false) return undefined;
    const count = part.to - part.from + 1;
    const left = Array.from(
      { length: count - 1 },
      (_, step) => part.from + ((front - part.from + 1 + step) % count),
    ).find((index) => worlds[index]?.group.open === true && !worlds[index].group.done);
    if (left === undefined) return undefined;
    return setTimeout(() => {
      goTo(left);
    }, time.rest);
  });
  useEffect(() => {
    const was = before.current;
    before.current = facts;
    if (was === facts) return undefined;
    const timer = goesOn(was);
    return () => {
      clearTimeout(timer);
    };
  }, [facts]);

  /** Whether a round lies over the page, and has covered it: then the phone has only the scene to draw. */
  const focused = useIsFocused();
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!round) return undefined;
    const timer = setTimeout(() => {
      setCovered(true);
    }, time.covered);
    return () => {
      clearTimeout(timer);
      setCovered(false);
    };
  }, [round]);

  /** The place whose accidents its sheet tells of. */
  const [reality, setReality] = useState<PlaceGroup>();

  const top = bars.top + rooms.bar * fit;
  const room = {
    top,
    width: screen.width,
    height: screen.height - top,
    under: bars.bottom + rooms.under * fit,
  };
  const middle = { x: screen.width / 2, y: layout.down };
  const dealtPlace = placeTable.there === undefined ? undefined : ofPlace(placeTable.there.id);
  /** The place that the page shows: on the table, or in the row. */
  const now =
    view.kind === 'place'
      ? ofPlace(view.id)
      : view.kind === 'places'
        ? undefined
        : ofPlace(inFront?.place.id);
  const allSolved = places.reduce((sum, { counts }) => sum + counts.solved, 0);
  const solvedOf = (solved: number, total: number) => t('simulator.stage.ofAll', { solved, total });
  const title =
    now === undefined
      ? { text: t('simulator.stage.places'), language }
      : textIn(now.place.name, language);
  const line =
    now === undefined
      ? solvedOf(allSolved, all.length)
      : solvedOf(now.counts.solved, now.situations.length);

  return (
    <View
      style={[styles.page, { direction }, covered && !focused && styles.covered]}
      testID="simulator"
    >
      {placesTable.there === undefined ? null : (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={view.kind === 'places' ? 'box-none' : 'none'}
        >
          <PlacesTable
            facts={facts}
            unlock={
              open.length === all.length
                ? undefined
                : {
                    title: t('simulator.unlockAll', { number: all.length }),
                    line: t('simulator.freeToTry', { count: open.length }),
                  }
            }
            room={room}
            from={middle}
            shown={placesTable.shown}
            onPlace={({ place }, at: TablePlace) => {
              const from = {
                x: pageMargin * fit + at.x + at.width / 2,
                y: top + at.y + at.height / 2,
              };
              go([...way, { kind: 'place', id: place.id, from }]);
            }}
            onMixed={() => {
              practise({ kind: 'all' });
            }}
            onUnlock={explain}
          />
        </View>
      )}
      {dealtPlace === undefined ? null : (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={view.kind === 'place' ? 'box-none' : 'none'}
        >
          <PlaceTable
            release={release}
            group={dealtPlace}
            room={room}
            from={placeTable.there?.from ?? middle}
            shown={placeTable.shown}
            onExercise={({ exercise }: ExerciseGroup) => {
              put(indexOf(exercise.id));
              go([...way, { kind: 'exercise' }]);
            }}
            onMixed={() => {
              practise({ kind: 'place', place: dealtPlace.place.id });
            }}
            onReality={() => {
              setReality(dealtPlace);
            }}
          />
        </View>
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: shows }]}
        pointerEvents={onWorld ? 'box-none' : 'none'}
        accessibilityElementsHidden={!onWorld}
        importantForAccessibility={onWorld ? 'auto' : 'no-hide-descendants'}
      >
        <ScrollView
          scrollEnabled={layout.height > screen.height + 1}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: layout.height, paddingTop: top }}
        >
          <View style={{ height: layout.stage }}>
            <WorldStage
              worlds={worlds.map(({ group }) => ({
                id: group.exercise.id,
                name: textIn(group.exercise.name, language),
                face: group.face,
                risk: group.risk,
                locked: !group.open,
              }))}
              moving={moving}
              width={screen.width}
              world={layout.world}
              middle={layout.middle}
              stands={arrival?.stands}
              onFront={start}
              onRisk={() => {
                setReality(places.find(({ place }) => place === inFront?.place));
              }}
            />
          </View>
          <View style={{ height: rooms.dots * fit }}>
            <PlaceDots
              places={places.map(({ place, exercises }) => ({
                id: place.id,
                from: worlds.findIndex((world) => world.place === place),
                count: exercises.length,
              }))}
              at={values.at}
              shown={values.words}
              look={look}
            />
          </View>
          <View style={{ height: layout.words + layout.related }}>
            {worlds.slice(there.from, there.to + 1).map(({ group }, index) => (
              <WorldWords
                key={group.exercise.id}
                release={release}
                group={group}
                index={there.from + index}
                inFront={there.from + index === front}
                values={values}
                ways={ways}
                layout={layout}
                waysOf={related.waysOf}
              />
            ))}
          </View>
        </ScrollView>
        <Animated.View
          style={[styles.foot, { opacity: values.words }]}
          pointerEvents={onWorld ? 'box-none' : 'none'}
        >
          <Foot
            look={look}
            on
            label={t(
              inFront?.group.open === false
                ? 'lock.open'
                : inFront?.group.state === 'solved'
                  ? 'simulator.stage.again'
                  : 'simulator.drive',
            )}
            onPress={start}
            quiet={{
              label: t('simulator.page.film'),
              waits: inFront?.group.film !== true,
              onPress: () => {
                start(true);
              },
              testID: 'simulator-film',
            }}
            testID="simulator-start"
          />
        </Animated.View>
      </Animated.View>
      <View style={styles.top} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="simulator"
          title={title}
          line={line}
          onPress={back}
          tools={
            onWorld ? (
              <BarPill
                icon={LayoutGrid}
                label={t('simulator.stage.places')}
                onPress={() => {
                  if (rests) toPlaces();
                }}
                testID="simulator-places"
              />
            ) : undefined
          }
        />
      </View>
      {related.sheet}
      <RealitySheet
        statistics={release.definition.accidents}
        group={reality}
        places={places}
        onClose={() => {
          setReality(undefined);
        }}
        onPractise={({ id }) => {
          practise({ kind: 'place', place: id });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, ...groundOf(look) },
  covered: { opacity: 0 },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  foot: { position: 'absolute', bottom: 0, start: 0, end: 0 },
});
