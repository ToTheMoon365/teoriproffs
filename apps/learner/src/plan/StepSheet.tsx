// The popup of a step of the plan (C43, SWR-APP-206, SWR-APP-207, D-170,
// WP-258). A press on a step that the learner has not done opens it: the thing
// of its part, its name, how long it takes, and why the plan has it, from the
// learner's data. For the mistakes of an exam it has their test areas, with a
// way to those questions in the exam's review. Börja starts the step, also a
// later one, which the note then says. A new exam simulation has a start of its
// own (S11, D-184), so here an exam is the one in progress.
import type { PlanStep } from '@teoriproffs/core';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useStateWord } from '../book/stateWords';
import { StateSymbol } from '../book/StateSymbol';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { coloursOf } from '../home/parts';
import { PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';
import { softWhite } from '../part/SoftRow';

import type { PlanFacts } from './planFacts';
import { reasonOf, type StepReason } from './planView';
import { momentQuestions, useStepText } from './stepText';

/** A step that the learner asks about, with its minutes. */
export interface AskedStep {
  step: PlanStep;
  minutes: number;
}

/** The key of the text of each reason that has one of its own. */
const reasonKeys = {
  'plan order': 'plan.sheet.reason.planOrder',
  questions: 'plan.sheet.reason.questions',
  repetition: 'plan.sheet.reason.repetition',
  weak: 'plan.sheet.reason.weak',
} as const;

export function StepSheet({
  asked,
  open,
  facts,
  examQuestions,
  areaName,
  mistakes,
  note,
  onStart,
  onQuestions,
  onClose,
}: {
  /** The step shown, which stays while the popup goes out. */
  asked: AskedStep | undefined;
  open: boolean;
  facts: PlanFacts;
  examQuestions: number;
  /** The name of a test area in the learner's language. */
  areaName: (area: string) => string;
  /** The mistakes of the latest exam by test area, the most first, for a step of mistakes. */
  mistakes: readonly { area: string; count: number }[];
  /** The note that names the step of now, when the step shown comes after it. */
  note: string | undefined;
  onStart: () => void;
  /** Opens the questions of the mistakes in the review of their exam. */
  onQuestions: (() => void) | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const stateWord = useStateWord();
  const words = useStepText(facts, examQuestions);
  if (asked === undefined) return null;
  const { step } = asked;
  const text = words.planned(step, asked.minutes);
  const look = coloursOf(text.part, facts.share);
  const minutes = t('plan.session.minutes', { minutes: asked.minutes });
  // A moment says its state, as Boken does; another step what it holds.
  const state = step.kind === 'moment' ? (facts.states.get(step.moment) ?? 'not done') : undefined;
  const holds = state === undefined ? (text.flag?.text ?? text.what) : stateWord(state);
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={
        <PartThing
          thing={text.part}
          marked={
            state === undefined || state === 'not done' ? undefined : <StateSymbol state={state} />
          }
        />
      }
      title={text.name}
      action={{
        label: t(step.kind === 'exam' ? 'plan.sheet.continueExam' : 'home.start'),
        onPress: onStart,
        testID: 'step-sheet-start',
      }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'step-sheet-not-now' }}
      note={note}
      testID="step-sheet"
    >
      <AppText
        style={[styles.kind, { color: look.ink, marginTop: 2 * fit }]}
        testID="step-sheet-kind"
      >
        {holds === undefined
          ? minutes
          : t('plan.page.line', { what: holds, minutes: asked.minutes })}
      </AppText>
      <PopupText testID="step-sheet-reason">{reasonText(reasonOf(step, facts))}</PopupText>
      {step.kind === 'mistakes' && mistakes.length > 0 ? (
        <View
          style={[
            styles.areas,
            { marginTop: 16 * fit, borderRadius: 20 * fit, paddingVertical: 4 * fit },
          ]}
          testID="step-sheet-facts"
        >
          {mistakes.map(({ area, count }) => (
            <View
              key={area}
              style={[styles.row, { minHeight: 40 * fit, paddingHorizontal: 16 * fit }]}
            >
              <AppText style={styles.area}>{areaName(area)}</AppText>
              <AppText style={[styles.count, { color: look.ink }]}>{String(count)}</AppText>
            </View>
          ))}
          {onQuestions === undefined ? null : (
            <Pressable
              accessibilityRole="button"
              onPress={onQuestions}
              style={({ pressed }) => [
                styles.row,
                { minHeight: 48 * fit, paddingHorizontal: 16 * fit },
                pressed && styles.pressed,
              ]}
              testID="step-sheet-questions"
            >
              <AppText style={[styles.link, { color: look.ink }]}>
                {t('plan.sheet.seeQuestions', { count: step.questions.length })}
              </AppText>
              <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
            </Pressable>
          )}
        </View>
      ) : null}
    </Popup>
  );

  function reasonText(reason: StepReason): string {
    switch (reason.kind) {
      case 'weakest area':
      case 'area order':
      case 'plan order':
      case 'check showed': {
        const why =
          reason.kind === 'check showed'
            ? t(
                reason.state === 'understood'
                  ? 'plan.sheet.reason.understood'
                  : reason.state === 'partly understood'
                    ? 'plan.sheet.reason.partly'
                    : 'plan.sheet.reason.not',
              )
            : reason.kind === 'plan order'
              ? t(reasonKeys[reason.kind])
              : t(
                  reason.kind === 'weakest area'
                    ? 'plan.sheet.reason.weakestArea'
                    : 'plan.sheet.reason.areaOrder',
                  { area: areaName(reason.area) },
                );
        const signs = step.kind === 'moment' ? facts.momentSigns.get(step.moment) : undefined;
        const what =
          signs === undefined
            ? t(reason.lesson ? 'plan.sheet.reason.lessonWhat' : 'plan.sheet.reason.checkWhat', {
                questions: momentQuestions,
              })
            : t(reason.lesson ? 'plan.sheet.reason.lessonSigns' : 'plan.sheet.reason.checkSigns', {
                signs: t('signs.count', { count: signs }),
              });
        return `${why} ${what}`;
      }
      case 'mistakes':
        return t(
          reason.day === 'today'
            ? 'plan.sheet.reason.mistakesToday'
            : reason.day === 'yesterday'
              ? 'plan.sheet.reason.mistakesYesterday'
              : 'plan.sheet.reason.mistakesEarlier',
        );
      case 'checks':
        return t(
          reason.day === 'today'
            ? 'plan.sheet.reason.checksToday'
            : reason.day === 'yesterday'
              ? 'plan.sheet.reason.checksYesterday'
              : 'plan.sheet.reason.checksEarlier',
        );
      case 'exam':
        return t('plan.sheet.reason.examOngoing');
      case 'warm-up':
        return t(
          reason.testDay ? 'plan.sheet.reason.warmUpTestDay' : 'plan.sheet.reason.warmUpBack',
        );
      case 'questions':
      case 'repetition':
      case 'weak':
        return t(reasonKeys[reason.kind]);
    }
  }
}

const styles = StyleSheet.create({
  kind: { fontSize: 16, lineHeight: 22, fontWeight: '600', textAlign: 'center' },
  areas: { overflow: 'hidden', backgroundColor: softWhite },
  row: { flexDirection: 'row', alignItems: 'center' },
  pressed: { backgroundColor: colours.surface },
  area: { flex: 1, fontSize: 15, lineHeight: 21 },
  count: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  link: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600' },
});
