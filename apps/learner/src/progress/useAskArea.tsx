import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { useExplainLock } from '../access/LockProvider';
import { useAccess } from '../access/useAccess';
import { useStartPractice } from '../practice/useStartPractice';
import { useStore } from '../store/StoreProvider';

import { AreaSheet } from './AreaSheet';
import {
  readAreaMistakes,
  type AreaMistakes,
  type ProgressArea,
  type ProgressFacts,
} from './progressFacts';

/** The popup of a test area (S48), over Framsteg and over its page of areas: the way to open it, and the popup itself. */
export function useAskArea(
  release: InstalledRelease,
  facts: ProgressFacts,
): { asks: (area: ProgressArea) => void; popup: ReactNode } {
  const db = useStore();
  const access = useAccess();
  const router = useRouter();
  const explainLock = useExplainLock();
  const practise = useStartPractice(release.package);
  /** What it is about, which stays while the popup goes out. */
  const [asked, setAsked] = useState<{
    area: ProgressArea;
    mistakes: AreaMistakes;
    open: boolean;
  }>();
  return {
    asks: (area) => {
      setAsked({ area, mistakes: readAreaMistakes(db, release, access, area.id), open: true });
    },
    popup:
      asked === undefined ? null : (
        <AreaSheet
          {...asked}
          release={release}
          pass={facts.pass}
          since={facts.development?.change?.since}
          onPractise={() => {
            // The popup goes at once, as the session comes in.
            setAsked(undefined);
            practise({ kind: 'area', testArea: asked.area.id });
          }}
          onMoment={({ moment, lock }) => {
            const lesson = { pathname: '/book/lesson', params: { moment: moment.id } } as const;
            setAsked(undefined);
            if (lock === 'locked') explainLock({ what: 'moment', target: lesson });
            else router.push(lesson);
          }}
          onClose={() => {
            setAsked({ ...asked, open: false });
          }}
        />
      ),
  };
}
