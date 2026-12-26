import { publishedSituations } from '@teoriproffs/local-store';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { Fit } from '../design/fit';
import { useStudyPackage } from '../practice/useStudyPackage';
import { readLastSituation } from '../simulator/choices';
import { SituationPlayer } from '../simulator/SituationPlayer';
import { useStore } from '../store/StoreProvider';

/**
 * S36: the traffic situations of the simulator, one after the other
 * (SWR-APP-350). It begins with the one after the last that the learner
 * answered, so that nobody meets the same one twice in a row, or with the one
 * that the address names. Without any situation on the device, the page of a
 * part that is still to come shows instead (SWR-APP-378).
 */
export function SimulatorScreen() {
  const db = useStore();
  const release = useStudyPackage();
  const router = useRouter();
  const { situation: asked } = useLocalSearchParams<{ situation?: string }>();
  const packageId = release?.package;
  const [content] = useState(() => {
    if (release === undefined || packageId === undefined) return undefined;
    const situations = publishedSituations(db, packageId);
    const named = situations.findIndex(({ id }) => id === asked);
    const last = situations.findIndex(({ id }) => id === readLastSituation(packageId));
    const first = situations[named >= 0 ? named : (last + 1) % Math.max(1, situations.length)];
    return first === undefined ? undefined : { situations, first, provisions: release.provisions };
  });
  if (content === undefined) {
    return <Redirect href={{ pathname: '/soon', params: { part: 'sim' } }} />;
  }
  return (
    <Fit>
      <SituationPlayer
        {...content}
        onClose={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
    </Fit>
  );
}
