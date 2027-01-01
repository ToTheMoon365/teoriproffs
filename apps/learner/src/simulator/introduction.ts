// What the app adds to an introduction (S36): which situation has one, from
// where one sees each step best, and for how long a step stands so that one can
// read it and hear it. The engine has the steps with their provisions, and the
// interface texts have the words (SWR-APP-457, SWR-APP-458, SWR-APP-469).
import {
  introductionTo,
  provisionsOfStep,
  stepsOf,
  type Introduction,
  type CitedProvision,
  type IntroductionStep,
  type OwnSign,
  type RoadIntroduction,
} from '@teoriproffs/simulator';
import type { StoredSituation } from '@teoriproffs/local-store';
import type { TFunction } from 'i18next';

import type { View } from './view';

/** The introductions of the exercises in which the learner gives the order in a crossing. */
const inCrossings: ReadonlyMap<string, Introduction> = new Map([
  ['no-signs', 'yieldToRight'],
  ['give-way', 'giveWay'],
  ['stop', 'stopAtLine'],
  ['main-road', 'onMainRoad'],
  ['left-turn', 'turnLeft'],
  ['right-turn', 'turnRight'],
  ['walkers', 'letWalk'],
]);

/** The introduction to a situation, when what happens in it has one. */
export function introductionOf(situation: StoredSituation): Introduction | undefined {
  if (situation.task === 'road') return introductionTo(situation.event);
  if (situation.task === 'order') return inCrossings.get(situation.exercise);
  return situation.walks === undefined ? 'driveInRing' : 'letWalkInRing';
}

const inCar = ['mirror', 'side', 'blind'] as const;
/** The signs that a film on a long road names, by their codes in Vägmärkesförordningen. */
export type NamedSign = 'A1' | 'A19' | 'A35' | 'A36' | 'E5' | 'F4';
/** The sign that the film of a road begins with. */
export const signsOfFilms: Readonly<Partial<Record<RoadIntroduction, NamedSign>>> = {
  slowForBend: 'A1',
  intoVillage: 'E5',
  stopForTrain: 'A35',
  lookForTrain: 'A36',
  brakeForDeer: 'A19',
  leaveMotorway: 'F4',
};
/** The mirror, the mirror on the side, and where no mirror reaches. */
export type InCar = (typeof inCar)[number];
/**
 * What the eyes go to from the driver's seat: something in the car or beside it, those in a roundabout,
 * who comes from a side, those who walk over the road, the road on through a bend, or its two edges.
 */
export type EyesOn =
  InCar | 'ring' | 'toLeft' | 'toRight' | 'walks' | 'bend' | 'leftEdge' | 'rightEdge';
/** Whether it is a part of the car, which then has its name there. */
export const isInCar = (eyes: EyesOn): eyes is InCar => inCar.some((one) => one === eyes);
/**
 * What has its name in the scene: a gap, an exit, a distance or the place to brake on the road, the
 * learner's sign, or that of each crossing for those who walk, those who drive first at a crossing or wait
 * for the learner, or whoever else the step is about.
 */
type Named =
  | 'gap'
  | 'exit'
  | 'distance'
  | 'brakes'
  | 'turns'
  | 'slower'
  | 'faster'
  | 'passes'
  | 'queue'
  | 'deer'
  | 'joins'
  | 'sign'
  | 'first'
  | 'waits'
  | 'cyclist'
  | 'walks';
/** All that has a name in a film. Each sign has its own. */
export type Marked = Exclude<Named, 'sign'> | OwnSign | NamedSign | InCar;

/** How the scene shows a step (SWR-APP-462). The camera never stands still, so that the whole film is one soft take (SWR-APP-471). */
export interface Shot {
  /** Where one sees it best, until the learner chooses a view. */
  readonly view: View;
  /** From above: how much is left at its end of the wide picture with which the film begins, from 1 to 0. */
  readonly wide?: number;
  /** From behind: how far the camera has gone round the car by then, to its left side and in radians. */
  readonly swing?: number;
  /** From the seat: what the eyes go to, one after the other, and on which side of the car that is. */
  readonly eyes?: readonly EyesOn[];
  readonly side?: 'left' | 'right';
  /** For how long they are on the road first, in seconds, when the camera is in the car already. */
  readonly after?: number;
  /** What has its name in the scene. */
  readonly names?: Named;
}

