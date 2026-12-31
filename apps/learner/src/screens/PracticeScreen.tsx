// S43 Övning (D-175, WP-258): the page of practice (DeckPage), for a
// learner who may practise, and why it is locked for another.
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { DeckPage } from '../practice/DeckPage';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useSyncRevision } from '../sync/SyncProvider';

export function PracticeScreen() {
  return (
    <AccessGate what="practice" freeTier>
      <PracticeOfPackage />
    </AccessGate>
  );
}

function PracticeOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <DeckPage key={revision} release={release} />
    </Fit>
  );
}
