// What the learner can learn at each kind of place of a drive (EP-024): the
// rule that holds there with its provision (D-230), and the exercise of the
// simulator that is about it. A line without a provision is advice.
import type { Assessed, Notice, Place } from '@teoriproffs/simulator/route';

import type { Round } from './round';
import type { Met } from './signs';

/** The provisions that a line rests on, by their law and their sections in it. */
export interface Rule {
  readonly words: string;
  readonly law: Law;
  readonly sections: readonly string[];
}
export type Law = keyof typeof laws;

/** The laws that the lines rest on, as the app's provisions name them. */
export const laws = {
  traffic: { name: 'Trafikförordningen', number: '1998:1276' },
  signs: { name: 'Vägmärkesförordningen', number: '2007:90' },
} as const;

const ruleIn =
  (law: Law) =>
  <const Words extends string>(words: Words, ...sections: readonly string[]) => ({
    words,
    law,
    sections,
  });
const rule = ruleIn('traffic');

/** The rule at each kind of place. */
export const rulesAt = {
  rightHand: [rule('driving.rules.rightHand', '3 kap. 18 §', '3 kap. 5 §')],
  crossing: [rule('driving.rules.crossing', '3 kap. 18 §')],
  giveWay: [rule('driving.rules.giveWay', '3 kap. 5 §')],
  stop: [rule('driving.rules.stop', '3 kap. 19 §')],
  signals: [
    rule('driving.rules.signals', '3 kap. 19 §'),
    ruleIn('signs')('driving.rules.yellow', '3 kap. 6 §'),
  ],
  ring: [rule('driving.rules.ring', '3 kap. 22 §')],
  left: [rule('driving.rules.left', '3 kap. 24 §'), rule('driving.rules.leftPlace', '3 kap. 26 §')],
  walkers: [rule('driving.rules.walkers', '3 kap. 61 §')],
  rail: [rule('driving.rules.rail', '2 kap. 7 §')],
  hump: [rule('driving.rules.hump', '3 kap. 14 §')],
  busStop: [
    rule('driving.rules.busStop', '3 kap. 45 §'),
    rule('driving.rules.busStands', '3 kap. 15 §'),
  ],
  camera: [rule('driving.rules.camera', '3 kap. 17 §')],
  park: [rule('driving.rules.park', '3 kap. 21 §')],
} as const satisfies Readonly<Record<Met, readonly Rule[]>>;

/** The rules at a place that they met, two at most. Where people walk over the road at the lights, green is not all. */
export function rulesOfPlace(met: Met, place: Place) {
  if (met !== 'signals' || place.kind !== 'lights' || !place.walkers) return rulesAt[met];
  return [rulesAt.signals[0], rule('driving.rules.green', '3 kap. 60 §')];
}

/** The rule behind each thing to look at. */
export function rulesOf(notice: Notice) {
  switch (notice.kind) {
    case 'couldNotStop':
      return rulesAt[waitsAt(notice)];
    case 'fast':
      return [rule('driving.rules.fast', '3 kap. 17 §')];
    case 'rolled':
      return rulesAt.stop;
    case 'joinedSlowly':
      return [rule('driving.rules.fastRoad', '3 kap. 23 §')];
    case 'braked':
      return [rule('driving.rules.braked', '3 kap. 14 §')];
  }
}

/** Who the learner waits for where the car could not have stopped. */
export function waitsAt({ place }: Extract<Notice, { kind: 'couldNotStop' }>) {
  if (place.kind === 'ring') return 'ring';
  return place.kind === 'crossroads' && place.rule === 'giveWay' ? 'giveWay' : 'rightHand';
}

/** The exercise about each kind of place. The simulator has none yet about traffic lights, humps, buses and car parks. */
export const exerciseAt: Readonly<Partial<Record<Met, string>>> = {
  rightHand: 'no-signs',
  crossing: 'no-signs',
  giveWay: 'give-way',
  stop: 'stop',
  ring: 'one-lane',
  left: 'left-turn',
  walkers: 'walkers',
  rail: 'railway',
  camera: 'village',
};

/** The exercise about a thing to look at. Why they braked decides it for a hard brake. */
export function exerciseOf(notice: Notice): string | undefined {
  switch (notice.kind) {
    case 'couldNotStop':
      return exerciseAt[waitsAt(notice)];
    case 'fast':
      return 'village';
    case 'rolled':
      return 'stop';
    case 'joinedSlowly':
      return 'joining';
    case 'braked':
      return undefined;
  }
}

/** Why one brakes hard, and the exercise about each. Only the two in the car know why. */
export const reasons = [
  { id: 'ahead', exercise: 'distance' },
  { id: 'walker', exercise: 'walkers' },
  { id: 'sign', exercise: 'give-way' },
] as const;

/** Under which kinds a place of the drive counts on the page. A left turn is also a crossroads with its rule. */
export function metsOf(place: Place): readonly Met[] {
  switch (place.kind) {
    case 'ring':
    case 'walkers':
    case 'rail':
    case 'hump':
    case 'busStop':
    case 'camera':
    case 'park':
      return [place.kind];
    case 'lights':
      return ['signals'];
    case 'crossroads': {
      const { rule: waits, turn } = place;
      return [...ruleOf(waits), ...(turn === 'left' ? (['left'] as const) : [])];
    }
    case 'fastRoad':
      return [];
  }
}

/** The sign of a crossroads. Where the map knows none that is theirs, and nobody has said one, it is only a crossroads. */
function ruleOf(waits: Extract<Place, { kind: 'crossroads' }>['rule']): readonly Met[] {
  switch (waits) {
    case 'rightHand':
    case 'giveWay':
    case 'stop':
      return [waits];
    case 'noSign':
    case 'signed':
    case 'unknown':
      return ['crossing'];
    // Its lights are a place of their own.
    case 'signals':
    case 'mainRoad':
    case 'othersWait':
    case 'comesOut':
      return [];
  }
}

/** The areas as the page lists them: first what there is to practise, the most dangerous on top. */
export function inOrder(round: Pick<Round, 'areas' | 'notices'> | undefined): readonly Assessed[] {
  const { areas = [], notices = [] } = round ?? {};
  const place = ({ notices: [first] }: Assessed) =>
    first === undefined ? notices.length : notices.indexOf(first);
  return [...areas].sort((one, other) => place(one) - place(other));
}
