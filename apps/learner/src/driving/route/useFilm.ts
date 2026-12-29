// The drive once more on its map (EP-024): where the car stands, whether it
// drives, and how it gets to another place. The map itself moves the car, and
// says ten times a second how far it has come. Only what shows that hears it.
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';

import type { DriveMapHandle } from './DriveMap';

/** The second of the drive that they look at. */
export interface Clock {
  readonly now: () => number | undefined;
  readonly hears: (listener: () => void) => () => void;
}

function clockOf(): Clock & { readonly set: (second: number | undefined) => void } {
  let second: number | undefined;
  const listeners = new Set<() => void>();
  return {
    now: () => second,
    set: (next) => {
      second = next;
      for (const hears of listeners) hears();
    },
    hears: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const useSecond = ({ hears, now }: Clock): number | undefined =>
  useSyncExternalStore(hears, now, now);

export function useFilm() {
  const map = useRef<DriveMapHandle>(null);
  const [clock] = useState(clockOf);
  const [plays, setPlays] = useState(false);
  /** Whether a finger has taken the map away from the car. */
  const [free, setFree] = useState(false);
  /** Whether a finger has put the car where it stands. What the map said before that may still be on its way. */
  const isPut = useRef(false);
  /** The car is home, and the map rises to the whole drive. */
  const rests = useCallback(() => {
    setPlays(false);
    clock.set(undefined);
  }, [clock]);
  const moves = useCallback(
    (second: number) => {
      if (!isPut.current) clock.set(second);
    },
    [clock],
  );
  /** Puts the car at a second, where the finger is, or takes it away. */
  const looks = (second: number | undefined) => {
    isPut.current = true;
    setPlays(false);
    clock.set(second);
    map.current?.tell({ kind: 'seek', second: second ?? null });
  };
  const drives = useCallback((on: boolean, from: number | undefined) => {
    isPut.current = false;
    setPlays(on);
    map.current?.tell({ kind: 'play', on, from: from ?? null });
  }, []);
  /** Lets the car drive on from where it stands, or lets it stop. */
  const toggles = () => {
    drives(!plays, clock.now());
  };
  /** Lets the car drive from a second, such as a little before a place. */
  const playsFrom = useCallback(
    (second: number) => {
      clock.set(second);
      drives(true, second);
    },
    [clock, drives],
  );
  /** Flies to a second of the drive. A car that drives goes on from there. */
  const goes = (second: number) => {
    isPut.current = false;
    clock.set(second);
    map.current?.tell({ kind: 'go', second });
  };
  /** Comes nearer by so many steps, or goes farther away. */
  const zooms = (by: number) => {
    map.current?.tell({ kind: 'zoom', by });
  };
  /** Shows the whole drive, or goes with the car again. */
  const sees = (what: 'drive' | 'car') => {
    map.current?.tell({ kind: 'sees', what });
  };
  return {
    map,
    clock,
    plays,
    free,
    moves,
    rests,
    frees: setFree,
    looks,
    toggles,
    playsFrom,
    goes,
    zooms,
    sees,
  };
}
