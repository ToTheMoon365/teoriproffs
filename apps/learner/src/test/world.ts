// The 3D world of the simulator in the tests (setup.ts): what the app last
// told it, and what a finger or a drive in it makes it say.
import { jest } from '@jest/globals';
import { act } from '@testing-library/react-native';

import type { DrivePace } from '../simulator/world/pace';
import type { WorldProps } from '../simulator/world/World';

/** A device that draws the scenes, one that cannot, and one whose web view never answers. */
type Drawing = 'draws' | 'cannot' | 'silent';

const { mockWorld: world } = jest.requireMock<{
  mockWorld: { told?: WorldProps; drawing: Drawing; made: number };
}>('../simulator/world/World');

/** What the app last told the world that is on the page. */
export function told(): WorldProps {
  if (world.told === undefined) throw new Error('No scene is on the page.');
  return world.told;
}

/** Whether a web view with a scene is on the page, and how many the page has had since the last count. */
export const hasWorld = (): boolean => world.told !== undefined;
export function takeMadeWorlds(): number {
  const { made } = world;
  world.made = 0;
  return made;
}

/** Taps road users in the scene, or their labels, one after the other. */
export async function tapInScene(...ids: string[]) {
  for (const id of ids) await act(() => told().onPick(id));
}

/** Lets the drive come to its end, at a pace: everyone has passed, or two almost touch. */
export async function endDrive(pace: DrivePace | null = null) {
  await act(() => told().onPlayed(pace));
}

/** Takes the scene from the web view, as a phone does that needs the memory. */
export async function loseScene() {
  await act(async () => {
    void told().onLost();
    await Promise.resolve();
  });
}

/** Changes what the device does with the scenes from now on. */
export function setDrawing(drawing: Drawing) {
  world.drawing = drawing;
}
