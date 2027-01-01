// S34 Simulator (D-211, D-218): the page of the traffic simulator, behind its
// sign on Home (SimulatorPage). The free version has the first situation of
// each place (SWR-APP-401).
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { useStudyPackage } from '../practice/useStudyPackage';
import { SimulatorPage } from '../simulator/SimulatorPage';
import { useSyncRevision } from '../sync/SyncProvider';

export function SimulatorScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="situations" freeTier target={{ pathname: '/simulator' }}>
      <Fit>
        <SimulatorPage key={revision} release={release} />
      </Fit>
    </AccessGate>
  );
}
