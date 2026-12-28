// The drives on the phone with what the app found on each (EP-024). It reads
// them again each time the page comes into view, after a drive, a new name or a
// drive that is gone. A drive that it has not read over the map yet it reads
// while the page stands there, one at a time.
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { recordedDrives, type Drive } from '../record/drives';

import { exampleDrive, keptResult, readResult, type Result } from './results';

/** How long the page stands still before the phone reads a drive, in milliseconds. */
const rests = 350;

export interface Drives {
  /** The newest first. */
  readonly drives: readonly Drive[];
  /** What the app found on them, or on the example before the first one. A drive that is not there it has still to read, and one without a result is outside its maps. */
  readonly found: ReadonlyMap<number, Result | undefined>;
}

export function useDrives(recording: number | undefined): Drives {
  const [all, setAll] = useState(() => read(recording));
  const isSeen = useIsFocused();
  useFocusEffect(
    useCallback(() => {
      setAll(read(recording));
    }, [recording]),
  );
  useEffect(() => {
    const next = wanted(all.drives).find((id) => !all.found.has(id));
    if (next === undefined || !isSeen) return undefined;
    const later = setTimeout(() => {
      const result = readResult(next);
      setAll((now) => ({ ...now, found: new Map(now.found).set(next, result) }));
    }, rests);
    return () => {
      clearTimeout(later);
    };
  }, [all, isSeen]);
  return all;
}

/** The numbers of the drives, or that of the example before the first one. */
export const wanted = (drives: readonly Drive[]): readonly number[] =>
  drives.length === 0 ? [exampleDrive] : drives.map(({ id }) => id);

function read(recording: number | undefined): Drives {
  const drives = recordedDrives(recording);
  const kept = wanted(drives).flatMap((id) => {
    const result = keptResult(id);
    return result === undefined ? [] : [[id, result] as const];
  });
  return { drives, found: new Map(kept) };
}
