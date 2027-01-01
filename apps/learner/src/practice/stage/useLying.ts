import { startTransition, useEffect, useState } from 'react';

import type { Language } from '../../i18n/languages';
import { useLanguage } from '../../i18n/LanguageProvider';

import { passTime } from './passing';

/** In ms: the questions beside the one that shows are made ready once it has come to rest. */
const readyAfter = passTime + 90;

/**
 * Which questions of a row lie on their stage: the one that shows, the one that
 * goes, and those beside it, which are made ready while the learner reads.
 *
 * @param at The place of the one that shows, counted from 0.
 * @param now The language in which it shows.
 * @param waits Whether it still waits to come up.
 */
export function useLying(at: number, now: Language, waits: boolean) {
  const { language } = useLanguage();
  const [places, setPlaces] = useState<readonly number[]>([at]);
  /** The one that goes, which keeps its language. */
  const [left, setLeft] = useState<{ place: number; language: Language }>();
  useEffect(() => {
    if (waits) return undefined;
    const timer = setTimeout(() => {
      // A tap goes before it.
      startTransition(() => {
        setPlaces([at - 1, at, at + 1]);
      });
    }, readyAfter);
    return () => {
      clearTimeout(timer);
    };
  }, [at, waits]);
  return {
    /** Their places, each with the language in which it shows. */
    lying: [...new Set([at, ...places])].map((place) => ({
      place,
      language: place === at ? now : place === left?.place ? left.language : language,
    })),
    /** Say it as the learner goes to another one, and as they come to one of another row. */
    goes: (to: number) => {
      setLeft({ place: at, language: now });
      setPlaces([at, to]);
    },
    opens: (to: number) => {
      setLeft(undefined);
      setPlaces([to]);
    },
  };
}
