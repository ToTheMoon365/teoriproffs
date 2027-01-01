// S16 Framsteg (D-199, WP-258) and the two pages behind its cards: the test
// areas, and the likely score over time. The progress belongs to an account, so
// without one the page says so, with the way to sign in (D-134).
import type { InstalledRelease } from '@teoriproffs/local-store';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';

import { ProgressGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { useStudyPackage } from '../practice/useStudyPackage';
import { AreasPage } from '../progress/AreasPage';
import { CurvePage } from '../progress/CurvePage';
import { StandingPage } from '../progress/StandingPage';

function OfPackage({ page: Page }: { page: ComponentType<{ release: InstalledRelease }> }) {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <Page release={release} />
    </Fit>
  );
}

const screenOf = (page: ComponentType<{ release: InstalledRelease }>) =>
  function Screen() {
    return (
      <ProgressGate>
        <OfPackage page={page} />
      </ProgressGate>
    );
  };

export const ProgressScreen = screenOf(StandingPage);
export const ProgressAreasScreen = screenOf(AreasPage);
export const ProgressCurveScreen = screenOf(CurvePage);
