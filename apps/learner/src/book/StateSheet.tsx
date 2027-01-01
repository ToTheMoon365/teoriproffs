import type { LocalizedText } from '@teoriproffs/content-schema';
import type { MomentState } from '@teoriproffs/core';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { sheetLeaving } from '../design/Sheet';
import { colours } from '../design/tokens';
import { mixColours, type PartColours } from '../home/parts';
import { VerdictMark } from '../exam/VerdictMark';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';
import { softWhite } from '../part/SoftRow';

import type { CheckOutcome } from './book';
import { stateLooks } from './bookColours';
import { StateSymbol } from './StateSymbol';
import { useStateWord } from './stateWords';

/** The key of each state's texts. */
const textKey: Readonly<Record<MomentState, 'understood' | 'partly' | 'not' | 'none'>> = {
  understood: 'understood',
  'partly understood': 'partly',
  'not understood': 'not',
  'not done': 'none',
};

/** The colours of a state, as the popup of a part has those of its part. */
function colourOf(state: MomentState): PartColours {
  const { head, ink, mark } = stateLooks[state];
  return { pill: head, tint: mixColours(head, colours.background, 0.5), line: mark, ink };
}

interface StateSheetProps {
  state: MomentState;
  /** The moment's name. */
  name: LocalizedText;
  outcome: CheckOutcome;
  /** Runs after the sheet has gone out. */
  onClosed: () => void;
  /** Opens the moment's lesson, while the sheet goes at once. */
  onLesson: () => void;
  /** Starts the moment's check, while the sheet goes at once. */
  onCheck: () => void;
}

/**
 * What a state means (C34, SWR-APP-184, D-159): a popup in the state's soft
 * colour with its symbol and its word, the moment, what its latest check
 * showed and what the state means, and the questions answered wrong, without
 * their answers, so that the learner reads the lesson for them. The button
 * reads the lesson, or closes the popup when the moment is understood, and the
 * quiet way starts the check.
 */
export function StateSheet({ state, name, outcome, onClosed, onLesson, onCheck }: StateSheetProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const look = colourOf(state);
  const moment = textIn(name, language);
  const understood = state === 'understood';
  const done = state !== 'not done';
  const [open, setOpen] = useState(true);
  const closed = useRef(onClosed);
  useEffect(() => {
    closed.current = onClosed;
  }, [onClosed]);
  useEffect(() => {
    if (open) return undefined;
    const timer = setTimeout(() => {
      closed.current();
    }, sheetLeaving);
    return () => {
      clearTimeout(timer);
    };
  }, [open]);
  function close() {
    setOpen(false);
  }
  const meaning = t(`book.meaning.${textKey[state]}`);
  return (
    <Popup
      open={open}
      onClose={close}
      look={look}
      thing={
        <PartThing
          thing="book"
          marked={understood ? <VerdictMark passed size={26} /> : <StateSymbol state={state} />}
        />
      }
      title={stateWord(state)}
      action={{
        label: understood ? t('book.done') : t('book.readLesson'),
        onPress: understood ? close : onLesson,
        testID: 'state-dialog-main',
      }}
      quiet={{
        label: done ? t('book.takeAgain') : t('book.takeCheck'),
        onPress: onCheck,
        testID: 'state-dialog-check',
      }}
      testID="state-dialog"
    >
      <ContentText
        language={moment.language}
        style={[styles.moment, { color: look.ink, marginTop: 2 * fit }]}
      >
        {moment.text}
      </ContentText>
      <PopupText testID="state-dialog-meaning">
        {done
          ? `${t('book.meaning.result', { right: outcome.right, total: outcome.total })}\n${meaning}`
          : meaning}
      </PopupText>
      {outcome.missed.length === 0 ? null : (
        <View
          style={{
            marginTop: 16 * fit,
            borderRadius: 20 * fit,
            paddingHorizontal: 16 * fit,
            paddingVertical: 13 * fit,
            gap: 7 * fit,
            backgroundColor: softWhite,
          }}
          testID="state-dialog-missed"
        >
          <AppText accessibilityRole="header" style={[styles.practise, { color: look.ink }]}>
            {t('book.meaning.practise')}
          </AppText>
          {outcome.missed.map((question) => {
            const text = textIn(question.text, language);
            return (
              <ContentText key={question.id} language={text.language} style={styles.question}>
                {text.text}
              </ContentText>
            );
          })}
        </View>
      )}
    </Popup>
  );
}

const styles = StyleSheet.create({
  moment: { fontSize: 17, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  practise: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  question: { fontSize: 15, lineHeight: 21 },
});
