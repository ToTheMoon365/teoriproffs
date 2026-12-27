import { describe, expect, it } from 'vitest';

import { traffics, tried } from '../src/index.ts';
import { take, timeout } from './drives.ts';

/** How long the traffic is looked at, in seconds. */
const lasts = 55;

describe('TC-APP-318 room to drive in (SWR-APP-417, SYS-258)', { timeout }, () => {
  it.each(traffics)(
    'comes within 15 seconds, whenever the learner is at the line: %s',
    (traffic) => {
      for (const seed of tried[traffic]) {
        // Somebody who never drives in has the traffic of the drive pass by.
        let [since, longest, looked] = [0, 0, 0];
        const setting = { traffic, to: 'north', seed } as const;
        take(setting, { dreams: lasts }, (drive) => {
          if (drive.seconds - looked < 0.1 || drive.seconds > lasts) return;
          looked = drive.seconds;
          if (drive.toLine > 2.5 || drive.comes === undefined) since = drive.seconds;
          longest = Math.max(longest, drive.seconds - since);
        });
        expect(longest, `seed ${String(seed)}`).toBeLessThan(15);
      }
    },
  );
});
