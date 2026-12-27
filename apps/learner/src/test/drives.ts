// What the tests of the drives share: fingers on the pedals and the arrows, and
// a scene that says what the test wants it to say.
import { act } from '@testing-library/react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import type { RideState } from '../simulator/ride';

import { told } from './world';

/** The pedal, which is the gas on a road, and the brake that only a road has. */
type Pedal = 'pedal' | 'brake';
/** The finger on each pedal. */
const fingers = new Map<Pedal, ReturnType<typeof createGestureController>>();

/** Puts a finger on a pedal, and leaves it there. */
export async function holdPedal(which: Pedal = 'pedal') {
  const finger = createGestureController(`${which}-gesture`);
  fingers.set(which, finger);
  await act(() => {
    finger.begin();
    finger.activate();
  });
}

/** Lifts the finger from a pedal. */
export async function letGoOfPedal(which: Pedal = 'pedal') {
  await act(() => {
    fingers.get(which)?.end();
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
  if (drive?.film !== undefined || drive === undefined) {
    throw new Error('Nobody drives on the page.');
  }
  return drive;
}

/** Lets the scene say what the drive has come to. */
export async function sceneSays(state: Omit<RideState, 'run'>) {
  await act(() => told().onDrive({ run: toldDrive().run, ...state }));
}
