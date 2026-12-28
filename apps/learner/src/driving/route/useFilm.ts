// Where the car stands on the map (EP-024): at the moment that a finger points
// at on the picture of the speed, or driving the way again. The map itself
// moves the car, and says now and then how far it has come.
import { useCallback, useRef, useState } from 'react';

import type { DriveMapHandle } from './DriveMap';
import type { Round } from './round';

/** So near its end, in seconds, a drive begins from its start again. */
const end = 4;

export function useFilm(round: Pick<Round, 'from' | 'lasted'> | undefined) {
  const map = useRef<DriveMapHandle>(null);
  /** The second of the drive that they look at. */
  const [at, setAt] = useState<number>();
  const [plays, setPlays] = useState(false);
  const rests = useCallback(() => {
    setPlays(false);
  }, []);
  /** Takes the car away. The map itself does so when it closes. */
  const stops = useCallback(() => {
    setPlays(false);
    setAt(undefined);
  }, []);
  /** Puts the car at a second, where the finger is, or takes it away. */
  const looks = (second: number | undefined) => {
    if (plays) {
      setPlays(false);
      map.current?.tell({ kind: 'play', on: false, from: 0 });
    }
    setAt(second);
    map.current?.tell({ kind: 'seek', second: second ?? null });
  };
  /** Lets the car drive on from where it stands, or lets it stop. */
  const toggles = () => {
    if (round === undefined) return;
    const last = round.from + round.lasted;
    const from = at === undefined || at > last - end ? round.from : at;
    setPlays(!plays);
    map.current?.tell({ kind: 'play', on: !plays, from });
  };
  return { map, at, plays, moves: setAt, rests, stops, looks, toggles };
}
