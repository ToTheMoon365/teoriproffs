// How a group of road signs or of traffic situations stands, with the four
// symbols of a moment's state (C33): the symbol on the corner of a tile, a bar
// with a part for each state, and the number in each. A page gives the words.
import type { MomentState } from '@teoriproffs/core';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin, spacing } from '../design/tokens';

import { stateLooks } from './bookColours';
import { StateSymbol } from './StateSymbol';

/** How many of a group stand in one state. */
export interface StateCount {
  /** The state, as the group itself names it. */
  state: string;
  /** The state of a moment whose symbol it has. */
  symbol: MomentState;
  count: number;
  /** What follows the number, such as öva igen. */
  word: string;
}

/** The symbol of a state on the outer corner of a tile. What is new has none. */
export function StateCorner({
  symbol,
  size,
  out,
}: {
  symbol: MomentState;
  size: number;
  out: number;
}) {
  const fit = useFit();
  if (symbol === 'not done') return null;
  return (
    <View style={[styles.corner, { top: -out * fit, start: -out * fit }]}>
      <StateSymbol state={symbol} size={size} />
    </View>
  );
}

/** A bar with a part for each state that some are in, as wide as they are many. */
export function StateBar({ counts, testID }: { counts: readonly StateCount[]; testID: string }) {
  const fit = useFit();
  return (
    <View style={[styles.bar, { gap: 3 * fit }]} testID={testID}>
      {counts.map(({ state, symbol, count }) =>
        count === 0 ? null : (
          <View
            key={state}
            style={[
              styles.part,
              {
                flexGrow: count,
                height: 10 * fit,
                borderRadius: 5 * fit,
                backgroundColor: symbol === 'not done' ? colours.surface : stateLooks[symbol].mark,
              },
            ]}
            testID={`${testID}-${state}`}
          />
        ),
      )}
    </View>
  );
}

/** About how wide a letter of the counts is, in dp, to tell whether they all fit on one row of a card. */
const letterWidth = 7.3;

/** How many are in each state, each with its symbol: 14 kan, 5 på väg, 3 öva igen, 24 nya. */
export function StateTally({
  counts,
  spread = false,
  over,
  testID,
}: {
  counts: readonly StateCount[];
  /** Whether the counts stand from side to side of a card, two by two where one row is too narrow, or one after the other. */
  spread?: boolean;
  /** The room over them, in dp at a fit of 1. */
  over: number;
  testID: string;
}) {
  const fit = useFit();
  const { width, fontScale } = useWindowDimensions();
  const letters = counts.map(({ count, word }) => `${String(count)} ${word}`).join('').length;
  const needs = letters * letterWidth * fontScale + counts.length * 18 + (counts.length - 1) * 4;
  const inPairs = spread && needs > width / fit - 2 * (pageMargin + spacing.m);
  return (
    <View
      style={[
        styles.tally,
        spread && styles.spread,
        {
          marginTop: over * fit,
          columnGap: (inPairs ? 0 : spread ? 4 : 16) * fit,
          rowGap: 4 * fit,
        },
      ]}
      testID={testID}
    >
      {counts.map(({ state, symbol, count, word }) => (
        <View
          key={state}
          style={[styles.count, inPairs && styles.half, { gap: (spread ? 4 : 6) * fit }]}
        >
          <StateSymbol state={symbol} size={spread ? 14 : 16} />
          <AppText style={styles.words}>
            <AppText style={styles.number}>{count}</AppText>
            {` ${word}`}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** What screen readers hear for the counts, such as 14 kan, 5 på väg, 3 öva igen, 24 nya. */
export function spokenTally(counts: readonly StateCount[]): string {
  return counts.map(({ count, word }) => `${String(count)} ${word}`).join(', ');
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.18)',
  },
  bar: {
    flexDirection: 'row',
  },
  part: {
    flexBasis: 0,
    minWidth: 6,
    boxShadow: 'inset 0 1px 2px rgba(30, 42, 59, 0.06)',
  },
  tally: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  spread: {
    justifyContent: 'space-between',
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  half: {
    width: '50%',
  },
  words: {
    fontSize: 14,
    lineHeight: 20,
  },
  number: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
