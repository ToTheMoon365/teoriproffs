// S32 Din plan (D-165, WP-258) and the two pages behind its cards: the way to
// the test, and the week. Without a package on the phone there is no plan, and
// Home says why.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

import { Fit } from '../design/fit';
import { PlanPage } from '../plan/PlanPage';
import { WayPage } from '../plan/WayPage';
import { WeekPage } from '../plan/WeekPage';
import { useStudyPackage } from '../practice/useStudyPackage';

function OfPackage({ page: Page }: { page: ComponentType<{ release: InstalledRelease }> }) {
  const release = useStudyPackage();
  if (release === undefined) return <Redirect href="/" />;
  return (
    <Fit>
      <Page release={release} />
    </Fit>
  );
}

export const PlanScreen = () => <OfPackage page={PlanPage} />;
export const PlanWayScreen = () => <OfPackage page={WayPage} />;
export const PlanWeekScreen = () => <OfPackage page={WeekPage} />;
