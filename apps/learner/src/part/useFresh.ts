import { rowsWritten, type Database } from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useStore } from '../store/StoreProvider';
import { onChange } from '../sync/changes';

/** In ms: what a page has read may depend on the time, such as the signs whose day has come. */
const holds = 600_000;
/** In ms: how long a page under another one waits after a change, until nothing moves over it. */
const settles = 2600;

/** What a page has read, and when that was. */
interface Reading<Facts> {
  facts: Facts;
  read: () => Facts;
  written: number;
  at: number;
}

function reading<Facts>(db: Database, read: () => Facts): Reading<Facts> {
  return { facts: read(), read, written: rowsWritten(db), at: Date.now() };
}

/**
 * What a page shows of what is on the phone: read as the page is made, and
 * again when it comes into view and something has been written meanwhile, such
 * as the learner's answers. A page that is made ahead has it ready, so that
 * nothing halts as it opens. It is read in state and effects, because the
 * React Compiler may reuse a value computed while rendering.
 *
 * @param read Reads it. It stays the same function for as long as it reads the same thing.
 * @param options.under Whether the page reads again also while it lies under another one, so that what it says is new before that one goes.
 */
export function useFresh<Facts>(read: () => Facts, options?: { under?: boolean }): Facts {
  return useReading(read, options).facts;
}

/** What useFresh gives, with the way to read it again at once, for a page that has written something itself. */
export function useReading<Facts>(
  read: () => Facts,
  { under = false }: { under?: boolean } = {},
): { facts: Facts; again: () => void } {
  const db = useStore();
  const [now, setNow] = useState(() => reading(db, read));
  const again = useCallback(() => {
    setNow((last) =>
      last.read === read && last.written === rowsWritten(db) && Date.now() - last.at < holds
        ? last
        : reading(db, read),
    );
  }, [db, read]);
  useFocusEffect(again);
  useEffect(() => {
    if (!under) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = onChange(() => {
      clearTimeout(timer);
      timer = setTimeout(again, settles);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [under, again]);
  return { facts: now.facts, again };
}
