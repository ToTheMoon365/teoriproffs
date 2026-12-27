import type { Shape } from './geometry.ts';

/** The ground of a place, as the drawing asks for it at each point. A crossing and a roundabout both have it. */
export interface Ground {
  /** How many quarters the houses and gardens round it are turned. */
  readonly turned: number;
  /** How far a point is from the edge of the asphalt, below zero on it. */
  readonly road: (x: number, y: number) => number;
  /** The lines on the asphalt. */
  readonly paint: readonly Shape[];
  /** How worn the asphalt is by wheels, from 0 to 1. */
  readonly worn: (x: number, y: number) => number;
  /** Above zero on the pavement, for a point that is `distance` from the edge of the asphalt. */
  readonly pavement: (distance: number, x: number, y: number) => number;
}
