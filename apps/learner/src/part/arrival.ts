// The way of a page out of its sign on Home and back into it (WP-258), as far
// as the page itself takes part in it. A page that is opened in another way,
// and every page on an iPhone and with reduced motion, has no such way.
import { createContext, use, type ReactNode } from 'react';
import type { Animated } from 'react-native';

/** How the thing of a sign stands on its page at the moment when it lands there. */
export interface Landing {
  /** Where its foot is on the screen. The thing is drawn from there. */
  foot: { x: number; y: number };
  thing: ReactNode;
  /** The square that its small picture on Home fills there: its middle from the foot, and its side. */
  square: { x: number; y: number; side: number };
  /** How far down the page has scrolled as it leaves, in dp, which takes the thing up with it. */
  scrolled?: Animated.Value;
}

export interface Arrival {
  /** How far the page has grown out of its sign, from 0 to 1, for a thing that changes on its way. */
  grown: Animated.Value;
  /** How much shows of the thing of the sign in its place on the page: nothing while it is on its way there. */
  stands: Animated.AnimatedInterpolation<number>;
  /** Says how the thing lands, so that it can fly there and back. */
  lands: (landing: Landing) => () => void;
  /** Calls `then` once the page has come to rest, or at once when it has. */
  onRest: (then: () => void) => () => void;
  /** Lets the page put itself in order before it goes back: it calls `done` as it is ready. */
  onLeave: (leave: (done: () => void) => void) => () => void;
}

export const ArrivalContext = createContext<Arrival | undefined>(undefined);

export const useArrival = (): Arrival | undefined => use(ArrivalContext);
