// The film of a drive in the tests (setup.ts): what the app last told its web
// view, and what the film makes it say.
import { jest } from '@jest/globals';
import { act } from '@testing-library/react-native';

import type { FilmContent, FilmState } from '../driving/film/film';
import type { RoundWorldProps } from '../simulator/world/round/RoundWorld';

const { mockRound: round } = jest.requireMock<{
  mockRound: { told?: RoundWorldProps; content?: FilmContent };
}>('../simulator/world/round/RoundWorld');

/** What the app last told the film that is on the page. */
export function filmTold(): RoundWorldProps {
  if (round.told === undefined) throw new Error('No film is on the page.');
  return round.told;
}

/** All that the film got to show. */
export function filmContent(): FilmContent {
  if (round.content === undefined) throw new Error('The film has got nothing to show.');
  return round.content;
}

/** The film says where it is. */
export async function filmSays(state: Partial<FilmState>): Promise<void> {
  const { run } = filmTold().orders;
  await act(async () => {
    await filmTold().onState({
      ...{ run, chapter: 0, words: 0, lasts: 3, passed: 0, over: false },
      ...state,
    });
  });
}
