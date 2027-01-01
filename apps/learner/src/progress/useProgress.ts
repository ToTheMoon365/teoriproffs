import { rowsWritten, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useCallback, useSyncExternalStore } from 'react';

import type { Offer } from '../access/offer';
import { useOffer } from '../access/useAccess';
import { learnerAnswers, type LearnerAnswers } from '../newLearner/answers';
import { useFresh } from '../part/useFresh';
import { useStore } from '../store/StoreProvider';

import { readProgress, type ProgressFacts } from './progressFacts';

/** What was read last, from what, and when. */
let latest:
  | {
      db: Database;
      release: InstalledRelease;
      offer: Offer;
      learner: LearnerAnswers;
      written: number;
      at: number;
      facts: ProgressFacts;
    }
  | undefined;
/** In ms: the figures of a minute ago are those of now, as long as nothing has been written. */
const holds = 60_000;

/**
 * What Framsteg and the pages behind its cards show (S16). The likely scores of
 * the days gone by take the phone a moment, so a page that opens from another
 * one takes what that one has read.
 */
export function useProgress(release: InstalledRelease): ProgressFacts {
  const db = useStore();
  const offer = useOffer();
  const learner = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  return useFresh(
    useCallback(() => {
      const written = rowsWritten(db);
      const now = Date.now();
      if (
        latest?.db !== db ||
        latest.release !== release ||
        latest.offer !== offer ||
        latest.learner !== learner ||
        latest.written !== written ||
        now - latest.at > holds
      ) {
        const facts = readProgress(db, release, offer, learner, now);
        latest = { db, release, offer, learner, written: rowsWritten(db), at: now, facts };
      }
      return latest.facts;
    }, [db, release, offer, learner]),
    { under: true },
  );
}
