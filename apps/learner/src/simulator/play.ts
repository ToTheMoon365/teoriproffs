// What the page of a situation (S36) and the kind of situation on it say to
// each other. The page has the scene, the sheet, the views and the way on. A
// kind, such as the order in a crossing, has what happens in them.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import type { ReactNode } from 'react';

import type { PanelTone } from './ScenePanel';
import type { View } from './view';
import type { WorldProps } from './world/World';

/** What the page gives the situation. */
export interface PlayPage {
  /** Whether the learner answers in a list: with a screen reader or less motion, or without the scene. */
  readonly list: boolean;
  /** Whether the phone cannot draw the scene (SWR-APP-372). */
  readonly lost: boolean;
  /** Which web view draws the scene. Another one has nothing of what went on in the one before (SWR-APP-381). */
  readonly world: number | undefined;
  /** Whether the scene stands there, with nothing else before it. */
  readonly open: boolean;
  /** Where the situation stands in its round, such as 1 av 5, or that it comes back. */
  readonly place: string;
  /** Whether the end of the round comes after it. */
  readonly last: boolean;
  /** The wording of the provisions in the release on the device. */
  readonly provisions: readonly Provision[];
  /** Stores the answer, and whether it was right. */
  readonly onAnswer: (given: readonly string[], right: boolean) => void;
  /** Shows the scene from above, or as the learner chose, until they choose another view. */
  readonly onView: (view: 'above' | 'chosen') => void;
  readonly onLaw: (sources: readonly SourceReference[]) => void;
  /** To the next situation, or to the end of the round. */
  readonly onNext: () => void;
  /** The same situation once more, with others in it. */
  readonly onRepeat: () => void;
  /** The teacher's voice, the horns and the turn signal (SWR-APP-434). */
  readonly sound: SceneSound;
  /** How far up from below the sheet covers the scene, in dp. */
  readonly covered: number;
}

export interface SceneSound {
  readonly on: boolean;
  readonly toggle: () => void;
}

/** What the situation gives the page. */
export interface Play {
  /** What the scene is told of it. */
  readonly world: Pick<
    WorldProps,
    'phase' | 'order' | 'run' | 'words' | 'drive' | 'onPick' | 'onPlayed' | 'onDrive'
  >;
  /** The sheet: whether it is up, its ground, what it holds, and its texts for the voice and a screen reader. */
  readonly up: boolean;
  readonly tone: PanelTone;
  readonly sheet: ReactNode;
  readonly spoken: readonly string[];
  /** What stands over the scene: beside the close button, and at its foot. */
  readonly top?: ReactNode;
  readonly foot?: ReactNode;
  /** Whether the place at its foot is taken: from before the first picture of the scene, which has to know it, until the sheet comes there. */
  readonly footed?: boolean;
  /** The sound of a drive, whose button takes the place of the voice's while there is no sheet to read. */
  readonly sound?: SceneSound | undefined;
  /** The view in which it shows best, until the learner chooses another one. */
  readonly view?: View;
  /** What lies over the whole scene, under everything else that stands over it. */
  readonly cover?: ReactNode;
}

/** What the scene is told of an order, when there is none to give. */
export const noOrder = {
  phase: 'ask',
  order: [],
  run: 0,
  words: {
    you: '',
    names: {},
    first: {
      rightHand: '',
      leftTurn: '',
      giveWay: '',
      stop: '',
      roundabout: '',
      walker: '',
      cyclist: '',
    },
    youWait: '',
    waits: '',
  },
} as const;

/** What the web view calls in the app has to give a promise, which it waits for. */
export const answers =
  <Said extends unknown[]>(act: (...said: Said) => void) =>
  (...said: Said): Promise<void> => {
    act(...said);
    return Promise.resolve();
  };
