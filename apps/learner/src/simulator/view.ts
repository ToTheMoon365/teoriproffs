/** The views of a scene: from above, from behind the learner's car, and from the driver's seat (SWR-APP-353). */
export const views = ['above', 'behind', 'seat'] as const;
export type View = (typeof views)[number];
