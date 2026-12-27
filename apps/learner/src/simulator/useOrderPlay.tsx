// Vem kör först? (S36): the learner gives everyone a number in the scene or in
// the list, sees them drive in that order, and reads why (SWR-APP-358 to
// SWR-APP-368).
import type { StoredOrder } from '@teoriproffs/local-store';
import { RightOfWay } from '@teoriproffs/simulator';
import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';

import { answerHaptic, choiceHaptic } from '../design/haptics';

import { next, noAnswer, type Answer, type Step } from './answer';
import { keepPace } from './choices';
import { answers, type Play, type PlayPage } from './play';
import { SituationSheet, textsOf, type Said } from './SituationSheet';
import { SituationWords } from './situationWords';

interface OwnOrder {
  readonly situation: StoredOrder;
  readonly task: RightOfWay;
  readonly answer: Answer;
  /** The sheet keeps its words while it goes down. */
  readonly said: Said;
}

const begin = (situation: StoredOrder | undefined): OwnOrder | undefined =>
  situation && { situation, task: new RightOfWay(situation), answer: noAnswer, said: 'ask' };

/** The order of a situation, or undefined when the one on the page asks for something else. */
export function useOrderPlay(situation: StoredOrder | undefined, page: PlayPage): Play | undefined {
  const { t } = useTranslation();
  const [kept, setOwn] = useState(() => begin(situation));
  const own = kept?.situation === situation ? kept : begin(situation);
  if (own !== kept) setOwn(own);

  /** Everyone has driven, or two almost touch. */
  function played(now: OwnOrder) {
    const { task, answer } = now;
    const then = next(task, answer, { type: 'played' });
    if (then === answer) return;
    setOwn({ ...now, answer: then, said: then.phase === 'drive' ? now.said : then.phase });
    page.onView('above');
    if (answer.run === 1) answerHaptic(answer.right === true);
  }

  // The phone has lost the scene while everyone drove, and nobody drives without it.
  const { lost } = page;
  const drives = own?.answer.phase === 'drive';
  const arrive = useEffectEvent(() => {
    if (own !== undefined) played(own);
  });
  useEffect(() => {
    if (!lost || !drives) return;
    const timer = setTimeout(arrive);
    return () => {
      clearTimeout(timer);
    };
  }, [lost, drives]);

  if (own === undefined) return undefined;
  const { task, answer, said } = own;
  const { phase } = answer;
  const words = new SituationWords(t, task);
  const mistake = task.mistakeIn(answer.order);

  /** The next moment of the answer, and what goes with it. */
  function go(step: Step) {
    const then = next(task, answer, step);
    if (then === answer || own === undefined) return;
    // The learner's first try is the one that counts, and it is kept before anything plays (SWR-APP-398).
    if (step.type === 'drive') page.onAnswer(then.order, then.right === true);
    const now = { ...own, answer: then };
    // Without the scene nobody drives, so what follows comes at once.
    if (then.phase === 'drive' && lost) {
      played(now);
      return;
    }
    setOwn(now);
    // Two that almost meet are seen best from above.
    if (then.phase === 'drive') {
      page.onView(task.mistakeIn(then.order) === undefined ? 'chosen' : 'above');
    }
  }

  function pick(id: string) {
    if (phase !== 'ask' || !page.open) return;
    choiceHaptic();
    go({ type: 'pick', id });
  }

  /** A press in the list, which says the number that it gave, because a screen reader has already read the row. */
  function pickInList(id: string) {
    const step = { type: 'pick', id } as const;
    const number = next(task, answer, step).order.indexOf(id) + 1;
    go(step);
    if (number > 0) AccessibilityInfo.announceForAccessibility(t('simulator.numbered', { number }));
  }

  return {
    world: {
      phase,
      order: answer.order,
      run: answer.run,
      words: words.labels(mistake),
      onPick: answers(pick),
      onPlayed: answers((pace) => {
        if (__DEV__ && pace !== null) keepPace(pace);
        played(own);
      }),
      onDrive: answers(() => undefined),
    },
    up: phase !== 'drive',
    tone:
      said === 'mistake' ? 'wrong' : said === 'solved' && answer.right === true ? 'right' : 'plain',
    spoken: textsOf(said, answer, mistake, words, {
      question: t('simulator.question'),
      instruction: t('simulator.instruction'),
      wrong: t('book.notQuite'),
      right: t('book.right'),
      order: t('simulator.rightOrder'),
    }),
    sheet: (
      <SituationSheet
        said={said}
        answer={answer}
        task={task}
        words={words}
        mistake={mistake}
        list={page.list}
        place={page.place}
        last={page.last}
        provisions={page.provisions}
        onPick={pickInList}
        onDrive={() => {
          go({ type: 'drive' });
        }}
        onShow={() => {
          go({ type: 'show' });
        }}
        onNext={page.onNext}
        onLaw={page.onLaw}
      />
    ),
  };
}
