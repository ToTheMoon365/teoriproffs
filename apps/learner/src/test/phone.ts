// Where the phone is, as a test lets it say (setup.ts and record/recorder.ts).
import { jest } from '@jest/globals';
import type { Fix } from '@teoriproffs/simulator/route';
import { act } from '@testing-library/react-native';
import type { LocationCallback } from 'expo-location';

const { mockPhone: phone } = jest.requireMock<{
  mockPhone: {
    may: 'always' | 'roughly' | 'never';
    on: boolean | 'satellites';
    hears?: LocationCallback;
  };
}>('expo-location');

/** What the phone answers when the app asks for its place, until the next change. */
export function letPhone(may: 'always' | 'roughly' | 'never', on: boolean | 'satellites' = true) {
  phone.may = may;
  phone.on = on;
}

/** Whether the app listens for the phone's place. */
export const isHeard = (): boolean => phone.hears !== undefined;

/** Takes the phone along a drive that began at a time in milliseconds since 1970. */
export async function takePhoneAlong(began: number, fixes: readonly Fix[]) {
  await act(async () => {
    for (const { at, north, east, accuracy, speed, heading } of fixes) {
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
