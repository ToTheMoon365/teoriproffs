// The road of Vägmärken with one sign to learn (S18, WP-258), from under the
// bar of the page down to its foot: the signs on their posts, the dots that say
// which of them is in front, and the words of that sign, whose sheet holds the
// rest of it. The page itself, the search and the end of a round show signs in
// this same way.
import type { Provision } from '@teoriproffs/content-schema';
import { memo, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { partColours } from '../../home/parts';
import type { RowSign, SignFacts } from '../signFacts';
import { SignSheet } from '../SignSheet';

import { rooms, type SignsLayout } from './layout';
import { keyAt, signAt, type Row } from './row';
import { SignStage } from './SignStage';
import { SignWords } from './SignWords';
import type { Moving, StageValues } from './useStage';

const look = partColours.signs;
/** The most signs that have a dot each. A longer row has none. */
const mostDots = 12;

interface RoadViewProps {
  moving: Moving;
  layout: SignsLayout;
  width: number;
  facts: Pick<SignFacts, 'open' | 'answers' | 'records'>;
  provisions: readonly Provision[];
  /** The sign that flies here from Home, and how much shows of it. */
  home?: { id: string; stands: Animated.AnimatedInterpolation<number> } | undefined;
}

export function RoadView({ moving, layout, width, facts, provisions, home }: RoadViewProps) {
  const fit = useFit();
  const { row, front, there, values, rests } = moving;
  /** The sign whose sheet is open. */
  const [about, setAbout] = useState<RowSign>();
  const inFront = signAt(row, front);
  const places = Array.from({ length: there.to - there.from + 1 }, (_, by) => there.from + by);
  return (
    <>
      <View style={{ height: layout.stage }}>
        <SignStage
          moving={moving}
          home={home?.id}
          stands={home?.stands}
          width={width}
          foot={layout.foot}
          size={layout.size}
          onFront={() => {
            if (rests) setAbout(inFront);
          }}
        />
      </View>
      <View style={[styles.dots, { height: rooms.dots * fit, gap: 7 * fit }]}>
        {row.signs.length > 2 && row.signs.length <= mostDots ? (
          <Dots row={row} values={values} fit={fit} />
        ) : null}
      </View>
      <View style={{ height: layout.words }}>
        {places.map((index) => {
          const item = signAt(row, index);
          return item === undefined ? null : (
            <SignWords
              key={keyAt(row, index)}
              item={item}
              index={index}
              inFront={index === front}
              values={values}
              onMore={setAbout}
            />
          );
        })}
      </View>
      <SignSheet
        item={about}
        facts={facts}
        provisions={provisions}
        onClose={() => {
          setAbout(undefined);
        }}
      />
    </>
  );
}

/** A dot for each sign of a short row, of which the one in front is full. They say that a finger goes on, and where. */
const Dots = memo(function Dots({
  row,
  values: { at, others },
  fit,
}: {
  row: Row;
  values: StageValues;
  fit: number;
}) {
  const count = row.signs.length;
  const middle = Math.floor(count / 2);
  const size = 6 * fit;
  return row.signs.map(({ sign }, index) => (
    <Animated.View
      key={sign.id}
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: Animated.multiply(others, 1),
        },
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.full,
          {
            borderRadius: size / 2,
            opacity: Animated.modulo(Animated.add(at, middle - index + count), count).interpolate({
              inputRange: [middle - 1, middle, middle + 1],
              outputRange: [0, 1, 0],
              extrapolate: 'clamp',
            }),
          },
        ]}
      />
    </Animated.View>
  ));
});

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', direction: 'ltr' },
  dot: { backgroundColor: 'rgba(107, 82, 16, 0.2)' },
  full: { backgroundColor: look.ink },
});
