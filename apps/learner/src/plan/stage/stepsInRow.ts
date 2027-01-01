// The steps of today as the row on the door of Din plan has them (S32, WP-258):
// what the learner has done, what comes next, the end of the day once it is
// done, and the step after it.
import { useTranslation } from 'react-i18next';

import type { MomentState, PlanStep } from '@teoriproffs/core';

import { meaningColours } from '../../design/tokens';
import type { Part } from '../../home/parts';
import { meaningOfState } from '../Flag';
import type { PlanFacts } from '../planFacts';
import type { SessionRow, SessionView } from '../planView';
import { useStepText } from '../stepText';

type Done = Extract<SessionRow, { kind: 'done' }>['done'];

interface InRow {
  key: string;
  name: string;
  line: string;
}
/** A step that the learner has not done yet. */
export interface StepToDo extends InRow {
  kind: 'step';
  part: Part;
  step: PlanStep;
  minutes: number;
  /** The test area of a moment, whose thing stands on the disc. */
  area: string | undefined;
  locked: boolean;
  /** Whether it is the one that the plan has now. */
  first: boolean;
}
/** A step that they did today. */
export interface StepDone extends InRow {
  kind: 'done';
  part: Part;
  done: Done;
  area: string | undefined;
  /** What the check of a moment gave, and the colour of its words. */
  state: MomentState | undefined;
  ink: string;
}
/** The end of the day, once today's steps are done. */
export interface DayDone extends InRow {
  kind: 'end';
}
export type StepInRow = StepToDo | StepDone | DayDone;

/** What the steps say. The names of the moments come in the language of the app. */
export function useStepsInRow(facts: PlanFacts, examQuestions: number) {
  const { t } = useTranslation();
  const words = useStepText(facts, examQuestions);
  const areaOf = (moment: string) => facts.moments.find(({ id }) => id === moment)?.testArea;

  function toDo(
    step: PlanStep,
    minutes: number,
    { first, locked, tomorrow = false }: { first: boolean; locked: boolean; tomorrow?: boolean },
  ): StepToDo {
    const { part, name, flag, what } = words.planned(step, minutes);
    const line = tomorrow
      ? t('plan.page.tomorrow', { minutes })
      : step.kind === 'moment'
        ? t(step.lesson ? 'plan.page.lesson' : 'plan.page.check', { minutes })
        : step.kind === 'checks'
          ? t('plan.page.checks', { count: step.moments.length, minutes })
          : t('plan.page.line', { what: flag?.text ?? what ?? '', minutes });
    return {
      kind: 'step',
      key: `${step.kind}-${step.kind === 'moment' ? step.moment : tomorrow ? 'tomorrow' : ''}`,
      part,
      name,
      line,
      step,
      minutes,
      area: step.kind === 'moment' ? areaOf(step.moment) : undefined,
      locked,
      first,
    };
  }

  function did(done: Done, index: number): StepDone {
    const { part, name, flag } = words.done(done);
    const state = done.kind === 'check' ? done.state : undefined;
    return {
      kind: 'done',
      key: `done-${String(index)}`,
      part,
      name,
      line: flag?.text ?? '',
      done,
      area: done.kind === 'check' ? areaOf(done.moment) : undefined,
      state,
      ink: meaningColours[state === undefined ? 'good' : meaningOfState[state]].ink,
    };
  }

  return (session: SessionView): readonly StepInRow[] => {
    const { rows, finished, more, examTomorrow, studied } = session;
    const steps = rows.map((row, index): StepInRow =>
      row.kind === 'done'
        ? did(row.done, index)
        : toDo(row.step, row.minutes, { first: row.first, locked: row.locked }),
    );
    if (finished) {
      steps.push({
        kind: 'end',
        key: 'end',
        name: t('plan.session.done'),
        line: t('plan.page.studied', { count: studied }),
      });
      if (more !== undefined) {
        steps.push(toDo(more.step, more.minutes, { first: true, locked: session.startLocked }));
      }
    } else if (examTomorrow !== undefined) {
      steps.push(
        toDo({ kind: 'exam' }, examTomorrow, { first: false, locked: false, tomorrow: true }),
      );
    }
    return steps;
  };
}

/** The place in the row that the page begins with: what comes after the last thing done. */
export const beginsAt = (steps: readonly StepInRow[]): number =>
  Math.max(
    0,
    steps.findIndex(({ kind }) => kind !== 'done'),
  );
