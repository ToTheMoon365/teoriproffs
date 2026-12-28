// What the two of them have done in the sketch of Övningskörning since the app
// started (EP-024). It lives here only: a real drive would lie in the store of
// the device. The sketch can show two learners, one who is on the way and one
// who has never driven.
import { useSyncExternalStore } from 'react';

import { passes, passOn, type Pass } from './passes';
import { standAfter, stages, type Grade, type MomentId, type Stand } from './stages';

export type Learner = 'onTheWay' | 'new';

/** A drive: which moment it practised, what each of the two said of it, and how the moment stands since then. */
export interface Drive {
  readonly moment: Pass['moment'];
  readonly mine: Grade;
  readonly theirs: Grade;
  readonly now: Stand;
  /** What the learner said of what the phone saw: that it was right, or that they did look. */
  readonly phoneRight?: boolean;
}
interface Sketch {
  readonly learner: Learner;
  /** The moments that they have driven in the sketch. */
  readonly stands: Readonly<Partial<Record<MomentId, Stand>>>;
  readonly last?: Drive;
}

/** How far the learner who is on the way had come before the sketch. */
const before: Readonly<Partial<Record<MomentId, Stand>>> = {
  ...Object.fromEntries(stages[0].moments.map((moment) => [moment, 'done'])),
  place: 'done',
  fromRight: 'done',
  yield: 'done',
  mainRoad: 'done',
  turn: 'reminded',
  people: 'done',
};
/** The drives that the sketch has for each of the two learners, in their order. */
const drives: Readonly<Record<Learner, readonly [Pass['moment'], ...Pass['moment'][]]>> = {
  onTheWay: ['turn', 'ring'],
  new: ['seat'],
};

const first: Sketch = { learner: 'onTheWay', stands: {} };
let sketch = first;
const listeners = new Set<() => void>();
function change(next: Sketch): void {
  sketch = next;
  for (const listener of listeners) listener();
}

export function useSketch(): Sketch {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => sketch,
  );
}

export const standOf = ({ learner, stands }: Sketch, moment: MomentId): Stand =>
  stands[moment] ?? (learner === 'onTheWay' ? before[moment] : undefined) ?? 'new';

/** The next drive: the first that is not done, or the last one that the sketch has. */
export function nextPass(now: Sketch): Pass {
  const mine = drives[now.learner];
  const next = mine.find((moment) => standOf(now, moment) !== 'done') ?? mine.at(-1) ?? mine[0];
  return passOn(next);
}

/** How many of these moments the learner drives alone. */
export const doneOf = (now: Sketch, moments: readonly MomentId[]): number =>
  moments.filter((moment) => standOf(now, moment) === 'done').length;

/** Both have said how it went, which is what decides how the moment stands. */
export function endDrive(mine: Grade, theirs: Grade): void {
  const { moment } = nextPass(sketch);
  const now = standAfter(standOf(sketch, moment), mine, theirs);
  change({
    ...sketch,
    stands: { ...sketch.stands, [moment]: now },
    last: { moment, mine, theirs, now },
  });
}

/** The learner says whether the phone saw right. It never argues, and shows no look as missed that the learner says they made. */
export function answerPhone(phoneRight: boolean): void {
  change({ ...sketch, last: { ...(sketch.last ?? exampleDrive), phoneRight } });
}

/** Shows the page of the other learner, from its beginning. */
export function showLearner(learner: Learner): void {
  change({ learner, stands: {} });
}

/** What the end of a drive shows when nobody has driven in the sketch yet. */
export const exampleDrive: Drive = {
  moment: passes[1].moment,
  mine: 'alone',
  theirs: 'reminded',
  now: 'reminded',
};
