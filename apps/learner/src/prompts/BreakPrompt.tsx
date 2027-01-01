import {
  maxFreeTextLength,
  stopReasonOptions,
  type StopReasonOption,
} from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { FreeText } from '../design/FreeText';
import { PartThing } from '../part/PartThing';

import { Asks } from './Asks';

/** The interface texts of the reasons, as the UX specification proposes them in S23. */
const reasonTexts = {
  'passed-the-test': 'breakReason.passed-the-test',
  'took-a-break': 'breakReason.took-a-break',
  'did-not-help': 'breakReason.did-not-help',
  'other-app-or-book': 'breakReason.other-app-or-book',
  'something-else': 'breakReason.something-else',
} as const satisfies Record<StopReasonOption, string>;

/**
 * S23: the question why after a break of 14 days or more (SWR-APP-121). The
 * learner chooses any of the reasons, may add their own words, and sends the
 * answer or skips the question. A skip sends nothing.
 */
export function BreakPrompt({
  open,
  onAnswer,
  onDone,
}: {
  open: boolean;
  /** Takes the reasons and the text. */
  onAnswer: (answer: { reasons: StopReasonOption[]; text: string }) => void;
  /** Runs when the learner has answered or skipped the question. */
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [reasons, setReasons] = useState<StopReasonOption[]>([]);
  const [text, setText] = useState('');
  return (
    <Asks
      open={open}
      title={t('breakReason.title')}
      line={t('breakReason.ask')}
      thing={<PartThing thing="drive" />}
      send={{
        label: t('breakReason.send'),
        sent: t('breakReason.sent'),
        thanks: t('breakReason.thanks'),
        disabled: reasons.length === 0 && text.trim() === '',
        onSend: () => {
          onAnswer({ reasons, text });
        },
        testID: 'break-send',
      }}
      skip={{ label: t('breakReason.skip'), onSkip: () => undefined, testID: 'break-skip' }}
      onDone={onDone}
      testID="break-prompt"
    >
      <View accessibilityLabel={t('breakReason.ask')} style={{ gap: 9 * fit }}>
        {stopReasonOptions.map((option) => (
          <Choice
            key={option}
            inSheet
            role="checkbox"
            label={t(reasonTexts[option])}
            checked={reasons.includes(option)}
            onPress={() => {
              setReasons((current) =>
                current.includes(option)
                  ? current.filter((chosen) => chosen !== option)
                  : [...current, option],
              );
            }}
            testID={`break-${option}`}
          />
        ))}
      </View>
      <FreeText
        label={t('breakReason.text')}
        value={text}
        onChangeText={setText}
        maxLength={maxFreeTextLength}
        counter={t('breakReason.characters', { used: text.length, max: maxFreeTextLength })}
        testID="break-text"
      />
    </Asks>
  );
}
