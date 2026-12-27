// The road of S34 (C82, D-224), which the learner follows down the page: from
// place to place and from world to world, asphalt ahead and green where the
// learner has practised. The exercise of the next situation has a card, and
// before it stands the learner's car. When the next one has changed since the
// learner was here, the car drives there and the page goes along (SWR-APP-475).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  scrollTo,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withDelay,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';

import { useFit } from '../design/fit';
import type { Curve } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';

import { cardSizes, NextSituationCard } from './NextSituationCard';
import { PlaceSign } from './PlaceSign';
import { RoadCar } from './RoadCar';
import { RoadEnd } from './RoadEnd';
import { curveBetween, farAt, placeOn, wayAlong, type CarWay, type Passed } from './roadOfWorlds';
import { RoadStretch } from './RoadStretch';
import type { ExerciseGroup, NextSituation, PlaceGroup, SituationFacts } from './situationFacts';
import { pictureShape, worldIn } from './SituationPicture';
import { WorldStop, worldSizes, type Side } from './WorldStop';

/** A row of the page that the road goes through. */
type Row =
  | { readonly kind: 'place'; readonly id: string; readonly group: PlaceGroup }
  | {
      readonly kind: 'world' | 'next';
      readonly id: string;
      readonly group: ExerciseGroup;
      readonly side: Side;
    }
  | { readonly kind: 'end'; readonly id: string };

/** The room over the card of a place, over the first one and between the card and what follows, in dp. */
const room = { first: 16, place: 30 } as const;
/** How far under the top of the screen the car stands when the page has gone to it, in dp. */
const lead = 128;
/** How far the car rolls when it comes in, in dp. */
const rolls = 74;

interface Box {
  readonly y: number;
  readonly height: number;
}

/** The road as it is laid out: where each row stands, its curves, and what the car does on it. */
interface Laid {
  readonly top: number;
  readonly way: CarWay;
  readonly curves: readonly { readonly curve: Curve; readonly from: number; readonly to: number }[];
  readonly boxes: ReadonlyMap<string, Box>;
  readonly next: string;
  readonly trip: Trip;
}

/** What the learner has seen of the road: before which exercise the car stood, and which ones were begun. */
interface Seen {
  readonly next: string;
  readonly begun: ReadonlySet<string>;
}

interface Trip {
  /**
   * What the car does when the road is laid. It stands where it stood, or it
   * drives on from there with the page. Otherwise it rolls in to where it stands
   * now: at the top of the page before the first exercise (begins), further down,
   * where the page opens (opens), or further up, to which the page goes (returns).
   */
  readonly kind: 'stands' | 'drives' | 'begins' | 'opens' | 'returns';
  /** From where and to where it goes, in dp along its way. */
  readonly from: number;
  readonly to: number;
  /** The exercises that the learner has begun since then, to which the road turns green behind the car. */
  readonly turns: ReadonlySet<string>;
}
const none: ReadonlySet<string> = new Set();

function rowsOf({ places, coming }: SituationFacts, next: NextSituation): Row[] {
  let number = 0;
  const rows = places.flatMap((group): Row[] => [
    { kind: 'place', id: `place ${group.place.id}`, group },
    ...group.exercises.map((exercise): Row => {
      const { id } = exercise.exercise;
      number += 1;
      return {
        kind: id === next.situation.exercise ? 'next' : 'world',
        id,
        group: exercise,
        side: number % 2 === 1 ? 'start' : 'end',
      };
    }),
  ]);
  return coming.length === 0 ? rows : [...rows, { kind: 'end', id: 'the end' }];
}

