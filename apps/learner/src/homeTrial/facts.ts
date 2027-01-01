// What the new Homes show, from what today's Home already knows (WP-257):
// the greeting, one question with its line, how far the learner has come, and
// a line for each part of the app. In Swedish only, as all of the trial.
import { stepMinutes, type PlanStep } from '@teoriproffs/core';
import type { ReactNode } from 'react';

import type { Lock } from '../access/locks';
import type { Book } from '../book/book';
import type { NextStep, Standing, TestDay } from '../home/home';
import type { Part } from '../home/parts';
import type { OnCard } from '../newLearner/learnerOnCard';
import type { PlanFacts } from '../plan/planFacts';

import type { Stage } from './choice';
import { momentQuestions } from './questions';

/** The parts that have a place of their own in the new Homes. Din plan is with the learner's picture and on the road. */
export const places = ['book', 'signs', 'practice', 'exam', 'sim', 'drive'] as const;
export type Place = (typeof places)[number];

export const placeNames: Readonly<Record<Place, string>> = {
  book: 'Teorikunskap',
  signs: 'Vägmärken',
  practice: 'Övning',
  exam: 'Prov',
  sim: 'Simulator',
  drive: 'Övningskörning',
};

/** What today's Home hands over to the new ones. */
export interface TrialProps {
  learner: OnCard;
  testDay: TestDay;
  standing: Standing;
  book: Book;
  /** How much the learner knows, from 0 to 1, as the green of Din plan. */
  known: number;
  plan: PlanFacts | undefined;
  /** The next step as today's Home shows it, with what Börja does. */
  step: { title: string; meta?: string; locked?: boolean; start: () => void };
  /** The step of the plan behind it, or the step without a plan. */
  planStep: PlanStep | undefined;
  next: NextStep;
  /** Whether the session of today is done, and the step is one more. */
  finished: boolean;
  /** The line of Din plan, such as today's minutes. */
  planLine: string;
  signs: { known: number; total: number };
  situations: { solved: number; total: number };
  exam: { questions: number; minutes: number; inProgress: boolean };
  /** The name of the test area where the learner is weakest now. */
  weakest: string | undefined;
  locks: Readonly<Record<Part, Lock>>;
  /** Whether Home is in view and the launch screen has gone. */
  inView: boolean;
  openPart: (part: Part) => void;
  openProgress: () => void;
  openSettings: () => void;
  /** The tag that says what a tester has changed. */
  tag?: ReactNode;
  /** The popups and sheets that may lie over Home. */
  popups?: ReactNode;
}

/** What a new Home shows. */
export interface HomeView {
  hello: string;
  learner: OnCard;
  question: string;
  line: string;
  /** What the button says. */
  start: string;
  /** Whether the button leads to a page of its own, so that the car can drive there. A locked step and the start of an exam open a sheet over Home. */
  leaves: boolean;
  /** What is written at the flag, where the road ends, or nothing without a day for the test. */
  goal: string | undefined;
  /** How far the picture has come, from 0 on the first day to 1 when the learner is ready. */
  level: number;
  lines: Readonly<Record<Place, string>>;
  /** The line of Din plan, and that of Framsteg. */
  plan: string;
  progress: string;
}

/** The greeting at an hour of the day. */
function helloAt(hour: number, name: string): string {
  const hello =
    hour >= 5 && hour < 10 ? 'God morgon' : hour >= 18 && hour < 23 ? 'God kväll' : 'Hej';
  return name === '' ? hello : `${hello}, ${name}`;
}

/** The question over a step: the question of its moment, or the name of a moment that has none. */
function questionOf({ planStep, next, step: { title }, exam }: TrialProps): string {
  if (exam.inProgress) return 'Ditt prov pågår';
  switch (planStep?.kind) {
    case 'moment':
      return momentQuestions[planStep.moment] ?? title;
    case 'checks':
      return 'Minns du det här?';
    case 'mistakes':
      return 'Får du rätt nu?';
    case 'weak':
      return 'Redo för det svåra?';
    case 'warm-up':
      return 'Ska vi värma upp?';
    case 'repetition':
      return 'Sitter det kvar?';
    case 'questions':
      return 'Vad kan du redan?';
    case 'exam':
      return 'Redo för provet?';
    case undefined:
      break;
  }
  switch (next.kind) {
    case 'lesson':
      return momentQuestions[next.moment.moment.id] ?? title;
    case 'practice':
      return 'Vad kan du redan?';
    case 'exam':
      return 'Redo för provet?';
  }
}

