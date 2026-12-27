// The road of S34 (C82, D-224), which the learner follows down the page: from
// place to place and from world to world, asphalt ahead and green where the
// learner has practised. The exercise of the next situation has a card, and
// before it stands the learner's car. When the next one has changed since the
// learner was here, the car drives there and the page goes along (SWR-APP-475).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import {
  Easing,
  scrollTo,
  useAnimatedReaction,
  useDerivedValue,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withDelay,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';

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

/** The road as it is laid out: where each row stands, its curves, and how far along it the car stands before each exercise. */
interface Laid {
  readonly top: number;
  readonly way: CarWay;
  readonly curves: readonly { readonly curve: Curve; readonly from: number; readonly to: number }[];
  readonly boxes: ReadonlyMap<string, Box>;
  readonly stands: ReadonlyMap<string, number>;
  /** The exercises in which the learner has practised. */
  readonly begun: ReadonlySet<string>;
  readonly next: string;
}

/** A drive of the car, with which the page goes along. */
interface Trip {
  readonly from: number;
  readonly to: number;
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
  const { laid, measure } = useLaidRoad(rows, fit, rtl);
  const { far, turns } = useCar(laid, { page, offset, touched, still, fit });
  const { way, curves = [], boxes, top = 0, begun = none } = laid ?? {};

  return (
    <View onLayout={measure('road')} testID="simulator-road">
      {way === undefined ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          pointerEvents="none"
        >
          {curves.map(({ curve, from, to }, index) => {
            // On its way under the card of a place it goes to the first exercise there.
            const goal = rows.slice(index + 1).find(({ kind }) => kind !== 'place');
            const driven = goal !== undefined && begun.has(goal.id);
            return (
              <RoadStretch
                key={rows[index + 1]?.id}
                curve={curve}
                from={from}
                long={to - from}
                driven={driven}
                comes={driven ? turns.has(goal.id) : goal?.kind === 'next'}
                far={far}
              />
            );
          })}
          <RoadCar way={way} far={far} />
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

/** Lays the road through the rows once all of them have their places, and again when one of them has moved. */
function useLaidRoad(rows: readonly Row[], fit: number, rtl: boolean) {
  const [laid, setLaid] = useState<Laid>();
  const found = useRef(new Map<string, Box & { readonly width: number }>());
  const waits = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      if (waits.current !== undefined) cancelAnimationFrame(waits.current);
    },
    [],
  );

  function lay() {
    waits.current = undefined;
    const road = found.current.get('road');
    const boxes = new Map<string, Box>();
    for (const { id } of rows) {
      const box = found.current.get(id);
      if (box !== undefined) boxes.set(id, box);
    }
    const next = rows.find(({ kind }) => kind === 'next');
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
    setLaid({
      top: road.y,
      way,
      curves: curves.map((curve) => ({
        curve,
        from: farAt(way, curve[0][1]),
        to: farAt(way, curve[3][1]),
      })),
      boxes,
      stands,
      begun: new Set(
        rows.flatMap((row) =>
          (row.kind === 'next' || row.kind === 'world') && row.group.state !== 'new'
            ? [row.id]
            : [],
        ),
      ),
      next: next.id,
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

/** The car, which stands before the next exercise. It drives there from the one where it stood before, and the page goes along. */
function useCar(
  laid: Laid | undefined,
  {
    page,
    offset,
    touched,
    still,
    fit,
  }: {
    page: AnimatedRef<Animated.ScrollView>;
    offset: SharedValue<number>;
    touched: SharedValue<boolean>;
    still: boolean;
    fit: number;
  },
) {
  const far = useSharedValue(0);
  /** Where the car stood before, and in which exercises the learner had practised then. */
  const stood = useRef<Pick<Laid, 'next' | 'begun'> | undefined>(undefined);
  /** The exercises that the learner has begun since then, to which the road turns green behind the car. */
  const [turns, setTurns] = useState(none);
  /** What the page goes along with: the trip, and where the page was when it began. */
  const along = useSharedValue<(Trip & { readonly page: number }) | null>(null);

  useEffect(() => {
    if (laid === undefined) return;
    const { way, stands, next, top, begun } = laid;
    const to = stands.get(next) ?? 0;
    const { next: before, begun: had = none } = stood.current ?? {};
    stood.current = { next, begun };
    if (before === next) {
      far.set(to);
      return;
    }
    const from = before === undefined ? undefined : stands.get(before);
    const goal = Math.max(0, top + placeOn(way, to).y - lead * fit);
    const isFirst = stands.keys().next().value === next;
    if (still || from === undefined || from > to) {
      // Whoever comes here first sees the page from its top.
      if (before !== undefined || !isFirst) {
        page.current?.scrollTo({ y: goal, animated: before !== undefined && !still });
      }
      far.set(still ? to : Math.max(0, to - rolls * fit));
      if (!still) {
        far.set(
          withDelay(260, withTiming(to, { duration: 1_250, easing: Easing.out(Easing.cubic) })),
        );
      }
      return;
    }
    const isPassed = (id: string): boolean => (stands.get(id) ?? 0) >= from;
    setTurns(new Set([...begun].filter((id) => !had.has(id) && isPassed(id) && id !== before)));
    touched.set(false);
    far.set(from);
    along.set({ from, to, page: -1 });
    const duration = Math.min(5_600, Math.max(1_500, (to - from) * 2.1));
    far.set(withDelay(520, withTiming(to, { duration, easing: Easing.inOut(Easing.quad) })));
  }, [laid, page, touched, still, fit, far, along]);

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
  return { far, turns };
}
