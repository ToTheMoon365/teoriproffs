// The introductions: before an exercise the learner sees how one does it, step
// by step, and then tries it (SYS-241, SYS-282). Here is which situations have
// one, and what each of its steps rests on. How the steps are driven is told
// where each place has its engine (road/film.ts), and the app has the words.
import { trafikforordningen, type CitedProvision } from './provisions.ts';
import { asksIn, type MotorwayEvent } from './road/events.ts';

/** The steps of each introduction, in the order in which one does them, with the provisions that each one rests on. */
const steps = {
  /** On to the motorway from its slip road. */
  joinMotorway: {
    look: ['3 kap. 23 §'],
    speed: ['3 kap. 23 §'],
    signal: ['3 kap. 65 §'],
    shoulder: ['3 kap. 43 §'],
    gap: ['3 kap. 2 §', '3 kap. 23 §'],
  },
} as const satisfies Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;

/** What an introduction shows. */
export type Introduction = keyof typeof steps;
export type IntroductionStep = keyof (typeof steps)[Introduction];

/** The steps of an introduction, in their order. */
export const stepsOf = (introduction: Introduction): readonly IntroductionStep[] =>
  Object.keys(steps[introduction]) as IntroductionStep[];

/** What a step of an introduction rests on. */
export const provisionsOfStep = (
  introduction: Introduction,
  step: IntroductionStep,
): readonly CitedProvision[] => steps[introduction][step].map(trafikforordningen);

/** The introduction to what happens in a drive on a motorway, when there is one. */
export const introductionTo = (event: MotorwayEvent): Introduction | undefined =>
  asksIn(event) === 'on' ? 'joinMotorway' : undefined;
