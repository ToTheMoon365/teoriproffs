// What the phone remembers of the simulator between two visits: the view that
// the learner chose (SWR-APP-354), how sharp the scene can be on this phone,
// and whether the learner has turned the head in the car, so that the hint of
// it shows no more. The last situation belongs to the learner.
import Storage from 'expo-sqlite/kv-store';

import { learnerStorage } from '../store/learnerStorage';

import { views, type View } from './view';
import type { Sharpness } from './world/pace';

const keys = {
  view: 'simulatorView',
  sharpness: 'simulatorSharpness',
  headTurned: 'simulatorHeadTurned',
  last: 'simulatorLast',
} as const;

/** The view that the learner last chose, or from above (SWR-APP-352). */
export function readView(): View {
  const kept = Storage.getItemSync(keys.view);
  return views.find((view) => view === kept) ?? 'above';
}

export function keepView(view: View): void {
  Storage.setItemSync(keys.view, view);
}

/** How sharp the scene was the last time on this phone, when it has been shown. */
export function readSharpness(): Sharpness | undefined {
  const kept = Storage.getItemSync(keys.sharpness);
  if (kept === null) return undefined;
  const [moves, rests] = kept.split(' ').map(Number);
  return moves !== undefined && rests !== undefined && moves >= 1 && rests >= 1
    ? { moves, rests }
    : undefined;
}

export function keepSharpness({ moves, rests }: Sharpness): void {
  Storage.setItemSync(keys.sharpness, `${String(moves)} ${String(rests)}`);
}

export function headHasTurned(): boolean {
  return Storage.getItemSync(keys.headTurned) === 'yes';
}

export function keepHeadTurned(): void {
  if (!headHasTurned()) Storage.setItemSync(keys.headTurned, 'yes');
}

/** The ID of the situation that the learner met last in a package. */
export function readLastSituation(packageId: string): string | undefined {
  return learnerStorage.getItemSync(`${keys.last}/${packageId}`) ?? undefined;
}

export function keepLastSituation(packageId: string, id: string): void {
  learnerStorage.setItemSync(`${keys.last}/${packageId}`, id);
}