/** Before the arrow comes on, the eyes go to three places, and in this order (SWR-APP-465, D-225). */
const around = inCar;
/** Where nobody can be beside the car, they go to the two mirrors. */
const mirrors = ['mirror', 'side'] as const;
/** Where others come from both sides, the eyes go to the left once more at last, from where the first of them would come. */
const bothWays = ['toLeft', 'toRight', 'toLeft'] as const;

const shots: { readonly [Shown in Introduction]: Readonly<Record<IntroductionStep<Shown>, Shot>> } =
  {
    joinMotorway: {
      look: { view: 'above', wide: 0.8, names: 'gap' },
      speed: { view: 'behind', wide: 0, swing: 0.3 },
      shoulder: { view: 'seat', eyes: around, side: 'left' },
      signal: { view: 'behind', swing: 0.12 },
      gap: { view: 'above' },
    },
    leaveMotorway: {
      look: { view: 'above', wide: 0.6, names: 'sign' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'right' },
      signal: { view: 'behind', swing: -0.3, names: 'exit' },
      over: { view: 'above', swing: 0 },
      brake: { view: 'behind', swing: 0.12 },
    },
    passSlower: {
      look: { view: 'above', wide: 0.8, names: 'slower' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      pass: { view: 'behind', swing: 0.3 },
      mirror: { view: 'seat', eyes: around, side: 'right' },
      back: { view: 'above' },
    },
    changeLanes: {
      look: { view: 'above', wide: 0.8, names: 'faster' },
      wait: { view: 'behind', wide: 0, swing: -0.3 },
      shoulder: { view: 'seat', eyes: around, side: 'left' },
      over: { view: 'above' },
    },
    letIn: {
      look: { view: 'above', wide: 0.6, names: 'joins' },
      room: { view: 'behind', wide: 0, swing: -0.3 },
      comes: { view: 'behind', swing: 0.2 },
      distance: { view: 'above', names: 'distance' },
    },
    keepDistance: {
      gap: { view: 'above', wide: 0.3, names: 'distance' },
      far: { view: 'behind', wide: 0, swing: 0.24, names: 'turns' },
      mirror: { view: 'seat', eyes: ['mirror'] },
      slow: { view: 'behind', swing: -0.2 },
      drive: { view: 'above', swing: 0 },
    },
    slowForBend: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      slow: { view: 'behind', wide: 0, swing: 0.28, names: 'brakes' },
      look: { view: 'seat', eyes: ['bend'] },
      through: { view: 'behind', swing: -0.24 },
      out: { view: 'above', swing: 0 },
    },
    intoVillage: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      slow: { view: 'behind', wide: 0, swing: 0.28, names: 'brakes' },
      watch: { view: 'seat', eyes: ['leftEdge', 'rightEdge'], after: 0.9 },
      hold: { view: 'behind', swing: 0 },
    },
    stopForTrain: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      lights: { view: 'behind', wide: 0, swing: 0.3 },
      train: { view: 'seat' },
      // The camera stays in the car, and one looks for another train.
      clear: { view: 'seat', eyes: ['toLeft', 'toRight'], after: 0.9 },
      over: { view: 'behind', swing: 0.1 },
    },
    lookForTrain: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      slow: { view: 'behind', wide: 0, swing: 0.28, names: 'brakes' },
      look: { view: 'seat', eyes: bothWays },
      over: { view: 'behind', swing: 0 },
    },
    brakeForDeer: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      brake: { view: 'behind', wide: 0, swing: 0.16, names: 'deer' },
      more: { view: 'behind', swing: -0.12, names: 'deer' },
      drive: { view: 'behind', swing: 0 },
    },
    passTractor: {
      behind: { view: 'above', wide: 0.6, names: 'slower' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      pass: { view: 'behind', swing: 0.3 },
      // Whoever is beside the car now is the one that it has just driven past, and the mirrors show them.
      mirror: { view: 'seat', eyes: mirrors, side: 'right' },
      back: { view: 'above', swing: 0 },
    },
    passCyclist: {
      behind: { view: 'above', wide: 0.6, names: 'slower' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      pass: { view: 'behind', swing: 0.3 },
      mirror: { view: 'seat', eyes: mirrors, side: 'right' },
      back: { view: 'above', swing: 0 },
    },
    passCar: {
      behind: { view: 'above', wide: 0.6, names: 'slower' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      pass: { view: 'behind', swing: 0.3 },
      mirror: { view: 'seat', eyes: mirrors, side: 'right' },
      back: { view: 'above', swing: 0 },
    },
    letPast: {
      mirror: { view: 'seat', eyes: ['mirror'] },
      keep: { view: 'above', wide: 0.8, names: 'passes' },
      comes: { view: 'behind', wide: 0, swing: -0.28 },
      gap: { view: 'above', swing: 0, names: 'distance' },
    },
    turnOffLeft: {
      look: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      signal: { view: 'behind', swing: 0.28, names: 'brakes' },
      wait: { view: 'above', names: 'first' },
      // One sees the last of them drive by, and then the eyes go to the mirror once more.
      mirror: { view: 'seat', eyes: ['side'], side: 'left', after: 1.2 },
      turn: { view: 'behind', swing: 0 },
    },
    driveOnWithQueue: {
      mirror: { view: 'seat', eyes: ['mirror'] },
      ahead: { view: 'above', wide: 0.8, names: 'queue' },
      on: { view: 'behind', wide: 0, swing: 0.28 },
      later: { view: 'above', swing: 0 },
    },
    driveInRing: {
      slow: { view: 'above', wide: 0.4 },
      wait: { view: 'seat', wide: 0, eyes: ['ring'], side: 'left' },
      // The camera stays in the car, and looks in the mirrors once it is in the ring.
      enter: { view: 'seat', eyes: mirrors, side: 'right', after: 1.1 },
      out: { view: 'behind', swing: 0.24 },
      walks: { view: 'behind', swing: -0.3, names: 'walks' },
    },
    letWalkInRing: {
      sign: { view: 'above', wide: 0.9, names: 'sign' },
      stop: { view: 'seat', wide: 0, eyes: ['walks'], after: 0.4 },
      // The eyes go to those in the ring as the car comes to the line, and to the mirrors once it is there itself.
      enter: { view: 'seat', eyes: ['toLeft', ...mirrors], side: 'right', after: 0.6 },
      out: { view: 'seat', eyes: ['walks'], after: 0.4 },
      walks: { view: 'behind', swing: 0.24, names: 'walks' },
    },
    yieldToRight: {
      look: { view: 'above', wide: 0.5 },
      slow: { view: 'behind', wide: 0, swing: 0.24 },
      right: { view: 'seat', eyes: ['toRight'] },
      wait: { view: 'above', names: 'first' },
      drive: { view: 'above', wide: 0.16, names: 'waits' },
    },
    giveWay: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      slow: { view: 'behind', wide: 0, swing: 0.28 },
      wait: { view: 'above', swing: 0, names: 'first' },
      look: { view: 'seat', eyes: bothWays },
      drive: { view: 'behind', swing: 0.2 },
    },
    stopAtLine: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      stop: { view: 'behind', wide: 0, swing: 0.34 },
      look: { view: 'seat', eyes: bothWays },
      drive: { view: 'behind', swing: 0 },
    },
    onMainRoad: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      // From the seat a hedge hides those who come from the sides.
      look: { view: 'behind', wide: 0, swing: 0.34 },
      ready: { view: 'above', names: 'waits' },
      drive: { view: 'behind', swing: 0 },
    },
    turnLeft: {
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      place: { view: 'behind', swing: 0.18 },
      look: { view: 'above', names: 'first' },
      wait: { view: 'above', names: 'walks' },
      turn: { view: 'behind', swing: 0 },
    },
    turnRight: {
      mirrors: { view: 'seat', wide: 0, eyes: around, side: 'right' },
      behind: { view: 'behind', swing: -0.16, names: 'cyclist' },
      // The head turns to those who walk when the camera is in the car.
      walks: { view: 'seat', eyes: ['walks'], after: 1.1 },
      turn: { view: 'behind', swing: 0 },
    },
    letWalk: {
      sign: { view: 'above', wide: 0.5, names: 'sign' },
      slow: { view: 'behind', wide: 0, swing: 0.28 },
      walks: { view: 'seat', eyes: ['walks'], after: 1.1 },
      drive: { view: 'behind', swing: -0.2 },
    },
  };

