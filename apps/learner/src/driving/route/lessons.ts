// What the learner can learn at each moment of a drive (EP-024): the rule that
// holds there with its provision (D-230), the moment of the theory that is about
// it, and the exercise of the simulator, whose film shows how one does it. To
// know and to do go hand in hand (the PO, 2026-12-28). A line without a
// provision is advice.
import {
  wasJudged,
  type Area,
  type Assessed,
  type Notice,
  type Place,
} from '@teoriproffs/simulator/route';
import type { ParseKeys } from 'i18next';

import type { Round } from './round';
import { met, type Met, type Picture } from './signs';

/** The provisions that a line rests on, by their law and their sections in it. */
export interface Rule {
  readonly words: Extract<ParseKeys, `driving.rules.${string}`>;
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
const rulesAt = {
  rightHand: [rule('driving.rules.rightHand', '3 kap. 18 §', '3 kap. 5 §')],
  tRight: [rule('driving.rules.tRight', '3 kap. 18 §', '3 kap. 5 §')],
  giveWay: [rule('driving.rules.giveWay', '3 kap. 5 §')],
  stop: [rule('driving.rules.stop', '3 kap. 19 §')],
  signals: [
    rule('driving.rules.signals', '3 kap. 19 §'),
    ruleIn('signs')('driving.rules.yellow', '3 kap. 6 §'),
  ],
  mainRoad: [rule('driving.rules.mainRoad', '3 kap. 21 §')],
  ring: [rule('driving.rules.ring', '3 kap. 22 §')],
  ringTwo: [
    rule('driving.rules.ringLane', '3 kap. 25 §'),
    rule('driving.rules.ring', '3 kap. 22 §'),
    rule('driving.rules.ringLanes', '3 kap. 65 §'),
  ],
  ringSmall: [rule('driving.rules.ring', '3 kap. 22 §')],
  right: [
    rule('driving.rules.rightPlace', '3 kap. 26 §'),
    rule('driving.rules.rightCycles', '3 kap. 61 §'),
  ],
  left: [rule('driving.rules.left', '3 kap. 24 §'), rule('driving.rules.leftPlace', '3 kap. 26 §')],
  walkers: [
    rule('driving.rules.walkers', '3 kap. 61 §'),
    rule('driving.rules.walkersCalm', '3 kap. 62 §'),
  ],
  cyclists: [
    rule('driving.rules.cyclists', '3 kap. 61 §'),
    rule('driving.rules.cyclistsFirst', '3 kap. 61 a §'),
  ],
  changesLane: [
    rule('driving.rules.changesLane', '3 kap. 43 §'),
    rule('driving.rules.laneSignal', '3 kap. 65 §'),
  ],
  joins: [rule('driving.rules.fastRoad', '3 kap. 23 §')],
  motorway: [rule('driving.rules.motorway', '9 kap. 1 §')],
  motorwayEnds: [
    rule('driving.rules.motorwayEnds', '9 kap. 1 §'),
    rule('driving.rules.nextLimit', '3 kap. 17 §'),
  ],
  leaves: [rule('driving.rules.leaves', '3 kap. 23 §')],
  rail: [rule('driving.rules.rail', '2 kap. 7 §')],
  hump: [rule('driving.rules.hump', '3 kap. 14 §')],
  busStop: [
    rule('driving.rules.busStop', '3 kap. 45 §'),
    rule('driving.rules.busStands', '3 kap. 15 §'),
  ],
  camera: [rule('driving.rules.camera', '3 kap. 17 §')],
  park: [rule('driving.rules.park', '3 kap. 21 §')],
} as const satisfies Readonly<Record<Met, readonly Rule[]>>;

/**
 * What holds for whoever comes in on a main road beside the others: with a lane of their own, and where the map does not
 * say that. A sign goes before the rule (2 kap. 2 §).
 */
export const comingIn = {
  ownLane: rule('driving.rules.ownLane', '3 kap. 21 §', '2 kap. 2 §'),
  unknown: rule('driving.rules.comesIn', '3 kap. 21 §', '2 kap. 2 §'),
} as const;

/** The rules at a place that they met, two at most. Where people walk over the road at the lights, green is not all. */
export function rulesOfPlace(met: Met, place: Place): readonly Rule[] {
  if (place.kind === 'crossroads' && place.beside) {
    const { rule: waits } = place;
    if (waits === 'ownLane' || waits === 'unknown')
      return [comingIn[waits], rulesAt.changesLane[0]];
  }
  if (met !== 'signals' || place.kind !== 'lights' || !place.walkers) return rulesAt[met];
  return [rulesAt.signals[0], rule('driving.rules.green', '3 kap. 60 §')];
}

/** The rule behind each moment of a drive. */
export function rulesOf(kind: MomentKind): readonly Rule[] {
  if (kind === 'speed') return [rule('driving.rules.fast', '3 kap. 17 §')];
  if (kind === 'braking') return [rule('driving.rules.braked', '3 kap. 14 §')];
  return rulesAt[kind];
}

/** Which moment a thing to practise belongs to. */
export function momentOf(notice: Notice): MomentKind {
  switch (notice.kind) {
    case 'couldNotStop': {
      const { place } = notice;
      if (place.kind === 'ring') return ringOf(place);
      return (place.kind === 'crossroads' ? ruleOf(place) : undefined) ?? waitsAt(notice);
    }
    case 'fast':
      return 'speed';
    case 'rolled':
      return 'stop';
    case 'joinedSlowly':
      return 'joins';
    case 'braked':
      return 'braking';
  }
}

/** The picture of a thing to practise: its sign, or the limit that the map has there. */
export function pictureOfNotice(notice: Notice): Picture {
  if (notice.kind === 'fast') return `limit-${String(notice.limit)}`;
  const kind = momentOf(notice);
  return kind === 'speed' ? 'limit-50' : kind;
}

/** The picture of a moment. That of the speed is the limit of the worst time, or the one of a town. */
export function pictureOfMoment({
  kind,
  notices = [],
}: Pick<Tally, 'kind'> & Partial<Pick<DriveMoment, 'notices'>>): Picture {
  if (kind !== 'speed') return kind;
  const [worst] = notices;
  return worst === undefined ? 'limit-50' : pictureOfNotice(worst);
}

/** The picture of a place that they met. That of a change of lanes points to its side. */
export const pictureOfPlace = (kind: Met, place: Place): Picture =>
  place.kind === 'changesLane' && place.side === 'right' ? 'changesLaneRight' : kind;

/** Who the learner waits for where the car could not have stopped. */
export function waitsAt({ place }: Extract<Notice, { kind: 'couldNotStop' }>) {
  if (place.kind === 'ring') return 'ring';
  return place.kind === 'crossroads' && place.rule === 'giveWay' ? 'giveWay' : 'rightHand';
}

/** The kinds of roundabout, by their lanes and their size. */
function ringOf({ size }: Extract<Place, { kind: 'ring' }>) {
  return ({ oneLane: 'ring', twoLanes: 'ringTwo', small: 'ringSmall' } as const)[size];
}

/** The exercise about each moment. The simulator has none yet about traffic lights, humps, buses, car parks and the end of a motorway. */
export const exerciseAt: Readonly<Partial<Record<MomentKind, string>>> = {
  rightHand: 'no-signs',
  tRight: 'no-signs',
  giveWay: 'give-way',
  stop: 'stop',
  mainRoad: 'main-road',
  right: 'right-turn',
  left: 'left-turn',
  ring: 'one-lane',
  ringTwo: 'one-lane',
  ringSmall: 'one-lane',
  walkers: 'walkers',
  cyclists: 'ring-walkers',
  changesLane: 'changing-lanes',
  joins: 'joining',
  motorway: 'keeping-right',
  leaves: 'leaving',
  rail: 'railway',
  camera: 'village',
  speed: 'village',
  braking: 'distance',
};

/** The moment of the theory about each moment of a drive, by its ID in the package. */
export const theoryAt: Readonly<Record<MomentKind, string>> = {
  rightHand: 'give-way',
  tRight: 'give-way',
  giveWay: 'give-way',
  stop: 'give-way',
  mainRoad: 'priority-signs',
  signals: 'traffic-signals',
  right: 'turning',
  left: 'turning',
  ring: 'roundabouts',
  ringTwo: 'roundabouts',
  ringSmall: 'roundabouts',
  walkers: 'pedestrians-and-cyclists',
  cyclists: 'pedestrians-and-cyclists',
  changesLane: 'lanes',
  joins: 'motorways',
  motorway: 'motorways',
  motorwayEnds: 'motorways',
  leaves: 'motorways',
  rail: 'emergency-vehicles-and-railways',
  busStop: 'interaction',
  hump: 'speed-rules',
  camera: 'speed-rules',
  park: 'stopping-and-parking',
  speed: 'speed-rules',
  braking: 'safety-margins',
};

/** Why one brakes hard, and the moment that each is about. Only the two in the car know why. */
export const reasons = [
  { id: 'ahead', kind: 'braking' },
  { id: 'walker', kind: 'walkers' },
  { id: 'sign', kind: 'giveWay' },
] as const satisfies readonly { id: string; kind: MomentKind }[];

/** Under which kinds a place of the drive counts on the page. A turn is also a crossroads with its rule. */
export function metsOf(place: Place): readonly Met[] {
  switch (place.kind) {
    case 'ring':
      return [ringOf(place)];
    case 'walkers':
    case 'cyclists':
    case 'changesLane':
    case 'joins':
    case 'leaves':
    case 'motorwayEnds':
    case 'mainRoad':
    case 'rail':
    case 'hump':
    case 'busStop':
    case 'camera':
    case 'park':
      return [place.kind];
    case 'lights':
      return ['signals'];
    case 'crossroads': {
      const { turn } = place;
      return [ruleOf(place), turn === 'left' || turn === 'right' ? turn : undefined].filter(
        (kind) => kind !== undefined,
      );
    }
    case 'fastRoad':
      return place.isMotorway ? ['motorway'] : [];
  }
}

/** Which kind a crossroads is by who waits there. Where the map does not know that, the app does not count it as one. */
function ruleOf({ rule: waits, form }: Extract<Place, { kind: 'crossroads' }>): Met | undefined {
  switch (waits) {
    case 'giveWay':
    case 'stop':
      return waits;
    // The map knows no sign there, and without one the right-hand rule holds.
    case 'rightHand':
    case 'noSign':
      return form === 'tee' ? 'tRight' : 'rightHand';
    // The lights are a place of their own, and so is the main road.
    default:
      return undefined;
  }
}

/** A moment of the driving test that a drive can have something of: what it met, and its speed and its brakes all along. */
export type MomentKind = Met | 'speed' | 'braking';

/** How often they met a moment, and how it went where the app can say it. */
export interface Tally {
  readonly kind: MomentKind;
  readonly times: number;
  /** How many of them the app could judge, how many went well, and how many things there are to practise. The speed counts seconds. */
  readonly judged?: Pick<Assessed, 'all' | 'well'> & { readonly practise: number };
  /** How far they drove on a motorway or a main road, in metres. */
  readonly metres?: number;
}

/** A moment of a drive, with where they met it and what did not go well. */
export interface DriveMoment extends Tally {
  readonly places: readonly Place[];
  readonly notices: readonly Notice[];
}

/** The moments in the order of the page: the speed, the crossroads and the turns, the roundabouts, the people, the changes of lanes, the great roads and the rest. */
const inOrder: readonly MomentKind[] = ['speed', 'braking', ...met];

/** Which areas of the assessment say how each kind went. */
const judgedBy: Readonly<Partial<Record<MomentKind, Area>>> = {
  speed: 'speed',
  braking: 'braking',
  giveWay: 'giveWay',
  stop: 'stop',
  rightHand: 'rightHand',
  tRight: 'rightHand',
  ring: 'ring',
  ringTwo: 'ring',
  ringSmall: 'ring',
  joins: 'joins',
};

/** Every moment that a drive had something of. */
export const momentsOf = (round: Round): readonly DriveMoment[] =>
  inOrder.flatMap((kind) => metOn(round, kind) ?? []);

/** A moment as a drive had it, or nothing where it had nothing of it. */
function metOn(round: Round, kind: MomentKind): DriveMoment | undefined {
  const here = round.places.filter((place) => metsOf(place).some((one) => one === kind));
  const area = round.areas.find((one) => one.area === judgedBy[kind]);
  if (here.length === 0 && (area === undefined || area.all === 0 || !isAlong(kind))) {
    return undefined;
  }
  const judged = area === undefined || isAlong(kind) ? area : wentAt(round, area, here);
  const isLong = kind === 'motorway' || kind === 'mainRoad';
  return {
    kind,
    times: here.length,
    places: here,
    notices: judged?.notices ?? [],
    ...(judged === undefined
      ? {}
      : { judged: { all: judged.all, well: judged.well, practise: judged.notices.length } }),
    ...(isLong ? { metres: here.reduce((sum, { from, to }) => sum + to - from, 0) } : {}),
  };
}

/** Whether a moment goes on all along the drive and is at no place. */
export const isAlong = (kind: MomentKind): kind is 'speed' | 'braking' =>
  kind === 'speed' || kind === 'braking';

/** The moments that a drive can have, in the order of the page. */
export const allMoments = inOrder;

/** How it went at the places of one kind. The app judges those of several kinds as one, such as all the roundabouts. */
function wentAt(
  round: Round,
  { area, notices: all }: Assessed,
  here: readonly Place[],
): Assessed | undefined {
  const known = here.filter((place) => wasJudged(round, place)).length;
  if (known === 0) return undefined;
  const notices = all.filter((notice) => 'place' in notice && here.includes(notice.place));
  return { area, all: known, well: Math.max(known - notices.length, 0), notices };
}

/** What there is to practise, the most dangerous first: the worst of each moment, and how many more it has. */
export function toPractise(
  notices: readonly Notice[],
): readonly { readonly notice: Notice; readonly others: number }[] {
  const kinds = notices.map(momentOf);
  return notices.flatMap((notice, i) => {
    const kind = kinds[i];
    if (kinds.indexOf(momentOf(notice)) !== i) return [];
    return [{ notice, others: kinds.filter((one) => one === kind).length - 1 }];
  });
}
