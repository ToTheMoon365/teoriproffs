// The road to the driving test under the replay (EP-024, WP-128), in the form
// of the simulator's road from world to world (C82): green behind the learner,
// asphalt ahead, and the car before the next drive. Each world is a stage, from
// an empty car park to a slippery road, and a flag stands at the end.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, meaningColours, pageMargin, partSizes } from '../design/tokens';
import { whiteTrack } from '../design/WhiteCard';
import { Flag } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';
import { cardSizes } from '../simulator/NextSituationCard';
import { RoadCar } from '../simulator/RoadCar';
import { curveBetween, farAt, wayAlong, type Passed } from '../simulator/roadOfWorlds';
import { RoadStretch } from '../simulator/RoadStretch';
import { pictureShape, worldIn } from '../simulator/SituationPicture';
import { worldSizes } from '../simulator/WorldStop';

import { DriveCard } from './DriveCard';
import { doneOf, nextPass, standOf, useSketch } from './sketch';
import { stageOf, stages, type Stage } from './stages';
import { StandDots, StandSymbol } from './StandSymbol';

/** What the road goes through: its name, each stage, that of the next drive with its card, and the flag. */
type Row =
  | { readonly kind: 'sign' | 'flag'; readonly id: string }
  | { readonly kind: 'next'; readonly id: string }
  | {
      readonly kind: 'stage';
      readonly id: string;
      readonly stage: Stage;
      readonly side: 'start' | 'end';
    };
interface Box {
  readonly y: number;
  readonly height: number;
  readonly width: number;
}

/** How far the car rolls when it comes in, and the room over the sign at the end, in dp. */
const rolls = 74;
const overEnd = 64;

/** Where the road goes through a row. */
function through(row: Row, { y, height, width }: Box, fit: number, rtl: boolean): Passed {
  const middle = width / 2;
  switch (row.kind) {
    case 'sign':
      return { x: middle, comes: y + height - 40 * fit, goes: y + height - 20 * fit };
    case 'next':
      return { x: middle, comes: y + (cardSizes.over + 110) * fit, goes: y + height - 24 * fit };
    case 'flag': {
      const under = y + (overEnd + 24) * fit;
      return { x: middle, comes: under, goes: under };
    }
    case 'stage': {
      const { wide: across, side } = worldSizes;
      const from = (side + across / 2) * fit;
      const down = y + height / 2 + (across / pictureShape) * (worldIn.middle - 0.5) * fit;
      return { x: (row.side === 'start') === rtl ? width - from : from, comes: down, goes: down };
    }
  }
}

export function StagesRoad({
  onDrive,
  onStage,
}: {
  onDrive: () => void;
  onStage: (stage: Stage) => void;
}) {
  const fit = useFit();
  const rtl = useLanguage().direction === 'rtl';
  const still = useReducedMotion();
  const now = useSketch();
  const pass = nextPass(now);
  const current = stageOf(pass.moment);
  const at = stages.indexOf(current);
  const rows: readonly Row[] = [
    { kind: 'sign', id: 'sign' },
    ...stages.map((stage, index): Row =>
      stage === current
        ? { kind: 'next', id: 'next' }
        : { kind: 'stage', id: stage.id, stage, side: index % 2 === 0 ? 'start' : 'end' },
    ),
    { kind: 'flag', id: 'flag' },
  ];

  const [boxes, setBoxes] = useState<Readonly<Partial<Record<string, Box>>>>({});
  const measure =
    (id: string) =>
    ({ nativeEvent: { layout } }: LayoutChangeEvent): void => {
      // Under another page it may have no size for a while.
      if (layout.width === 0) return;
      const { y, height, width } = layout;
      setBoxes((before) => ({ ...before, [id]: { y, height, width } }));
    };

  const passed = rows.flatMap((row) => {
    const box = boxes[row.id];
    return box === undefined ? [] : [through(row, box, fit, rtl)];
  });
  const isLaid = passed.length === rows.length;
  const curves = passed.flatMap((to, index) => {
    const from = passed[index - 1];
    return from === undefined ? [] : [curveBetween(from, to)];
  });
  const way = wayAlong(curves);
  const card = boxes.next;
  const stands =
    isLaid && card !== undefined ? farAt(way, card.y + (cardSizes.over - 30) * fit) : undefined;

  const far = useSharedValue(0);
  useEffect(() => {
    if (stands === undefined) return;
    if (still) {
      far.set(stands);
      return;
    }
    far.set(Math.max(0, stands - rolls * fit));
    far.set(
      withDelay(260, withTiming(stands, { duration: 1_250, easing: Easing.out(Easing.cubic) })),
    );
  }, [far, stands, still, fit]);

  return (
    <View testID="stages-road">
      {isLaid ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {curves.map((curve, index) => {
            const from = farAt(way, curve[0][1]);
            return (
              <RoadStretch
                key={rows[index + 1]?.id}
                curve={curve}
                from={from}
                long={farAt(way, curve[3][1]) - from}
                // The road to the next drive turns green behind the car.
                driven={index <= at}
                comes={index === at}
                far={far}
                testID={`road-to-${rows[index + 1]?.id ?? ''}`}
              />
            );
          })}
          <RoadCar way={way} far={far} />
        </View>
      ) : null}
      {rows.map((row) => (
        <View key={row.id} onLayout={measure(row.id)}>
          {row.kind === 'sign' ? (
            <RoadSign />
          ) : row.kind === 'next' ? (
            <DriveCard
              pass={pass}
              onPress={onDrive}
              onStage={() => {
                onStage(current);
              }}
            />
          ) : row.kind === 'stage' ? (
            <StageStop
              stage={row.stage}
              side={row.side}
              onPress={() => {
                onStage(row.stage);
              }}
            />
          ) : (
            <RoadFlag />
          )}
        </View>
      ))}
    </View>
  );
}

