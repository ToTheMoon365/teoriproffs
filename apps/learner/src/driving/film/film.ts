// What the page of the film and its web view say to each other (EP-024).
import type { FilmScene } from './scene';

/** What the app asks of the film. */
export interface FilmOrders {
  /** Goes up by one each time that the film begins again. */
  readonly run: number;
  readonly plays: boolean;
  /** The part of the film that the learner went to, and how often they have done that. */
  readonly chapter: number;
  readonly jumps: number;
  /** How much of the page lies over the picture from below, in dp. */
  readonly covered: number;
  /** The phone asks for no motion. Then the film goes from one place where time stands still to the next. */
  readonly still: boolean;
}
/** Where the film is. */
export interface FilmState {
  readonly run: number;
  readonly chapter: number;
  /** Which of the words of that part one reads. */
  readonly words: number;
  /** For how long the part goes on from where one came into it, in seconds. */
  readonly lasts: number;
  /** How many of the places that they met the car has passed. */
  readonly passed: number;
  readonly over: boolean;
}
/** All that the web view gets once, when it asks for it. */
export interface FilmContent {
  readonly scene: FilmScene;
  /** The signs of what they met, as the texts of their pictures. */
  readonly signs: Readonly<Record<string, string>>;
}
