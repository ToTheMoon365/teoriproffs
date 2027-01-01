import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { move, native } from '../../part/motion';
import type { PracticeScope } from '../session';
import { useStartPractice } from '../useStartPractice';

import { handOver, shownUntilTaken, turnTime, type TurningCard } from './turnOver';

/** How a page of cards starts a session: the card under the finger turns into its first question, and lies there again afterwards. */
export function useCardTurns(packageId: string) {
  const practise = useStartPractice(packageId);
  const [values] = useState(() => {
    const turn = native(0);
    return {
      turn,
      /** How much shows of the card that turns, and of all that lies round it. */
      card: shownUntilTaken(turn),
      round: native(1),
    };
  });
  const { turn, round } = values;
  const away = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!away.current) return;
      away.current = false;
      turn.setValue(0);
      move(round, 1, turnTime.back).start();
    }, [turn, round]),
  );
  return {
    ...values,
    start: (scope: PracticeScope, card: TurningCard) => {
      if (away.current) return;
      practise(scope, {
        onTurn: () => {
          away.current = true;
          handOver({ ...card, turn });
          move(round, 0, turnTime.away).start();
        },
      });
    },
  };
}

export type CardTurns = ReturnType<typeof useCardTurns>;
