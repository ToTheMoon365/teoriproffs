import { storedQuestion, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';

import type { PlanFacts } from './planFacts';
import { mistakesByArea } from './planView';
import { StepSheet, type AskedStep } from './StepSheet';

/**
 * The popup of a step of the plan (C43, D-170), which says why the plan has it
 * and starts it: the way to open it, and the popup itself.
 */
export function useAskStep({
  release,
  facts,
  onStart,
}: {
  release: InstalledRelease;
  facts: PlanFacts;
  onStart: (step: AskedStep['step']) => void;
}): { asks: (step: AskedStep, note: string | undefined) => void; popup: ReactNode } {
  const db = useStore();
  const router = useRouter();
  const { language } = useLanguage();
  const packageId = release.package;
  const { testAreas, examFormat } = release.definition;
  /** What it is about, which stays while the popup goes out. */
  const [asked, setAsked] = useState<{
    step: AskedStep;
    note: string | undefined;
    open: boolean;
    mistakes: { area: string; count: number }[];
  }>();
  const areaName = (id: string) => {
    const area = testAreas.find((candidate) => candidate.id === id);
    return area === undefined ? id : textIn(area.name, language).text;
  };
  /** How many of an exam's mistakes each test area has (SWR-APP-208). */
  const mistakesOf = (questions: readonly string[]) => {
    const areaOf = new Map<string, string>();
    for (const id of questions) {
      const area = storedQuestion(db, packageId, id)?.testArea;
      if (area !== undefined) areaOf.set(id, area);
    }
    return mistakesByArea(
      questions,
      areaOf,
      testAreas.map(({ id }) => id),
    );
  };
  const { latestExamId } = facts;
  const step = asked?.step.step;
  return {
    asks: (shown, note) => {
      setAsked({
        step: shown,
        note,
        open: true,
        mistakes: shown.step.kind === 'mistakes' ? mistakesOf(shown.step.questions) : [],
      });
    },
    popup: (
      <StepSheet
        asked={asked?.step}
        open={asked?.open ?? false}
        facts={facts}
        examQuestions={examFormat.questions}
        areaName={areaName}
        mistakes={asked?.mistakes ?? []}
        note={asked?.note}
        onStart={() => {
          if (step === undefined) return;
          // The popup goes at once, as the next page comes in.
          setAsked(undefined);
          onStart(step);
        }}
        onQuestions={
          step?.kind !== 'mistakes' || latestExamId === undefined
            ? undefined
            : () => {
                setAsked(undefined);
                router.push({
                  pathname: '/exam/review',
                  params: { id: latestExamId, only: step.questions.join(',') },
                });
              }
        }
        onClose={() => {
          setAsked((shown) => shown && { ...shown, open: false });
        }}
      />
    ),
  };
}