/** What the car does, when it stands so far along the road before each exercise. */
function tripOf(
  stands: ReadonlyMap<string, number>,
  { next, begun }: Seen,
  before: Seen | undefined,
  still: boolean,
  fit: number,
): Trip {
  const to = stands.get(next) ?? 0;
  if (before?.next === next) return { kind: 'stands', from: to, to, turns: none };
  const from = before === undefined ? undefined : stands.get(before.next);
  if (!still && before !== undefined && from !== undefined && from <= to) {
    const isPassed = (id: string): boolean => id !== before.next && (stands.get(id) ?? 0) >= from;
    const turns = [...begun].filter((id) => !before.begun.has(id) && isPassed(id));
    return { kind: 'drives', from, to, turns: new Set(turns) };
  }
  const isFirst = before === undefined && stands.keys().next().value === next;
  const kind = isFirst ? 'begins' : before === undefined || still ? 'opens' : 'returns';
  return { kind, from: still ? to : Math.max(0, to - rolls * fit), to, turns: none };
}

/** Where the road goes through a row. */
function through(row: Row, { y, height }: Box, wide: number, fit: number, rtl: boolean): Passed {
  const middle = wide / 2;
  switch (row.kind) {
    case 'place':
      return { x: middle, comes: y + height - 40 * fit, goes: y + height - 20 * fit };
    case 'next':
      return { x: middle, comes: y + (cardSizes.over + 110) * fit, goes: y + height - 24 * fit };
    case 'end':
      return { x: middle, comes: y + 118 * fit, goes: y + 118 * fit };
    case 'world': {
      const { wide: across, side } = worldSizes;
      const from = (side + across / 2) * fit;
      const down = y + height / 2 + (across / pictureShape) * (worldIn.middle - 0.5) * fit;
      return { x: (row.side === 'start') === rtl ? wide - from : from, comes: down, goes: down };
    }
  }
}

export function WorldsRoad({
  facts,
  next,
  page,
  high,
  touched,
  onStart,
  onPlace,
  onExercise,
  onFilm,
}: {
  facts: SituationFacts;
  next: NextSituation;
  /** The scroll view that the road stands in, and how high it is, in dp. */
  page: AnimatedRef<Animated.ScrollView>;
  high: SharedValue<number>;
  /** Whether the learner has taken hold of the page, which then goes along with the car no more. */
  touched: SharedValue<boolean>;
  onStart: () => void;
  onPlace: (place: PlaceGroup) => void;
  onExercise: (exercise: ExerciseGroup) => void;
  onFilm: (exercise: ExerciseGroup) => void;
}) {
  const fit = useFit();
  const rtl = useLanguage().direction === 'rtl';
  const still = useReducedMotion();
  const offset = useScrollOffset(page);
  const rows = rowsOf(facts, next);
  const { laid, measure } = useLaidRoad(rows, { fit, rtl, still });
  const { way, curves = [], boxes, top = 0, trip } = laid ?? {};
  // Until the rows have their new places after a round, the road of before does not lie under them.
  const lies =
    laid?.next === next.situation.exercise && rows.every(({ id }) => boxes?.has(id) === true);
  const { far, shown } = useCar(laid, lies, { page, offset, touched, fit });
  const shows = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <View onLayout={measure('road')} testID="simulator-road">
      {way === undefined ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.road, !lies && styles.unseen]}
          pointerEvents="none"
        >
          <Animated.View style={[styles.road, shows]}>
            {curves.map(({ curve, from, to }, index) => {
              // On its way under the card of a place it goes to the first exercise there.
              const goal = rows.slice(index + 1).find(({ kind }) => kind !== 'place');
              const driven = goal !== undefined && isBegun(goal);
              return (
                <RoadStretch
                  key={rows[index + 1]?.id}
                  curve={curve}
                  from={from}
                  long={to - from}
                  driven={driven}
                  comes={driven ? trip?.turns.has(goal.id) === true : goal?.kind === 'next'}
                  far={far}
                  testID={`road-to-${rows[index + 1]?.id ?? ''}`}
                />
              );
            })}
            <RoadCar way={way} far={far} />
          </Animated.View>
        </View>
      )}
      {rows.map((row, index) => {
        const box = boxes?.get(row.id);
        const middle = box === undefined ? undefined : top + box.y + box.height / 2;
        return (
          <RoadRow
            key={row.id}
            middle={still ? undefined : middle}
            offset={offset}
            high={high}
            over={row.kind === 'place' ? (index === 0 ? room.first : room.place) * fit : 0}
            onLayout={measure(row.id)}
          >
            {(off) =>
              row.kind === 'place' ? (
                <PlaceSign
                  group={row.group}
                  onPress={() => {
                    onPlace(row.group);
                  }}
                />
              ) : row.kind === 'end' ? (
                <RoadEnd coming={facts.coming} off={off} />
              ) : row.kind === 'next' ? (
                <NextSituationCard
                  next={next}
                  group={row.group}
                  onPress={onStart}
                  onFilm={() => {
                    onFilm(row.group);
                  }}
                />
              ) : (
                <WorldStop
                  group={row.group}
                  side={row.side}
                  off={off}
                  onPress={() => {
                    onExercise(row.group);
                  }}
                  onFilm={() => {
                    onFilm(row.group);
                  }}
                />
              )
            }
          </RoadRow>
        );
      })}
    </View>
  );
}

