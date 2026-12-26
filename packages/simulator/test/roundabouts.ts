// The right-of-way situations in a roundabout that the tests look at, with the
// answers that Trafikförordningen gives for them (3 kap. 22 §).
import type { Duty, RoadUser, RoundaboutPlace } from '../src/index.ts';

export interface RingExample {
  readonly place: RoundaboutPlace;
  readonly roadUsers: readonly RoadUser[];
  readonly duties: readonly Duty[];
  /** Every order that the rules allow. */
  readonly right: readonly (readonly string[])[];
}

const place: RoundaboutPlace = { kind: 'roundabout', turned: 0 };

export const roundabouts: Readonly<Record<string, RingExample>> = {
  'a taxi comes from the left in the roundabout': {
    place,
    roadUsers: [
      { id: 'you', kind: 'car', from: 'south', to: 'north' },
      { id: 'taxi', kind: 'taxi', from: 'west', to: 'east', inRing: true },
    ],
    duties: [{ who: 'you', to: 'taxi', by: 'roundabout' }],
    right: [['taxi', 'you']],
  },
  'a bus is in the roundabout, and a taxi waits on the road towards you': {
    place,
    roadUsers: [
      { id: 'you', kind: 'car', from: 'south', to: 'north' },
      { id: 'taxi', kind: 'taxi', from: 'north', to: 'south' },
      { id: 'bus', kind: 'bus', from: 'west', to: 'east', inRing: true },
    ],
    duties: [{ who: 'you', to: 'bus', by: 'roundabout' }],
    right: [
      ['taxi', 'bus', 'you'],
      ['bus', 'taxi', 'you'],
      ['bus', 'you', 'taxi'],
    ],
  },
  'you are in the roundabout, and a taxi waits on the next road': {
    place,
    roadUsers: [
      { id: 'you', kind: 'car', from: 'south', to: 'west', inRing: true },
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'south' },
    ],
    duties: [{ who: 'taxi', to: 'you', by: 'roundabout' }],
    right: [['you', 'taxi']],
  },
  'a cyclist is in the roundabout, and you turn right': {
    place,
    roadUsers: [
      { id: 'you', kind: 'car', from: 'south', to: 'east' },
      { id: 'bike', kind: 'bike', from: 'west', to: 'north', inRing: true },
    ],
    duties: [{ who: 'you', to: 'bike', by: 'roundabout' }],
    right: [['bike', 'you']],
  },
};
