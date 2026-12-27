// What the tests of the drives share: fingers on the pedal and the arrows, and
// a scene that says what the test wants it to say.
import { act } from '@testing-library/react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import type { RideState } from '../simulator/ride';

import { told } from './world';

/** The finger on the pedal. */
let finger: ReturnType<typeof createGestureController> | undefined;

/** Puts a finger on the pedal, and leaves it there. */
export async function holdPedal() {
  finger = createGestureController('pedal-gesture');
  await act(() => {
    finger?.begin();
    finger?.activate();
  });
}

/** Lifts the finger from the pedal. */
export async function letGoOfPedal() {
  await act(() => {
    finger?.end();
  });
}

/** Taps an arrow. */
export async function tapArrow(side: 'left' | 'right') {
  const arrow = createGestureController(`${side}-gesture`);
  await act(() => {
    arrow.begin();
    arrow.activate();
    arrow.end();
  });
}

/** What the app last told the world of the drive on the page. */
export function toldDrive() {
  const { drive } = told();
  if (drive === undefined) throw new Error('Nobody drives on the page.');
  return drive;
}

/** Lets the scene say what the drive has come to. */
export async function sceneSays(state: Omit<RideState, 'run'>) {
  await act(() => told().onDrive({ run: toldDrive().run, ...state }));
}
