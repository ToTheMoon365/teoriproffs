// Whether the scene of a situation stands on the screen, is being built, or
// cannot be drawn on this phone. A phone can also take back a scene that stands
// there, as while the learner is in another app, and then it is built again.
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** How long a scene may take before the app takes it that the phone cannot draw it, in milliseconds (SWR-APP-382). */
const mostToBuild = 20_000;
/** A phone that loses the scene twice within this time cannot hold it, in milliseconds. */
const soonAgain = 30_000;
/** The lines of the next place are there for so long, also when its scene comes at once, so that one sees them drawn (SWR-APP-375). In milliseconds. */
const linesLast = 760;

const inFront = () => AppState.currentState !== 'background';

function whenItChanges(tell: () => void) {
  const listening = AppState.addEventListener('change', tell);
  return () => {
    listening.remove();
  };
}

export interface SceneState {
  /** The scene stands on the screen. Until then the lines of its place lie there. */
  stands: boolean;
  /** The phone cannot draw it, so the learner answers in the list (SWR-APP-372). */
  lost: boolean;
  /** Which web view draws it, or none. A new one takes the place of one that lost its scene (SWR-APP-381). */
  world: number | undefined;
  /** Which situation the app waits for, counted from 0. The web view says it back when that one stands there. */
  asked: number;
  /** The web view has built the scene. */
  onBuilt: (asked: number | undefined) => void;
  /** Another situation is on its way. */
  onChange: () => void;
  /** The web view cannot draw the scene, or no longer has it. */
  onLoss: () => void;
}

/** Follows the scene, and says when the phone turns out not to draw it. */
export function useScene(onLost: () => void): SceneState {
  const [state, setState] = useState<'builds' | 'stands' | 'lost'>('builds');
  const [world, setWorld] = useState(0);
  const [asked, setAsked] = useState(0);
  const still = useReducedMotion();
  /** Until when the lines are there, and what lets the scene take their place then. */
  const lines = useRef<{ until: number; over?: ReturnType<typeof setTimeout> }>({ until: 0 });
  const last = useRef({ world: -1, at: -Infinity });
  // The phone takes back the memory of an app in the background, so nothing is built there.
  const front = useSyncExternalStore(whenItChanges, inFront);
  const builds = state === 'builds' && front;

  function giveUp() {
    setState('lost');
    onLost();
  }
  const tookTooLong = useEffectEvent(giveUp);

  // A web view that never answers cannot draw the scene.
  useEffect(() => {
    if (!builds) return;
    const patience = setTimeout(() => {
      tookTooLong();
    }, mostToBuild);
    return () => {
      clearTimeout(patience);
    };
  }, [builds, world, asked]);
  useEffect(() => {
    const { current } = lines;
    return () => {
      clearTimeout(current.over);
    };
  }, []);

  return {
    stands: state === 'stands',
    lost: state === 'lost',
    world: builds || state === 'stands' ? world : undefined,
    asked,
    onBuilt: (which) => {
      // The one before stands there, and this one is still on its way.
      if (which !== asked) return;
      const stand = () => {
        setState((now) => (now === 'lost' ? now : 'stands'));
      };
      const left = lines.current.until - performance.now();
      clearTimeout(lines.current.over);
      if (left > 0) lines.current.over = setTimeout(stand, left);
      else stand();
    },
    onChange: () => {
      clearTimeout(lines.current.over);
      lines.current.until = still ? 0 : performance.now() + linesLast;
      setState((now) => (now === 'lost' ? now : 'builds'));
      setAsked(asked + 1);
    },
    onLoss: () => {
      clearTimeout(lines.current.over);
      const before = last.current;
      // The picture and the process behind it can go one after the other.
      if (state === 'lost' || before.world === world) return;
      last.current = { world, at: performance.now() };
      if (state !== 'stands' || last.current.at - before.at < soonAgain) {
        giveUp();
        return;
      }
      setState('builds');
      setWorld(world + 1);
    },
  };
}
