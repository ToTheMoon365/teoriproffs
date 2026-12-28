// The introductions: before an exercise the learner sees how one does it, step
// by step, and then tries it (SYS-241, SYS-282). Here is which situations have
// one, and what each of its steps rests on. How the steps are driven is told
// where each place has its engine (road/film.ts, ring-film.ts and
// crossing-film.ts), and the app has the words.
import { trafikforordningen, vagmarkesforordningen, type CitedProvision } from './provisions.ts';
import {
  asksIn,
  isOnCountryRoad,
  type Asks,
  type CountryEvent,
  type RoadEvent,
} from './road/events.ts';

const by = (...sections: readonly string[]): readonly CitedProvision[] =>
  sections.map(trafikforordningen);
const bySigns = (...sections: readonly string[]): readonly CitedProvision[] =>
  sections.map(vagmarkesforordningen);

/**
 * The steps of each introduction, in the order in which one does them, with the
 * provisions that each one rests on. Before every arrow comes a step in which
 * one looks (D-225): in the mirror and in the one on that side, and over the
 * shoulder wherever somebody can be beside. In a roundabout with one lane
 * nobody can, and there the eyes go on to the crossing at the exit.
 */
const steps = {
  /** On to the motorway from its slip road. */
  joinMotorway: {
    look: by('3 kap. 23 §'),
    speed: by('3 kap. 23 §'),
    shoulder: by('3 kap. 43 §'),
    signal: by('3 kap. 65 §'),
    gap: by('3 kap. 2 §', '3 kap. 23 §'),
  },
  /** Off it by the next exit. */
  leaveMotorway: {
    look: by('3 kap. 23 §'),
    shoulder: by('3 kap. 43 §'),
    signal: by('3 kap. 65 §'),
    over: by('3 kap. 16 §', '3 kap. 23 §'),
    brake: [vagmarkesforordningen('2 kap. 8 §')],
  },
  /** Past somebody slow, and back to the right lane. */
  passSlower: {
    look: by('3 kap. 2 §'),
    shoulder: by('3 kap. 43 §'),
    pass: by('3 kap. 37 §', '3 kap. 65 §'),
    mirror: by('3 kap. 37 §', '3 kap. 43 §'),
    back: by('3 kap. 37 §', '3 kap. 65 §'),
  },
  /** Over to the left lane, where somebody comes fast from behind. */
  changeLanes: {
    look: by('3 kap. 43 §'),
    wait: by('3 kap. 43 §'),
    shoulder: by('3 kap. 43 §'),
    over: by('3 kap. 16 §', '3 kap. 65 §'),
  },
  /** Room for who comes on the slip road beside. */
  letIn: {
    look: by('3 kap. 43 §'),
    room: by('3 kap. 43 §'),
    comes: by('3 kap. 16 §', '3 kap. 43 §'),
    distance: by('3 kap. 2 §'),
  },
  /** Behind somebody who slows down and leaves the country road. */
  keepDistance: {
    gap: by('3 kap. 2 §'),
    far: by('3 kap. 14 §'),
    mirror: by('3 kap. 43 §'),
    slow: by('3 kap. 16 §'),
    drive: by('3 kap. 16 §'),
  },
  /** Through a sharp bend. */
  slowForBend: {
    sign: bySigns('2 kap. 5 §', '2 kap. 12 §'),
    slow: by('3 kap. 15 §'),
    look: by('3 kap. 14 §'),
    through: by('3 kap. 14 §'),
    out: by('3 kap. 14 §'),
  },
  /** Into a village, where the speed is lower from its sign on. */
  intoVillage: {
    sign: bySigns('2 kap. 12 §', '2 kap. 8 §'),
    slow: [...bySigns('2 kap. 8 §'), ...by('3 kap. 17 §')],
    watch: by('3 kap. 15 §'),
    hold: by('3 kap. 17 §'),
  },
  /** Up to a railway with barriers when a train comes, and over it afterwards. */
  stopForTrain: {
    sign: bySigns('2 kap. 5 §'),
    lights: by('2 kap. 7 §'),
    train: by('2 kap. 7 §'),
    clear: by('2 kap. 7 §'),
    over: by('2 kap. 7 §'),
  },
  /** Over a railway that has no lights and no barriers. */
  lookForTrain: {
    sign: bySigns('2 kap. 5 §'),
    slow: by('2 kap. 7 §'),
    look: by('2 kap. 7 §'),
    over: by('2 kap. 7 §'),
  },
  /** Where one deer runs over the road, and another one after it. */
  brakeForDeer: {
    sign: bySigns('2 kap. 5 §'),
    brake: by('3 kap. 14 §'),
    more: by('3 kap. 14 §'),
    drive: by('3 kap. 14 §'),
  },
  /** Past a tractor, in the lane of those who come towards the learner. */
  passTractor: {
    behind: by('3 kap. 2 §', '3 kap. 36 §'),
    shoulder: by('3 kap. 32 §', '3 kap. 43 §'),
    pass: by('3 kap. 36 §', '3 kap. 65 §'),
    mirror: by('3 kap. 37 §', '3 kap. 43 §'),
    back: by('3 kap. 37 §', '3 kap. 65 §'),
  },
  /** Past somebody who cycles, with more room beside them. */
  passCyclist: {
    behind: by('3 kap. 2 §', '3 kap. 36 §'),
    shoulder: by('3 kap. 32 §', '3 kap. 43 §'),
    pass: by('3 kap. 33 §', '3 kap. 65 §'),
    mirror: by('3 kap. 37 §', '3 kap. 43 §'),
    back: by('3 kap. 37 §', '3 kap. 65 §'),
  },
  /** Past a slow car on a road where others come towards. */
  passCar: {
    behind: by('3 kap. 11 §', '3 kap. 36 §'),
    shoulder: by('3 kap. 32 §', '3 kap. 43 §'),
    pass: [trafikforordningen('3 kap. 65 §'), vagmarkesforordningen('2 kap. 8 §')],
    mirror: by('3 kap. 37 §', '3 kap. 43 §'),
    back: by('3 kap. 37 §', '3 kap. 65 §'),
  },
  /** Somebody behind drives past the learner. */
  letPast: {
    mirror: by('3 kap. 38 §'),
    keep: by('3 kap. 38 §'),
    comes: by('3 kap. 43 §'),
    gap: by('3 kap. 2 §'),
  },
  /** To the left off the country road, where others come towards the learner. */
  turnOffLeft: {
    look: by('3 kap. 26 §', '3 kap. 43 §'),
    signal: by('3 kap. 16 §', '3 kap. 65 §'),
    wait: by('3 kap. 24 §', '3 kap. 26 §'),
    mirror: by('3 kap. 26 §'),
    turn: by('3 kap. 24 §', '3 kap. 26 §'),
  },
  /** On past the side road to the left, with a queue behind and no gap between those who come towards. */
  driveOnWithQueue: {
    mirror: by('3 kap. 26 §'),
    ahead: by('3 kap. 24 §'),
    on: by('3 kap. 16 §', '3 kap. 26 §'),
    later: by('3 kap. 26 §'),
  },
  /** Through a roundabout, straight on. */
  driveInRing: {
    slow: by('3 kap. 22 §'),
    wait: by('3 kap. 22 §'),
    enter: by('3 kap. 22 §', '3 kap. 43 §'),
    out: by('3 kap. 65 §'),
    walks: by('3 kap. 61 §'),
  },
  /** Through a roundabout where people walk over the road on the way in and on the way out. */
  letWalkInRing: {
    sign: bySigns('2 kap. 6 §'),
    stop: by('3 kap. 5 §', '3 kap. 61 §'),
    enter: by('3 kap. 22 §', '3 kap. 43 §'),
    out: by('3 kap. 61 §', '3 kap. 65 §'),
    walks: by('3 kap. 61 §', '3 kap. 62 §'),
  },
  /** Over a crossing without signs, where one comes from the right and one from the left. */
  yieldToRight: {
    look: by('3 kap. 18 §'),
    slow: by('3 kap. 5 §'),
    right: by('3 kap. 18 §'),
    wait: by('3 kap. 5 §', '3 kap. 18 §'),
    drive: by('3 kap. 18 §'),
  },
  /** Over a main road, for which one gives way. */
  giveWay: {
    sign: by('3 kap. 21 §'),
    slow: by('3 kap. 5 §'),
    wait: by('3 kap. 5 §', '3 kap. 21 §'),
    look: by('3 kap. 21 §'),
    drive: by('3 kap. 5 §'),
  },
  /** Over a main road from a stop sign. */
  stopAtLine: {
    sign: by('3 kap. 19 §'),
    stop: by('3 kap. 19 §'),
    look: by('3 kap. 5 §', '3 kap. 19 §'),
    drive: by('3 kap. 5 §', '3 kap. 19 §'),
  },
  /** Along a main road, on which the others give way. */
  onMainRoad: {
    sign: by('3 kap. 21 §'),
    look: by('2 kap. 1 §'),
    ready: by('3 kap. 14 §', '3 kap. 15 §'),
    drive: by('3 kap. 16 §'),
  },
  /** To the left, where others come towards the learner. */
  turnLeft: {
    shoulder: by('3 kap. 43 §'),
    place: by('3 kap. 26 §', '3 kap. 65 §'),
    look: by('3 kap. 24 §'),
    wait: by('3 kap. 24 §', '3 kap. 61 §'),
    turn: by('3 kap. 24 §', '3 kap. 26 §'),
  },
  /** To the right, where somebody cycles straight on and others walk over the road into which one turns. */
  turnRight: {
    mirrors: by('3 kap. 43 §'),
    behind: by('3 kap. 26 §', '3 kap. 65 §'),
    walks: by('3 kap. 24 §', '3 kap. 61 §'),
    turn: by('3 kap. 26 §', '3 kap. 61 §'),
  },
  /** Straight on over a crossing for those who walk, where some come from both sides. */
  letWalk: {
    sign: [vagmarkesforordningen('2 kap. 6 §')],
    slow: by('3 kap. 15 §', '3 kap. 61 §'),
    walks: by('3 kap. 61 §'),
    drive: by('2 kap. 1 §', '3 kap. 61 §'),
  },
} as const satisfies Readonly<Record<string, Readonly<Record<string, readonly CitedProvision[]>>>>;

