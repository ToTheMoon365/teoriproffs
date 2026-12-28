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
  /** The car is home, and the map rises to the whole drive. */
  const rests = useCallback(() => {
    setPlays(false);
    clock.set(undefined);
  }, [clock]);
  const moves = useCallback(
    (second: number) => {
      clock.set(second);
    },
    [clock],
  );
  /** Puts the car at a second, where the finger is, or takes it away. */
  const looks = (second: number | undefined) => {
    setPlays(false);
    clock.set(second);
    map.current?.tell({ kind: 'seek', second: second ?? null });
  };
  /** Lets the car drive on from where it stands, or lets it stop. */
  const toggles = () => {
    setPlays(!plays);
    map.current?.tell({ kind: 'play', on: !plays, from: clock.now() ?? null });
  };
  /** Flies to a second of the drive. A car that drives goes on from there. */
  const goes = (second: number) => {
    clock.set(second);
    map.current?.tell({ kind: 'go', second });
  };
  return { map, clock, plays, moves, rests, looks, toggles, goes };
}
