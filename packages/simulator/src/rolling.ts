// How a car rolls when nobody holds a pedal, and when its brake lights shine.
import type { Moment } from './playback.ts';

/** The pull of a car that rolls, in m/s²: the air and the engine hold it back, and more so the faster it goes. */
export const rolls = (speed: number): number => (speed < 0.05 ? 0 : -(0.45 + 0.0009 * speed ** 2));

/** Whether the brake lights shine: it stands, or it slows down harder than a car does that only rolls. */
export const showsBrakes = ({ speed, pull }: Pick<Moment, 'speed' | 'pull'>): boolean =>
  speed < 0.06 || pull < rolls(speed) - 0.1;
