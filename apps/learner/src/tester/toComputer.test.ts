import { afterEach, expect, jest, test } from '@jest/globals';

import { closeDrives, keep } from '../driving/record/drives';

import { sendDrive } from './toComputer';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { hostUri: '192.168.1.4:8081' } },
}));

afterEach(() => {
  closeDrives();
  jest.restoreAllMocks();
});

test('TC-APP-431 A drive goes only to the computer that the app comes from, and says when it does not answer', async () => {
  const drive = Date.parse('2027-03-10T10:00:00Z');
  keep(drive, { ms: 0, north: 57.66, east: 11.9, accuracy: 4, speed: 9, heading: 90 });
  const asked = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce({ ok: true } as Response)
    .mockRejectedValueOnce(new Error('no network'));
  expect(await sendDrive(drive)).toBe(true);
  const [address, asks] = asked.mock.calls[0] ?? [];
  expect(address).toBe('http://192.168.1.4:8094/drive');
  expect(JSON.parse(asks?.body as string)).toMatchObject({
    drive,
    fixes: [{ north: 57.66, east: 11.9 }],
    answers: { denied: [] },
  });
  expect(await sendDrive(drive)).toBe(false);
  expect(asked).toHaveBeenCalledTimes(2);
});
