import { maxFreeTextLength, type DeviceSurvey, type SurveyAnswer } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Choice } from '../design/Choice';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { FreeText } from '../design/FreeText';

import { Asks } from './Asks';
import { RatingRow } from './RatingRow';

/** The answers as the API takes them: a text without spaces at its ends, and an empty text as none. */
function repliesOf(survey: DeviceSurvey, answers: readonly SurveyAnswer[]): SurveyAnswer[] {
  return survey.questions.map((_, index) => {
    const answer = answers[index] ?? null;
    if (typeof answer !== 'string') return answer;
    const text = answer.trim();
    return text === '' ? null : text;
  });
}

/**
 * S22: a survey of the pilot (SWR-APP-120). The business owner writes its
 * questions, in Swedish, and the learner may leave any of them blank. The
 * learner sends the answers or dismisses the survey; either reply goes to
 * the API with the next sync.
 */
export function SurveyPrompt({
  open,
  survey,
  onReply,
  onDone,
}: {
  open: boolean;
  survey: DeviceSurvey;
  /** Takes the answers, or null when the learner dismissed the survey. */
  onReply: (answers: SurveyAnswer[] | null) => void;
  /** Runs when the learner has replied. */
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [answers, setAnswers] = useState<SurveyAnswer[]>(() => survey.questions.map(() => null));
  const replies = repliesOf(survey, answers);

  function answer(index: number, value: SurveyAnswer) {
    setAnswers((current) => current.map((old, at) => (at === index ? value : old)));
  }

  return (
    <Asks
      open={open}
      title={t('survey.title')}
      line={t('survey.ask')}
      send={{
        label: t('survey.send'),
        sent: t('breakReason.sent'),
        thanks: t('survey.thanks'),
        disabled: replies.every((reply) => reply === null),
        onSend: () => {
          onReply(replies);
        },
        testID: 'survey-send',
      }}
      skip={{
        label: t('survey.dismiss'),
        onSkip: () => {
          onReply(null);
        },
        testID: 'survey-dismiss',
      }}
      onDone={onDone}
      testID="survey-prompt"
    >
      {survey.questions.map((question, index) => {
        const given = answers[index] ?? null;
        const testID = `survey-${String(index)}`;
        return (
          <View
            key={`${String(index)}-${question.text}`}
            style={{ gap: 9 * fit, marginTop: (index === 0 ? 2 : 14) * fit }}
          >
            <ContentText language="sv" style={styles.question}>
              {question.text}
            </ContentText>
            {question.kind === 'single-choice' ? (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={question.text}
                style={{ gap: 9 * fit }}
              >
                {question.options.map((option, number) => (
                  <Choice
                    key={`${String(number)}-${option}`}
                    inSheet
                    role="radio"
                    label={option}
                    checked={given === number}
                    onPress={() => {
                      answer(index, number);
                    }}
                    testID={`${testID}-option-${String(number)}`}
                  />
                ))}
              </View>
            ) : question.kind === 'rating' ? (
              <>
                <RatingRow
                  label={question.text}
                  given={typeof given === 'number' ? given : undefined}
                  onRate={(rating) => {
                    answer(index, rating);
                  }}
                  testID={testID}
                />
                <AppText variant="muted">{t('survey.ratingHint')}</AppText>
              </>
            ) : (
              <FreeText
                label={t('survey.write')}
                value={typeof given === 'string' ? given : ''}
                onChangeText={(text) => {
                  answer(index, text);
                }}
                maxLength={maxFreeTextLength}
                counter={t('survey.characters', {
                  used: typeof given === 'string' ? given.length : 0,
                  max: maxFreeTextLength,
                })}
                testID={`${testID}-text`}
              />
            )}
          </View>
        );
      })}
    </Asks>
  );
}

const styles = StyleSheet.create({
  question: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
});
