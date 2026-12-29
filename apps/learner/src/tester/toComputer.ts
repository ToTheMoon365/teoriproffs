// Sends one drive to the computer of whoever builds the app (EP-024), when the
// tester asks for it with a button. The drive goes over the home network to the
// computer that the development build itself comes from, and to no other place.
// There tools/roads/receive.ts keeps it outside the repository. No release
// contains this file (SWR-APP-335).
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { answersOf } from '../driving/record/answers';
import { feltOf, fixesOf } from '../driving/record/drives';

/** Where the computer listens (tools/roads/receive.ts). */
const port = 8094;
/** How long the phone waits for it, in milliseconds. */
const patience = 6000;

/** The computer that the app comes from, or nothing without one. */
function computer(): string | undefined {
  const from = Platform.OS === 'web' ? location.host : Constants.expoConfig?.hostUri;
  return from?.split(':')[0];
}

/** Whether the computer has the drive now. */
export async function sendDrive(drive: number): Promise<boolean> {
  const host = computer();
  if (host === undefined) return false;
  const gives = new AbortController();
  const waits = setTimeout(() => {
    gives.abort();
  }, patience);
  try {
    const answer = await fetch(`http://${host}:${String(port)}/drive`, {
      method: 'POST',
      body: JSON.stringify({
        drive,
        fixes: fixesOf(drive),
        felt: feltOf(drive),
        answers: answersOf(drive),
      }),
      signal: gives.signal,
    });
    return answer.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(waits);
  }
}
