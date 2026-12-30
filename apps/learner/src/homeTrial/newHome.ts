// What a new Home gets from HomeTrial (WP-257), the same for both of them.
import type { ReactNode } from 'react';

import type { Lock } from '../access/locks';
import type { Part } from '../home/parts';

import type { HomeView } from './facts';

/** The ink of the texts over the skies of the new Homes: 4.5 to 1 or more on all of them. */
export const inks = { title: '#16243a', line: '#1f3049' } as const;

export interface NewHomeProps {
  view: HomeView;
  locks: Readonly<Record<Part, Lock>>;
  /** Whether Home is in view and the launch screen has gone, so that something can move. */
  inView: boolean;
  /** Starts the next step. */
  onStart: () => void;
  /** Opens a part, or says why it is locked. */
  onOpen: (part: Part) => void;
  onProgress: () => void;
  onSettings: () => void;
  /** The tag that says what a tester has changed. */
  tag?: ReactNode;
}
