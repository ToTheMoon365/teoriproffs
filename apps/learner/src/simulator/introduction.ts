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
} from '@teoriproffs/simulator';
import type { StoredSituation } from '@teoriproffs/local-store';
import type { TFunction } from 'i18next';

import type { View } from './view';

/** The introduction to a situation, when what happens in it has one. */
export function introductionOf(situation: StoredSituation): Introduction | undefined {
  if (situation.task === 'road') return introductionTo(situation.event);
  return situation.task === 'drive' ? 'driveInRing' : undefined;
}

/** What the eyes go to from the driver's seat: the mirror, the mirror on the side, where no mirror reaches, and those in a roundabout. */
export type EyesOn = 'mirror' | 'side' | 'blind' | 'ring';
/** What has its name in the scene: a gap, an exit or a distance on the road, or whoever the step is about. */
export type Named = 'gap' | 'exit' | 'distance' | 'slower' | 'faster' | 'joins';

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
  /** What has its name in the scene. */
  readonly names?: Named;
}

/** Before the car comes over, the eyes go to three places (SWR-APP-465). */
const around = ['mirror', 'side', 'blind'] as const;

const shots: { readonly [Shown in Introduction]: Readonly<Record<IntroductionStep<Shown>, Shot>> } =
  {
    joinMotorway: {
      look: { view: 'above', wide: 0.5, names: 'gap' },
      speed: { view: 'behind', wide: 0, swing: 0.1 },
      signal: { view: 'behind', swing: 0.36 },
      shoulder: { view: 'seat', eyes: around, side: 'left' },
      gap: { view: 'above' },
    },
    leaveMotorway: {
      look: { view: 'above', wide: 0.6 },
      signal: { view: 'behind', wide: 0, swing: -0.3, names: 'exit' },
      shoulder: { view: 'seat', eyes: around, side: 'right' },
      over: { view: 'above', swing: 0 },
      brake: { view: 'behind', swing: 0.12 },
    },
    passSlower: {
      look: { view: 'above', wide: 0.8, names: 'slower' },
      shoulder: { view: 'seat', wide: 0, eyes: around, side: 'left' },
      pass: { view: 'behind', swing: 0.34 },
      mirror: { view: 'seat', eyes: ['mirror'], side: 'right' },
      back: { view: 'above' },
    },
    changeLanes: {
      look: { view: 'above', wide: 0.8, names: 'faster' },
      wait: { view: 'behind', wide: 0, swing: -0.34 },
      shoulder: { view: 'seat', eyes: around, side: 'left' },
      over: { view: 'above' },
    },
    letIn: {
      look: { view: 'above', wide: 0.6, names: 'joins' },
      room: { view: 'behind', wide: 0, swing: -0.3 },
      comes: { view: 'behind', swing: 0.2 },
      distance: { view: 'above', names: 'distance' },
    },
    driveInRing: {
      slow: { view: 'above', wide: 0.4 },
      wait: { view: 'seat', wide: 0, eyes: ['ring'], side: 'left' },
      enter: { view: 'above', swing: -0.1 },
      signal: { view: 'behind', swing: -0.3 },
      out: { view: 'behind', swing: 0 },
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

/** How many letters the voice says in a second at its usual speed, which is slower than one reads, and what a step needs besides, in seconds. */
const voice = { letters: 14.5, rest: 1 };
/** Nobody has time to look at a shorter step than this, and the picture needs some time to come to another view, in seconds. */
const shortest = 4;
const comesThere = 2;
/** For how long the eyes rest at what they go to, and how long they need to come back to the road when the head was turned, in seconds. */
export const restsAt: Readonly<Record<EyesOn, number>> = {
  mirror: 3.4,
  side: 2.7,
  blind: 2.2,
  ring: 3.2,
};
export const backAgain = 1.9;
/** How much longer the camera is on its way into the car from above than from behind it, in seconds. */
export const longerIn = (before: Shot | undefined): number => (before?.view === 'above' ? 1.5 : 0);
/** For how long the eyes are away from the road, which can take longer than the words do, in seconds. */
const looksFor = (eyes: readonly EyesOn[]): number =>
  eyes.reduce((sum, one) => sum + restsAt[one], eyes.length > 0 ? backAgain : 0);

/** For how long each step has to last, in seconds, when the voice speaks so fast (SWR-APP-469). */
export function lastsOf(
  introduction: Introduction,
  words: readonly StepWords[],
  speed: number,
): readonly number[] {
  return words.map(({ id, title, text }, index) => {
    const last = words[index - 1];
    const before = last && shotOf(introduction, last.id);
    const { view, eyes = [] } = shotOf(introduction, id);
    const flies = before !== undefined && before.view !== view;
    const said = (title.length + text.length) / (voice.letters * speed) + voice.rest;
    const looks = eyes.length === 0 ? 0 : looksFor(eyes) + longerIn(before);
    return Math.max(Math.max(shortest, said) + (flies ? comesThere : 0), looks);
  });
}
