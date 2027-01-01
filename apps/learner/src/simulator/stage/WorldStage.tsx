// The worlds of the exercises on Simulator (S34, WP-258), in one long row. One
// of them lies in front, large and clear, and it is the one to drive. A finger
// draws the next one forward, and a tap on the faint one at the side does too.
// Only the worlds near the front are there at all.
import type { RiskGrade } from '@teoriproffs/core';
import type { StoredSituation } from '@teoriproffs/local-store';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import type { ShownText } from '../../i18n/contentText';
import { waysOf, type InFrontWays } from '../../part/inFrontWays';
import { RowList } from '../../part/RowList';
import type { InFrontMoves, InFrontValues } from '../../part/useInFront';
import { RiskSign, riskHigh } from '../RiskMark';
import { pictureShape, SituationPicture, worldIn } from '../SituationPicture';

/** How much shows of a world that comes with Hela vägen. */
const pale = 0.55;
/** How many times as large a world gets as the learner goes into it. */
const near = { inputRange: [0, 1], outputRange: [1, 1.6] };

interface ShownWorld {
  id: string;
  name: ShownText;
  /** The situation whose picture it is. */
  face: StoredSituation;
  /** How dangerous it is what its exercise is about. */
  risk: RiskGrade | undefined;
  locked: boolean;
}

interface WorldStageProps {
  worlds: readonly ShownWorld[];
  moving: InFrontMoves;
  /** The width of the page, that of the world in front, and how far down on the stage its middle is, in dp. */
  width: number;
  world: number;
  middle: number;
  /** How much shows of the world that flies here from Home, which is out of sight on its way. */
  stands: Animated.AnimatedInterpolation<number> | undefined;
  /** A tap on the world in front, and on the sign of its risk. */
  onFront: () => void;
  onRisk: () => void;
}

export function WorldStage({
  worlds,
  moving,
  width,
  world,
  middle,
  stands,
  onFront,
  onRisk,
}: WorldStageProps) {
  const fit = useFit();
  const { finger, values, front, standing, there, rests, goTo } = moving;
  const [begins] = useState(front);
  const [ways] = useState(() => waysOf(width, world));
  const side = (width - 0.66 * world) / 2;
  const drawn = worlds.slice(there.from, there.to + 1);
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
            transform: [{ scale: values.near.interpolate(near) }],
          },
        ]}
      >
        {drawn.map(({ id, face, locked }, place) => {
          const index = there.from + place;
          return (
            <WorldInRow
              key={id}
              face={face}
              index={index}
              inFront={index === front}
              stands={index === standing ? stands : undefined}
              strong={locked ? pale : 1}
              values={values}
              ways={ways}
              world={world}
            />
          );
        })}
      </Animated.View>
      <RowList row={moving} front={begins} />
      <GestureDetector gesture={finger}>
        <View style={[StyleSheet.absoluteFill, styles.row]} testID="worlds-row">
          {/* Screen readers have the button under it. */}
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={onFront}
            style={[styles.at, { left: side, right: side, top: 0, bottom: 0 }]}
            testID="world-in-front"
          />
          {([-1, 1] as const).map((by) => {
            const index = front + by;
            const beside = index < there.from || index > there.to ? undefined : worlds[index];
            return beside === undefined ? null : (
              <WorldTouch
                key={by}
                name={beside.name}
                by={by}
                width={side}
                onPress={() => {
                  if (rests) goTo(index);
                }}
              />
            );
          })}
        </View>
      </GestureDetector>
      {/* The sign stands on the lower rim of the world, where its stone begins. */}
      {drawn.map(({ id, risk }, place) => {
        const index = there.from + place;
        return risk === undefined ? null : (
          <Animated.View
            key={id}
            pointerEvents={index === front ? 'box-none' : 'none'}
            style={[
              styles.risk,
              {
                top:
                  middle + (world / pictureShape) * (worldIn.bottom - 0.53) - (riskHigh * fit) / 2,
                opacity: Animated.multiply(
                  Animated.multiply(
                    Animated.subtract(index, values.at).interpolate(ways.words),
                    values.words,
                  ),
                  values.all,
                ),
              },
            ]}
          >
            <RiskSign grade={risk} onPress={onRisk} testID={index === front ? 'risk' : undefined} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** The world in front on its way between its sign on Home and the page, round its middle. */
export function WorldOnSign({ face, width }: { face: StoredSituation; width: number }) {
  return (
    <SituationPicture
      situation={face}
      large
      style={[styles.at, { left: 1 - width / 2, top: 1 - width / pictureShape / 2, width }]}
    />
  );
}

/** The place where a finger takes the world before the one in front or after it, which is empty: the world is drawn under it. */
function WorldTouch({
  name,
  by,
  width,
  onPress,
}: {
  name: ShownText;
  by: -1 | 1;
  width: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${name.text}`}
      accessibilityLanguage={name.language}
      onPress={onPress}
      style={[styles.at, { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width }]}
      testID={by < 0 ? 'world-previous' : 'world-next'}
    />
  );
}

interface WorldInRowProps {
  face: StoredSituation;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  stands: Animated.AnimatedInterpolation<number> | undefined;
  /** How much shows of it in front. */
  strong: number;
  values: InFrontValues;
  ways: InFrontWays;
  world: number;
}

/** One world of the row, as large and as far away as the row says. */
const WorldInRow = memo(function WorldInRow({
  face,
  index,
  inFront,
  stands,
  strong,
  values: { at, others },
  ways,
  world,
}: WorldInRowProps) {
  const far = Animated.subtract(index, at);
  const isFront = far.interpolate(ways.front);
  const shown = Animated.multiply(
    Animated.multiply(far.interpolate(ways.shown), strong),
    Animated.add(others, Animated.multiply(isFront, Animated.subtract(1, others))),
  );
  return (
    <Animated.View
      style={[
        styles.at,
        {
          left: -world / 2,
          top: -world / pictureShape / 2,
          width: world,
          opacity: stands === undefined ? shown : Animated.multiply(shown, stands),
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
      <SituationPicture situation={face} large />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // The next world lies to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  risk: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