/** Whether the step is an exam, whose start opens in a sheet over Home. */
function isExam({ planStep, next }: TrialProps): boolean {
  return (planStep ?? next).kind === 'exam';
}

/** The line under the question: what the step is, and how long it takes. */
function lineOf(props: TrialProps): string {
  const { step, planStep, plan, finished, exam } = props;
  if (step.locked === true) return 'Ingår i Hela vägen';
  if (isExam(props)) {
    return exam.inProgress
      ? 'Tiden går även om du väntar'
      : `Ett helt prov: ${String(exam.questions)} frågor på ${String(exam.minutes)} minuter`;
  }
  const minutes =
    planStep === undefined || plan === undefined
      ? undefined
      : Math.max(1, Math.round(stepMinutes(planStep, plan.plan.times)));
  // The last word, the number and its unit stay together when the line breaks.
  const line =
    minutes === undefined ? step.title : `${step.title},\u00a0${String(minutes)}\u00a0min`;
  return finished ? `Klar för idag. Mer? ${line}` : line;
}

function days(count: number): string {
  return count === 1 ? 'imorgon' : `om ${String(count)} dagar`;
}

/** What is written at the flag. */
function goalOf(testDay: TestDay): string | undefined {
  switch (testDay.kind) {
    case 'days':
      return `Provet ${days(testDay.days)}`;
    case 'today':
      return 'Provet är idag';
    default:
      return undefined;
  }
}

/** How far the picture comes: the learner is ready before every last thing is known. */
const readyAt = 0.9;

export function levelOf(known: number, stage: Stage): number {
  switch (stage) {
    case 'first day':
      return 0;
    case 'halfway':
      return 0.5;
    case 'ready':
      return 1;
    case 'own':
      return Math.min(1, Math.max(0, known / readyAt));
  }
}

/** Everything that a new Home says. */
export function homeView(props: TrialProps, stage: Stage, now = new Date()): HomeView {
  const { learner, testDay, book, step, signs, situations, exam, weakest } = props;
  const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);
  const of = (done: number, total: number, first: string, rest: string) =>
    done === 0 ? `${String(total)} ${first}` : `${String(done)} av ${String(total)} ${rest}`;
  return {
    hello: helloAt(now.getHours(), learner.name),
    learner,
    question: questionOf(props),
    line: lineOf(props),
    start: step.locked === true ? 'Öppna' : exam.inProgress ? 'Fortsätt' : 'Börja',
    leaves: step.locked !== true && (exam.inProgress || !isExam(props)),
    goal: goalOf(testDay),
    level: levelOf(props.known, stage),
    lines: {
      book: of(understood, book.momentCount, 'moment väntar på dig', 'moment förstådda'),
      signs:
        signs.known === 0
          ? `${String(signs.total)} skyltar att lära känna`
          : `Du kan ${String(signs.known)} av ${String(signs.total)} skyltar`,
      practice: weakest === undefined ? 'Frågor från hela teorin' : `Svagast just nu: ${weakest}`,
      exam:
        testDay.kind === 'days'
          ? `Ditt prov är ${days(testDay.days)}`
          : testDay.kind === 'today'
            ? 'Ditt prov är idag'
            : `${String(exam.questions)} frågor på ${String(exam.minutes)} minuter`,
      sim:
        situations.total === 0
          ? 'Kommer snart'
          : of(situations.solved, situations.total, 'situationer att klara', 'situationer klarade'),
      drive: 'Inför nästa körlektion',
    },
    plan: props.planLine,
    progress: progressLine(props.standing),
  };
}

/** The likely score, or how far it is to it. */
function progressLine(standing: Standing): string {
  switch (standing.kind) {
    case 'score':
      return `Du skulle få ${String(standing.expected)} av ${String(standing.scored)} rätt idag`;
    case 'first':
      return `${String(standing.left)} frågor till din första bild`;
    default:
      return 'Så långt har du kommit';
  }
}
