// The drives on the door of Övningskörning (S35, WP-258), in one long row. The
// newest one lies in front, large on its round map, with the places that it met
// around it, and a finger draws the one before it forward. Only the drives near
// the front are there at all.
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { useFit } from '../../../design/fit';
import { Pressable } from '../../../design/Pressable';
import { waysOf, type InFrontWays } from '../../../part/inFrontWays';
import { unseen } from '../../../part/motion';
import { RowList } from '../../../part/RowList';
import type { InFrontMoves, InFrontValues } from '../../../part/useInFront';
import { mapKey } from '../DrawsMaps';
import { Globe } from '../Globe';
import { Lens } from '../Lens';
import type { Result } from '../results';
import type { Met } from '../signs';

import type { DriveToSee } from './drivesToSee';

/** The width of the map at which the pictures of the places round it have their sizes, in dp. */
const mapWide = 244;
/** Where the pictures stand, by their middle in hundredths of the map, and how wide each is, in dp. */
const around = [
  { x: -3, y: 30, size: 92 },
  { x: 92, y: 7, size: 78 },
  { x: 86, y: 93, size: 74 },
  { x: 30, y: -5, size: 64 },
  { x: 4, y: 84, size: 58 },
] as const;
/** Which places stand there, those that say most of a drive first. */
const telling: readonly Met[] = [
  ...(['ring', 'ringTwo', 'joins', 'signals', 'rightHand', 'walkers', 'left', 'giveWay'] as const),
  'changesLane',
  ...(['tRight', 'stop', 'rail', 'leaves', 'right', 'ringSmall', 'cyclists', 'mainRoad'] as const),
  ...(['motorwayEnds', 'motorway', 'hump', 'busStop', 'park', 'camera'] as const),
];
/** The room round a map for its shadow, and round the map for the pictures of its places, in dp at a fit of 1. Android keeps a picture of each, which is all that moves. */
const air = { shadow: 44, places: 62 } as const;
/** How much larger the map in front gets as its page opens. */
const nearer = 1.45;

interface DriveStageProps {
  drives: readonly DriveToSee[];
  moving: InFrontMoves;
  /** The maps that have been drawn just now, by mapKey. */
  drawn: ReadonlyMap<string, string>;
  /** The width of the page, that of the map in front, and how far down on the stage its middle is, in dp. */
  width: number;
  map: number;
  middle: number;
  /** How far up the map goes as its page opens, whose own map stands there, in dp. */
  rises: number;
  onFront: () => void;
}

export function DriveStage({
  drives,
  moving,
  drawn,
  width,
  map,
  middle,
  rises,
  onFront,
}: DriveStageProps) {
  const { t } = useTranslation();
  const { finger, values, front, there, rests, goTo } = moving;
  const [begins] = useState(front);
  const [ways] = useState(() => waysOf(width, map));
  const side = (width - 0.9 * map) / 2;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.at,
          {
            left: width / 2,
            top: middle,
            opacity: values.all,
            transform: [
              {
                translateY: values.near.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -rises],
                }),
              },
              {
                scale: values.near.interpolate({ inputRange: [0, 1], outputRange: [1, nearer] }),
              },
            ],
          },
        ]}
      >
        {drives.slice(there.from, there.to + 1).map((drive, place) => {
          const index = there.from + place;
          return (
            <DriveInRow
              key={drive.id}
              drive={drive}
              drawn={drawn.get(mapKey(drive.id, 'round'))}
              index={index}
              inFront={index === front}
              values={values}
              ways={ways}
              map={map}
            />
          );
        })}
      </Animated.View>
      <RowList row={moving} front={begins} />
      <GestureDetector gesture={finger}>
        <View style={[StyleSheet.absoluteFill, styles.row]} testID="drives-row">
          {/* Screen readers have the row under it. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={onFront}
            style={[styles.at, { left: side, right: side, top: 0, bottom: 0 }]}
            testID="drive-in-front"
          />
          {([-1, 1] as const).map((by) => {
            const beside = drives[front + by];
            return beside === undefined ? null : (
              <Pressable
                key={by}
                accessibilityRole="button"
                accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${beside.name}`}
                onPress={() => {
                  if (rests) goTo(front + by);
                }}
                style={[
                  styles.at,
                  { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width: side },
                ]}
                testID={by < 0 ? 'drive-previous' : 'drive-next'}
              />
            );
          })}
        </View>
      </GestureDetector>
    </View>
  );
}

interface DriveInRowProps {
  drive: DriveToSee;
  drawn: string | undefined;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  map: number;
}

/** One drive of the row, as large and as far away as the row says. */
const DriveInRow = memo(function DriveInRow({
  drive,
  drawn,
  index,
  inFront,
  values: { at, others, words },
  ways,
  map,
}: DriveInRowProps) {
  const fit = useFit();
  const far = Animated.subtract(index, at);
  const isFront = far.interpolate(ways.front);
  const [edge, places] = [air.shadow * fit, air.places * fit];
  return (
    <Animated.View
      style={[
        styles.at,
        {
          left: -map / 2,
          top: -map / 2,
          width: map,
          height: map,
          opacity: Animated.multiply(
            far.interpolate(ways.shown),
            Animated.add(others, Animated.multiply(isFront, Animated.subtract(1, others))),
          ),
          // The one in front lies over the others. Two change places where both are as small.
          zIndex: inFront ? 1 : 0,
          transform: [
            {
              translateX: Animated.add(
                far.interpolate(ways.x),
                Animated.multiply(far.interpolate(ways.out), Animated.subtract(1, others)),
              ),
            },
            { translateY: far.interpolate(ways.y) },
            { scale: far.interpolate(ways.size) },
          ],
        },
      ]}
    >
      <View
        renderToHardwareTextureAndroid
        style={[styles.at, { left: -edge, top: -edge, padding: edge }]}
      >
        <View style={[styles.shadow, { borderRadius: map / 2 }]}>
          <Globe drive={drive} result={drive.result} drawn={drawn} place="round" side={map} />
        </View>
      </View>
      <Animated.View
        renderToHardwareTextureAndroid
        style={[
          styles.at,
          {
            left: -places,
            top: -places,
            width: map + 2 * places,
            height: map + 2 * places,
            padding: places,
            opacity: Animated.add(
              unseen,
              Animated.multiply(Animated.multiply(far.interpolate(ways.words), words), 1 - unseen),
            ),
          },
        ]}
      >
        <PlacesOf result={drive.result} map={map} />
      </Animated.View>
    </Animated.View>
  );
});

/** The places that a drive met, round its map. They tell without a word what the drive was. */
const PlacesOf = memo(function PlacesOf({
  result,
  map,
}: {
  result: Result | undefined;
  map: number;
}) {
  const fit = useFit();
  const larger = map / (mapWide * fit);
  const kinds = new Set(result?.moments.map(({ kind }) => kind));
  const met = telling.filter((kind) => kinds.has(kind));
  return (
    <View style={{ width: map, height: map }}>
      {around.map(({ x, y, size }, i) => {
        const kind = met[i];
        const half = ((size * larger) / 2 + 3) * fit;
        return kind === undefined ? null : (
          <View
            key={kind}
            style={[styles.at, { left: (x * map) / 100 - half, top: (y * map) / 100 - half }]}
          >
            <Lens met={kind} size={size * larger} />
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  // The drive before this one lies to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  shadow: { boxShadow: '0 14px 26px rgba(30, 42, 59, 0.2)' },
});
