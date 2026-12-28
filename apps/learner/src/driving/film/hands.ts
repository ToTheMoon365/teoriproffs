// The page of a drive hands its round to the film (EP-024), with all that the
// two in the car have said of it, so that the phone does not work it out again.
import type { Notice } from '@teoriproffs/simulator/route';

import type { Round } from '../route/round';

interface Handed {
  readonly round: Round;
  readonly notice: Notice | undefined;
}

let held: Handed | undefined;

export function hands(round: Round, notice: Notice | undefined): void {
  held = { round, notice };
}

/** What the page handed over, or nothing when somebody opened the film in another way. */
export const handed = (): Handed | undefined => held;
