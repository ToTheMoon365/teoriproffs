// The stopwatch of Prov as it is drawn (S33, WP-258): a finished picture with
// its shadow and an empty dial, in which the app writes. Everything is placed
// from the middle of the dial.
import type { ReactNode } from 'react';
import { Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import turned0 from '../../../assets/exam/turned-0.webp';
import turned4 from '../../../assets/exam/turned-4.webp';
import turned8 from '../../../assets/exam/turned-8.webp';
import turned11 from '../../../assets/exam/turned-11.webp';
import turned15 from '../../../assets/exam/turned-15.webp';
import turned19 from '../../../assets/exam/turned-19.webp';
import small from '../../../assets/exam/watch-small.webp';
import picture from '../../../assets/exam/watch.webp';
import { meaningColours } from '../../design/tokens';
import { Drawn } from '../../part/Drawn';
import { unseen, type Shown } from '../../part/motion';
import { PassRing } from '../../part/PassRing';
import { examLook as look } from '../examLook';
import { useTimeLeft } from '../timeLeft';
import { timeLook } from '../timeLook';

import { TimeDisc } from './TimeDisc';
import { dial, drawn, type ClockPlace } from './watchLayout';

/** The watch with its hand, from how it stands on the sign until it faces the learner. */
const turning: readonly ImageSourcePropType[] = [
  turned19,
  turned15,
  turned11,
  turned8,
  turned4,
  turned0,
];
/** When it begins to turn on its way from the sign, and how long each picture takes, in shares of the way. */
const turns = { from: 0.14, each: 0.1, goes: 0.02 } as const;

const place = (side: number) => ({
  left: 1 - side / 2,
  top: 1 - drawn.middle * side,
  width: side,
  height: side,
});

interface WatchProps {
  /** How wide and how high its picture is, in dp. */
  side: number;
  /** How much shows of its hand and its green ring, which it has on the sign, when it comes from there. */
  hand?: Animated.Value | undefined;
  /** What its dial says. */
  children?: ReactNode;
}

export function Watch({ side, hand, children }: WatchProps) {
  return (
    <>
      <Image source={picture} fadeDuration={0} style={[styles.at, place(side)]} />
      {hand === undefined ? null : (
        <Animated.Image
          source={turned0}
          fadeDuration={0}
          style={[styles.at, place(side), { opacity: hand }]}
        />
      )}
      {children}
    </>
  );
}

/** The watch on its way between the sign and the page, on which it turns to the learner. */
export function WatchOnSign({ side, grown }: { side: number; grown: Animated.Value }) {
  return (
    <>
      {turning.map((source, index) => {
        const comes = turns.from + index * turns.each;
        const goes = comes + turns.each;
        const last = index === turning.length - 1;
        return (
          <Animated.Image
            key={index}
            source={source}
            fadeDuration={0}
            style={[
              styles.at,
              place(side),
              {
                opacity: grown.interpolate({
                  inputRange: [comes - turns.each, comes, goes, goes + turns.goes],
                  outputRange: [index === 0 ? 1 : unseen, 1, 1, last ? 1 : 0],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          />
        );
      })}
    </>
  );
}

/** When its small picture lies under the large one, and the large one goes, in shares of the way to the bar. */
const change = { comes: 0.5, there: 0.7, goes: 0.74, gone: 0.96 } as const;

/** The watch between the middle of a page and the bar, where it is the clock of an exam. */
export function WatchOnWay({
  side,
  from,
  clock,
  fly,
  shown,
  children,
}: {
  side: number;
  /** The middle of its dial on the page. */
  from: { x: number; y: number };
  clock: ClockPlace;
  /** Where it is, from 0 in the middle of the page to 1 in the bar. */
  fly: Animated.Value;
  shown: Shown;
  /** What its dial says. */
  children?: ReactNode;
}) {
  const goes = (first: number, last: number) =>
    fly.interpolate({ inputRange: [0, 1], outputRange: [first, last] });
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.at, { left: from.x, top: from.y }]}
    >
      <Animated.View
        style={[
          styles.point,
          {
            opacity: shown,
            transform: [
              { translateX: goes(0, clock.x - from.x) },
              { translateY: goes(0, clock.y - from.y) },
              { scale: goes(1, clock.side / side) },
            ],
          },
        ]}
      >
        <Animated.Image
          source={small}
          fadeDuration={0}
          style={[
            styles.at,
            place(side),
            {
              opacity: fly.interpolate({
                inputRange: [0, change.comes, change.there],
                outputRange: [unseen, unseen, 1],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
        <Animated.Image
          source={picture}
          fadeDuration={0}
          style={[
            styles.at,
            place(side),
            {
              opacity: fly.interpolate({
                inputRange: [0, change.goes, change.gone],
                outputRange: [1, 1, 0],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
        {children}
      </Animated.View>
    </View>
  );
}

/** How wide the disc of the time is, which fills the dial, in shares of the side. */
export const discSize = 0.645;

interface TimeOfExam {
  startedAt: number;
  endsAt: number;
}

/** The time left of an exam in the dial of the watch in the bar (SWR-APP-250). */
export function ClockDisc({
  clock: { x, y, side },
  startedAt,
  endsAt,
}: TimeOfExam & { clock: ClockPlace }) {
  const share = Math.min(1, useTimeLeft(endsAt) / (endsAt - startedAt));
  return (
    <View pointerEvents="none" style={[styles.at, { left: x, top: y }]}>
      <TimeDisc size={discSize * side} share={share} />
    </View>
  );
}

/** The same in the dial of the large watch, as it flies to the bar and back again. */
export function DiscOnWay({
  side,
  fly,
  startedAt,
  endsAt,
}: TimeOfExam & { side: number; fly: Animated.Value }) {
  const share = Math.min(1, useTimeLeft(endsAt) / (endsAt - startedAt));
  const size = discSize * side;
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[
        styles.at,
        {
          left: 1 - size / 2,
          top: 1 - size / 2,
          width: size,
          height: size,
          // In the bar the small one lies over it, and then this one goes.
          opacity: fly.interpolate({
            inputRange: [0, 0.2, 0.98, 1],
            outputRange: [unseen, 1, 1, 0],
          }),
        },
      ]}
    >
      <View style={[styles.at, { left: size / 2, top: size / 2 }]}>
        <TimeDisc size={size} share={share} />
      </View>
    </Animated.View>
  );
}

/** What stands in the ring of the dial. */
export function InRing({ side, children }: { side: number; children: ReactNode }) {
  const size = dial.ring * side;
  return (
    <View style={[styles.at, { left: 1 - size / 2, top: 1 - size / 2, width: size, height: size }]}>
      {children}
    </View>
  );
}

/** A score in the dial: the right answers in a ring that fills, against the pass mark. */
export function ScoreInDial({
  side,
  correct,
  scored,
  passMark,
  of,
}: {
  side: number;
  correct: number;
  scored: number;
  passMark: number;
  /** The words under the figure, such as av 65. */
  of: string;
}) {
  const { ink } = correct >= passMark ? meaningColours.good : meaningColours.gap;
  return (
    <InRing side={side}>
      <PassRing
        size={dial.ring * side}
        thick={dial.thick * side}
        share={correct / scored}
        pass={passMark / scored}
        look={look}
      >
        <Figure side={side} colour={ink} under={of}>
          {String(correct)}
        </Figure>
      </PassRing>
    </InRing>
  );
}

/** A time in the dial, in a ring that is as full as there is time left. */
export function TimeInDial({
  side,
  time,
  share = 1,
  under,
}: {
  side: number;
  time: string;
  share?: number;
  under: string;
}) {
  return (
    <InRing side={side}>
      <PassRing
        size={dial.ring * side}
        thick={dial.thick * side}
        share={share}
        rest
        look={look}
        colour={timeLook(share).mark}
      >
        <Figure side={side} colour={look.ink} under={under}>
          {time}
        </Figure>
      </PassRing>
    </InRing>
  );
}

function Figure({
  side,
  colour,
  under,
  children,
}: {
  side: number;
  colour: string;
  under: string;
  children: string;
}) {
  // A time such as 42:18 is wider than a score.
  const size = dial.figure * side * (children.length > 3 ? 0.72 : 1);
  return (
    <>
      <Drawn size={size} colour={colour} testID="watch-figure">
        {children}
      </Drawn>
      <View style={{ marginTop: -0.012 * side }}>
        <Drawn size={dial.under * side} colour={look.ink}>
          {under}
        </Drawn>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  // Everything of the watch is placed from the middle of its dial.
  point: { position: 'absolute', left: -1, top: -1, width: 2, height: 2 },
});
