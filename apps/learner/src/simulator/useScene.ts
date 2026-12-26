// Whether the scene of a situation stands on the screen, is being built, or
// cannot be drawn on this phone. A phone can also take back a scene that stands
// there, as while the learner is in another app, and then it is built again.
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/** How long a scene may take before the app takes it that the phone cannot draw it, in milliseconds (SWR-APP-382). */
const mostToBuild = 20_000;
/** A phone that loses the scene twice within this time cannot hold it, in milliseconds. */
const soonAgain = 30_000;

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
  /** The web view has built the scene. */
  onBuilt: () => void;
  /** Another scene is on its way. */
  onChange: () => void;
  /** The web view cannot draw the scene, or no longer has it. */
  onLoss: () => void;
}

/** Follows the scene, and says when the phone turns out not to draw it. */
export function useScene(onLost: () => void): SceneState {
  const [state, setState] = useState<'builds' | 'stands' | 'lost'>('builds');
  const [world, setWorld] = useState(0);
  const [scenes, setScenes] = useState(0);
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
  }, [builds, world, scenes]);

  return {
    stands: state === 'stands',
    lost: state === 'lost',
    world: builds || state === 'stands' ? world : undefined,
    onBuilt: () => {
      setState((now) => (now === 'lost' ? now : 'stands'));
    },
    onChange: () => {
      setState((now) => (now === 'lost' ? now : 'builds'));
      setScenes((so) => so + 1);
    },
    onLoss: () => {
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
