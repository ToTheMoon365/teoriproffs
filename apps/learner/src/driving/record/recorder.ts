// Records a drive (EP-024): the phone's place once a second and how the car
// turns, from the first place that is good enough until the two in the car say
// that they have arrived. It lives outside the pages, so that a page that goes
// away does not end a drive. Android gives a place only while the app is open on
// the screen.
import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';

import { forget, keep, keepTurns, metresBetween, type Heard } from './drives';
import { feelTurns, type Feeling } from './turns';

/** Why the phone gives no place: the app may not have it, may have it only roughly, or the phone has turned it off. */
type Block = 'leave' | 'roughly' | 'phone';

export type Recording =
  | { readonly kind: 'none' }
  /** Asks the phone for its place, and waits for the first good one. */
  | { readonly kind: 'seeks' }
  | { readonly kind: 'blocked'; readonly by: Block }
  | {
      readonly kind: 'drives';
      readonly id: number;
      /** For how long, in seconds, and how far, in metres. */
      readonly lasted: number;
      readonly metres: number;
      /** In km/h. */
      readonly speed: number;
      /** How fast the car turns, in degrees a second, positive to the right. */
      readonly turns: number;
    };

const settings = {
  /** How good the first place has to be, in metres. Indoors a phone is often a street wrong. */
  good: 25,
  /** How soon the place before it came, in milliseconds. The phone may begin with an old place that it remembers. */
  soon: 5_000,
  /** How far the car has to go for the metres to count, so that a car that stands still gets none. */
  counts: 10,
  /** Slower than this, in metres a second, the car may stand still, and only a move that the phone is sure of counts. */
  still: 0.7,
};
/** The shortest drive that is kept, in metres. */
export const shortestDrive = 150;

let now: Recording = { kind: 'none' };
/** How many times a drive has begun, so that an answer to an earlier one counts no more. */
let asked = 0;
let watch: Location.LocationSubscription | undefined;
let feeling: Feeling | undefined;
/** When the place before was heard, while the phone still looks for a good one. */
let before = -Infinity;
let last: Heard | undefined;
let counted: Heard | undefined;
const listeners = new Set<() => void>();

function tell(next: Recording): void {
  now = next;
  for (const listener of listeners) listener();
}

export function useRecording(): Recording {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => now,
  );
}

/** Begins a drive, or goes on with the one that is being recorded. */
export async function startRecording(): Promise<void> {
  if (now.kind === 'seeks' || now.kind === 'drives') return;
  asked += 1;
  const mine = asked;
  tell({ kind: 'seeks' });
  const answer = await askForPlaces();
  // They may have gone back while the phone asked. Then nobody listens any more.
  if (mine !== asked) {
    if (typeof answer !== 'string') answer.remove();
    return;
  }
  if (typeof answer === 'string') {
    tell({ kind: 'blocked', by: answer });
    return;
  }
  watch = answer;
  feeling = feelTurns((row) => {
    if (now.kind === 'drives') keepTurns(now.id, row);
  });
}

async function askForPlaces(): Promise<Block | Location.LocationSubscription> {
  const { granted, android, ios } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return 'leave';
  if (android?.accuracy === 'coarse' || ios?.accuracy === 'reduced') return 'roughly';
  try {
    // The satellites are enough. With them alone, Android would ask for Google's
    // help from the networks too, and a no there would count as a phone without
    // its place. It may only ask when the phone has turned its place off.
    const isOn = await Location.hasServicesEnabledAsync();
    return await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1_000,
        distanceInterval: 0,
        mayShowUserSettingsDialog: !isOn,
      },
      hear,
    );
  } catch {
    return 'phone';
  }
}

function hear({ coords, timestamp }: Location.LocationObject): void {
  const accuracy = coords.accuracy ?? Infinity;
  if (now.kind === 'seeks') {
    const isLive = timestamp > before && timestamp - before < settings.soon;
    before = timestamp;
    if (isLive && accuracy <= settings.good) {
      const id = Math.round(timestamp);
      tell({ kind: 'drives', id, lasted: 0, metres: 0, speed: 0, turns: 0 });
    }
  }
  if (now.kind !== 'drives' || !Number.isFinite(accuracy)) return;
  const heard: Heard = {
    ms: Math.round(timestamp - now.id),
    north: coords.latitude,
    east: coords.longitude,
    accuracy,
    speed: known(coords.speed),
    heading: known(coords.heading),
  };
  if (last !== undefined && heard.ms <= last.ms) return;
  keep(now.id, heard);
  feeling?.heard(timestamp);
  const moved = counted === undefined ? 0 : metresBetween(counted, heard);
  const moves = (heard.speed ?? 0) > settings.still;
  const counts =
    counted === undefined || moved > Math.max(settings.counts, accuracy * (moves ? 0.5 : 2));
  tell({
    kind: 'drives',
    id: now.id,
    lasted: heard.ms / 1000,
    metres: now.metres + (counts ? moved : 0),
    speed: (heard.speed ?? 0) * 3.6,
    turns: turnOf(last, heard),
  });
  last = heard;
  if (counts) counted = heard;
}

/** A phone says less than zero when it does not know. */
const known = (value: number | null) => (value === null || value < 0 ? null : value);

/** How fast the car turned between two places, in degrees a second. A car that hardly moves has no heading. */
function turnOf(one: Heard | undefined, other: Heard): number {
  if (one?.heading == null || other.heading === null || (other.speed ?? 0) < 2) return 0;
  const turned = ((other.heading - one.heading + 540) % 360) - 180;
  return turned / Math.max((other.ms - one.ms) / 1000, 0.5);
}

function stopListening(): void {
  watch?.remove();
  watch = undefined;
  // Its last sums still belong to the drive.
  feeling?.end();
  feeling = undefined;
  before = -Infinity;
  last = undefined;
  counted = undefined;
}

/** Begins again when the phone's settings give the app its place after all. */
export async function tryAgain(): Promise<void> {
  if (now.kind !== 'blocked') return;
  const { granted } = await Location.getForegroundPermissionsAsync();
  if (granted) await startRecording();
}

/** Listens no more when nobody waits for the first place. A drive that has begun goes on. */
export function stopSeeking(): void {
  if (now.kind !== 'drives') endRecording();
}

/** Ends the drive, and says whether it was long enough to keep. */
export function endRecording(): { readonly id: number; readonly kept: boolean } | undefined {
  const ended = now;
  asked += 1;
  stopListening();
  tell({ kind: 'none' });
  if (ended.kind !== 'drives') return undefined;
  const kept = ended.metres >= shortestDrive;
  if (!kept) forget(ended.id);
  return { id: ended.id, kept };
}
