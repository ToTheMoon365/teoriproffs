// The 3D world of the app on a page of its own, for the sketch "Övningskörning".
import { learner, Replay, replayPlace, type Look } from '@teoriproffs/simulator';

import type { ReplayOrders, ReplayState } from '../../../../../apps/learner/src/driving/chapters';

import { labelStyle } from '../../../../../apps/learner/src/simulator/world/labels';
import { placeOfCyclist, type Directed, type Director } from '../../../../../apps/learner/src/simulator/world/replay';
import { Stage, type StageProps } from '../../../../../apps/learner/src/simulator/world/stage';

const props = (replay: ReplayOrders | Director, covered: number): StageProps => ({
  scene: {
    place: replayPlace,
    light: 'day',
    weather: 'dry',
    roadUsers: [{ id: learner, kind: 'car', from: 'south', to: 'east' }],
  },
  light: 'day',
  weather: 'dry',
  view: 'above',
  phase: 'ask',
  order: [],
  run: 1,
  covered,
  floor: covered,
  bar: { side: 'right', from: 0, to: 0, wide: 0 },
  words: { you: 'Du', names: {}, first: {} as never, youWait: '', waits: '' },
  holds: false,
  still: false,
  sleeps: false,
  replay,
});

export async function scene(
  canvas: HTMLCanvasElement,
  over: HTMLElement,
  replay: ReplayOrders | Director,
  tell: (state: ReplayState) => void = () => {},
): Promise<{ readonly stage: Stage; readonly update: (replay: ReplayOrders | Director, covered?: number) => Promise<void> }> {
  const style = document.createElement('style');
  style.textContent = labelStyle;
  document.head.append(style);
  const stage = await Stage.create(canvas, over, undefined, {
    ready: () => {},
    pick: () => {},
    played: () => {},
    drive: () => {},
    sharpness: () => {},
    turned: () => {},
    replay: tell,
  });
  await stage.update(props(replay, 0));
  return { stage, update: (now, covered = 0) => stage.update(props(now, Math.max(0, covered))) };
}

/** A drive from its start, or one second of it. */
export function plain(looks: readonly Look[], there: boolean, start = 0, stands = false): Director {
  const replay = new Replay(looks, { there });
  let at = start;
  return {
    movers: replay.turn.movers,
    next: (seconds): Directed => {
      if (!stands) at = Math.min(replay.seconds, at + seconds);
      const shot = replay.at(at);
      const [x, y] = placeOfCyclist(replay.turn.movers, shot.moments);
      return {
        moments: shot.moments,
        seconds: at,
        far: 1,
        turn: 0,
        labels: [],
        moves: true,
        gaze: { look: shot.look, dark: 1, spot: { x, y, strength: 0 } },
      };
    },
  };
}
Object.assign(window, { scene, plain, Replay });
