// The sheets over an answered question in practice (D-175, SWR-APP-221) and
// in the review of an exam (D-184): the wording of a provision (S10) and the
// report of an error (S20). Each opens over the question and closes to the
// same question and answer, so that the learner keeps their place.
import type { Provision } from '@teoriproffs/content-schema';
import type { StoredQuestion } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { FreeText } from '../design/FreeText';
import { Sheet, sheetGroundOf } from '../design/Sheet';
import type { PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';
import {
  maxComment,
  reportCategories,
  sendReport,
  type ReportCategory,
} from '../report/errorReport';
import { useStore } from '../store/StoreProvider';

import { ProvisionWording } from './ProvisionWording';

/**
 * S10: the wording of the provisions that the question cites (SWR-APP-011),
 * from the release on the device, so it opens without a connection. With one
 * provision, its section is the title; with more, the title is Lagstöd and
 * each section heads its own wording, in the order the question cites them
 * (the PO, 2026-12-22). The statute stands under each section, and the
 * official Swedish wording, which the learner can select and copy, stands on
 * a line in the part's colour.
 */
export function ProvisionSheet({
  provisions,
  look,
  back,
  onClose,
}: {
  /** The provisions to show, or none while the sheet is closed. */
  provisions: readonly Provision[];
  look: PartColours;
  /** What its button says, when it does not lead back to a question. */
  back?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  // The sheet keeps its provisions while it goes out.
  const [shown, setShown] = useState(provisions);
  if (provisions.length > 0 && provisions !== shown) setShown(provisions);
  const several = shown.length > 1;
  return (
    <Sheet
      open={provisions.length > 0}
      onClose={onClose}
      title={several ? t('practice.legalBasis') : (shown[0]?.section ?? '')}
      ground={sheetGroundOf(look)}
      action={{
        label: back ?? t('practice.backToQuestion'),
        onPress: onClose,
        testID: 'provision-back',
      }}
      toRead
      testID="provision-sheet"
    >
      <ProvisionWording provisions={shown} look={look} />
    </Sheet>
  );
}

/**
 * S20: the report of an error in the question (SWR-APP-053), one kind of
 * error from a fixed list and an optional comment of up to 500 characters,
 * which waits on the device until the next sync sends it (SWR-APP-054).
 */
export function ReportSheet({
  question,
  language,
  look,
  open,
  onClose,
  onSent,
}: {
  question: StoredQuestion;
  /** The content language shown, which the report names. */
  language: Language;
  look: PartColours;
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const { t } = useTranslation();
  const db = useStore();
  const fit = useFit();
  const [category, setCategory] = useState<ReportCategory>();
  const [comment, setComment] = useState('');
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('report.title')}
      line={t('report.intro')}
      ground={sheetGroundOf(look)}
      action={{
        label: t('report.send'),
        disabled: category === undefined,
        onPress: () => {
          if (category === undefined) return;
          sendReport(db, question, language, category, comment);
          setCategory(undefined);
          setComment('');
          onSent();
        },
        testID: 'send-report',
      }}
      quiet={{ label: t('practice.cancel'), onPress: onClose, testID: 'cancel-report' }}
      testID="report-sheet"
    >
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('report.intro')}
        style={{ marginTop: 14 * fit, gap: 8 * fit }}
      >
        {reportCategories.map((option) => (
          <Choice
            key={option}
            inSheet
            role="radio"
            label={t(`report.${option}`)}
            checked={option === category}
            look={look}
            onPress={() => {
              setCategory(option);
            }}
            testID={`category-${option}`}
          />
        ))}
        <FreeText
          label={t('report.comment')}
          value={comment}
          onChangeText={setComment}
          maxLength={maxComment}
          counter={t('report.characters', { used: comment.length, max: maxComment })}
          testID="report-comment"
        />
      </View>
    </Sheet>
  );
}
