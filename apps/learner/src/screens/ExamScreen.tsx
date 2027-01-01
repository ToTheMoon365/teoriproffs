// S33 Prov (D-184, WP-258): the page of the exams (ExamPage), for a learner who
// may take one, and why it is locked for another.
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { useOffer } from '../access/useAccess';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { ExamPage } from '../exam/ExamPage';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useSyncRevision } from '../sync/SyncProvider';

export function ExamScreen() {
  return (
    <AccessGate what="exam" freeTier>
      <ExamOfPackage />
    </AccessGate>
  );
}

function ExamOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const offer = useOffer();
  // An exam from another device, or one that the app handed in, shows at once.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  // A sign-in from the lock leads back here, and the page then starts afresh with the whole exam (SWR-APP-152).
  return (
    <Fit>
      <ExamPage key={`${offer} ${String(revision)}`} release={release} offer={offer} />
    </Fit>
  );
}
