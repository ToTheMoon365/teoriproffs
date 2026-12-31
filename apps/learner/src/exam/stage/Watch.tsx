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
import picture from '../../../assets/exam/watch.webp';
import { meaningColours } from '../../design/tokens';
import { Drawn } from '../../part/Drawn';
import { unseen } from '../../part/motion';
import { PassRing } from '../../part/PassRing';
import { examLook as look } from '../examLook';

import { dial, drawn } from './watchLayout';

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

/** What stands in the ring of the dial. */
function InRing({ side, children }: { side: number; children: ReactNode }) {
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
      <PassRing size={dial.ring * side} thick={dial.thick * side} share={share} look={look}>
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
});
