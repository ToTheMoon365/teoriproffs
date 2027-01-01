// S14 The result of an exam that is over (D-184, WP-258), from Prov, from Dina
// prov and from the popup of an exam whose time ran out (C51). It stands on the
// same page as the exam itself, which goes on to it by itself.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAccess, useOffer } from '../access/useAccess';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { readResult } from '../exam/readResult';
import { ExamOnWatch } from '../exam/stage/ExamOnWatch';
import { useStore } from '../store/StoreProvider';

export function ExamResultScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const access = useAccess();
  const offer = useOffer();
  const { id, fresh, from } = useLocalSearchParams<{ id: string; fresh?: string; from?: string }>();
  const [known] = useState(
    () => typeof id === 'string' && readResult(db, id, offer, access) !== undefined,
  );
  if (typeof id !== 'string' || !known) return <MessageScreen message={t('exam.notFound')} />;
  return (
    <Fit>
      <ExamOnWatch fromWatch={from === 'watch'} handedIn={{ id, fresh: fresh === '1' }} />
    </Fit>
  );
}
