// The example that the sketch of Övningskörning shows (EP-024). The phone
// records no drive yet, so every number here is made up, and the page says
// that it is an example.

/** How often a look came before the learner turned or changed lanes, on their last drives. */
export interface LookShare {
  readonly id: 'blindLeft' | 'sideLeft' | 'mirror' | 'sideRight' | 'blindRight';
  readonly times: number;
  readonly all: number;
}

/** From the left shoulder round to the right one, as they lie behind the car. */
export const lookShares: readonly LookShare[] = [
  { id: 'blindLeft', times: 5, all: 7 },
  { id: 'sideLeft', times: 6, all: 7 },
  { id: 'mirror', times: 14, all: 16 },
  { id: 'sideRight', times: 5, all: 9 },
  { id: 'blindRight', times: 1, all: 9 },
];

/** The look that came least often, which is what to practise next. */
export const weakest = lookShares.reduce((least, one) =>
  one.times / one.all < least.times / least.all ? one : least,
);

/** The exercise in the simulator that trains it. */
export const trains = 'right-turn';
