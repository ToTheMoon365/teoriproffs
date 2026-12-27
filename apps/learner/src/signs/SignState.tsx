// What the learner knows of a road sign, or of a group of signs, on the pages
// of Vägmärken (SWR-APP-270, D-196). A sign has the same four symbols as a
// moment of Teorikunskap (C33), with words of its own: Kan, På väg, Öva igen
// and Ny.
import type { MomentState, SignState } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import { stateLooks } from '../book/bookColours';
import { StateCorner, type StateCount } from '../book/StateMarks';
import { StateSymbol } from '../book/StateSymbol';

/** The states from what the learner knows to what is new, as the bar of a group has them. */
const signStates: readonly SignState[] = ['known', 'started', 'missed', 'new'];

/** The state of a moment whose symbol a sign's state has. */
const symbols: Readonly<Record<SignState, MomentState>> = {
  known: 'understood',
  started: 'partly understood',
  missed: 'not understood',
  new: 'not done',
};

/** The colour that writes the word of a state: green, orange, red or quiet. */
export const inkOfSignState = (state: SignState): string => stateLooks[symbols[state]].ink;

/** The word of a state, such as Öva igen. */
export function useSignStateWord(): (state: SignState) => string {
  const { t } = useTranslation();
  return (state) => t(`signs.states.${state}`);
}

export function SignStateSymbol({ state, size }: { state: SignState; size: number }) {
  return <StateSymbol state={symbols[state]} size={size} />;
}

/** The symbol of a sign's state on the outer corner of its tile. A new sign has none. */
export function SignCorner({ state, size, out }: { state: SignState; size: number; out: number }) {
  return <StateCorner symbol={symbols[state]} size={size} out={out} />;
}

/** How many signs are in each of the states, for a bar and a tally (StateMarks). */
export function useSignTally(): (
  counts: Readonly<Record<SignState, number>>,
  states?: readonly SignState[],
) => StateCount[] {
  const { t } = useTranslation();
  return (counts, states = signStates) =>
    states.map((state) => ({
      state,
      symbol: symbols[state],
      count: counts[state],
      word: t(`signs.tally.${state}`),
    }));
}
