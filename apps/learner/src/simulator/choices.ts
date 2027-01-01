// What the phone remembers of the simulator between two visits: the view that
// the learner chose (SWR-APP-354), the light and the weather (SWR-APP-400),
// whether a drive has sound (SWR-APP-434), how sharp the scene can be on this
// phone, whether the learner has turned the head in the car, so that the hint
// of it shows no more, and which introductions they have seen (SWR-APP-457). A
// development build also keeps how the phone kept up, which a tester can read.
import {
  lights,
  weathers,
  type Introduction,
  type Light,
  type Weather,
} from '@teoriproffs/simulator';
import Storage from 'expo-sqlite/kv-store';

import { views, type View } from './view';
import type { DrivePace, Sharpness } from './world/pace';

/** The light and the weather of the scenes, which belong to no situation. */
export interface Air {
  readonly light: Light;
  readonly weather: Weather;
}

const keys = {
  view: 'simulatorView',
  air: 'simulatorAir',
  sound: 'simulatorSound',
  sharpness: 'simulatorSharpness',
  headTurned: 'simulatorHeadTurned',
  introduced: 'simulatorIntroduced',
  pace: 'simulatorPace',
  firstScene: 'simulatorFirstScene',
} as const;

/** The view that the learner last chose, or from above (SWR-APP-352). */
export function readView(): View {
  const kept = Storage.getItemSync(keys.view);
  return views.find((view) => view === kept) ?? 'above';
}

export function keepView(view: View): void {
  Storage.setItemSync(keys.view, view);
}

/** The light and the weather that the learner last chose, or daylight and a dry road (SWR-APP-400). */
export function readAir(): Air {
  const [light, weather] = (Storage.getItemSync(keys.air) ?? '').split(' ');
  return {
    light: lights.find((one) => one === light) ?? 'day',
    weather: weathers.find((one) => one === weather) ?? 'dry',
  };
}

export function keepAir({ light, weather }: Air): void {
  Storage.setItemSync(keys.air, `${light} ${weather}`);
}

/** Whether the teacher speaks, and the horns and the turn signal sound: yes, until the learner turns it off (SWR-APP-434). */
export function readSound(): boolean {
  return Storage.getItemSync(keys.sound) !== 'off';
}

export function keepSound(on: boolean): void {
  Storage.setItemSync(keys.sound, on ? 'on' : 'off');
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

/** How the last drive went on this phone, for a tester (SWR-APP-380). */
export function readPace(): DrivePace | undefined {
  const [pictures, within, sharpness] = (Storage.getItemSync(keys.pace) ?? '').split(' ');
  return pictures !== undefined && within !== undefined && sharpness !== undefined
    ? { pictures: Number(pictures), within: Number(within), sharpness: Number(sharpness) }
    : undefined;
}

export function keepPace({ pictures, within, sharpness }: DrivePace): void {
  Storage.setItemSync(keys.pace, [pictures, within, sharpness].join(' '));
}

/** How long the last visit waited for its first scene, in milliseconds, for a tester. */
export function readFirstScene(): number | undefined {
  const kept = Storage.getItemSync(keys.firstScene);
  return kept === null ? undefined : Number(kept);
}

export function keepFirstScene(milliseconds: number): void {
  Storage.setItemSync(keys.firstScene, String(milliseconds));
}

export function headHasTurned(): boolean {
  return Storage.getItemSync(keys.headTurned) === 'yes';
}

export function keepHeadTurned(): void {
  if (!headHasTurned()) Storage.setItemSync(keys.headTurned, 'yes');
}

const seen = (): readonly string[] => (Storage.getItemSync(keys.introduced) ?? '').split(' ');

/** Whether the learner has seen an introduction, or gone past it. Then it comes no more by itself. */
export const hasSeen = (introduction: Introduction): boolean => seen().includes(introduction);

/** Forgets every introduction that the learner has seen, as on a new phone. */
export function forgetSeen(): void {
  Storage.removeItemSync(keys.introduced);
}

export function keepSeen(introduction: Introduction): void {
  if (hasSeen(introduction)) return;
  Storage.setItemSync(keys.introduced, [...seen(), introduction].join(' ').trim());
}