/** How the scene shows a step. */
export function shotOf(introduction: Introduction, step: IntroductionStep): Shot {
  const all: Readonly<Partial<Record<IntroductionStep, Shot>>> = shots[introduction];
  return all[step] ?? { view: 'above' };
}

/** What a step says: its title, and one sentence or two that are short. */
export interface StepWords {
  readonly id: IntroductionStep;
  readonly title: string;
  readonly text: string;
  readonly sources: readonly CitedProvision[];
}

/** The keys of the words of every step. The type check fails when one of them has no text. */
type StepKey = {
  [
    Shown in Introduction
  ]: `simulator.introduction.${Shown}.steps.${IntroductionStep<Shown>}.${'title' | 'text'}`;
}[Introduction];

export const wordsOf = (t: TFunction, introduction: Introduction): readonly StepWords[] =>
  stepsOf(introduction).map((id) => {
    const says = (what: 'title' | 'text'): string =>
      t(`simulator.introduction.${introduction}.steps.${id}.${what}` as StepKey);
    return {
      id,
      title: says('title'),
      text: says('text'),
      sources: provisionsOfStep(introduction, id),
    };
  });

/** The names of all that has one in a film. Those that the learner meets in a question too have the same name there. */
export const marksOf = (t: TFunction): Readonly<Record<Marked, string>> => ({
  ...t('simulator.introduction.marks', { returnObjects: true }),
  ...t('simulator.signs', { returnObjects: true }),
  first: t('simulator.marks.first'),
  cyclist: t('simulator.names.bike'),
});

