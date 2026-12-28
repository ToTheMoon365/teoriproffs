// What the learner can learn at each kind of place of a drive (EP-024): the
// rule that holds there with its provision (D-230), and the exercise of the
// simulator that is about it. A line without a provision is advice.
import type { Notice, Place } from '@teoriproffs/simulator/route';

import type { Met } from './signs';

/** The provisions that a line rests on, by their sections in Trafikförordningen. */
export interface Rule {
  readonly words: string;
  readonly sections: readonly string[];
}

const rule = <const Words extends string>(words: Words, ...sections: readonly string[]) => ({
  words,
  sections,
});

/** The rule at each kind of place. */
export const rulesAt = {
  rightHand: [
    rule('driving.rules.rightHand', '3 kap. 18 §'),
    rule('driving.rules.waits', '3 kap. 5 §'),
  ],
  giveWay: [rule('driving.rules.giveWay', '3 kap. 5 §')],
  stop: [rule('driving.rules.stop', '3 kap. 19 §')],
  signals: [rule('driving.rules.signals', '3 kap. 19 §')],
  ring: [rule('driving.rules.ring', '3 kap. 22 §')],
  walkers: [rule('driving.rules.walkers', '3 kap. 61 §')],
  park: [rule('driving.rules.park', '3 kap. 21 §')],
  fastRoad: [rule('driving.rules.fastRoad', '3 kap. 23 §')],
} as const satisfies Readonly<Record<Met, readonly Rule[]>>;

/** The rule behind each thing to look at. */
export const rulesOf = {
  couldNotStop: rulesAt.rightHand,
  fast: [rule('driving.rules.fast', '3 kap. 17 §')],
  rolled: rulesAt.stop,
  braked: [rule('driving.rules.braked', '3 kap. 14 §')],
} as const satisfies Readonly<Record<Notice['kind'], readonly Rule[]>>;

/** The exercise about each kind of place. The simulator has none about traffic lights and car parks yet. */
export const exerciseAt: Readonly<Partial<Record<Met, string>>> = {
  rightHand: 'no-signs',
  giveWay: 'give-way',
  stop: 'stop',
  ring: 'one-lane',
  walkers: 'walkers',
  fastRoad: 'joining',
};

export const exerciseOf = {
  couldNotStop: 'no-signs',
  fast: 'village',
  rolled: 'stop',
} as const satisfies Readonly<Record<Exclude<Notice['kind'], 'braked'>, string>>;

/** Why one brakes hard, and the exercise about each. Only the two in the car know why. */
export const reasons = [
  { id: 'ahead', exercise: 'distance' },
  { id: 'walker', exercise: 'walkers' },
  { id: 'sign', exercise: 'give-way' },
] as const;

/** Which kind a place of the drive is on the page, or nothing for those that it leaves out. */
export function metOf(place: Place): Met | undefined {
  switch (place.kind) {
    case 'ring':
    case 'walkers':
    case 'park':
    case 'fastRoad':
      return place.kind;
    case 'crossroads':
      return place.rule === 'rightHand' ||
        place.rule === 'giveWay' ||
        place.rule === 'stop' ||
        place.rule === 'signals'
        ? place.rule
        : undefined;
    case 'rail':
      return undefined;
  }
}
