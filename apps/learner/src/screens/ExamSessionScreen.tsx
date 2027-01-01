// S11, S12, S13 and S14 An exam (D-184, WP-258), on one page: its start, its
// questions and its result. An exam in progress opens at its questions.
import { storedExam } from '@teoriproffs/local-store';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { ExamOnWatch } from '../exam/stage/ExamOnWatch';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/** What the address of the page says. */
interface Address {
  /** The exam in progress, or undefined for a new one. */
  id?: string;
  /** Whether Prov opened it, whose stopwatch stands in the same place. */
  from?: string;
  why?: string;
  note?: string;
}

export function ExamSessionScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const params = useLocalSearchParams();
  const [address] = useState((): Address => params);
  const [ongoing] = useState(() =>
    address.id === undefined ? undefined : storedExam(db, address.id),
  );
  if (address.id === undefined) {
    return (
      <AccessGate what="exam" freeTier target={{ pathname: '/exam' }}>
        <NewExam address={address} />
      </AccessGate>
    );
  }
  if (ongoing === undefined) return <MessageScreen message={t('exam.notFound')} />;
  if (ongoing.submittedAt !== undefined) {
    return <Redirect href={{ pathname: '/exam/result', params: { id: ongoing.id } }} />;
  }
  return (
    <Fit>
      <ExamOnWatch fromWatch={address.from === 'watch'} ongoing={ongoing} />
    </Fit>
  );
}

function NewExam({ address: { from, why, note } }: { address: Address }) {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <ExamOnWatch fromWatch={from === 'watch'} begins={{ release, why, note }} />
    </Fit>
  );
}