/** How many letters the voice says in a second at its usual speed, which is slower than one reads, and what a step needs besides, in seconds. */
const voice = { letters: 14.5, rest: 0.9 };
/** Nobody has time to look at a shorter step than this, and the picture needs some time to come to another view, in seconds. */
const shortest = 3.4;
const comesThere = 0.6;
/** For how long the eyes go to something and rest there, and how long they need to come back to the road from it, in seconds. */
const restsAt: Readonly<Record<EyesOn, number>> = {
  mirror: 1.1,
  side: 1.5,
  blind: 2.3,
  ring: 2.4,
  toLeft: 1.8,
  toRight: 2.1,
  walks: 3,
  bend: 2.6,
  leftEdge: 1.7,
  rightEdge: 1.9,
};
const backFrom: Readonly<Record<EyesOn, number>> = {
  mirror: 0,
  side: 1.1,
  blind: 2,
  ring: 1.5,
  toLeft: 1.4,
  toRight: 1.4,
  walks: 0.4,
  bend: 0.7,
  leftEdge: 0.9,
  rightEdge: 0.9,
};
/** How long the camera needs until one sees the mirror, on its way into the car, and how much longer that is from above than from behind it, in seconds. In the car the head comes back to it from what it was turned to. */
const comesIn = { car: 1.1, fromAbove: 1 };

/** What the eyes go to, and from when until when, in seconds of a step. */
export interface Look {
  readonly at: EyesOn;
  readonly from: number;
  readonly until: number;
}

/**
 * What the eyes go to in a step, one after the other, and when they have to
 * leave the last of it to be back on the road. `before` is how the scene shows
 * the step before.
 */
export function looksIn({ eyes = [], after = 0 }: Shot, before: Shot | undefined): readonly Look[] {
  // Every film begins from above.
  const { view } = before ?? { view: 'above' };
  let until = after + (view === 'above' ? comesIn.fromAbove : 0);
  return eyes.map((at, index) => {
    const from = until;
    const last = eyes[index - 1];
    until += restsAt[at];
    if (at === 'mirror') {
      until += last === undefined ? (view === 'seat' ? 0 : comesIn.car) : backFrom[last];
    }
    return { at, from, until };
  });
}
/** For how long the eyes are away from the road, which can take longer than the words do, in seconds. */
export function looksFor(shot: Shot, before: Shot | undefined): number {
  const last = looksIn(shot, before).at(-1);
  return last === undefined ? 0 : last.until + backFrom[last.at];
}

/** For how long each step has to last, in seconds, when the voice speaks so fast (SWR-APP-469). */
export function lastsOf(
  introduction: Introduction,
  words: readonly StepWords[],
  speed: number,
): readonly number[] {
  return words.map(({ id, title, text }, index) => {
    const last = words[index - 1];
    const before = last && shotOf(introduction, last.id);
    const shot = shotOf(introduction, id);
    const flies = before !== undefined && before.view !== shot.view;
    const said = (title.length + text.length) / (voice.letters * speed) + voice.rest;
    return Math.max(Math.max(shortest, said) + (flies ? comesThere : 0), looksFor(shot, before));
  });
}
