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
  /** Set when the learner drives the place again. */
  readonly again?: AgainOrders;
}
export interface AgainOrders {
  /** Goes up by one each time that they drive it. */
  readonly tries: number;
  /** From 0 to 1, what the learner cannot know before: whether somebody comes, and where a ball rolls out. */
  readonly luck: number;
  readonly brakes: boolean;
}
/** Where the learner is: on the way there, where one sees who comes, standing for somebody or with a free road, or through. */
export type AgainNow = 'comes' | 'sees' | 'waits' | 'free' | 'over';
/** How it went. Speeds are in km/h and rooms in metres. */
export type AgainEnd =
  /** Somebody came, and drove first. The room is how far before the crossroads the car stood, if it did. */
  | { readonly kind: 'waited'; readonly speed: number; readonly room?: number }
  /** Nobody came, and the car could have stopped or not, or somebody came and it could not. */
  | {
      readonly kind: 'calm' | 'lucky' | 'late';
      readonly speed: number;
      readonly needs: number;
      readonly room: number;
    }
  /** It stood still before the ball, and how long the foot took, in seconds, or it did not. */
  | {
      readonly kind: 'stopped';
      readonly speed: number;
      readonly room: number;
      readonly reacted?: number;
    }
  | { readonly kind: 'hit'; readonly speed: number; readonly still: number }
  /** The wheels stood still at the line, or they did not. */
  | { readonly kind: 'stood' }
  | { readonly kind: 'rolled'; readonly speed: number };
export interface AgainState {
  readonly tries: number;
  readonly now: AgainNow;
  readonly end?: AgainEnd;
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
  /** Where the learner is who drives the place again. */
  readonly again?: AgainState;
}
/** All that the web view gets once, when it asks for it. */
export interface FilmContent {
  readonly scene: FilmScene;
  /** The signs of what they met, as the texts of their pictures. */
  readonly signs: Readonly<Record<string, string>>;
}
