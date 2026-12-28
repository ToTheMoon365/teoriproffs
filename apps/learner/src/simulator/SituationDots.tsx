// The situations of an exercise as a row of dots (C83, SWR-APP-474): a full one
// for each that the learner has solved or has to practise again, in the colour
// of its state, and a ring for each new one. The words beside it say the same.
import type { SituationState } from '@teoriproffs/core';
import { StyleSheet, View } from 'react-native';

import { stateLooks } from '../book/bookColours';
import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';

import { stateSymbols } from './situationTally';

const states: readonly SituationState[] = ['solved', 'missed', 'new'];

export function SituationDots({
  counts,
  testID,
}: {
  counts: Readonly<Record<SituationState, number>>;
  testID: string;
}) {
  const fit = useFit();
  const size = 9 * fit;
  return (
    <View style={[styles.row, { gap: 5 * fit }]} testID={testID}>
      {states.flatMap((state) =>
        Array.from({ length: counts[state] }, (_, index) => (
          <View
            key={`${state}-${String(index)}`}
            style={[
              { width: size, height: size, borderRadius: size / 2 },
              state === 'new'
                ? styles.ring
                : { backgroundColor: stateLooks[stateSymbols[state]].mark },
            ]}
            testID={`${testID}-${state}`}
          />
        )),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  ring: {
    backgroundColor: colours.surface,
    borderWidth: 1.5,
    borderColor: meaningColours.quiet.mark,
  },
});
