// How the moments come on from drive to drive (EP-024), as the teacher and the
// learner would look back: how each one went on the drives that had it, and
// which ones they have not met yet.
import { allMoments, type MomentKind, type Tally } from './lessons';
import type { Result } from './results';

/** How many drives back the page looks at a moment. */
const back = 5;

/** A drive that had a moment, and how it went there. */
export interface Had {
  readonly drive: number;
  readonly tally: Tally;
}

export interface Progress {
  readonly kind: MomentKind;
  /** All of them together. */
  readonly tally: Tally;
  /** The drives that had it, the newest first. */
  readonly on: readonly Had[];
  /** Whether it went well on the last drives where the app could say it, the newest last. */
  readonly lately: readonly boolean[];
}

/** The moments that they have met, in the order of the page. The drives come with the newest first. */
export function progressOf(
  drives: readonly { readonly id: number }[],
  found: ReadonlyMap<number, Result | undefined>,
): readonly Progress[] {
  return allMoments.flatMap((kind) => {
    const on = drives.flatMap(({ id }) => {
      const tally = found.get(id)?.moments.find((one) => one.kind === kind);
      return tally === undefined ? [] : [{ drive: id, tally }];
    });
    if (on.length === 0) return [];
    const judged = on.flatMap(({ tally }) => tally.judged ?? []);
    return [
      {
        kind,
        tally: together(
          kind,
          on.map(({ tally }) => tally),
        ),
        on,
        lately: judged
          .slice(0, back)
          .map(({ practise }) => practise === 0)
          .reverse(),
      },
    ];
  });
}

function together(kind: MomentKind, tallies: readonly Tally[]): Tally {
  const sum = (of: (tally: Tally) => number | undefined) =>
    tallies.reduce((all, tally) => all + (of(tally) ?? 0), 0);
  return {
    kind,
    times: sum(({ times }) => times),
    ...(tallies.some(({ judged }) => judged !== undefined)
      ? {
          judged: {
            all: sum(({ judged }) => judged?.all),
            well: sum(({ judged }) => judged?.well),
            practise: sum(({ judged }) => judged?.practise),
          },
        }
      : {}),
    ...(tallies.some(({ metres }) => metres !== undefined)
      ? { metres: sum(({ metres }) => metres) }
      : {}),
  };
}

/** What they have not met on any drive yet. */
export const unmetOf = (met: readonly Progress[]): readonly MomentKind[] =>
  allMoments.filter((kind) => met.every((one) => one.kind !== kind));
