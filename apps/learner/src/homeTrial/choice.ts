// Which Home a development build shows: today's, or one of the two that the
// PO tries on the phone before choosing (WP-257). The choice is kept on the
// phone and holds for every account on it. No release contains this file.
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** Today's Home, the road where the mist lifts, or the learner's own planet. */
export type HomeId = 'today' | 'mist' | 'planet';

/** What the picture shows: how far the learner has come, the first day, halfway, or the day when the learner is ready. */
export type Stage = 'own' | 'first day' | 'halfway' | 'ready';

interface HomeChoice {
  home: HomeId;
  stage: Stage;
}

const key = 'homeTrial';
const standard: HomeChoice = { home: 'today', stage: 'own' };
const listeners = new Set<() => void>();
let kept: { text: string | null; choice: HomeChoice } = { text: null, choice: standard };

/** The choice on the phone, the same object until it changes, as useSyncExternalStore needs. */
function get(): HomeChoice {
  const text = Storage.getItemSync(key);
  if (text !== kept.text) {
    kept = {
      text,
      choice: { ...standard, ...(text === null ? {} : (JSON.parse(text) as Partial<HomeChoice>)) },
    };
  }
  return kept.choice;
}

export const homeChoice = {
  get,
  set: (change: Partial<HomeChoice>): void => {
    Storage.setItemSync(key, JSON.stringify({ ...get(), ...change }));
    listeners.forEach((listener) => {
      listener();
    });
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useHomeChoice(): HomeChoice {
  return useSyncExternalStore(homeChoice.subscribe, get);
}
