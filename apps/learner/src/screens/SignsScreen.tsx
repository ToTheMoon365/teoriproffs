// S18 Vägmärken, and the way to one group or one sign of it from another page,
// such as a lesson (SWR-APP-280). Both are the same page (SignsPage).
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { useStudyPackage } from '../practice/useStudyPackage';
import { SignsPage, type Beginning } from '../signs/SignsPage';
import { useSyncRevision } from '../sync/SyncProvider';

export function SignsScreen() {
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <SignsFrom from={{}} />
    </AccessGate>
  );
}

/** The page of the signs from a group on, or from one of its signs. */
export function SignGroupScreen() {
  const { id, sign } = useLocalSearchParams<{ id: string; sign?: string }>();
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs/group', params: { id } }}>
      <SignsFrom key={`${id} ${sign ?? ''}`} from={{ group: id, sign }} />
    </AccessGate>
  );
}

function SignsFrom({ from }: { from: Beginning }) {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <SignsPage key={revision} release={release} from={from} />
    </Fit>
  );
}