/** What an introduction shows. */
export type Introduction = keyof typeof steps;
/** Those in which one comes to a crossing. */
export type CrossingIntroduction = (typeof inCrossings)[number];
/** Those in which one drives through a roundabout. */
export type RingIntroduction = (typeof inRing)[number];
/** Those in which one drives on a long road: on the country road, or on the motorway. */
export type CountryIntroduction = (typeof onCountryRoad)[number];
export type RoadIntroduction = Exclude<Introduction, RingIntroduction | CrossingIntroduction>;
export type MotorwayIntroduction = Exclude<RoadIntroduction, CountryIntroduction>;
/** The steps of an introduction, or of any of them. */
export type IntroductionStep<Shown extends Introduction = Introduction> = Shown extends Introduction
  ? keyof (typeof steps)[Shown]
  : never;

export const introductions = Object.keys(steps) as readonly Introduction[];

const inCrossings = [
  'yieldToRight',
  'giveWay',
  'stopAtLine',
  'onMainRoad',
  'turnLeft',
  'turnRight',
  'letWalk',
] as const;
/** Whether an introduction shows how one comes to a crossing. */
export const isInCrossing = (introduction: Introduction): introduction is CrossingIntroduction =>
  inCrossings.some((one) => one === introduction);

const inRing = ['driveInRing', 'letWalkInRing'] as const;
/** Whether an introduction shows how one drives through a roundabout. */
export const isInRing = (introduction: Introduction): introduction is RingIntroduction =>
  inRing.some((one) => one === introduction);