/** A row of the road, which knows how far from the middle of the screen it is. */
function RoadRow({
  middle,
  offset,
  high,
  over,
  onLayout,
  children,
}: {
  /** Where its middle is on the page, or undefined while nothing moves. */
  middle: number | undefined;
  offset: SharedValue<number>;
  high: SharedValue<number>;
  over: number;
  onLayout: (event: LayoutChangeEvent) => void;
  children: (off: SharedValue<number>) => ReactNode;
}) {
  const off = useDerivedValue(() => {
    const seen = high.get();
    if (middle === undefined || seen === 0) return 0;
    return Math.min(1, Math.max(-1, (offset.get() + seen / 2 - middle) / seen));
  });
  return (
    <View onLayout={onLayout} style={{ paddingTop: over }}>
      {children(off)}
    </View>
  );
}

/** Whether a row is an exercise in which the learner has practised. */
const isBegun = (row: Row): boolean =>
  (row.kind === 'next' || row.kind === 'world') && row.group.state !== 'new';

/** Lays the road through the rows once all of them have their places, and again when one of them has moved. */
function useLaidRoad(
  rows: readonly Row[],
  { fit, rtl, still }: { fit: number; rtl: boolean; still: boolean },
) {
  const [laid, setLaid] = useState<Laid>();
  const found = useRef(new Map<string, Box & { readonly width: number }>());
  const waits = useRef<number | undefined>(undefined);
  const seen = useRef<Seen | undefined>(undefined);
  useEffect(
    () => () => {
      if (waits.current !== undefined) cancelAnimationFrame(waits.current);
    },
    [],
  );
  const begun = rows.filter(isBegun).map(({ id }) => id);
  const next = rows.find(({ kind }) => kind === 'next')?.id;
  useEffect(() => {
    // What the learner practises away from the car is green at once.
    if (next !== undefined && seen.current?.next === next) {
      seen.current = { next, begun: new Set(begun) };
    }
  });

  function lay() {
    waits.current = undefined;
    const road = found.current.get('road');
    const boxes = new Map<string, Box>();
    for (const { id } of rows) {
      const box = found.current.get(id);
      if (box !== undefined) boxes.set(id, box);
    }
    if (road === undefined || next === undefined || boxes.size < rows.length) return;
    const passed = rows.map((row) => through(row, boxes.get(row.id) ?? road, road.width, fit, rtl));
    const curves = passed.flatMap((to, index) => {
      const from = passed[index - 1];
      return from === undefined ? [] : [curveBetween(from, to)];
    });
    const way = wayAlong(curves);
    const stands = new Map<string, number>();
    for (const { id, kind } of rows) {
      const y = boxes.get(id)?.y ?? 0;
      if (kind === 'next' || kind === 'world') {
        stands.set(id, farAt(way, y + (kind === 'next' ? cardSizes.over - 30 : 4) * fit));
      }
    }
    const now = { next, begun: new Set(begun) };
    const trip = tripOf(stands, now, seen.current, still, fit);
    seen.current = now;
    setLaid({
      top: road.y,
      way,
      curves: curves.map((curve) => ({
        curve,
        from: farAt(way, curve[0][1]),
        to: farAt(way, curve[3][1]),
      })),
      boxes,
      next,
      trip,
    });
  }

  /** Takes the place of a row. All of them come at once, and the road is laid when the last one has. */
  function measure(id: string) {
    return ({ nativeEvent: { layout } }: LayoutChangeEvent): void => {
      // Under another page it may have no size for a while.
      if (layout.width === 0) return;
      found.current.set(id, layout);
      if (waits.current !== undefined) cancelAnimationFrame(waits.current);
      waits.current = requestAnimationFrame(lay);
    };
  }
  return { laid, measure };
}

