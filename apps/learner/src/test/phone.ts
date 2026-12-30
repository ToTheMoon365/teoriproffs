// Where the phone is and how the car turns with it, as a test lets it say
// (setup.ts, record/recorder.ts and record/turns.ts).
import { jest } from '@jest/globals';
import type { Felt, Fix } from '@teoriproffs/simulator/route';
import { act } from '@testing-library/react-native';
import type { LocationCallback } from 'expo-location';

import type { Along } from '../driving/record/turns';

const { mockPhone: phone } = jest.requireMock<{
  mockPhone: {
    may: 'always' | 'roughly' | 'never';
    on: boolean | 'satellites';
    hears?: LocationCallback;
  };
}>('expo-location');

interface Sensor {
  mockSays: (says: Along & { readonly timestamp: number }) => void;
}
const { Accelerometer, Gyroscope } = jest.requireMock<{
  Accelerometer: Sensor;
  Gyroscope: Sensor;
}>('expo-sensors');

/** How the phone is pulled, and how fast it turns around its edges, at a second of its own clock. */
export const letFeel = {
  pull: (by: Along, timestamp: number) => {
    Accelerometer.mockSays({ ...by, timestamp });
  },
  turn: (speeds: Along, timestamp: number) => {
    Gyroscope.mockSays({ ...speeds, timestamp });
  },
};

/** What the phone answers when the app asks for its place, until the next change. */
export function letPhone(may: 'always' | 'roughly' | 'never', on: boolean | 'satellites' = true) {
  phone.may = may;
  phone.on = on;
}

/** Whether the app listens for the phone's place. */
export const isHeard = (): boolean => phone.hears !== undefined;

/** Since when the phone is on at the start of a drive, in seconds. */
const isOn = 5_000;

/**
 * Takes the phone along a drive that began at a time in milliseconds since 1970.
 * It lies flat in the car, and feels each turn of it.
 */
export async function takePhoneAlong(
  began: number,
  fixes: readonly Fix[],
  felt: readonly Felt[] = [],
) {
  let next = 0;
  const feelsUntil = (until: number) => {
    for (let one = felt[next]; one !== undefined && one.at <= until; one = felt[next]) {
      const from = felt[next - 1]?.at ?? 0;
      const middle = isOn + (from + one.at) / 2;
      // An iPhone that lies on its back is pulled down through it.
      letFeel.pull({ x: 0, y: 0, z: -1 }, middle);
      letFeel.turn({ x: 0, y: 0, z: one.turned / (one.at - from) }, middle);
      next += 1;
    }
  };
  await act(async () => {
    for (const { at, north, east, accuracy, speed, heading } of fixes) {
      feelsUntil(at);
      phone.hears?.({
        timestamp: began + at * 1000,
        coords: {
          latitude: north,
          longitude: east,
          altitude: null,
          accuracy,
          altitudeAccuracy: null,
          // Android says 0 when it does not know.
          speed: speed ?? 0,
          heading: heading ?? 0,
        },
      });
    }
    await Promise.resolve();
  });
}