/** Where the road begins: how many of all the moments the learner drives alone. */
function RoadSign() {
  const { t } = useTranslation();
  const fit = useFit();
  const now = useSketch();
  const moments = stages.flatMap((stage) => [...stage.moments]);
  const counts = { done: doneOf(now, moments), all: moments.length };
  return (
    <View
      accessible
      accessibilityLabel={`${t('driving.road.title')}. ${t('driving.road.alone', counts)}`}
      style={[
        styles.sign,
        {
          marginHorizontal: (pageMargin - 4) * fit,
          borderRadius: 20 * fit,
          paddingVertical: 13 * fit,
          paddingHorizontal: 18 * fit,
        },
      ]}
      testID="road-sign"
    >
      <View style={styles.top}>
        <AppText style={styles.name}>{t('driving.road.title')}</AppText>
        <AppText style={styles.line}>{t('driving.road.count', counts)}</AppText>
      </View>
      <View style={[styles.track, { height: 8 * fit, borderRadius: 4 * fit, marginTop: 6 * fit }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${String(Math.round((100 * counts.done) / counts.all))}%`,
              borderRadius: 4 * fit,
            },
          ]}
        />
      </View>
    </View>
  );
}

/** A stage beside the road: its small world, its name, a symbol for each moment, and how many are done. */
function StageStop({
  stage: { id, picture, moments },
  side,
  onPress,
}: {
  stage: Stage;
  side: 'start' | 'end';
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const now = useSketch();
  const done = doneOf(now, moments);
  const begun = moments.some((moment) => standOf(now, moment) !== 'new');
  const isFirst = side === 'start';
  const wide = worldSizes.wide * fit;
  const high = wide / pictureShape;
  const name = t(`driving.stages.${id}.name`);
  const count = t('driving.road.count', { done, all: moments.length });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count}`}
      onPress={onPress}
      style={[
        styles.stop,
        isFirst ? null : styles.turned,
        {
          minHeight: high + 2 * worldSizes.room * fit,
          paddingStart: (isFirst ? worldSizes.side : pageMargin) * fit,
          paddingEnd: (isFirst ? pageMargin : worldSizes.side) * fit,
          gap: 10 * fit,
        },
      ]}
      testID={`stage-${id}`}
    >
      {({ pressed }) => (
        <>
          <View style={pressed && styles.pressed}>
            <Image
              source={picture}
              resizeMode="contain"
              fadeDuration={0}
              accessibilityIgnoresInvertColors
              accessible={false}
              style={{ width: wide, height: high }}
            />
            {begun ? (
              <View
                style={[
                  styles.corner,
                  { top: worldIn.top * high + 4 * fit },
                  isFirst ? { start: 22 * fit } : { end: 48 * fit },
                ]}
              >
                <StandSymbol stand={done === moments.length ? 'done' : 'reminded'} size={26} />
              </View>
            ) : null}
          </View>
          <View style={styles.words}>
            <AppText style={styles.name}>{name}</AppText>
            <View style={{ marginTop: 7 * fit }}>
              <StandDots
                stands={moments.map((moment) => standOf(now, moment))}
                testID={`stage-${id}-dots`}
              />
            </View>
            <AppText style={[styles.line, { marginTop: 5 * fit }]}>{count}</AppText>
          </View>
        </>
      )}
    </Pressable>
  );
}

/** The end of the road, which goes under a sign as it began: the driving test. */
function RoadFlag() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ paddingTop: overEnd * fit }}>
      <View
        style={[
          styles.sign,
          styles.end,
          {
            borderRadius: 20 * fit,
            paddingVertical: 13 * fit,
            paddingStart: 16 * fit,
            paddingEnd: 20 * fit,
            gap: 10 * fit,
          },
        ]}
        testID="road-flag"
      >
        <Svg width={26 * fit} height={30 * fit} viewBox="0 0 26 30">
          <Flag id="finish" x={4} top={3} bottom={28} scale={1.25} square={3.75} pole={2} />
        </Svg>
        <AppText style={styles.name}>{t('driving.road.end')}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sign: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.1)',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  track: {
    overflow: 'hidden',
    backgroundColor: whiteTrack,
  },
  fill: {
    height: '100%',
    backgroundColor: meaningColours.good.mark,
  },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  turned: {
    flexDirection: 'row-reverse',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  corner: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.18)',
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: partSizes.lesson,
    lineHeight: 24,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  end: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
  },
});
