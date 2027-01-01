// The drives as the door of Övningskörning shows them (S35): each with its words
// and what the app found on it, or the example before the first drive.
import type { Drive } from '../../record/drives';
import type { Result } from '../results';

export interface DriveToSee {
  readonly id: number;
  readonly shape: Drive['shape'];
  /** What it is called, and how far and how long it was. */
  readonly name: string;
  readonly line: string;
  /** What the app found on it, or nothing while the phone reads it and outside the maps. */
  readonly result: Result | undefined;
  /** The phone still reads the drive over the map. */
  readonly reads: boolean;
}