const onCountryRoad = [
  'keepDistance',
  'slowForBend',
  'intoVillage',
  'stopForTrain',
  'lookForTrain',
  'brakeForDeer',
  'passTractor',
  'passCyclist',
  'passCar',
  'letPast',
  'turnOffLeft',
  'driveOnWithQueue',
] as const;
/** Whether an introduction shows how one drives on the country road. */
export const isAboutCountryRoad = (
  introduction: Introduction,
): introduction is CountryIntroduction => onCountryRoad.some((one) => one === introduction);

/** The steps of an introduction, in their order. */
export const stepsOf = <Shown extends Introduction>(
  introduction: Shown,
): readonly IntroductionStep<Shown>[] =>
  Object.keys(steps[introduction]) as unknown as readonly IntroductionStep<Shown>[];

/** What a step of an introduction rests on. */
export const provisionsOfStep = <Shown extends Introduction>(
  introduction: Shown,
  step: IntroductionStep<Shown>,
): readonly CitedProvision[] => {
  const all: Readonly<Partial<Record<IntroductionStep, readonly CitedProvision[]>>> =
    steps[introduction];
  return all[step] ?? [];
};

const byAsks: Readonly<Partial<Record<Asks, MotorwayIntroduction>>> = {
  on: 'joinMotorway',
  off: 'leaveMotorway',
  pass: 'passSlower',
  over: 'changeLanes',
  along: 'letIn',
};
const byEvent: Readonly<Partial<Record<CountryEvent, CountryIntroduction>>> = {
  ahead: 'keepDistance',
  closeBehind: 'keepDistance',
  bend: 'slowForBend',
  village: 'intoVillage',
  barriers: 'stopForTrain',
  queueAtRails: 'stopForTrain',
  openRails: 'lookForTrain',
  deer: 'brakeForDeer',
  tractor: 'passTractor',
  cyclist: 'passCyclist',
  slowCar: 'passCar',
  wholeLine: 'passCar',
  shortGap: 'passCar',
  passedFirst: 'passCar',
  turnsLeft: 'passCar',
  overtaken: 'letPast',
  leftFree: 'turnOffLeft',
  leftClose: 'turnOffLeft',
  leftMeets: 'turnOffLeft',
  leftQueue: 'driveOnWithQueue',
  leftHidden: 'turnOffLeft',
  leftPassed: 'turnOffLeft',
  outOfVillage: 'intoVillage',
  redLight: 'stopForTrain',
  barriersRise: 'stopForTrain',
  walker: 'passCyclist',
  queueBehind: 'passTractor',
};
/** The introduction to what happens in a drive on a long road, when there is one. */
export const introductionTo = (event: RoadEvent): RoadIntroduction | undefined =>
  isOnCountryRoad(event) ? byEvent[event] : byAsks[asksIn(event)];
