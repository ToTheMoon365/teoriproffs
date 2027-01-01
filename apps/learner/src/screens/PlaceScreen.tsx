// S53 A place of the simulator, such as crossings (D-218, SWR-APP-391), for
// what leads straight to it: the page of Simulator, which opens with the
// exercises of that place.
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { useStudyPackage } from '../practice/useStudyPackage';
import { SimulatorPage } from '../simulator/SimulatorPage';
import { useSyncRevision } from '../sync/SyncProvider';

export function PlaceScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const release = useStudyPackage();
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate
      what="situations"
      freeTier
      target={{ pathname: '/simulator/place', params: { id } }}
    >
      <Fit>
        <SimulatorPage key={`${id}-${String(revision)}`} release={release} place={id} />
      </Fit>
    </AccessGate>
  );
}