/**
 * How far along the road the car is, which goes as its trip says, and the page
 * goes along when it drives on. The road shows once the car stands on it.
 */
function useCar(
  laid: Laid | undefined,
  lies: boolean,
  {
    page,
    offset,
    touched,
    fit,
  }: {
    page: AnimatedRef<Animated.ScrollView>;
    offset: SharedValue<number>;
    touched: SharedValue<boolean>;
    fit: number;
  },
): { readonly far: SharedValue<number>; readonly shown: SharedValue<number> } {
  const far = useSharedValue(0);
  const shown = useSharedValue(0);
  /** What the page goes along with: the trip, and where the page was when it began. */
  const along = useSharedValue<{
    readonly from: number;
    readonly to: number;
    readonly page: number;
  } | null>(null);

  useEffect(() => {
    if (!lies) shown.set(0);
  }, [lies, shown]);
  useEffect(() => {
    if (laid === undefined) return;
    const { way, top, trip } = laid;
    const { kind, from, to } = trip;
    far.set(from);
    shown.set(withTiming(1, { duration: 180 }));
    along.set(null);
    if (kind === 'opens' || kind === 'returns') {
      const goal = Math.max(0, top + placeOn(way, to).y - lead * fit);
      page.current?.scrollTo({ y: goal, animated: kind === 'returns' });
    }
    if (kind === 'drives') {
      touched.set(false);
      along.set({ from, to, page: -1 });
      const duration = Math.min(5_600, Math.max(1_500, (to - from) * 2.1));
      far.set(withDelay(520, withTiming(to, { duration, easing: Easing.inOut(Easing.quad) })));
    } else if (from !== to) {
      far.set(
        withDelay(260, withTiming(to, { duration: 1_250, easing: Easing.out(Easing.cubic) })),
      );
    }
  }, [laid, page, touched, fit, far, shown, along]);

  const { way, top = 0 } = laid ?? {};
  useAnimatedReaction(
    () => far.get(),
    (now) => {
      const goes = along.get();
      if (goes === null || way === undefined) return;
      if (touched.get()) {
        along.set(null);
        return;
      }
      const began = goes.page < 0 ? offset.get() : goes.page;
      if (goes.page < 0) along.set({ ...goes, page: began });
      const share = (now - goes.from) / Math.max(1, goes.to - goes.from);
      const soft = Math.min(1, share / 0.3);
      const goal = Math.max(0, top + placeOn(way, now).y - lead * fit);
      scrollTo(page, 0, began + (goal - began) * soft * soft * (3 - 2 * soft), false);
      if (share >= 1) along.set(null);
    },
  );
  return { far, shown };
}

const styles = StyleSheet.create({
  road: {
    ...StyleSheet.absoluteFill,
  },
  unseen: {
    opacity: 0,
  },
});
