// What the tests of the simulator share: the sheets come up as on a phone, and
// the learner gives an order and lets everyone drive.
import { jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import * as releases from '../content/releases';

import { endDrive, tapInScene } from './world';

/** The release of the test package, with its nine situations. */
export function releaseOfTestPackage() {
  const release = releases
    .bundledReleases()
    .map(parseRelease)
    .find((candidate) => candidate.package.id === 'test');
  if (release === undefined) throw new Error('The development build has no test package.');
  return release;
}

/** Lets what comes by itself come, in short steps, because React runs its effects when an act() ends. */
export async function wait(milliseconds: number) {
  for (let left = milliseconds; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

/** Gives the sheets the heights that the phone would, without which they do not come up. */
export async function layOutSheets() {
  for (const sheet of ['situation-sheet', 'air-sheet']) {
    await fireEvent(screen.getByTestId(sheet, { includeHiddenElements: true }), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 210 } },
    });
  }
  await wait(100);
}

export async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Gives an order in the scene, lets everyone drive and waits for what the page says. */
export async function drive(...order: readonly string[]) {
  await tapInScene(...order);
  await press('Kör');
  await endDrive();
}
