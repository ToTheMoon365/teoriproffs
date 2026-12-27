// What the app adds to an introduction (S36): which situation has one, from
// where one sees each step best, and for how long a step stands so that one can
// read it and hear it. The engine has the steps with their provisions, and the
// interface texts have the words (SWR-APP-457, SWR-APP-458, SWR-APP-469).
import {
  introductionTo,
  stepsOf,
  type Introduction,
  type IntroductionStep,
} from '@teoriproffs/simulator';
import type { StoredSituation } from '@teoriproffs/local-store';
import type { TFunction } from 'i18next';

import type { View } from './view';

/** The introduction to a situation, when what happens in it has one. */
export const introductionOf = (situation: StoredSituation): Introduction | undefined =>
  situation.task === 'road' ? introductionTo(situation.event) : undefined;

/** How the scene shows a step (SWR-APP-462). The camera never stands still, so that the whole film is one soft take (SWR-APP-471). */
export interface Shot {
  /** Where one sees it best, until the learner chooses a view. */
  readonly view: View;
  /** From above: how much is left at its end of the wide picture with which the film begins, from 1 to 0. */
  readonly wide?: number;
  /** From behind: how far the camera has gone round the car by then, to its left side and in radians. */
  readonly swing?: number;
  /** From the seat: the side to which the eyes go, by way of the mirrors and as far as the blind spot. */
  readonly over?: 'left' | 'right';
}

export const shotsOf: Readonly<Record<Introduction, Readonly<Record<IntroductionStep, Shot>>>> = {
  joinMotorway: {
    look: { view: 'above', wide: 0.5 },
    speed: { view: 'behind', wide: 0, swing: 0.1 },
    signal: { view: 'behind', swing: 0.36 },
    shoulder: { view: 'seat', over: 'left' },
    gap: { view: 'above' },
  },
};

/** What a step says: its title, and one sentence or two that are short. */
export interface StepWords {
  readonly id: IntroductionStep;
  readonly title: string;
  readonly text: string;
}

export const wordsOf = (t: TFunction, introduction: Introduction): readonly StepWords[] =>
  stepsOf(introduction).map((id) => ({
    id,
    title: t(`simulator.introduction.${introduction}.steps.${id}.title`),
    text: t(`simulator.introduction.${introduction}.steps.${id}.text`),
  }));

/** How many letters the voice says in a second at its usual speed, which is slower than one reads, and what a step needs besides, in seconds. */
const voice = { letters: 14.5, rest: 1 };
/** Nobody has time to look at a shorter step than this, and the picture needs some time to come to another view, in seconds. */
const shortest = 4;
const comesThere = 2;
/** Over the shoulder the eyes go to three places, and rest at each, which takes longer than the words do, in seconds. */
const looksAround = 10.2;

/** For how long each step has to last, in seconds, when the voice speaks so fast (SWR-APP-469). */
export function lastsOf(
  introduction: Introduction,
  words: readonly StepWords[],
  speed: number,
): readonly number[] {
  const shots = shotsOf[introduction];
  return words.map(({ id, title, text }, index) => {
    const before = words[index - 1];
    const { view, over } = shots[id];
    const comes = before !== undefined && shots[before.id].view !== view ? comesThere : 0;
    const said = (title.length + text.length) / (voice.letters * speed) + voice.rest;
    return Math.max(Math.max(shortest, said) + comes, over === undefined ? 0 : looksAround);
  });
}
