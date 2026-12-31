import { ongoingExam, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';

import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';

import { examOfferOf } from './examOffer';
import { examsOf } from './exams';

/** What the page that opens the start gives it. */
export interface StartFrom {
  /** Why the plan has an exam now (D-170). */
  why?: string;
  /** A note, such as which step stands before the exam in the plan. */
  note?: string | undefined;
  /** Called as the start opens over Prov, whose stopwatch it then has in the same place. */
  onWatch?: () => void;
}

/**
 * The one start of every exam (S11, SWR-APP-246), over Prov, Övning, Din plan
 * and Home alike. An exam in progress opens at once instead, because the app
 * holds one at a time. The free exam has the same questions every time, so
 * once the learner has taken it, a popup says so first, with the way to the
 * whole one (SWR-APP-264).
 */
export function useExamStart(release: InstalledRelease): (from?: StartFrom) => void {
  const db = useStore();
  const router = useRouter();
  const offer = useOffer();
  const explainLock = useExplainLock();
  return ({ why, note, onWatch } = {}) => {
    const go = (params: Record<string, string>) => {
      onWatch?.();
      router.push({
        pathname: '/exam/session',
        params: onWatch === undefined ? params : { ...params, from: 'watch' },
      });
    };
    const ongoing = ongoingExam(db);
    if (ongoing !== undefined) {
      go({ id: ongoing.id });
      return;
    }
    const start = () => {
      go({ ...(why === undefined ? {} : { why }), ...(note === undefined ? {} : { note }) });
    };
    if (examOfferOf(release, offer).free && examsOf(db, release.package, true).length > 0) {
      explainLock({ what: 'examUsedUp', target: { pathname: '/exam' }, again: start });
    } else start();
  };
}
