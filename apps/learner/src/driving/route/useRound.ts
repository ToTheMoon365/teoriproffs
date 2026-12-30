// The drive of a page (EP-024): the app follows it over the map once, and then
// reads it again each time that the two in the car say something of it.
import type { Ask, Notice, Ring, Took } from '@teoriproffs/simulator/route';
import { useEffect, useMemo, useState } from 'react';

import {
  answersOf,
  isSameRing,
  keepDenied,
  keepLane,
  keepRing,
  keepSign,
  noAnswers,
} from '../record/answers';
import { measured } from '../record/drives';

import { keepResult } from './results';
import { follow, judged, nameOf, type Followable } from './round';

/** A drive by its number, or the example, whose answers nobody keeps. */
export function useRound(drive: number | undefined) {
  const [way, setWay] = useState<Followable>();
  const [answers, setAnswers] = useState(() =>
    drive === undefined ? noAnswers : answersOf(drive),
  );
  useEffect(() => {
    // The page stands there before the phone works out the drive.
    const later = setTimeout(() => {
      const found = follow(drive);
      if (drive !== undefined) measured(drive, found.length);
      setWay(found);
    }, 30);
    return () => {
      clearTimeout(later);
    };
  }, [drive]);
  const round = useMemo(
    () => (way === undefined ? undefined : judged(way, answers)),
    [way, answers],
  );

  // The page of all drives has what the app found here.
  useEffect(() => {
    if (drive !== undefined && round !== undefined) keepResult(drive, round);
  }, [drive, round]);

  /** They say whether a sign stands at a crossroads, or whether they had to give way where they came in beside the others. */
  const sees = ({ place }: Pick<Ask, 'place'>, stands: boolean) => {
    if (way === undefined) return;
    const sign = { ...way.roads.earthOf(place), stands };
    setAnswers({ ...answers, signs: [sign, ...answers.signs] });
    if (drive !== undefined) keepSign(sign);
  };
  /** They say that a thing to practise is not right. */
  const denies = (notice: Notice) => {
    if (
      notice.kind === 'couldNotStop' &&
      notice.place.kind === 'crossroads' &&
      notice.place.rule === 'rightHand'
    ) {
      sees(notice, true);
      return;
    }
    const name = nameOf(notice);
    setAnswers({ ...answers, denied: [...answers.denied, name] });
    if (drive !== undefined) keepDenied(drive, name);
  };
  /** They say how many lanes there are around a roundabout, on this drive and on every other through it. */
  const counts = ({ middle }: Ring, lanes: 1 | 2) => {
    if (way === undefined) return;
    const ring = { ...way.roads.earthOf(middle), lanes };
    setAnswers({ ...answers, rings: [ring, ...answers.rings] });
    if (drive !== undefined) keepRing(ring);
  };
  /** They say which lane they took in a roundabout. */
  const takes = ({ at }: Ring, lane: Took['lane']) => {
    const said = { at, lane };
    const others = answers.lanes.filter((one) => !isSameRing(one, said));
    setAnswers({ ...answers, lanes: [said, ...others] });
    if (drive !== undefined) keepLane(drive, said);
  };
  return { round, sees, denies, counts, takes };
}
