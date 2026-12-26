// The 3D world of the simulator in the tests (setup.ts): what the app last
// told it, and what a finger or a drive in it makes it say.
import { jest } from '@jest/globals';
import { act } from '@testing-library/react-native';

import type { DrivePace } from '../simulator/world/pace';
import type { WorldProps } from '../simulator/world/World';

const { mockWorld: world } = jest.requireMock<{
  mockWorld: { told?: WorldProps; draws: boolean };
}>('../simulator/world/World');

/** What the app last told the world. */
export function told(): WorldProps {
  if (world.told === undefined) throw new Error('No scene has been shown.');
  return world.told;
}

/** Taps road users in the scene, or their labels, one after the other. */
export async function tapInScene(...ids: string[]) {
  for (const id of ids) await act(() => told().onPick(id));
}

/** Lets the drive come to its end, at a pace: everyone has passed, or two almost touch. */
export async function endDrive(pace: DrivePace | null = null) {
  await act(() => told().onPlayed(pace));
}

/** Makes a device that can draw the scenes from now on, or one that cannot. */
export function setDrawing(draws: boolean) {
  world.draws = draws;
}
